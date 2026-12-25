'use strict';

const {
  resolveCompanyTimeZone,
  getCalendarDayKey,
  deliverCompanyDailyNotifications,
  isAlreadyExistsError,
} = require('./orsonDailyDelivery');

const VERSION = 1;
const QUARTER_MS = 15 * 60000;
const MAX_SLOT_SEARCH_MS = 27 * 3600000;
const MAX_FORMATTER_CACHE_SIZE = 512;
const MAX_SLOT_CACHE_SIZE = 2048;
const SEED_PAGE_SIZE = 250;
const SEED_BATCH_LIMIT = 450;
const GET_ALL_CHUNK_SIZE = 250;
const DEFAULT_DAILY_CONCURRENCY = 25;

const slotFormatterCache = new Map();
const nextSlotCache = new Map();

function setBoundedEntry(cache, key, value, maxSize) {
  if (cache.size >= maxSize) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, value);
}

function getSlotFormatter(zone) {
  let formatter = slotFormatterCache.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: zone,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    setBoundedEntry(slotFormatterCache, zone, formatter, MAX_FORMATTER_CACHE_SIZE);
  }
  return formatter;
}

/** Search UTC instants, rather than adding 12h, so DST and quarter-hour zones stay correct. */
function nextDeliverySlot(timeZone, after = new Date()) {
  const { timeZone: zone } = resolveCompanyTimeZone(timeZone);
  const afterMs = after instanceof Date ? after.getTime() : Number(after);
  if (!Number.isFinite(afterMs)) {
    throw new Error(`No daily delivery slot found for ${zone}`);
  }
  const bucket = Math.floor(afterMs / QUARTER_MS);
  const cacheKey = `${zone}|${bucket}`;
  const cached = nextSlotCache.get(cacheKey);
  if (cached) {
    return { ...cached };
  }

  const formatter = getSlotFormatter(zone);
  const endMs = afterMs + MAX_SLOT_SEARCH_MS;
  for (let at = bucket * QUARTER_MS + QUARTER_MS; at <= endMs; at += QUARTER_MS) {
    const parts = formatter.formatToParts(new Date(at));
    let hour = -1;
    let minute = '';
    for (const part of parts) {
      if (part.type === 'hour') hour = Number(part.value);
      else if (part.type === 'minute') minute = part.value;
    }
    if (minute === '00' && (hour === 6 || hour === 18)) {
      const slot = { nextCheckAt: at, slotHour: hour, timeZone: zone };
      setBoundedEntry(nextSlotCache, cacheKey, slot, MAX_SLOT_CACHE_SIZE);
      return { ...slot };
    }
  }
  throw new Error(`No daily delivery slot found for ${zone}`);
}

async function getDocsBatched(db, refs) {
  if (!refs.length) return [];
  if (typeof db.getAll === 'function') {
    const snapshots = [];
    for (let i = 0; i < refs.length; i += GET_ALL_CHUNK_SIZE) {
      const chunk = refs.slice(i, i + GET_ALL_CHUNK_SIZE);
      const chunkSnapshots = await db.getAll(...chunk);
      snapshots.push(...chunkSnapshots);
    }
    return snapshots;
  }
  return Promise.all(refs.map((ref) => ref.get()));
}

async function ensureFarmSchedule(db, companyId, company, now = new Date(), replace = false) {
  const ref = db.doc(`orsonDailySchedules/${companyId}`);
  await db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    if (snapshot.exists && !replace && snapshot.data().version === VERSION) return;
    transaction.set(ref, { companyId, version: VERSION, ...nextDeliverySlot(company.timeZone || company.timezone, now) });
  });
}

async function createScheduleIfAbsent(db, entry, now) {
  if (typeof entry.ref.create === 'function') {
    try {
      await entry.ref.create(entry.payload);
      return;
    } catch (error) {
      if (isAlreadyExistsError(error)) return;
      throw error;
    }
  }
  await ensureFarmSchedule(db, entry.companyId, entry.companyData, now);
}

async function runWithConcurrency(items, concurrency, worker) {
  if (!items.length) return;
  let cursor = 0;
  const workerCount = Math.min(Math.max(1, Math.floor(concurrency) || 1), items.length);
  const runners = Array.from({ length: workerCount }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      await worker(items[index], index);
    }
  });
  await Promise.all(runners);
}

