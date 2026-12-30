import type { FinanceCycleRecord, FinancePondRecord, PondCostAllocation } from './financeCycleAllocation';
import { monetaryValue } from './financeIntegrity';
import { normalizeFarmDateKey } from './farmDate';

export type ExpenseAllocationMethod = 'equal_per_pond' | 'active_pond_area' | 'pl_quantity';
export interface ExpensePond extends FinancePondRecord {
  cycleName?: string | null;
  blockId?: string | null;
  blockName?: string | null;
  pondArea?: number | string | null;
  area?: number | string | null;
  initialPopulation?: number | string | null;
  initialStock?: number | string | null;
  cycleStatus?: string | null;
  cycleStartedAt?: string | null;
  docStart?: string | null;
}
export interface ExpenseAllocationLink {
  pondId: string;
  pondCycleId?: string;
  cycleId?: string;
  amount: number;
}
export interface AllocatedExpense {
  amount?: number | string | null;
  cycleId?: string | null;
  allocationMethod?: string | null;
  pondId?: string | null;
  pondCycleId?: string | null;
  pondAllocations?: ExpenseAllocationLink[];
}
export const requiresProductionAllocation = (record: { allocationMethod?: string | null }): boolean =>
  record.allocationMethod === 'active_pond_area' || record.allocationMethod === 'pl_quantity';
export interface ExpenseAllocationFields {
  allocationMethod?: ExpenseAllocationMethod | null;
  pondAllocations?: PondCostAllocation[];
  allocationBasisTotal?: number | null;
  allocationRate?: number | null;
  allocationCurrencyCode?: string | null;
  allocationDecimalPlaces?: number | null;
}
export const productionExpenseFields = (preview: ProductionAllocationPreview, method: 'active_pond_area' | 'pl_quantity', currencyCode: string, decimalPlaces: number): ExpenseAllocationFields & { cycleId: string; cycleName: string } => {
  const cycles = [...new Set(preview.allocations.map(row => row.cycleId).filter(Boolean))];
  return { allocationMethod: method, pondAllocations: preview.allocations, allocationBasisTotal: preview.totalBasis, allocationRate: preview.rate, allocationCurrencyCode: currencyCode, allocationDecimalPlaces: decimalPlaces,
    cycleId: cycles.length === 1 ? cycles[0]! : '', cycleName: cycles.length === 1 ? preview.allocations[0]?.cycleName || '' : '' };
};

const categoryAliases: Record<string, string> = {
  utilities: 'Utilities', utilitas: 'Utilities', '公用事业': 'Utilities', 'สาธารณูปโภค': 'Utilities', 'tiện ích': 'Utilities',
  salary: 'Salary', gaji: 'Salary', '工资': 'Salary', 'เงินเดือน': 'Salary', 'lương': 'Salary',
  consumption: 'Consumption', konsumsi: 'Consumption', '员工餐食': 'Consumption', 'อาหารพนักงาน': 'Consumption', 'suất ăn': 'Consumption',
  diesel: 'Diesel', solar: 'Diesel', 'solar / diesel': 'Diesel', '柴油': 'Diesel', 'ดีเซล': 'Diesel', 'dầu diesel': 'Diesel',
  petrol: 'Petrol', bensin: 'Petrol', 'bensin / petrol': 'Petrol', gasoline: 'Petrol', '汽油': 'Petrol', 'เบนซิน': 'Petrol', 'xăng': 'Petrol',
  'seed / pl': 'Seed / PL', 'bibit / pl': 'Seed / PL', '虾苗 / pl': 'Seed / PL', 'ลูกกุ้ง / pl': 'Seed / PL', 'giống / pl': 'Seed / PL',
};
export const normalizeProductionExpenseCategory = (category: string): string => categoryAliases[category.trim().toLowerCase()] || category;
export const productionAllocationMethod = (category: string): 'active_pond_area' | 'pl_quantity' | null => {
  const normalized = normalizeProductionExpenseCategory(category);
  if (normalized === 'Seed / PL') return 'pl_quantity';
  return ['Utilities', 'Salary', 'Consumption', 'Diesel', 'Petrol', 'Labor', 'Tenaga Kerja', '人工', 'แรงงาน', 'Lao động'].includes(normalized) ? 'active_pond_area' : null;
};
export const pondAreaValue = (pond: ExpensePond): number | null => monetaryValue(pond.pondArea ?? pond.area);
export const pondPlQuantity = (pond: ExpensePond): number | null => monetaryValue(pond.initialPopulation ?? pond.initialStock);
const numericCollator = new Intl.Collator(undefined, { numeric: true });
const idCollator = new Intl.Collator();
const sortPonds = (ponds: ExpensePond[]): ExpensePond[] => [...ponds].sort((a, b) =>
  numericCollator.compare(String(a.blockName || ''), String(b.blockName || '')) ||
  numericCollator.compare(a.pondName, b.pondName) ||
  idCollator.compare(a.id, b.id));
