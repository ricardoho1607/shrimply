'use strict';

const { createHash } = require('node:crypto');
const { monetaryValue } = require('./shared/orsonDomain/financeIntegrity');
const { hasValidExpenseAllocations } = require('./shared/orsonDomain/financeExpenseAllocation');

const VERSION = 1;
const keyFor = (type, id) => `${type}:${id}`;
const shardFor = (key, count) => createHash('sha256').update(key).digest().readUInt32BE() % count;
const stamp = value => Number(value) || 0;
const sortTime = record => stamp(record.timestamp) || Date.parse(record.date) || 0;

const pondLookupCache = new WeakMap();
function getPondLookup(ponds) {
  let cached = pondLookupCache.get(ponds);
  if (cached) return cached;
  const byId = new Map();
  const byPondCycleKey = new Map();
  for (let i = 0; i < ponds.length; i += 1) {
    const pond = ponds[i];
    if (!byId.has(pond.id)) byId.set(pond.id, pond.cycleId);
    const runKey = pond.pondCycleId || pond.id;
    if (!byPondCycleKey.has(runKey)) byPondCycleKey.set(runKey, pond.cycleId);
  }
  cached = { byId, byPondCycleKey };
  pondLookupCache.set(ponds, cached);
  return cached;
}

function resolveRowCycleId(row, record, ponds) {
  if (row.cycleId) return row.cycleId;
  if (record.cycleId) return record.cycleId;
  if (!ponds.length) return undefined;
  const lookup = getPondLookup(ponds);
  return row.pondCycleId ? lookup.byPondCycleKey.get(row.pondCycleId) : lookup.byId.get(row.pondId);
}

function indexEntry(id, type, record, ponds = []) {
  if (!record || record.voided) return null;
  const totalAmount = monetaryValue(record.amount);
  const amounts = { all: totalAmount };
  const allocations = Array.isArray(record.pondAllocations) && record.pondAllocations.length
    ? record.pondAllocations
    : null;
  if (type === 'expense') {
    if (allocations) {
      const cycleTotals = new Map();
      for (let i = 0; i < allocations.length; i += 1) {
        const row = allocations[i];
        const cycle = resolveRowCycleId(row, record, ponds);
        if (!cycle) continue;
        cycleTotals.set(cycle, (cycleTotals.get(cycle) || 0) + Number(row.amount));
      }
      if (cycleTotals.size > 0) {
        if (totalAmount === null) {
          for (const cycle of cycleTotals.keys()) amounts[cycle] = null;
        } else {
          const validAllocations = hasValidExpenseAllocations(record);
          for (const [cycle, sum] of cycleTotals.entries()) {
            amounts[cycle] = validAllocations
              ? Math.round(sum * 100) / 100
              : (record.cycleId === cycle ? totalAmount : null);
          }
        }
      }
    } else {
      const directCycle = record.cycleId || (record.pondId && ponds.length ? getPondLookup(ponds).byId.get(record.pondId) : undefined);
      if (directCycle) amounts[directCycle] = totalAmount;
    }
  } else if (type === 'income' && record.cycleId) {
    amounts[record.cycleId] = totalAmount;
  }
  const date = new Date(record.date);
  return { id, type, time: sortTime(record), amounts,
    month: Number.isNaN(date.getTime()) ? null : `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`,
    search: [String(record.item || '').toLowerCase(), String(record.category || '').toLowerCase()] };
}

function summarizeEntries(entries, scope = 'all') {
  const records = entries.filter(entry => Object.hasOwn(entry.amounts, scope));
  let totalExpense = 0, totalIncome = 0, invalidExpense = false, invalidIncome = false;
  let expenseCount = 0, incomeCount = 0;
  const months = new Map();
  for (const entry of records) {
    const amount = entry.amounts[scope];
    if (entry.type === 'expense') { expenseCount++; if (amount === null) invalidExpense = true; else totalExpense += amount; }
    else { incomeCount++; if (amount === null) invalidIncome = true; else totalIncome += amount; }
    if (entry.month) {
      const month = months.get(entry.month) || { key: entry.month, income: 0, expenses: 0 };
      if (amount !== null) month[entry.type === 'income' ? 'income' : 'expenses'] += amount;
      months.set(entry.month, month);
    }
  }
  const expense = invalidExpense ? null : totalExpense, income = invalidIncome ? null : totalIncome;
  return { totalExpense: expense, totalIncome: income, profit: expense === null || income === null ? null : income - expense,
    count: records.length, expenseCount, incomeCount,
    months: [...months.values()].sort((a, b) => a.key.localeCompare(b.key)).slice(-12) };
}