async function seedSchedules(db, now) {
  const marker = db.doc('system/orsonDailySchedule');
  if ((await marker.get()).data()?.version === VERSION) return;
  let cursor;
  do {
    let query = db.collection('companies').orderBy('__name__');
    if (typeof query.select === 'function') query = query.select('timeZone', 'timezone');
    query = query.limit(SEED_PAGE_SIZE);
    if (cursor) query = query.startAfter(cursor);
    const page = await query.get();
    const docs = page.docs || [];
    if (docs.length > 0) {
      const schedRefs = docs.map((company) => db.doc(`orsonDailySchedules/${company.id}`));
      const existingSnaps = await getDocsBatched(db, schedRefs);
      const missingEntries = [];
      const outdatedEntries = [];

      for (let i = 0; i < docs.length; i++) {
        const snap = existingSnaps[i];
        if (snap?.exists && snap.data()?.version === VERSION) continue;
        const company = docs[i];
        const data = company.data() || {};
        const entry = {
          companyId: company.id,
          companyData: data,
          ref: schedRefs[i],
          payload: {
            companyId: company.id,
            version: VERSION,
            ...nextDeliverySlot(data.timeZone || data.timezone, now),
          },
        };
        if (snap?.exists) outdatedEntries.push(entry);
        else missingEntries.push(entry);
      }

      if (missingEntries.length > 0) {
        if (typeof db.batch === 'function') {
          for (let i = 0; i < missingEntries.length; i += SEED_BATCH_LIMIT) {
            const chunk = missingEntries.slice(i, i + SEED_BATCH_LIMIT);
            const batch = db.batch();
            const useAtomicBatchCreate = typeof batch.create === 'function';
            for (const entry of chunk) {
              if (useAtomicBatchCreate) batch.create(entry.ref, entry.payload);
              else batch.set(entry.ref, entry.payload);
            }
            try {
              await batch.commit();
            } catch (error) {
              if (!useAtomicBatchCreate || !isAlreadyExistsError(error)) throw error;
              // Rare concurrent race: a schedule doc was created between getAll and batch.commit().
              // Fall back to per-doc atomic create-if-absent for this chunk so existing docs are never overwritten.
              await runWithConcurrency(chunk, DEFAULT_DAILY_CONCURRENCY, (entry) =>
                createScheduleIfAbsent(db, entry, now));
            }
          }
        } else {
          await runWithConcurrency(missingEntries, DEFAULT_DAILY_CONCURRENCY, (entry) =>
            createScheduleIfAbsent(db, entry, now));
        }
      }

      if (outdatedEntries.length > 0) {
        await runWithConcurrency(outdatedEntries, DEFAULT_DAILY_CONCURRENCY, (entry) =>
          ensureFarmSchedule(db, entry.companyId, entry.companyData, now));
      }
    }
    const pageSize = typeof page.size === 'number' ? page.size : docs.length;
    cursor = pageSize === SEED_PAGE_SIZE ? docs.at(-1) : null;
  } while (cursor);
  await marker.set({ version: VERSION });
}

async function runScheduledDailySupervisor({
  db,
  now = new Date(),
  readers = {},
  batchSize = 100,
  concurrency = DEFAULT_DAILY_CONCURRENCY,
}) {
  await seedSchedules(db, now);
  const runCache = new Map();
  let processedCount = 0, completedCount = 0, failedCount = 0, skippedCount = 0;
  // Updating nextCheckAt removes processed records from the query. No 25-farm truncation.
  while (true) {
    const due = await db.collection('orsonDailySchedules').where('nextCheckAt', '<=', now.getTime())
      .orderBy('nextCheckAt').limit(batchSize).get();
    const dueDocs = due.docs || [];
    if (due.empty || dueDocs.length === 0) break;

    const companyRefs = dueDocs.map((slot) => db.doc(`companies/${slot.id}`));
    const companySnaps = await getDocsBatched(db, companyRefs);

    await runWithConcurrency(dueDocs, concurrency, async (slot, index) => {
      const schedule = slot.data();
      const company = companySnaps[index];
      if (!company?.exists) { await slot.ref.delete(); return; }
      const zone = resolveCompanyTimeZone(company.data()).timeZone;
      if (zone !== schedule.timeZone) { await ensureFarmSchedule(db, slot.id, company.data(), now, true); return; }
      const day = getCalendarDayKey(zone, now);
      let completedDay = schedule.completedDay || null;
      // The evening slot is only a retry; don't re-read farm data after morning success.
      if (completedDay === day) skippedCount++;
      else {
        try {
          const result = await deliverCompanyDailyNotifications({
            db,
            companyDoc: company,
            now,
            readers,
            runCache,
          });
          if (result.status === 'completed' || result.reason === 'already_completed') { completedDay = day; completedCount++; }
          else if (result.status === 'failed') failedCount++;
          else skippedCount++;
        } catch (error) {
          failedCount++;
          console.error('orson_daily_delivery_failed', { companyId: slot.id, message: error.message });
        }
      }
      // CAS keeps a concurrent timezone edit from restoring an old schedule.
      await db.runTransaction(async transaction => {
        const current = await transaction.get(slot.ref);
        if (current.data()?.nextCheckAt !== schedule.nextCheckAt || current.data()?.timeZone !== schedule.timeZone) return;
        transaction.update(slot.ref, { ...nextDeliverySlot(zone, now), completedDay });
      });
      processedCount++;
    });
    const pageSize = typeof due.size === 'number' ? due.size : dueDocs.length;
    if (pageSize < batchSize) break;
  }
  return { processedCount, completedCount, failedCount, skippedCount };
}

module.exports = {
  DEFAULT_DAILY_CONCURRENCY,
  nextDeliverySlot,
  ensureFarmSchedule,
  seedSchedules,
  runScheduledDailySupervisor,
};