export const getActiveExpensePonds = (ponds: ExpensePond[], cycles: FinanceCycleRecord[], date: string, timeZone?: string): ExpensePond[] => {
  const openIds = new Set(cycles.filter(cycle => ['stocking', 'active'].includes(cycle.status || '')).map(cycle => cycle.id));
  const key = normalizeFarmDateKey(date, timeZone);
  return sortPonds(ponds.filter(pond => {
    const start = normalizeFarmDateKey(pond.cycleStartedAt || pond.docStart, timeZone);
    return pond.cycleStatus !== 'ended' && Boolean(pond.cycleId && openIds.has(pond.cycleId)) && Boolean(key && (!start || start <= key));
  }));
};
export const getPlExpensePonds = (ponds: ExpensePond[], cycles: FinanceCycleRecord[], date: string, timeZone?: string): ExpensePond[] => {
  const ids = new Set(cycles.map(cycle => cycle.id));
  const key = normalizeFarmDateKey(date, timeZone);
  return sortPonds(ponds.filter(pond => {
    const start = normalizeFarmDateKey(pond.cycleStartedAt || pond.docStart, timeZone);
    return Boolean(key && pond.cycleId && ids.has(pond.cycleId) && (!start || start <= key));
  }));
};

export type AllocationError = 'invalidAmount' | 'noPonds' | 'missingArea' | 'missingQuantity' | 'missingCycle';
export interface ProductionAllocationPreview {
  allocations: PondCostAllocation[];
  totalBasis: number;
  rate: number;
  blockCount: number;
  error: AllocationError | null;
}
/** Largest remainders distribute the currency's minor units without losing invoice value. */
export function buildProductionAllocation(amount: number, method: 'active_pond_area' | 'pl_quantity', targets: ExpensePond[], plQuantities: Record<string, string | number> = {}, decimalPlaces = 2): ProductionAllocationPreview {
  const fail = (error: AllocationError): ProductionAllocationPreview => ({ allocations: [], totalBasis: 0, rate: 0, blockCount: 0, error });
  const scale = 10 ** decimalPlaces;
  const units = Math.round(amount * scale);
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isSafeInteger(units) || units <= 0 || ![0, 2].includes(decimalPlaces)) return fail('invalidAmount');
  if (!targets.length) return fail('noPonds');
  const ponds = sortPonds(targets);
  if (new Set(ponds.map(pond => pond.id)).size !== ponds.length || ponds.some(pond => !pond.cycleId)) return fail('missingCycle');
  const weights = ponds.map(pond => method === 'active_pond_area' ? pondAreaValue(pond) : monetaryValue(plQuantities[pond.id] ?? pondPlQuantity(pond)));
  if (weights.some(weight => weight === null || weight <= 0 || (method === 'pl_quantity' && !Number.isSafeInteger(weight)))) return fail(method === 'active_pond_area' ? 'missingArea' : 'missingQuantity');
  const totalBasis = weights.reduce<number>((sum, weight) => sum + weight!, 0);
  if (!Number.isFinite(totalBasis) || totalBasis <= 0) return fail(method === 'active_pond_area' ? 'missingArea' : 'missingQuantity');
  const portions = weights.map(weight => units * (weight! / totalBasis));
  const shares = portions.map(Math.floor);
  const remainder = units - shares.reduce((sum, value) => sum + value, 0);
  if (remainder < 0 || remainder > ponds.length) return fail('invalidAmount');
  const order = portions.map((portion, index) => ({ index, remainder: portion - shares[index] })).sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (let index = 0; index < remainder; index++) shares[order[index].index]++;
  const allocations = ponds.map((pond, index): PondCostAllocation => ({
    pondId: pond.id, pondName: pond.pondName, pondCycleId: pond.pondCycleId || pond.id,
    cycleId: pond.cycleId!, ...(pond.cycleName ? { cycleName: pond.cycleName } : {}),
    ...(pond.blockId ? { blockId: pond.blockId } : {}), ...(pond.blockName ? { blockName: pond.blockName } : {}),
    amount: shares[index] / scale, share: weights[index]! / totalBasis,
    ...(method === 'active_pond_area' ? { pondArea: weights[index]! } : { plQuantity: weights[index]! }),
  }));
  return { allocations, totalBasis, rate: (units / scale) / totalBasis, blockCount: new Set(ponds.map(pond => pond.blockId || pond.blockName || '__unassigned__')).size, error: null };
}