function selectEntries(entries, { scope = 'all', type, search = '', cursor = null, pageSize = 50 } = {}) {
  const sorted = entries.filter(entry => Object.hasOwn(entry.amounts, scope) && (!type || entry.type === type)
    && (!search || entry.search.some(field => field.includes(search.toLowerCase()))))
    .sort((a, b) => b.time - a.time || keyFor(a.type, a.id).localeCompare(keyFor(b.type, b.id)));
  const offset = cursor ? sorted.findIndex(entry => keyFor(entry.type, entry.id) === cursor) + 1 : 0;
  if (cursor && !offset) return { selected: [], nextCursor: null, resetRequired: true };
  const selected = sorted.slice(offset, offset + pageSize);
  return { selected, nextCursor: sorted.length > offset + pageSize ? keyFor(selected.at(-1).type, selected.at(-1).id) : null };
}

function createFinanceIndex(db, FieldValue) {
  const root = companyId => db.doc(`companies/${companyId}/webReadModels/finance`);
  const shardRef = (companyId, number) => root(companyId).collection('shards').doc(String(number));
  const sourceRef = (companyId, type, id) => db.doc(`companies/${companyId}/${type === 'expense' ? 'expenses' : 'revenues'}/${id}`);
  const pondFields = ['cycleId', 'pondCycleId'];
  const loadPonds = async (transaction, companyId) => {
    const snapshot = await transaction.get(db.collection(`companies/${companyId}/ponds`).select(...pondFields));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  };

  // One atomic bootstrap. The normal write path changes only one compact shard.
  async function ensure(companyId) {
    const existing = await root(companyId).get();
    if (existing.data()?.version === VERSION && existing.data()?.ready) return existing.data();
    return db.runTransaction(async transaction => {
      const header = await transaction.get(root(companyId));
      if (header.data()?.version === VERSION && header.data()?.ready) return header.data();
      const [expenses, income, ponds] = await Promise.all([
        transaction.get(db.collection(`companies/${companyId}/expenses`)),
        transaction.get(db.collection(`companies/${companyId}/revenues`)), loadPonds(transaction, companyId),
      ]);
      const entries = [
        ...expenses.docs.map(doc => indexEntry(doc.id, 'expense', doc.data(), ponds)),
        ...income.docs.map(doc => indexEntry(doc.id, 'income', doc.data(), ponds)),
      ].filter(Boolean);
      let count = 1, shards;
      do {
        shards = Array.from({ length: count }, () => []);
        entries.forEach(entry => shards[shardFor(keyFor(entry.type, entry.id), count)].push(entry));
        if (shards.every(entries => Buffer.byteLength(JSON.stringify(entries)) < 700_000)) break;
        count *= 2;
        if (count > 256) throw new Error('Finance index is too large to initialize safely.');
      } while (true);
      // Keep each normal read bounded even if a few unusually large labels exist.
      while (entries.length / count > 128 && count < 256) count *= 2;
      shards = Array.from({ length: count }, () => []);
      entries.forEach(entry => shards[shardFor(keyFor(entry.type, entry.id), count)].push(entry));
      shards.forEach((entries, index) => transaction.set(shardRef(companyId, index), { entries }));
      const value = { version: VERSION, ready: true, count, revision: (header.data()?.revision || 0) + 1 };
      transaction.set(root(companyId), value);
      return value;
    });
  }

  async function sync(companyId, type, id) {
    await db.runTransaction(async transaction => {
      const [header, source] = await Promise.all([transaction.get(root(companyId)), transaction.get(sourceRef(companyId, type, id))]);
      const metadata = header.data();
      if (!metadata?.ready || metadata.version !== VERSION) return;
      const key = keyFor(type, id), number = shardFor(key, metadata.count);
      const shard = await transaction.get(shardRef(companyId, number));
      const data = source.exists ? source.data() : null;
      const needsPonds = data && (data.pondId || data.pondAllocations?.some(row => !row.cycleId && !data.cycleId));
      const entry = indexEntry(id, type, data, needsPonds ? await loadPonds(transaction, companyId) : []);
      const entries = shard.data()?.entries || [];
      const old = entries.find(item => keyFor(item.type, item.id) === key);
      // Duplicate/out-of-order trigger deliveries read the current source, never stale event data.
      if (JSON.stringify(old || null) === JSON.stringify(entry)) return;
      const next = entries.filter(item => keyFor(item.type, item.id) !== key);
      if (entry) next.push(entry);
      if (Buffer.byteLength(JSON.stringify(next)) >= 700_000) transaction.update(root(companyId), { ready: false });
      else transaction.set(shardRef(companyId, number), { entries: next });
      transaction.update(root(companyId), { revision: FieldValue.increment(1) });
    });
  }

  async function read(companyId) {
    const header = await ensure(companyId);
    const shards = await db.getAll(...Array.from({ length: header.count }, (_, i) => shardRef(companyId, i)));
    return { revision: header.revision, entries: shards.flatMap(shard => shard.data()?.entries || []) };
  }
  return { ensure, sync, read, sourceRef, invalidate: companyId => root(companyId).set({ ready: false }, { merge: true }) };
}

module.exports = { VERSION, indexEntry, summarizeEntries, selectEntries, createFinanceIndex, keyFor, sortTime };