export function hasValidExpenseAllocations(record: AllocatedExpense): boolean {
  const amount = monetaryValue(record.amount);
  const rows = record.pondAllocations;
  if (amount === null || !rows?.length) return false;
  let total = 0;
  const seen = rows.length > 1 ? new Set<string>() : null;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!row.pondId) return false;
    const rowAmount = monetaryValue(row.amount);
    if (rowAmount === null || rowAmount < 0) return false;
    if (seen) {
      const key = row.pondCycleId || row.pondId;
      if (seen.has(key)) return false;
      seen.add(key);
    }
    total += rowAmount;
  }
  return Math.round(total * 100) === Math.round(amount * 100);
}
interface PondCycleLookup {
  byId: Map<string, string | null | undefined>;
  byPondCycleKey: Map<string, string | null | undefined>;
}
const createLazyPondCycleLookup = (ponds: FinancePondRecord[]): () => PondCycleLookup => {
  let cached: PondCycleLookup | null = null;
  return () => {
    if (cached) return cached;
    const byId = new Map<string, string | null | undefined>();
    const byPondCycleKey = new Map<string, string | null | undefined>();
    for (let i = 0; i < ponds.length; i++) {
      const pond = ponds[i];
      const pondCycle = pond.cycleId;
      if (!byId.has(pond.id)) byId.set(pond.id, pondCycle);
      const runKey = pond.pondCycleId || pond.id;
      if (!byPondCycleKey.has(runKey)) byPondCycleKey.set(runKey, pondCycle);
    }
    cached = { byId, byPondCycleKey };
    return cached;
  };
};
const resolveAllocationCycleId = (
  row: ExpenseAllocationLink,
  record: AllocatedExpense,
  getPondLookup: () => PondCycleLookup,
): string | null | undefined => {
  if (row.cycleId) return row.cycleId;
  if (record.cycleId) return record.cycleId;
  const lookup = getPondLookup();
  return row.pondCycleId ? lookup.byPondCycleKey.get(row.pondCycleId) : lookup.byId.get(row.pondId);
};
const pondCycleLookupCache = new WeakMap<readonly FinancePondRecord[], PondCycleLookup>();

const getCachedPondCycleLookup = (ponds: readonly FinancePondRecord[]): PondCycleLookup => {
  const existing = pondCycleLookupCache.get(ponds);
  if (existing) return existing;
  const byId = new Map<string, string | null | undefined>();
  const byPondCycleKey = new Map<string, string | null | undefined>();
  for (let i = 0; i < ponds.length; i++) {
    const pond = ponds[i];
    const pondCycle = pond.cycleId;
    if (!byId.has(pond.id)) byId.set(pond.id, pondCycle);
    const runKey = pond.pondCycleId || pond.id;
    if (!byPondCycleKey.has(runKey)) byPondCycleKey.set(runKey, pondCycle);
  }
  const lookup = { byId, byPondCycleKey };
  pondCycleLookupCache.set(ponds, lookup);
  return lookup;
};

export const allocationCycleId = (row: ExpenseAllocationLink, record: AllocatedExpense, ponds: FinancePondRecord[] = []): string | null | undefined => {
  if (row.cycleId) return row.cycleId;
  if (record.cycleId) return record.cycleId;
  if (!ponds.length) return undefined;
  const lookup = getCachedPondCycleLookup(ponds);
  return row.pondCycleId ? lookup.byPondCycleKey.get(row.pondCycleId) : lookup.byId.get(row.pondId);
};
export const expenseMatchesCycle = (record: AllocatedExpense, cycleId: string, ponds: FinancePondRecord[] = []): boolean => {
  if (cycleId === 'all') return true;
  if (record.pondAllocations?.length) {
    for (let i = 0; i < record.pondAllocations.length; i++) {
      if (allocationCycleId(record.pondAllocations[i], record, ponds) === cycleId) return true;
    }
    return false;
  }
  if (record.cycleId) return record.cycleId === cycleId;
  if (!record.pondId || !ponds.length) return false;
  return getCachedPondCycleLookup(ponds).byId.get(record.pondId) === cycleId;
};
export function expenseAmountForCycle(record: AllocatedExpense, cycleId: string, ponds: FinancePondRecord[] = []): number | null {
  const amount = monetaryValue(record.amount);
  if (amount === null) return null;
  if (cycleId === 'all') return amount;
  const allocations = record.pondAllocations;
  if (!allocations?.length) {
    return expenseMatchesCycle(record, cycleId, ponds) ? amount : 0;
  }
  let matched = false;
  let total = 0;
  for (let i = 0; i < allocations.length; i++) {
    const row = allocations[i];
    if (allocationCycleId(row, record, ponds) === cycleId) {
      matched = true;
      total += Number(row.amount);
    }
  }
  if (!matched) return 0;
  if (!hasValidExpenseAllocations(record)) return record.cycleId === cycleId ? amount : null;
  return Math.round(total * 100) / 100;
}
/** A view only: never persist its scoped amount back to the invoice or use it for payments. */
export function scopeExpenseRecords<T extends AllocatedExpense>(records: T[], cycleId: string, ponds: FinancePondRecord[] = []): (T & { billAmount?: number })[] {
  if (cycleId === 'all') return records;
  if (!records.length) return [];
  let pondById: Map<string, FinancePondRecord> | null = null;
  let pondByCycleId: Map<string, FinancePondRecord> | null = null;
  const ensurePondMaps = () => {
    if (pondById) return;
    pondById = new Map<string, FinancePondRecord>();
    pondByCycleId = new Map<string, FinancePondRecord>();
    for (let i = 0; i < ponds.length; i++) {
      const pond = ponds[i];
      if (!pondById.has(pond.id)) pondById.set(pond.id, pond);
      const pondCycleKey = pond.pondCycleId || pond.id;
      if (!pondByCycleId.has(pondCycleKey)) pondByCycleId.set(pondCycleKey, pond);
    }
  };
  const resolveRowCycle = (row: ExpenseAllocationLink, record: AllocatedExpense): string | null | undefined => {
    if (row.cycleId) return row.cycleId;
    if (record.cycleId) return record.cycleId;
    if (!ponds.length) return undefined;
    ensurePondMaps();
    return row.pondCycleId ? pondByCycleId!.get(row.pondCycleId)?.cycleId : pondById!.get(row.pondId)?.cycleId;
  };
  const scoped: (T & { billAmount?: number })[] = [];
  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    const rows = record.pondAllocations;
    const amount = monetaryValue(record.amount);
    if (!rows?.length) {
      let recordCycleId = record.cycleId;
      if (!recordCycleId && record.pondId != null && ponds.length) {
        ensurePondMaps();
        recordCycleId = pondById!.get(record.pondId)?.cycleId;
      }
      if (recordCycleId !== cycleId) continue;
      scoped.push({ ...record, amount: amount ?? Number.NaN, billAmount: amount ?? Number.NaN });
      continue;
    }
    let matched = false;
    let matchedSum = 0;
    let totalSum = 0;
    let valid = amount !== null;
    const seen = valid ? new Set<string>() : null;
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      if (resolveRowCycle(row, record) === cycleId) {
        matched = true;
        if (valid) matchedSum += Number(row.amount);
      }
      if (valid) {
        const rowAmount = monetaryValue(row.amount);
        const rowKey = row.pondCycleId || row.pondId;
        if (!row.pondId || rowAmount === null || Number(row.amount) < 0 || seen!.has(rowKey)) {
          valid = false;
        } else {
          seen!.add(rowKey);
          totalSum += Number(row.amount);
        }
      }
    }
    if (!matched) continue;
    if (valid && Math.round(totalSum * 100) !== Math.round(amount! * 100)) valid = false;
    const scopedAmount = amount === null
      ? Number.NaN
      : valid
        ? Math.round(matchedSum * 100) / 100
        : record.cycleId === cycleId ? amount : Number.NaN;
    scoped.push({ ...record, amount: scopedAmount, billAmount: amount ?? Number.NaN });
  }
  return scoped;
}
export const savedAllocationPonds = (record: ExpenseAllocationFields): ExpensePond[] | null => {
  if (!['active_pond_area', 'pl_quantity'].includes(record.allocationMethod || '') || !record.pondAllocations?.length) return null;
  return record.pondAllocations.map(row => ({ id: row.pondId, pondName: row.pondName, pondCycleId: row.pondCycleId, cycleId: row.cycleId, cycleName: row.cycleName, blockId: row.blockId, blockName: row.blockName, pondArea: row.pondArea, initialPopulation: row.plQuantity }));
};

/** Return only recorded amounts assigned to this pond run. Shared unallocated bills are excluded. */
export function scopeExpenseRecordsForPond<T extends AllocatedExpense>(records: T[], cycleId: string, pond: FinancePondRecord, ponds: FinancePondRecord[] = []): (T & { billAmount?: number })[] {
  if (!records.length) return [];
  const pondRunKey = pond.pondCycleId || pond.id;
  const getPondLookup = createLazyPondCycleLookup(ponds);
  const result: (T & { billAmount?: number })[] = [];
  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    const rows = record.pondAllocations;
    if (rows && rows.length) {
      let sum = 0;
      let matched = false;
      for (let j = 0; j < rows.length; j++) {
        const row = rows[j];
        const pondMatches = row.pondCycleId ? row.pondCycleId === pondRunKey : row.pondId === pond.id;
        if (!pondMatches) continue;
        if (resolveAllocationCycleId(row, record, getPondLookup) !== cycleId) continue;
        matched = true;
        sum += Number(row.amount);
      }
      if (!matched) continue;
      const amount = hasValidExpenseAllocations(record) ? Math.round(sum * 100) / 100 : Number.NaN;
      result.push({ ...record, amount, billAmount: monetaryValue(record.amount) ?? Number.NaN });
      continue;
    }
    const matches = record.pondCycleId ? record.pondCycleId === pondRunKey : record.pondId === pond.id;
    if (!matches) continue;
    if (cycleId !== 'all') {
      const recordCycle = record.cycleId || getPondLookup().byId.get(record.pondId as string);
      if (recordCycle !== cycleId) continue;
    }
    result.push({ ...record, amount: monetaryValue(record.amount) ?? Number.NaN });
  }
  return result;
}

/** Combine each bill's recorded shares once across the selected pond runs. */
export function scopeExpenseRecordsForPonds<T extends AllocatedExpense>(records: T[], cycleId: string, selectedPonds: FinancePondRecord[], ponds: FinancePondRecord[] = []): (T & { billAmount?: number })[] {
  if (!records.length || !selectedPonds.length) return [];
  const uniqueById = new Map<string, FinancePondRecord>();
  for (let i = 0; i < selectedPonds.length; i++) {
    const pond = selectedPonds[i];
    uniqueById.set(pond.id, pond);
  }
  const pondCount = uniqueById.size;
  const selectedIndexById = new Map<string, number>();
  const selectedIndicesByRunKey = new Map<string, number | number[]>();
  let pondIdx = 0;
  for (const pond of uniqueById.values()) {
    selectedIndexById.set(pond.id, pondIdx);
    const runKey = pond.pondCycleId || pond.id;
    const existing = selectedIndicesByRunKey.get(runKey);
    if (existing === undefined) {
      selectedIndicesByRunKey.set(runKey, pondIdx);
    } else if (typeof existing === 'number') {
      selectedIndicesByRunKey.set(runKey, [existing, pondIdx]);
    } else {
      existing.push(pondIdx);
    }
    pondIdx++;
  }

  const getPondLookup = createLazyPondCycleLookup(ponds);
  const pondSums = new Float64Array(pondCount);
  const pondMatchedStamp = new Int32Array(pondCount);
  const matchedIndices: number[] = [];
  let stamp = 0;
  const result: (T & { billAmount?: number })[] = [];

  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    const rows = record.pondAllocations;
    if (rows && rows.length) {
      if (stamp === 0x7fffffff) {
        pondMatchedStamp.fill(0);
        stamp = 0;
      }
      stamp++;
      matchedIndices.length = 0;
      let prevIdx = -1;
      let inOrder = true;
      let matched = false;
      for (let j = 0; j < rows.length; j++) {
        const row = rows[j];
        const match = row.pondCycleId
          ? selectedIndicesByRunKey.get(row.pondCycleId)
          : selectedIndexById.get(row.pondId);
        if (match === undefined) continue;
        if (resolveAllocationCycleId(row, record, getPondLookup) !== cycleId) continue;
        const rowAmount = Number(row.amount);
        matched = true;
        if (typeof match === 'number') {
          if (pondMatchedStamp[match] !== stamp) {
            pondMatchedStamp[match] = stamp;
            pondSums[match] = 0 + rowAmount;
            if (match < prevIdx) inOrder = false;
            prevIdx = match;
            matchedIndices.push(match);
          } else {
            pondSums[match] += rowAmount;
          }
        } else {
          for (let m = 0; m < match.length; m++) {
            const idx = match[m];
            if (pondMatchedStamp[idx] !== stamp) {
              pondMatchedStamp[idx] = stamp;
              pondSums[idx] = 0 + rowAmount;
              if (idx < prevIdx) inOrder = false;
              prevIdx = idx;
              matchedIndices.push(idx);
            } else {
              pondSums[idx] += rowAmount;
            }
          }
        }
      }
      if (!matched) continue;
      const billAmount = monetaryValue(record.amount) ?? Number.NaN;
      if (!hasValidExpenseAllocations(record)) {
        result.push({ ...record, amount: Number.NaN, billAmount });
        continue;
      }
      if (!inOrder && matchedIndices.length > 1) {
        matchedIndices.sort((a, b) => a - b);
      }
      let amount = 0;
      for (let k = 0; k < matchedIndices.length; k++) {
        amount += Math.round(pondSums[matchedIndices[k]] * 100) / 100;
      }
      result.push({ ...record, amount, billAmount });
      continue;
    }

    const match = record.pondCycleId
      ? selectedIndicesByRunKey.get(record.pondCycleId)
      : selectedIndexById.get(record.pondId as string);
    if (match === undefined) continue;
    if (cycleId !== 'all') {
      const recordCycle = record.cycleId || getPondLookup().byId.get(record.pondId as string);
      if (recordCycle !== cycleId) continue;
    }
    const baseAmount = monetaryValue(record.amount) ?? Number.NaN;
    const matchCount = typeof match === 'number' ? 1 : match.length;
    let amount = 0;
    for (let m = 0; m < matchCount; m++) amount += baseAmount;
    result.push({ ...record, amount, billAmount: baseAmount });
  }
  return result;
}
