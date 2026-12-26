'use strict';
const { Buffer } = require('node:buffer');
const { hasUserPermission } = require('./permissions');
const { createDecisionReadSession } = require('./orsonDecisionReadSession');
const { isDecisionMetadata } = require('./orsonDomain/orsonDecisionContract');

const { selectDailyFeedEntries } = require('./orsonDomain/orsonEvidence');
const { normalizeFarmDateKey } = require('./orsonDomain/farmDate');
const {
  calculatePondMetricsWithHarvest,
} = require('./orsonDomain/pondCalculations');
const { evaluateReplenishmentScenario } = require('./orsonInventoryPolicy');
const {
  evaluateHarvestDecisionForPond,
  isPondActiveOnDate,
} = require('./orsonDomain/harvestProfitability');
const { allocateExpenseAcrossCyclePonds } = require('./orsonDomain/financeCycleAllocation');
const { hasValidExpenseAllocations, requiresProductionAllocation } = require('./orsonDomain/financeExpenseAllocation');
const { isCycleOperatingExpense } = require('./orsonDomain/reportingIntegrity');
const { isInventoryTransfer, isRecordedInventoryReturn, monetaryValue } = require('./orsonDomain/financeIntegrity');

/**
 * Canonically identifies inventory stock-in purchases to avoid double-counting.
 */
const isInventoryPurchaseExpense = (expense) =>
  Boolean(
    expense?.reference?.startsWith('INVENTORY-') ||
    expense?.linkedInventory?.trim() ||
    String(expense?.category || '').toLowerCase().includes('feed purchase')
  );

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_PERIOD_PAGE_SIZE = 100;
const MAX_PERIOD_PAGES = 10;
const MAX_PERIOD_USAGE_ROWS_PER_ITEM = 1000;

const validId = (value) =>
  typeof value === 'string' &&
  value.length > 0 &&
  value.length <= 160 &&
  !value.includes('/') &&
  !['.', '..'].includes(value);

const validDateKey = (value) => {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

const finite = (value) => {
  if (value === null || value === undefined || (typeof value === 'string' && !value.trim())) return null;
  const parsed = typeof value === 'number' ? value : Number(String(value ?? '').replace(/,/g, ''));
  return Number.isFinite(parsed) ? parsed : null;
};

const round = (value, decimals = 2) => {
  const number = finite(value);
  if (number === null) return null;
  const factor = 10 ** decimals;
  return Math.round((number + Number.EPSILON) * factor) / factor;
};

const shiftDate = (value, days) =>
  new Date(Date.parse(`${value}T00:00:00.000Z`) + days * DAY_MS).toISOString().slice(0, 10);

const splitAmountAcrossPondIds = (amount, pondIds) => {
  const uniqueIds = Array.from(new Set((pondIds || []).filter((id) => typeof id === 'string' && id))).sort();
  if (uniqueIds.length === 0 || !Number.isFinite(amount) || amount < 0) return [];
  const totalMinorUnits = Math.round(amount * 100);
  const baseMinorUnits = Math.floor(totalMinorUnits / uniqueIds.length);
  const remainder = totalMinorUnits - baseMinorUnits * uniqueIds.length;
  return uniqueIds.map((pondId, index) => ({
    pondId,
    amount: (baseMinorUnits + (index < remainder ? 1 : 0)) / 100,
  }));
};

const readBoundedCollection = async (ref, pageSize = MAX_PERIOD_PAGE_SIZE, maxPages = MAX_PERIOD_PAGES) => {
  const docsById = new Map();
  let cursor = null;
  let pagesRead = 0;
  let truncated = false;
  let failed = false;

  try {
    while (pagesRead < maxPages) {
      pagesRead += 1;
      let query = typeof ref.orderBy === 'function' ? ref.orderBy('__name__') : ref;
      if (cursor) {
        if (typeof query.startAfter !== 'function') {
          truncated = true;
          break;
        }
        query = query.startAfter(cursor);
      }
      if (typeof query.limit !== 'function') {
        truncated = true;
        break;
      }

      const snap = await query.limit(pageSize).get();
      const docs = Array.isArray(snap?.docs) ? snap.docs : [];
      for (const doc of docs) {
        if (doc?.id && !docsById.has(doc.id)) docsById.set(doc.id, doc);
      }
      if (docs.length < pageSize) break;
      cursor = docs[docs.length - 1];
      if (pagesRead === maxPages) truncated = true;
    }
  } catch (_) {
    failed = true;
    truncated = true;
  }

  return {
    docs: Array.from(docsById.values()).sort((a, b) => String(a.id).localeCompare(String(b.id))),
    pagesRead,
    recordsRead: docsById.size,
    truncated,
    failed,
  };
};

const usageMatchesPondsInPeriod = (usage, ponds, startDate, endDate, timeZone) => {
  if (usage?.voided === true || usage?.isVoid === true || isInventoryTransfer(usage)) return false;
  const date = normalizeFarmDateKey(usage?.date, timeZone);
  if (!date || date < startDate || date > endDate) return false;

  if (usage?.pondId) {
    return ponds.some((pond) => {
      if (pond.id !== usage.pondId) return false;
      if (usage.pondCycleId && usage.pondCycleId !== pond.pondCycleId) return false;
      return !usage.cycleId || [pond.cycleId, pond.pondCycleId].includes(usage.cycleId);
    });
  }
  if (usage?.pondCycleId) return ponds.some((pond) => pond.pondCycleId === usage.pondCycleId);
  if (usage?.cycleId) return ponds.some((pond) => [pond.cycleId, pond.pondCycleId].includes(usage.cycleId));
  return ponds.some((pond) => isPondActiveOnDate(pond, date, timeZone));
};

const createPeriodDateNormalizer = (timeZone) => {
  const stringCache = new Map();
  return (value) => {
    if (typeof value === 'string') {
      if (stringCache.has(value)) return stringCache.get(value);
      const normalized = normalizeFarmDateKey(value, timeZone);
      if (stringCache.size < 4096) stringCache.set(value, normalized);
      return normalized;
    }
    return normalizeFarmDateKey(value, timeZone);
  };
};

const buildPondActivityEntry = (pond, normalizeDate) => {
  const start = normalizeDate(pond.cycleStartedAt || pond.docStart);
  const end = normalizeDate(pond.cycleEndedAt);
  return {
    pond,
    start,
    end,
    endedWithoutEndDate: !end && pond.cycleStatus === 'ended',
  };
};

const isPondActivityEntryActiveOnDate = (entry, date) => {
  if (!date) return false;
  if (entry.start && date < entry.start) return false;
  if (entry.end && date > entry.end) return false;
  if (entry.endedWithoutEndDate) return false;
  return true;
};

const createPondUsageMatcher = (ponds, normalizeDate) => {
  const empty = [];
  const byId = new Map();
  const byPondCycleId = new Map();
  const byCycleId = new Map();
  const activityEntries = [];
  const activeByDate = new Map();

  const pushToMap = (map, key, pond) => {
    if (!key) return;
    let list = map.get(key);
    if (!list) {
      list = [];
      map.set(key, list);
    }
    list.push(pond);
  };

  for (const pond of ponds) {
    byId.set(pond.id, pond);
    pushToMap(byPondCycleId, pond.pondCycleId, pond);
    if (pond.cycleId) pushToMap(byCycleId, pond.cycleId, pond);
    if (pond.pondCycleId && pond.pondCycleId !== pond.cycleId) {
      pushToMap(byCycleId, pond.pondCycleId, pond);
    }
    activityEntries.push(buildPondActivityEntry(pond, normalizeDate));
  }

  return (usage, date) => {
    if (usage?.pondId) {
      const pond = byId.get(usage.pondId);
      if (!pond) return empty;
      if (usage.pondCycleId && usage.pondCycleId !== pond.pondCycleId) return empty;
      if (usage.cycleId && pond.cycleId !== usage.cycleId && pond.pondCycleId !== usage.cycleId) return empty;
      return [pond];
    }
    if (usage?.pondCycleId) {
      return byPondCycleId.get(usage.pondCycleId) || empty;
    }
    if (usage?.cycleId) {
      return byCycleId.get(usage.cycleId) || empty;
    }
    let active = activeByDate.get(date);
    if (!active) {
      active = [];
      for (const entry of activityEntries) {
        if (isPondActivityEntryActiveOnDate(entry, date)) active.push(entry.pond);
      }
      activeByDate.set(date, active);
    }
    return active;
  };
};

const createPeriodUsageCostAllocator = (normalizedAllocationPonds, normalizeDate) => {
  const allocationActivity = normalizedAllocationPonds.map((pond) => buildPondActivityEntry(pond, normalizeDate));
  const eligibleSharedCache = new Map();

  const getEligibleShared = (date, cycleId) => {
    const key = `${date}\0${cycleId || ''}`;
    let cached = eligibleSharedCache.get(key);
    if (!cached) {
      let count = 0;
      const byId = new Map();
      for (const entry of allocationActivity) {
        if (!isPondActivityEntryActiveOnDate(entry, date)) continue;
        if (cycleId && entry.pond.cycleId !== cycleId) continue;
        count += 1;
        let candidates = byId.get(entry.pond.id);
        if (!candidates) {
          candidates = [];
          byId.set(entry.pond.id, candidates);
        }
        candidates.push(entry.pond);
      }
      cached = { count, byId };
      eligibleSharedCache.set(key, cached);
    }
    return cached;
  };

  return (normalizedPond, entries) => {
    let directAmount = 0;
    let sharedAmount = 0;
    let includedCount = 0;
    let hasUnpricedUsage = false;

    for (const entry of entries) {
      const { usage, date } = entry;
      const quantity = monetaryValue(usage.quantity);
      const savedCost = monetaryValue(usage.totalCost);
      const unitPrice = monetaryValue(usage.unitPrice);
      const amount = savedCost !== null
        ? savedCost
        : quantity !== null && unitPrice !== null
          ? quantity * unitPrice
          : null;
      const isPriced = amount !== null && (amount >= 0 || isRecordedInventoryReturn(usage));

      if (!isPriced && quantity === 0) continue;

      if (usage.pondId || usage.pondCycleId) {
        const directMatch = usage.pondCycleId
          ? Boolean(normalizedPond.pondCycleId) && usage.pondCycleId === normalizedPond.pondCycleId
          : Boolean(usage.pondId) && usage.pondId === normalizedPond.id &&
            (!usage.cycleId || !normalizedPond.cycleId || usage.cycleId === normalizedPond.cycleId);
        if (!directMatch) continue;
        if (isPriced) {
          directAmount += amount;
          includedCount += 1;
        } else {
          hasUnpricedUsage = true;
        }
        continue;
      }

      const eligible = getEligibleShared(date, usage.cycleId);
      if (eligible.count === 0) continue;
      const candidates = eligible.byId.get(normalizedPond.id);
      if (!candidates) continue;
      const matched = candidates.some((candidate) =>
        !normalizedPond.pondCycleId || !candidate.pondCycleId || candidate.pondCycleId === normalizedPond.pondCycleId
      );
      if (!matched) continue;
      if (isPriced) {
        sharedAmount += amount / eligible.count;
        includedCount += 1;
      } else {
        hasUnpricedUsage = true;
      }
    }

    if (includedCount === 0 || hasUnpricedUsage) return null;
    return Math.round((directAmount + sharedAmount) * 100) / 100;
  };
};

const hasRecordedUsageCost = (usage) => {
  const totalCost = finite(usage?.totalCost);
  if (totalCost !== null) return totalCost >= 0 || isRecordedInventoryReturn(usage);
  const quantity = finite(usage?.quantity);
  const unitPrice = finite(usage?.unitPrice);
  const calculatedCost = quantity !== null && unitPrice !== null ? quantity * unitPrice : null;
  return quantity !== null && (quantity >= 0 || isRecordedInventoryReturn(usage)) && unitPrice !== null && unitPrice >= 0 && Number.isFinite(calculatedCost);
};

const farmToday = (timeZone) => {
  try {
    const parts = new Intl.DateTimeFormat('en', {
      timeZone: timeZone || 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const part = (type) => parts.find((item) => item.type === type)?.value;
    const result = `${part('year')}-${part('month')}-${part('day')}`;
    return ISO_DATE.test(result) ? result : new Date().toISOString().slice(0, 10);
  } catch (_) {
    return new Date().toISOString().slice(0, 10);
  }
};

const belongsToCurrentCycle = (record, pond) => {
  const current = [pond.pondCycleId, pond.cycleId].filter((value) => typeof value === 'string' && value);
  if (!current.length) return true;
  const recorded = [record?.pondCycleId, record?.cycleId].filter((value) => typeof value === 'string' && value);
  return !recorded.length || recorded.some((value) => current.includes(value));
};

// Historical decisions must use saved cycle baselines, never current-cycle stock.
const resolveCyclePond = async (pond, cycleId, context) => {
  if (!cycleId || cycleId === 'current' || [pond.cycleId, pond.pondCycleId].includes(cycleId)) return { pond, historical: false };
  const snap = await context.db.collection('companies').doc(context.companyId).collection('cycles').doc(cycleId).get();
  if (!snap.exists) { if (context.enterpriseScoped) throw new Error('Not permitted'); return null; }
  const raw = { id: snap.id, ...snap.data() };
  const cycle = context.scopedData ? await context.scopedData('cycles', raw) : raw;
  if (!cycle) throw new Error('Not permitted');
  const baseline = cycle.pondId === pond.id ? cycle : (cycle.ponds || []).find(p => (p.pondId || p.id) === pond.id);
  if (!baseline || !normalizeFarmDateKey(baseline.cycleStartedAt || baseline.startDate || baseline.docStart, context.timeZone) ||
    (finite(baseline.initialPopulation ?? baseline.initialStock) ?? 0) <= 0) return null;
  const records = Array.isArray(baseline.samplings) ? baseline.samplings : pond.samplings || [];
  return { historical: true, cycle, pond: { ...pond, ...baseline, id: pond.id, cycleId, pondCycleId: cycleId,
    initialPopulation: baseline.initialPopulation ?? baseline.initialStock,
    initialStock: baseline.initialPopulation ?? baseline.initialStock,
    cycleStartedAt: baseline.cycleStartedAt || baseline.startDate || baseline.docStart,
    docStart: baseline.cycleStartedAt || baseline.startDate || baseline.docStart,
    cycleEndedAt: baseline.cycleEndedAt || cycle.endDate || cycle.endedAt || null,
    cycleStatus: baseline.cycleStatus || cycle.status || 'ended',
    samplings: records.filter(r => [r.cycleId, r.pondCycleId].includes(cycleId)),
    mortalityRecords: (baseline.mortalityRecords || pond.mortalityRecords || []).filter(r => [r.cycleId, r.pondCycleId].includes(cycleId)),
  } };
};

const periodFeedCostTool = {
  type: 'function',
  name: 'summarize_period_feed_and_cost',
  description:
    'Summarize recorded feeding totals and coverage, authorized operating-expense entries, and recorded consumed feed cost separately for one pond or all accessible ponds. If dates are omitted, use an inclusive 30 farm-local calendar-day window ending on the captured as-of date. Inventory stock-in purchases are excluded from consumed cost. Missing cost evidence and incomplete retrieval are disclosed. Non-finance users receive only feed totals and coverage. No writes.',
  parameters: {
    type: 'object',
    properties: {
      pondId: {
        type: 'string',
        description:
          'Optional exact pond ID. If omitted or "all", aggregates across all accessible ponds in the company.',
      },
      cycleId: { type: 'string', description: 'Optional exact cycle ID; requires one exact pond ID. Historical cycles require a saved baseline.' },
      startDate: {
        type: 'string',
        description:
          'Optional inclusive start date in YYYY-MM-DD format. If omitted, resolves to 30 farm-local calendar days ending on endDate or farm today.',
      },
      endDate: {
        type: 'string',
        description: 'Optional inclusive end date in YYYY-MM-DD format. Defaults to farm-local today.',
      },
    },
    required: [],
    additionalProperties: false,
  },
};

const comparePondCyclesTool = {
  type: 'function',
  name: 'compare_pond_cycles',
  description:
    'Compare biological growth, FCR, survival rate, biomass, and feed performance between two ponds or between two production cycles of the same pond. Supports age alignment at a specific Day of Culture (asOfDoc). Non-finance users receive operational metrics while financial costs are strictly excluded. No writes.',
  parameters: {
    type: 'object',
    properties: {
      pondId: {
        type: 'string',
        description: 'Primary pond ID.',
      },
      cycleId: {
        type: 'string',
        description: 'Optional cycle ID for primary pond (defaults to active/current cycle).',
      },
      comparePondId: {
        type: 'string',
        description:
          'Secondary pond ID to compare against. If omitted, compares primary pond across cycles (requires compareCycleId).',
      },
      compareCycleId: {
        type: 'string',
        description: 'Secondary cycle ID (for the second pond or historical cycle of primary pond).',
      },
      startDate: { type: 'string', description: 'Optional inclusive calendar start YYYY-MM-DD; use with endDate, separately from DOC alignment.' },
      endDate: { type: 'string', description: 'Optional inclusive calendar end YYYY-MM-DD.' },
      startDoc: { type: 'integer', minimum: 1, maximum: 200, description: 'Optional inclusive starting DOC; use with endDoc.' },
      endDoc: { type: 'integer', minimum: 1, maximum: 200, description: 'Optional inclusive ending DOC, aligned separately to each cycle start.' },
      asOfDoc: {
        type: 'integer',
        minimum: 1,
        maximum: 200,
        description: 'Optional Day of Culture (DOC) cutoff to align both cycles at the exact same biological age.',
      },
    },
    required: ['pondId'],
    additionalProperties: false,
  },
};

const inventoryReplenishmentTool = {
  type: 'function',
  name: 'evaluate_inventory_replenishment',
  description:
    'Evaluate inventory stock levels, burn rate, days of supply (runway), and replenishment needs for feeds or additives. Supports shortfall calculation against a planned dose or consumption target. Purely analytical: executes no procurement actions and makes no Firestore writes.',
  parameters: {
    type: 'object',
    properties: {
      itemId: {
        type: 'string',
        description:
          'Optional exact inventory item ID (from feeds or additives). If omitted, evaluates all items in catalog.',
      },
      itemType: {
        type: 'string',
        enum: ['feed', 'additive', 'all'],
        description: 'Type of inventory items to evaluate (default: all).',
      },
      requiredQuantity: {
        type: 'number',
        description: 'Optional planned quantity required for treatment or upcoming feeding period.',
      },
      unit: {
        type: 'string',
        description: 'Unit of required quantity (e.g. kg, L, bags).',
      },
      plannedDays: {
        type: 'integer',
        minimum: 1,
        maximum: 90,
        description: 'Optional demand planning horizon in days, separate from supplier lead time (default: 7).',
      },
      leadTimeDays: { type: 'integer', minimum: 0, maximum: 90, description: 'User-supplied supplier lead time; separate from the demand horizon. Omitted means unknown.' },
      safetyStock: { type: 'number', minimum: 0, description: 'Explicit safety stock in the item unit. Defaults to an explicitly disclosed zero allowance.' },
      incomingQuantity: { type: 'number', minimum: 0, description: 'User-supplied incoming supply in the item unit, a scenario assumption. Omitted means unknown, never zero.' },
      incomingArrivalDays: { type: 'integer', minimum: 0, maximum: 90, description: 'User-supplied days until incoming supply arrives. Needed for positive incomingQuantity.' },
      lookbackDays: {
        type: 'integer',
        minimum: 3,
        maximum: 60,
        description: 'Recent calendar days used to estimate usage (default: 14).',
      },
    },
    additionalProperties: false,
  },
};

const harvestScenarioTool = {
  type: 'function',
  name: 'evaluate_harvest_scenario',
  description:
    'Evaluate read-only harvest scenarios comparing harvesting today versus continuing to grow to target market sizes or dates. Projects population retention, tapered growth, feed requirements, and operating profit against market prices. Non-finance users receive biological and biomass projections with financial margins withheld. Purely advisory: performs no harvest operations and no Firestore writes.',
  parameters: {
    type: 'object',
    properties: {
      pondId: {
        type: 'string',
        description: 'Exact pond ID to evaluate.',
      },
      cycleId: {
        type: 'string',
        description: 'Optional cycle ID (defaults to active cycle).',
      },
      targetMbwG: {
        type: 'number',
        description: 'Optional specific target Mean Body Weight in grams (e.g. 25, 30).',
      },
      targetSizeCountPerKg: {
        type: 'number',
        description: 'Optional target shrimp size count per kg (e.g. 30, 40, 50).',
      },
      exactDaysFromNow: { type: 'integer', minimum: 1, maximum: 120, description: 'Compare today with harvesting exactly this many days later, e.g. 7. Uses the same cost and price evidence.' },
      daysToHarvest: {
        type: 'integer',
        minimum: 1,
        maximum: 120,
        description: 'Optional maximum horizon for reachable size-tier projections; this does not request a harvest on an exact date.',
      },
      pricePerKg: {
        type: 'number',
        description: 'Optional expected flat market price per kg in farm currency.',
      },
      priceLadder: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            sizeCountPerKg: { type: 'number' },
            pricePerKg: { type: 'number' },
          },
          required: ['sizeCountPerKg', 'pricePerKg'],
          additionalProperties: false,
        },
        description: 'Optional market price tiers by shrimp count per kg.',
      },
    },
    required: ['pondId'],
    additionalProperties: false,
  },
};

const decisionToolSchemas = [
  periodFeedCostTool,
  comparePondCyclesTool,
  inventoryReplenishmentTool,
  harvestScenarioTool,
];

/**
 * Summarize period feed and costs across one or all accessible ponds.
 */
const summarizePeriodFeedAndCost = async (args = {}, context = {}) => {
  const { db, company, companyId, allowed, enterpriseScoped, scopedData, timeZone } = context;
  if (!allowed || !allowed('viewFarm')) throw new Error('Not permitted');

  const tz = timeZone || company?.timeZone || 'UTC';
  const normalizePeriodDate = createPeriodDateNormalizer(tz);
  const capturedAsOfDate = args.endDate ? normalizePeriodDate(args.endDate) : farmToday(tz);
  if (args.endDate && !validDateKey(capturedAsOfDate)) throw new Error('Invalid end date');

  let startDate = args.startDate ? normalizePeriodDate(args.startDate) : null;
  let endDate = args.endDate ? normalizePeriodDate(args.endDate) : null;
  if (args.startDate && !validDateKey(startDate)) throw new Error('Invalid start date');
  if (args.endDate && !validDateKey(endDate)) throw new Error('Invalid end date');
  if (startDate) {
    endDate = endDate || capturedAsOfDate;
  } else {
    endDate = endDate || capturedAsOfDate;
    startDate = shiftDate(endDate, -29);
  }

  const startMs = Date.parse(`${startDate}T00:00:00.000Z`);
  const endMs = Date.parse(`${endDate}T00:00:00.000Z`);
  if (startMs > endMs) {
    throw new Error('Invalid date range: startDate must be on or before endDate');
  }
  const daysInPeriod = Math.round((endMs - startMs) / DAY_MS) + 1;
  if (daysInPeriod > 366) {
    throw new Error('Date range exceeds maximum allowed window of 366 days');
  }

  const requestedPondId = args.pondId && args.pondId !== 'all' ? args.pondId.trim() : null;
  if (requestedPondId && !validId(requestedPondId)) {
    throw new Error('Invalid pond ID');
  }

  const pondsRef = db.collection('companies').doc(companyId).collection('ponds');
  const targetPonds = [];
  const allocationPonds = [];
  const pondRead = await readBoundedCollection(pondsRef, MAX_PERIOD_PAGE_SIZE, MAX_PERIOD_PAGES);
  let pondsTruncated = pondRead.truncated;
  const pondEnumerationFailed = pondRead.failed;
  const allCompanyPonds = pondRead.docs.map((doc) => ({ id: doc.id, ...(doc.data() || {}) }));
  for (const rawData of allCompanyPonds) {
    const scoped = scopedData ? await scopedData('ponds', rawData) : rawData;
    if (!scoped) continue;
    allocationPonds.push({ id: rawData.id, ...scoped });
  }

  if (requestedPondId) {
    let requestedPond = allocationPonds.find((pond) => pond.id === requestedPondId);
    if (!requestedPond) {
      // Verify an explicit ID directly so a missing pond remains not_found while an
      // existing pond outside the caller's scope remains an authorization failure.
      const requestedSnap = await pondsRef.doc(requestedPondId).get();
      if (!requestedSnap.exists) {
      if (enterpriseScoped) throw new Error('Not permitted');
        return { status: 'not_found', message: `Pond ${requestedPondId} not found.`, writesPerformed: 0 };
      }
      const rawData = requestedSnap.data() || {};
      const scoped = scopedData ? await scopedData('ponds', rawData) : rawData;
      if (!scoped) throw new Error('Not permitted');
      requestedPond = { id: requestedSnap.id, ...scoped };
      allocationPonds.push(requestedPond);
      if (!allCompanyPonds.some((pond) => pond.id === requestedSnap.id)) {
        allCompanyPonds.push({ id: requestedSnap.id, ...rawData });
      }
      // The bounded pond page may not include this pond, so shared-cost allocation
      // is necessarily incomplete even though the direct pond read succeeded.
      pondsTruncated = true;
    }
    if (!requestedPond) {
      return { status: 'not_found', message: `Pond ${requestedPondId} not found.`, writesPerformed: 0 };
    }
    targetPonds.push(requestedPond);
  } else {
    targetPonds.push(...allocationPonds);
  }

  if (args.cycleId !== undefined) {
    if (!requestedPondId || !validId(args.cycleId)) throw new Error('Cycle selection requires a valid exact pond ID and cycle ID');
    const resolved = await resolveCyclePond(targetPonds[0], args.cycleId, context);
    if (!resolved) return { status: 'insufficient_data', missingEvidence: ['cycle_baseline_unavailable'], writesPerformed: 0 };
    targetPonds[0] = resolved.pond;
    const index = allCompanyPonds.findIndex(pond => pond.id === requestedPondId);
    if (index >= 0) allCompanyPonds[index] = resolved.pond;
    if (resolved.historical) {
      // A saved complete cohort is needed for historical shared cost allocation.
      for (const entry of resolved.cycle.ponds || []) {
        const id = entry.pondId || entry.id;
        if (!id || id === requestedPondId) continue;
        const original = allCompanyPonds.find(p => p.id === id);
        const historical = { ...original, ...entry, id, cycleId: args.cycleId, pondCycleId: args.cycleId,
          cycleStartedAt: entry.cycleStartedAt || entry.startDate || entry.docStart, cycleStatus: 'ended' };
        const index = allCompanyPonds.findIndex(p => p.id === id);
        if (index >= 0) allCompanyPonds[index] = historical; else allCompanyPonds.push(historical);
      }
      if (!Array.isArray(resolved.cycle.ponds) || resolved.cycle.ponds.length === 0) pondsTruncated = true;
    }
  }

  const canViewFinance = Boolean(allowed('viewFinance'));
  const configuredCurrency =
    (typeof company?.currency === 'string' && company.currency.trim().toUpperCase()) ||
    (typeof company?.currencyCode === 'string' && company.currencyCode.trim().toUpperCase()) ||
    (typeof company?.settings?.currency === 'string' && company.settings.currency.trim().toUpperCase()) ||
    null;
  const baseCurrencyDescription = configuredCurrency
    ? `Company currency is configured as ${configuredCurrency}.`
    : 'Company currency is not configured; amounts use stored company monetary units.';

  if (targetPonds.length === 0) {
    return {
      status: 'unavailable',
      scope: {
        companyId,
        pondId: requestedPondId,
        boundary: enterpriseScoped ? 'assigned_ponds' : 'company',
        pondsCount: 0,
        pondCount: 0,
        enterpriseScoped: Boolean(enterpriseScoped),
      },
      period: { startDate, endDate, daysInPeriod, timeZone: tz, asOf: capturedAsOfDate, asOfDate: capturedAsOfDate },
      feed: {
        totalFeedKg: null,
        daysWithFeedRecorded: 0,
        daysWithExplicitZero: 0,
        daysUnrecorded: daysInPeriod,
        averageDailyFeedKg: null,
        coveragePercent: 0,
        completeness: 'unavailable',
        basis: 'recorded_daily_allocation',
        totalsPartial: pondsTruncated || pondEnumerationFailed,
      },
      ponds: [],
      ...(canViewFinance ? {
        finance: {
          financeAllowed: true,
          currency: configuredCurrency,
          currencyStatus: configuredCurrency ? 'configured' : 'unspecified',
          currencyDescription: baseCurrencyDescription,
          recordedOperatingExpenseSubtotal: null,
          operatingExpenseEntryCount: null,
          operatingExpenseEvidence: 'unavailable',
          operatingExpenseReadStatus: 'unavailable',
          consumedFeedCost: null,
          consumedFeedCostCompleteness: 'unavailable',
        },
        farmTotal: { available: false, reason: 'No authorized ponds were available for this query.' },
      } : {}),
      retrieval: {
        pondsTruncated,
        complete: !pondsTruncated && !pondEnumerationFailed,
        recordsRead: { ponds: pondRead.recordsRead },
      },
      writesPerformed: 0,
    };
  }

  // Aggregate daily feed entries per pond using canonical selectDailyFeedEntries
  let totalFeedKg = 0;
  const pondFeedSummaries = [];
  const pondFeedSummariesById = new Map();
  const allRecordedDates = new Set();
  const allExplicitZeroDates = new Set();
  const allFeedSourceIds = new Set();
  let totalAmbiguousFeedRecords = 0;
  const periodDates = Array.from({ length: daysInPeriod }, (_, offset) => shiftDate(startDate, offset));

  for (const pond of targetPonds) {
    const samplings = Array.isArray(pond.samplings) ? pond.samplings : [];
    const currentCycleIds = [pond.pondCycleId, pond.cycleId].filter((value) => typeof value === 'string' && value);
    const cycleStart = normalizePeriodDate(pond.cycleStartedAt || pond.docStart);
    const periodRecords = [];
    const periodRecordDates = new Map();
    for (const record of samplings) {
      const date = normalizePeriodDate(
        record?.feedData?.measuredAt ?? record?.feedData?.observedAt ?? record?.feedData?.date ??
        record?.measuredAt ?? record?.observedAt ?? record?.farmDate ?? record?.date,
      );
      if (!(date && date >= startDate && date <= endDate)) continue;
      if (args.cycleId) {
        const ids = [record?.pondCycleId, record?.cycleId].filter(Boolean);
        if (ids.length) {
          if (!ids.some(id => currentCycleIds.includes(id))) continue;
        } else if (!(pond.cycleStatus === 'active' && cycleStart && date >= cycleStart)) {
          continue;
        }
      }
      periodRecords.push(record);
      periodRecordDates.set(record, date);
    }
    const historicalCycleRecords = periodRecords.filter((record) => {
      const ids = [record?.pondCycleId, record?.cycleId].filter((value) => typeof value === 'string' && value);
      return ids.length > 0 && currentCycleIds.length > 0 && !ids.some((id) => currentCycleIds.includes(id));
    });
    const hasHistoricalCycleEvidence = historicalCycleRecords.length > 0;
    const ambiguousRecords = periodRecords.filter((record) => {
      const ids = [record?.pondCycleId, record?.cycleId].filter((value) => typeof value === 'string' && value);
      if (ids.length || !currentCycleIds.length) return false;
      const date = periodRecordDates.get(record);
      return hasHistoricalCycleEvidence || (cycleStart && date < cycleStart);
    });
    totalAmbiguousFeedRecords += ambiguousRecords.length;

    const canonicalFeedEntries = selectDailyFeedEntries(periodRecords, {
      allowSamplingEstimate: false,
      asOfDate: endDate,
      timeZone: tz,
    });

    const filtered = canonicalFeedEntries.filter(
      (entry) => entry.farmDate >= startDate && entry.farmDate <= endDate,
    );

    let pondFeedSum = 0;
    let pondZeroCount = 0;
    const pondRecordedDates = new Set();
    const pondSourceIds = new Set();
    let hasAuthoritativeFeed = false;

    for (const entry of filtered) {
      pondRecordedDates.add(entry.farmDate);
      allRecordedDates.add(entry.farmDate);
      if (entry.hasAuthoritativeDailyFeed) hasAuthoritativeFeed = true;
      for (const sourceId of entry.sourceIds || []) {
        if (!sourceId) continue;
        pondSourceIds.add(sourceId);
        allFeedSourceIds.add(sourceId);
      }
      if (entry.feedKg === 0) {
        pondZeroCount += 1;
        allExplicitZeroDates.add(entry.farmDate);
      } else {
        pondFeedSum += entry.feedKg;
      }
    }

    totalFeedKg += pondFeedSum;
    const coveragePercent = daysInPeriod > 0
      ? round((pondRecordedDates.size / daysInPeriod) * 100, 1) || 0
      : 0;
    const feedCompleteness = ambiguousRecords.length > 0
      ? 'partial'
      : pondRecordedDates.size === daysInPeriod ? 'complete'
        : pondRecordedDates.size > 0 ? 'partial' : 'unavailable';
    const missingDates = [];
    for (const date of periodDates) {
      if (!pondRecordedDates.has(date)) missingDates.push(date);
    }
    const periodCycleIds = Array.from(new Set(periodRecords.flatMap((record) =>
      [record?.pondCycleId, record?.cycleId].filter((value) => typeof value === 'string' && value)
    ))).sort();

    const pondSummary = {
      pondId: pond.id,
      pondName: String(pond.pondName || pond.name || pond.id).slice(0, 160),
      cycleId: periodCycleIds.length === 1 ? periodCycleIds[0] : null,
      totalFeedKg: pondRecordedDates.size > 0 ? round(pondFeedSum, 2) : null,
      recordedDays: pondRecordedDates.size,
      explicitZeroDays: pondZeroCount,
      averageDailyFeedKg:
        pondRecordedDates.size > 0 ? round(pondFeedSum / pondRecordedDates.size, 2) : null,
      feed: {
        totalKg: pondRecordedDates.size > 0 ? round(pondFeedSum, 2) : null,
        totalFeedKg: pondRecordedDates.size > 0 ? round(pondFeedSum, 2) : null,
        daysWithFeedRecorded: pondRecordedDates.size,
        recordedPondDays: pondRecordedDates.size,
        daysWithExplicitZero: pondZeroCount,
        explicitZeroDays: pondZeroCount,
        daysUnrecorded: Math.max(0, daysInPeriod - pondRecordedDates.size),
        expectedPondDays: daysInPeriod,
        averageDailyFeedKg: pondRecordedDates.size > 0 ? round(pondFeedSum / pondRecordedDates.size, 2) : null,
        completeness: feedCompleteness,
        basis: 'recorded_daily_allocation',
      },
      coverage: {
        startDate,
        endDate,
        asOfDate: capturedAsOfDate,
        timeZone: tz,
        daysInPeriod,
        recordedDays: pondRecordedDates.size,
        expectedDays: daysInPeriod,
        daysUnrecorded: Math.max(0, daysInPeriod - pondRecordedDates.size),
        coveragePercent,
        completeness: feedCompleteness,
      },
      evidence: {
        sourceIds: Array.from(pondSourceIds).sort(),
        recordedDates: Array.from(pondRecordedDates).sort(),
        missingDates,
        hasAuthoritativeFeed,
        hasExplicitZeroFeed: pondZeroCount > 0,
        historicalCyclesCount: historicalCycleRecords.length,
        ambiguousAttribution: ambiguousRecords.length > 0,
        ambiguousAttributionCount: ambiguousRecords.length,
      },
    };
    pondFeedSummaries.push(pondSummary);
    pondFeedSummariesById.set(pond.id, pondSummary);
  }

  // Coverage over expected pond-days across target ponds
  const totalExpectedPondDays = targetPonds.length * daysInPeriod;
  const totalRecordedPondDays = pondFeedSummaries.reduce((sum, p) => sum + p.recordedDays, 0);
  const totalExplicitZeroDays = pondFeedSummaries.reduce((sum, p) => sum + p.explicitZeroDays, 0);
  const daysUnrecorded = Math.max(0, totalExpectedPondDays - totalRecordedPondDays);
  const feedCoveragePercent = totalExpectedPondDays > 0
    ? round((totalRecordedPondDays / totalExpectedPondDays) * 100, 1) || 0
    : 0;
  const averageDailyFeedKg =
    totalRecordedPondDays > 0 ? round(totalFeedKg / totalRecordedPondDays, 2) : null;

  const feedCompleteness = pondsTruncated || totalAmbiguousFeedRecords > 0
    ? 'partial'
    : totalRecordedPondDays === totalExpectedPondDays ? 'complete'
      : totalRecordedPondDays > 0 ? 'partial' : 'unavailable';

  // Strict Finance Gating: only query and expose expenses if user has viewFinance
  let financeData = null;
  let expensesTruncated = false;
  let feedsTruncated = false;
  let additivesTruncated = false;
  let usageHistoryTruncated = false;
  let expensesReadFailed = false;
  let feedsReadFailed = false;
  let additivesReadFailed = false;
  let expenseRecordsRead = 0;
  let feedItemsRead = 0;
  let additiveItemsRead = 0;
  let unallocatedCompanyWideExpenseCount = 0;
  let unallocatedCompanyWideExpenseSubtotal = 0;
  let unallocatedCompanyWideSubtotalUnavailable = false;
  const unallocatedCompanyWideCurrencyCodes = new Set();
  let unallocatedCompanyWideHasUncodedCurrency = false;
  let staleCycleExpenseCount = 0;
  const withheldSharedExpenses = [];
  const pondExpenseAllocations = new Map(targetPonds.map((pond) => [pond.id, {
    amount: 0,
    entryCount: 0,
    explicitZeroCount: 0,
    entryIds: new Set(),
    explicitZeroEntryIds: new Set(),
    byCategory: {},
    currencyCodes: new Set(),
    uncodedEntryIds: new Set(),
    withheldSharedExpenses: [],
    staleCycleExpenseCount: 0,
    currencyMismatchCount: 0,
  }]));
  let farmTotal = null;
  let feedUsage = [];
  let additiveUsage = [];
  let feedMissingCostCount = 0;
  let additiveMissingCostCount = 0;
  let feedCostSubtotal = null;
  let additiveCostSubtotal = null;
  let financeRetrievalPartial = false;

  if (canViewFinance) {
    const expensesRef = db.collection('companies').doc(companyId).collection('expenses');
    const feedsRef = db.collection('companies').doc(companyId).collection('feeds');
    const additivesRef = db.collection('companies').doc(companyId).collection('additives');
    const [expenseRead, feedRead, additiveRead] = await Promise.all([
      readBoundedCollection(expensesRef),
      readBoundedCollection(feedsRef),
      readBoundedCollection(additivesRef),
    ]);
    expensesTruncated = expenseRead.truncated;
    feedsTruncated = feedRead.truncated;
    additivesTruncated = additiveRead.truncated;
    expensesReadFailed = expenseRead.failed;
    feedsReadFailed = feedRead.failed;
    additivesReadFailed = additiveRead.failed;
    expenseRecordsRead = expenseRead.recordsRead;
    feedItemsRead = feedRead.recordsRead;
    additiveItemsRead = additiveRead.recordsRead;

    const loadInventory = async (dataset, read) => {
      const items = [];
      for (const doc of read.docs) {
        const rawData = doc.data() || {};
        const scoped = scopedData ? await scopedData(dataset, rawData) : rawData;
        if (!scoped) continue;
        const history = Array.isArray(scoped.usageHistory) ? scoped.usageHistory : [];
        const truncated = history.length > MAX_PERIOD_USAGE_ROWS_PER_ITEM;
        let retainedEntries = history;
        if (truncated) {
          usageHistoryTruncated = true;
          const decorated = history.map((usage) => ({
            usage,
            date: normalizePeriodDate(usage?.date),
            id: String(usage?.id || ''),
          }));
          decorated.sort((a, b) => {
            const dateA = a.date || '';
            const dateB = b.date || '';
            if (dateA < dateB) return -1;
            if (dateA > dateB) return 1;
            return a.id.localeCompare(b.id);
          });
          retainedEntries = decorated.slice(-MAX_PERIOD_USAGE_ROWS_PER_ITEM);
        }
        items.push({
          id: doc.id,
          truncated,
          retainedEntries,
        });
      }
      return items;
    };
    const [feeds, additives] = await Promise.all([
      loadInventory('feeds', feedRead),
      loadInventory('additives', additiveRead),
    ]);

    const targetPondsById = new Map(targetPonds.map((pond) => [pond.id, pond]));
    const allCompanyPondsByPondCycleId = new Map();
    const allCompanyPondsByCycleId = new Map();
    const pushPondToIndex = (map, key, pond) => {
      if (!key) return;
      let list = map.get(key);
      if (!list) {
        list = [];
        map.set(key, list);
      }
      list.push(pond);
    };
    for (const pond of allCompanyPonds) {
      pushPondToIndex(allCompanyPondsByPondCycleId, pond.pondCycleId, pond);
      if (pond.cycleId) pushPondToIndex(allCompanyPondsByCycleId, pond.cycleId, pond);
      if (pond.pondCycleId && pond.pondCycleId !== pond.cycleId) {
        pushPondToIndex(allCompanyPondsByCycleId, pond.pondCycleId, pond);
      }
    }
    const addExpense = (pondId, amount, category, rowCurrency = '', expenseId = null) => {
      const allocation = pondExpenseAllocations.get(pondId);
      if (!allocation) return;
      allocation.amount += amount;
      if (expenseId && !allocation.entryIds.has(expenseId)) {
        allocation.entryIds.add(expenseId);
        allocation.entryCount = allocation.entryIds.size;
      }
      if (amount === 0 && expenseId && !allocation.explicitZeroEntryIds.has(expenseId)) {
        allocation.explicitZeroEntryIds.add(expenseId);
        allocation.explicitZeroCount = allocation.explicitZeroEntryIds.size;
      }
      if (rowCurrency) allocation.currencyCodes.add(rowCurrency);
      else if (expenseId) allocation.uncodedEntryIds.add(expenseId);
      allocation.byCategory[category] = (allocation.byCategory[category] || 0) + amount;
    };
    const withholdExpense = (exp, reason, affectedPonds = targetPonds) => {
      const issue = { reason, cycleId: exp.cycleId || exp.pondCycleId || null, amount: finite(exp.amount) };
      withheldSharedExpenses.push(issue);
      for (const pond of affectedPonds) {
        const allocation = pondExpenseAllocations.get(pond.id);
        if (allocation) allocation.withheldSharedExpenses.push(issue);
      }
    };
    const isStaleForPond = (expense, pond) => {
      const pondCycles = [pond.pondCycleId, pond.cycleId].filter(Boolean);
      return Boolean(
        (expense.pondCycleId && pond.pondCycleId && expense.pondCycleId !== pond.pondCycleId) ||
        (expense.cycleId && pondCycles.length > 0 && !pondCycles.includes(expense.cycleId))
      );
    };

    for (const doc of expenseRead.docs) {
      const rawExpense = doc.data() || {};
      const scopedExpense = scopedData ? await scopedData('expenses', rawExpense) : rawExpense;
      if (!scopedExpense) continue;
      const exp = { id: doc.id, ...scopedExpense };
      if (exp.voided === true || exp.isVoid === true) continue;
      if (isInventoryPurchaseExpense(exp) || !isCycleOperatingExpense(exp)) continue;

      const expDate = normalizePeriodDate(exp.date);
      if (!expDate || expDate < startDate || expDate > endDate) continue;

      const amount = finite(exp.amount);
      if (amount === null || amount < 0) {
        const affected = targetPonds.filter(pond => {
          if (exp.pondId) return exp.pondId === pond.id && !isStaleForPond(exp, pond);
          if (Array.isArray(exp.pondIds) && exp.pondIds.length) return exp.pondIds.includes(pond.id);
          if (exp.pondCycleId) return exp.pondCycleId === pond.pondCycleId;
          if (exp.cycleId) return [pond.cycleId, pond.pondCycleId].includes(exp.cycleId);
          return true;
        });
        if (affected.length) withholdExpense(exp, 'missing_or_invalid_expense_amount', affected);
        continue;
      }
      const category = String(exp.category || 'other').toLowerCase().trim();
      const rowCurrency = String(exp.currency || exp.currencyCode || exp.allocationCurrencyCode || '').trim().toUpperCase();
      const currencyMismatch = Boolean(configuredCurrency && rowCurrency && rowCurrency !== configuredCurrency);
      if (currencyMismatch) {
        const affectedPondIds = exp.pondId ? [exp.pondId]
          : Array.isArray(exp.pondIds) ? exp.pondIds
            : exp.pondCycleId ? (allCompanyPondsByPondCycleId.get(exp.pondCycleId) || []).map((pond) => pond.id)
              : exp.cycleId ? (allCompanyPondsByCycleId.get(exp.cycleId) || []).map((pond) => pond.id)
                : targetPonds.map((pond) => pond.id);
        for (const pondId of affectedPondIds.filter(Boolean)) {
          const allocation = pondExpenseAllocations.get(pondId);
          if (allocation) allocation.currencyMismatchCount += 1;
        }
        if (!exp.pondId && !Array.isArray(exp.pondIds) && !exp.cycleId && !exp.pondCycleId) {
          unallocatedCompanyWideExpenseCount += 1;
          unallocatedCompanyWideSubtotalUnavailable = true;
        }
        continue;
      }

      if ((Array.isArray(exp.pondAllocations) && exp.pondAllocations.length) || requiresProductionAllocation(exp)) {
        if (!hasValidExpenseAllocations(exp)) {
          withholdExpense(exp, 'invalid_saved_pond_allocations');
          continue;
        }
        for (const share of exp.pondAllocations) {
          const pond = targetPondsById.get(share.pondId);
          if (!pond) continue;
          if (isStaleForPond(share, pond)) {
            staleCycleExpenseCount += 1;
            pondExpenseAllocations.get(pond.id).staleCycleExpenseCount += 1;
            continue;
          }
          addExpense(pond.id, Number(share.amount), category, rowCurrency, exp.id);
        }
        continue;
      }

      if (exp.pondId) {
        const pond = targetPondsById.get(exp.pondId);
        if (!pond) continue;
        if (isStaleForPond(exp, pond)) {
          staleCycleExpenseCount += 1;
          pondExpenseAllocations.get(pond.id).staleCycleExpenseCount += 1;
          continue;
        }
        addExpense(pond.id, amount, category, rowCurrency, exp.id);
        continue;
      }

      if (Array.isArray(exp.pondIds)) {
        const cohortIds = Array.from(new Set(exp.pondIds.filter((id) => typeof id === 'string' && id)));
        if (cohortIds.length === 0) {
          withholdExpense(exp, 'empty_authoritative_pond_list');
          continue;
        }
        for (const allocation of splitAmountAcrossPondIds(amount, cohortIds)) {
          if (targetPondsById.has(allocation.pondId)) {
            addExpense(allocation.pondId, allocation.amount, category, rowCurrency, exp.id);
          }
        }
        continue;
      }

      if (exp.pondCycleId || exp.cycleId) {
        const cycleKey = exp.pondCycleId || exp.cycleId;
        const index = exp.pondCycleId ? allCompanyPondsByPondCycleId : allCompanyPondsByCycleId;
        const cohort = index.get(cycleKey) || [];
        if (pondsTruncated || pondEnumerationFailed || cohort.length === 0) {
          const affected = cohort.filter(pond => targetPondsById.has(pond.id));
          withholdExpense(exp, exp.pondCycleId ? 'authoritative_pond_cycle_not_established' : 'authoritative_cycle_cohort_not_established',
            affected.length ? affected : targetPonds);
          continue;
        }
        // The shared allocator filters by company cycle ID. Project the matched
        // cohort onto the ledger key so pond-cycle rows keep the same rounding.
        const allocations = amount === 0
          ? cohort.map(pond => ({ pondId: pond.id, amount: 0 }))
          : allocateExpenseAcrossCyclePonds(amount, cycleKey, cohort.map(pond => ({ ...pond, cycleId: cycleKey })));
        for (const allocation of allocations) {
          addExpense(allocation.pondId, allocation.amount, category, rowCurrency, exp.id);
        }
        continue;
      }

      // A company-wide ledger row has no approved per-pond attribution rule.
      unallocatedCompanyWideExpenseCount += 1;
      unallocatedCompanyWideExpenseSubtotal += amount;
      if (rowCurrency) unallocatedCompanyWideCurrencyCodes.add(rowCurrency);
      else unallocatedCompanyWideHasUncodedCurrency = true;
    }

    const normalizedAllocationPonds = allCompanyPonds.map((pond) => ({
      ...pond,
      cycleId: pond.cycleId || pond.pondCycleId || null,
    }));
    const matchTargetPondsForUsage = createPondUsageMatcher(targetPonds, normalizePeriodDate);
    const allocateUsageCostToPond = createPeriodUsageCostAllocator(normalizedAllocationPonds, normalizePeriodDate);
    const getRowCurrency = (record) => String(record?.currency || record?.currencyCode || '').trim().toUpperCase();
    const getCurrencyIssueCount = (records) => {
      const explicitCurrencies = new Set(records.map(getRowCurrency).filter(Boolean));
      if (configuredCurrency) {
        return records.filter((record) => {
          const currency = getRowCurrency(record);
          return currency && currency !== configuredCurrency;
        }).length;
      }
      return explicitCurrencies.size > 1 || (explicitCurrencies.size > 0 && records.some((record) => !getRowCurrency(record)))
        ? records.length : 0;
    };

    const indexInventoryUsage = (items) => {
      const relevantUsage = [];
      let missingCostCount = 0;
      const usageByPondId = new Map(targetPonds.map((pond) => [pond.id, []]));
      const missingCostByPondId = new Map(targetPonds.map((pond) => [pond.id, 0]));
      const safeEntriesByPondId = new Map(targetPonds.map((pond) => [pond.id, []]));

      for (const item of items) {
        for (const row of item.retainedEntries) {
          const usage = item.truncated ? row.usage : row;
          if (usage?.voided === true || usage?.isVoid === true || isInventoryTransfer(usage)) continue;
          const date = item.truncated ? row.date : normalizePeriodDate(usage?.date);
          if (!date || date < startDate || date > endDate) continue;
          const matchedPonds = matchTargetPondsForUsage(usage, date);
          if (matchedPonds.length === 0) continue;

          relevantUsage.push(usage);
          const hasCost = hasRecordedUsageCost(usage);
          if (!hasCost) missingCostCount += 1;
          const currency = getRowCurrency(usage);
          const isCurrencySafePriced = (!configuredCurrency || !currency || currency === configuredCurrency) && hasCost;
          const costEntry = isCurrencySafePriced ? { usage, date } : null;

          for (const pond of matchedPonds) {
            usageByPondId.get(pond.id).push(usage);
            if (!hasCost) missingCostByPondId.set(pond.id, missingCostByPondId.get(pond.id) + 1);
            if (costEntry) safeEntriesByPondId.get(pond.id).push(costEntry);
          }
        }
      }

      return { relevantUsage, missingCostCount, usageByPondId, missingCostByPondId, safeEntriesByPondId };
    };

    const feedIndex = indexInventoryUsage(feeds);
    const additiveIndex = indexInventoryUsage(additives);
    feedUsage = feedIndex.relevantUsage;
    additiveUsage = additiveIndex.relevantUsage;
    feedMissingCostCount = feedIndex.missingCostCount;
    additiveMissingCostCount = additiveIndex.missingCostCount;
    financeRetrievalPartial = pondsTruncated || pondEnumerationFailed || expensesTruncated || feedsTruncated || additivesTruncated || usageHistoryTruncated || expensesReadFailed || feedsReadFailed || additivesReadFailed;

    let recordedFeedCostSum = 0;
    let recordedAdditiveCostSum = 0;
    let hasAnyFeedCostSubtotal = false;
    let hasAnyAdditiveCostSubtotal = false;
    let allPondFeedCostsComplete = true;
    let allPondAdditiveCostsComplete = true;
    let allPondExpenseRowsComplete = true;
    let totalExpenseCount = 0;
    let totalExplicitZeroExpenseCount = 0;
    let totalRecordedOperatingExpense = 0;
    const totalExpensesByCategory = {};
    const allFeedCurrencyCodes = new Set();
    let allFeedHasUncodedCurrency = false;
    const allExpenseCurrencyCodes = new Set();
    let allExpenseHasUncodedCurrency = false;
    const aggregateExpenseEntryIds = new Set();
    const aggregateExplicitZeroExpenseIds = new Set();

    for (const pond of targetPonds) {
      const pondFeedUsage = feedIndex.usageByPondId.get(pond.id);
      const pondAdditiveUsage = additiveIndex.usageByPondId.get(pond.id);
      const pondFeedMissingCostCount = feedIndex.missingCostByPondId.get(pond.id);
      const pondAdditiveMissingCostCount = additiveIndex.missingCostByPondId.get(pond.id);
      const feedCurrencyIssues = getCurrencyIssueCount(pondFeedUsage);
      const additiveCurrencyIssues = getCurrencyIssueCount(pondAdditiveUsage);
      for (const usage of pondFeedUsage) {
        const code = getRowCurrency(usage);
        if (code) allFeedCurrencyCodes.add(code);
        else allFeedHasUncodedCurrency = true;
      }

      const normalizedPond = { ...pond, cycleId: pond.cycleId || pond.pondCycleId || null };
      const allocatedFeedCost = allocateUsageCostToPond(normalizedPond, feedIndex.safeEntriesByPondId.get(pond.id));
      const allocatedAdditiveCost = allocateUsageCostToPond(normalizedPond, additiveIndex.safeEntriesByPondId.get(pond.id));

      const feedCostStatus = pondFeedUsage.length === 0 ? 'unavailable'
        : (feedCurrencyIssues > 0 || pondFeedMissingCostCount > 0 || financeRetrievalPartial)
          ? 'partial' : 'complete';
      const feedSubtotal = !configuredCurrency && feedCurrencyIssues > 0 ? null : allocatedFeedCost;
      if (feedSubtotal !== null) {
        recordedFeedCostSum += feedSubtotal;
        hasAnyFeedCostSubtotal = true;
      }
      if (feedCostStatus !== 'complete') allPondFeedCostsComplete = false;

      const additiveCostStatus = pondAdditiveUsage.length === 0 ? 'unavailable'
        : (additiveCurrencyIssues > 0 || pondAdditiveMissingCostCount > 0 || financeRetrievalPartial)
          ? 'partial' : 'complete';
      const additiveSubtotal = !configuredCurrency && additiveCurrencyIssues > 0 ? null : allocatedAdditiveCost;
      if (additiveSubtotal !== null) {
        recordedAdditiveCostSum += additiveSubtotal;
        hasAnyAdditiveCostSubtotal = true;
      }
      if (additiveCostStatus !== 'complete') allPondAdditiveCostsComplete = false;

      const allocation = pondExpenseAllocations.get(pond.id);
      for (const code of allocation.currencyCodes) allExpenseCurrencyCodes.add(code);
      if (allocation.uncodedEntryIds.size > 0) allExpenseHasUncodedCurrency = true;
      for (const expenseId of allocation.entryIds) aggregateExpenseEntryIds.add(expenseId);
      for (const expenseId of allocation.explicitZeroEntryIds) aggregateExplicitZeroExpenseIds.add(expenseId);
      const unconfiguredExpenseCurrencyConflict = !configuredCurrency && (
        allocation.currencyCodes.size > 1 ||
        (allocation.currencyCodes.size > 0 && allocation.uncodedEntryIds.size > 0)
      );
      const expenseCurrencyIssueCount = allocation.currencyMismatchCount + Number(unconfiguredExpenseCurrencyConflict);
      const hasUnallocatedCompanyExpense = unallocatedCompanyWideExpenseCount > 0;
      const expenseStatus = (expensesTruncated || expensesReadFailed || expenseCurrencyIssueCount > 0 || allocation.staleCycleExpenseCount > 0)
        ? 'partial'
        : (allocation.withheldSharedExpenses.length > 0 || hasUnallocatedCompanyExpense) ? 'partial' : 'complete';
      const expenseEvidence = (expensesTruncated || expensesReadFailed || hasUnallocatedCompanyExpense || allocation.withheldSharedExpenses.length > 0 || allocation.staleCycleExpenseCount > 0)
        ? 'unavailable'
        : allocation.entryCount > 0 ? 'entries_found' : 'no_entries_found';
      const expenseSubtotal = allocation.entryCount === 0 && allocation.withheldSharedExpenses.length ? null : round(allocation.amount, 2);
      totalRecordedOperatingExpense += allocation.amount;
      if (expenseStatus !== 'complete') allPondExpenseRowsComplete = false;
      for (const [category, amount] of Object.entries(allocation.byCategory)) {
        totalExpensesByCategory[category] = (totalExpensesByCategory[category] || 0) + amount;
      }

      const missingEvidence = [];
      if (pondFeedUsage.length === 0) missingEvidence.push('no_feed_usage_records');
      if (pondFeedMissingCostCount > 0) {
        missingEvidence.push(`unpriced_feed_usage_records:${pondFeedMissingCostCount}`);
      }
      if (feedCurrencyIssues > 0 || additiveCurrencyIssues > 0 || expenseCurrencyIssueCount > 0) missingEvidence.push('mixed_or_mismatched_currency');
      if (financeRetrievalPartial) missingEvidence.push('one_or_more_finance_sources_incomplete');
      if (allocation.entryCount === 0 && expenseEvidence === 'no_entries_found') missingEvidence.push('no_expense_entries_recorded_actual_spend_unknown');
      if (allocation.withheldSharedExpenses.length > 0 || hasUnallocatedCompanyExpense) missingEvidence.push('shared_or_company_expense_not_attributed');
      if (allocation.staleCycleExpenseCount > 0) missingEvidence.push(`stale_cycle_expenses_excluded:${allocation.staleCycleExpenseCount}`);

      pondFeedSummariesById.get(pond.id).finance = {
        financeAllowed: true,
        currency: configuredCurrency,
        currencyStatus: configuredCurrency ? 'configured' : 'unspecified',
        currencyDescription: !configuredCurrency && (unconfiguredExpenseCurrencyConflict || feedCurrencyIssues > 0 || additiveCurrencyIssues > 0)
          ? 'Company currency is not configured; conflicting or mixed cost currencies are not combined.'
          : configuredCurrency && (allocation.currencyMismatchCount > 0 || feedCurrencyIssues > 0 || additiveCurrencyIssues > 0)
            ? `Some recorded costs do not match the configured ${configuredCurrency} currency and were excluded.`
            : baseCurrencyDescription,
        feedCurrencyCodes: Array.from(new Set(pondFeedUsage.map(getRowCurrency).filter(Boolean))).sort(),
        operatingExpenseCurrencyCodes: Array.from(allocation.currencyCodes).sort(),
        consumedFeedCost: feedCostStatus === 'complete' ? feedSubtotal : null,
        recordedConsumedFeedCost: feedSubtotal,
        partialConsumedFeedCostSubtotal: feedCostStatus === 'partial' ? feedSubtotal : null,
        feedUsageRecordCount: pondFeedUsage.length,
        feedUsageRecordsMissingCost: pondFeedMissingCostCount,
        consumedFeedCostStatus: feedCostStatus,
        feedCostValuationBasis: 'Recorded feed usage valuation; current catalog price is not substituted.',
        operatingExpenseEntryCount: allocation.entryCount,
        operatingExpenseEvidence: expenseEvidence,
        operatingExpenseReadStatus: expenseStatus,
        recordedOperatingExpenseSubtotal: unconfiguredExpenseCurrencyConflict ? null : expenseSubtotal,
        actualSpendUnknown: allocation.entryCount === 0,
        averageExpensePerDay: allocation.entryCount > 0 && expenseStatus === 'complete'
          ? round(allocation.amount / daysInPeriod, 2) : null,
        expensesByCategory: expenseStatus === 'complete'
          ? Object.fromEntries(Object.entries(allocation.byCategory).map(([key, amount]) => [key, round(amount, 2)]))
          : null,
        partialRecordedExpensesByCategory: expenseStatus === 'partial' && !unconfiguredExpenseCurrencyConflict
          ? Object.fromEntries(Object.entries(allocation.byCategory).map(([key, amount]) => [key, round(amount, 2)]))
          : null,
        operatingExpenseEntryCountIsPartial: expenseStatus === 'partial',
        sharedExpensesWithheld: allocation.withheldSharedExpenses.length > 0,
        withheldSharedExpenses: allocation.withheldSharedExpenses,
        staleCycleExpenseCount: allocation.staleCycleExpenseCount,
        missingEvidence,
      };
    }

    feedCostSubtotal = hasAnyFeedCostSubtotal ? round(recordedFeedCostSum, 2) : null;
    const additiveCurrencyConflict = !configuredCurrency && getCurrencyIssueCount(additiveUsage) > 0;
    additiveCostSubtotal = hasAnyAdditiveCostSubtotal && !additiveCurrencyConflict ? round(recordedAdditiveCostSum, 2) : null;
    if (additiveCurrencyConflict) allPondAdditiveCostsComplete = false;
    const feedCurrencyConflictAcrossPonds = !configuredCurrency && (
      allFeedCurrencyCodes.size > 1 ||
      (allFeedCurrencyCodes.size > 0 && allFeedHasUncodedCurrency)
    );
    if (feedCurrencyConflictAcrossPonds) {
      feedCostSubtotal = null;
      allPondFeedCostsComplete = false;
    }
    const expenseCurrencyConflictAcrossPonds = !configuredCurrency && (
      allExpenseCurrencyCodes.size > 1 ||
      (allExpenseCurrencyCodes.size > 0 && allExpenseHasUncodedCurrency)
    );
    if (expenseCurrencyConflictAcrossPonds) allPondExpenseRowsComplete = false;
    totalExpenseCount = aggregateExpenseEntryIds.size;
    totalExplicitZeroExpenseCount = aggregateExplicitZeroExpenseIds.size;
    const totalExpenseStatus = financeRetrievalPartial || !allPondExpenseRowsComplete || unallocatedCompanyWideExpenseCount > 0
      ? 'partial' : 'complete';
    const totalFeedCostStatus = allPondFeedCostsComplete ? 'complete'
      : feedUsage.length === 0 ? 'unavailable' : 'partial';
    const totalAdditiveCostStatus = allPondAdditiveCostsComplete ? 'complete'
      : additiveUsage.length === 0 ? 'unavailable' : 'partial';
    const rowExpenseTotal = expenseCurrencyConflictAcrossPonds || (totalExpenseCount === 0 && withheldSharedExpenses.length)
      ? null : round(totalRecordedOperatingExpense, 2);
    const unallocatedExpenseCurrencyConflict = !configuredCurrency && (
      unallocatedCompanyWideCurrencyCodes.size > 1 ||
      (unallocatedCompanyWideCurrencyCodes.size > 0 && unallocatedCompanyWideHasUncodedCurrency)
    );
    const unallocatedExpenseSubtotal = unallocatedExpenseCurrencyConflict || unallocatedCompanyWideSubtotalUnavailable
      ? null : round(unallocatedCompanyWideExpenseSubtotal, 2);
    const totalsPartial = totalExpenseStatus !== 'complete' || totalFeedCostStatus !== 'complete' || totalAdditiveCostStatus === 'partial';
    const canReportFarmTotal = !requestedPondId && !enterpriseScoped && !pondsTruncated && !pondEnumerationFailed &&
      !totalsPartial && withheldSharedExpenses.length === 0;
    farmTotal = canReportFarmTotal
      ? {
          available: true,
          currency: configuredCurrency,
          currencyStatus: configuredCurrency ? 'configured' : 'unspecified',
          currencyDescription: baseCurrencyDescription,
          consumedFeedCost: feedCostSubtotal,
          recordedOperatingExpenseSubtotal: rowExpenseTotal,
          operatingExpenseEntryCount: totalExpenseCount,
          actualSpendUnknown: totalExpenseCount === 0,
        }
      : {
          available: false,
          reason: enterpriseScoped ? 'Scope includes assigned ponds only.'
            : unallocatedCompanyWideExpenseCount > 0 ? 'Company-wide expenses have no approved pond attribution rule.'
              : withheldSharedExpenses.length > 0 ? 'One or more shared expense allocations were withheld.'
                : 'At least one pond or finance source has incomplete or unavailable evidence.',
        };

    financeData = {
      financeAllowed: true,
      currency: configuredCurrency,
      currencyStatus: configuredCurrency ? 'configured' : 'unspecified',
      currencyDescription: feedCurrencyConflictAcrossPonds || additiveCurrencyConflict || expenseCurrencyConflictAcrossPonds || unallocatedExpenseCurrencyConflict
        ? 'Company currency is not configured; conflicting or mixed cost currencies are not combined.'
        : unallocatedCompanyWideSubtotalUnavailable && configuredCurrency
          ? `Some unallocated records do not match the configured ${configuredCurrency} currency and were excluded.`
          : baseCurrencyDescription,
      totalExpenses: totalExpenseStatus === 'complete' ? rowExpenseTotal : null,
      recordedOperatingExpenseSubtotal: rowExpenseTotal,
      actualSpendUnknown: totalExpenseCount === 0,
      expenseCount: totalExpenseStatus === 'complete' ? totalExpenseCount : null,
      explicitZeroExpenseCount: totalExplicitZeroExpenseCount,
      expensesByCategory: totalExpenseStatus === 'complete'
        ? Object.fromEntries(Object.entries(totalExpensesByCategory).map(([key, amount]) => [key, round(amount, 2)]))
        : null,
      partialRecordedExpensesByCategory: totalExpenseStatus === 'partial' && !expenseCurrencyConflictAcrossPonds
        ? Object.fromEntries(Object.entries(totalExpensesByCategory).map(([key, amount]) => [key, round(amount, 2)]))
        : null,
      averageExpensePerDay: totalExpenseCount > 0 && totalExpenseStatus === 'complete'
        ? round(totalRecordedOperatingExpense / daysInPeriod, 2) : null,
      expenseBasis: 'Recorded operating-expense entries; inventory stock-in purchases and voided rows are excluded.',
      consumedFeedCost: totalFeedCostStatus === 'complete' ? feedCostSubtotal : null,
      recordedConsumedFeedCost: feedCostSubtotal,
      partialConsumedFeedCostSubtotal: totalFeedCostStatus === 'partial' ? feedCostSubtotal : null,
      consumedFeedCostCompleteness: totalFeedCostStatus,
      feedUsageRecordCount: feedUsage.length,
      feedUsageRecordsMissingCost: feedMissingCostCount,
      consumedAdditiveCost: totalAdditiveCostStatus === 'complete' ? additiveCostSubtotal : null,
      recordedConsumedAdditiveCost: additiveCostSubtotal,
      consumedAdditiveCostCompleteness: totalAdditiveCostStatus,
      additiveUsageRecords: additiveUsage.length,
      additiveUsageRecordsMissingCost: additiveMissingCostCount,
      unallocatedCompanyWideExpenseCount,
      unallocatedCompanyWideExpenseSubtotal: unallocatedExpenseSubtotal,
      staleCycleExpenseCount,
      sharedExpensesWithheld: withheldSharedExpenses.length > 0,
      withheldSharedExpenses,
      completeness: totalsPartial ? 'partial' : 'complete',
      totalsPartial,
    };
  }

  const retrievalComplete = !pondsTruncated && !pondEnumerationFailed && !expensesTruncated &&
    !feedsTruncated && !additivesTruncated && !usageHistoryTruncated && !expensesReadFailed &&
    !feedsReadFailed && !additivesReadFailed;
  for (const pond of pondFeedSummaries) {
    const warnings = [];
    if (pondsTruncated || pondEnumerationFailed) warnings.push('pond_enumeration_incomplete');
    if (pond.evidence.historicalCyclesCount > 0) warnings.push('historical_cycle_feed_rows_in_period');
    if (pond.evidence.ambiguousAttributionCount > 0) warnings.push('feed_cycle_attribution_ambiguous');
    if (canViewFinance && financeRetrievalPartial) warnings.push('one_or_more_finance_sources_incomplete');
    pond.retrieval = {
      complete: !pondsTruncated && !pondEnumerationFailed && (!canViewFinance || !financeRetrievalPartial),
      recordsRead: {
        feedDaysSelected: pond.recordedDays,
        ...(canViewFinance ? {
          feedUsageRecords: pond.finance?.feedUsageRecordCount ?? 0,
          operatingExpenseEntries: pond.finance?.operatingExpenseEntryCount ?? 0,
        } : {}),
      },
      warnings,
    };
  }
  const hasAnyFinanceEvidence = canViewFinance && pondFeedSummaries.some((row) =>
    row.finance?.feedUsageRecordCount > 0 || row.finance?.operatingExpenseEntryCount > 0
  );
  const status = feedCompleteness === 'complete' && retrievalComplete &&
    (!canViewFinance || financeData?.completeness === 'complete')
    ? 'complete'
    : (totalRecordedPondDays > 0 || hasAnyFinanceEvidence) ? 'partial' : 'unavailable';
  const coverageData = {
    startDate,
    endDate,
    asOfDate: capturedAsOfDate,
    timeZone: tz,
    daysInPeriod,
    expectedPondDays: totalExpectedPondDays,
    recordedPondDays: totalRecordedPondDays,
    daysUnrecorded,
    coveragePercent: feedCoveragePercent,
    completeness: feedCompleteness,
  };
  const evidenceData = {
    recordedDates: Array.from(allRecordedDates).sort(),
    explicitZeroDates: Array.from(allExplicitZeroDates).sort(),
    sourceIds: Array.from(allFeedSourceIds).sort(),
    ambiguousAttributionCount: totalAmbiguousFeedRecords,
  };

  return {
    status,
    scope: {
      companyId,
      pondId: requestedPondId,
      cycleId: args.cycleId || null,
      boundary: enterpriseScoped ? 'assigned_ponds' : 'company',
      pondsCount: targetPonds.length,
      pondCount: targetPonds.length,
      enterpriseScoped: Boolean(enterpriseScoped),
    },
    period: {
      startDate,
      endDate,
      asOf: capturedAsOfDate,
      asOfDate: capturedAsOfDate,
      timeZone: tz,
      daysInPeriod,
    },
    feed: {
      totalFeedKg: totalRecordedPondDays > 0 ? round(totalFeedKg, 2) : null,
      daysWithFeedRecorded: totalRecordedPondDays,
      daysWithExplicitZero: totalExplicitZeroDays,
      daysUnrecorded,
      expectedPondDays: totalExpectedPondDays,
      recordedPondDays: totalRecordedPondDays,
      averageDailyFeedKg,
      coveragePercent: feedCoveragePercent,
      completeness: feedCompleteness,
      basis: 'recorded_daily_allocation',
      totalsPartial: feedCompleteness !== 'complete',
      ponds: pondFeedSummaries,
    },
    ponds: pondFeedSummaries,
    coverage: coverageData,
    evidence: evidenceData,
    ...(canViewFinance ? { finance: financeData, farmTotal } : {}),
    retrieval: {
      pondsTruncated,
      pondsReadFailed: pondEnumerationFailed,
      ...(canViewFinance ? {
        expensesTruncated,
        feedsTruncated,
        additivesTruncated,
        usageHistoryTruncated,
        expensesReadFailed,
        feedsReadFailed,
        additivesReadFailed,
      } : {}),
      recordsRead: {
        ponds: pondRead.recordsRead,
        ...(canViewFinance ? {
          expenses: expenseRecordsRead,
          feedItems: feedItemsRead,
          additiveItems: additiveItemsRead,
          feedUsageRecords: feedUsage.length,
          additiveUsageRecords: additiveUsage.length,
        } : {}),
      },
      complete: retrievalComplete,
    },
    writesPerformed: 0,
  };
};

/**
 * Compare biological growth, FCR, survival rate, biomass, and feed performance
 * between two ponds or between two production cycles of the same pond.
 */
const comparePondCycles = async (args = {}, context = {}) => {
  const { db, company, companyId, allowed, enterpriseScoped, scopedData, timeZone } = context;
  if (!allowed || !allowed('viewFarm')) throw new Error('Not permitted');

  const tz = timeZone || company?.timeZone || 'UTC';
  const pondId = args.pondId ? args.pondId.trim() : null;
  const cycleId = args.cycleId ? args.cycleId.trim() : null;
  const comparePondId = args.comparePondId ? args.comparePondId.trim() : null;
  const compareCycleId = args.compareCycleId ? args.compareCycleId.trim() : null;
  const asOfDoc = args.asOfDoc !== undefined ? Number(args.asOfDoc) : null;

  if (!pondId || !validId(pondId)) throw new Error('Invalid primary pond ID');
  if (comparePondId && !validId(comparePondId)) throw new Error('Invalid compare pond ID');
  if (cycleId && !validId(cycleId)) throw new Error('Invalid cycle ID');
  if (compareCycleId && !validId(compareCycleId)) throw new Error('Invalid compare cycle ID');
  if (asOfDoc !== null && (!Number.isInteger(asOfDoc) || asOfDoc < 1 || asOfDoc > 200)) {
    throw new Error('Invalid asOfDoc: must be an integer between 1 and 200');
  }

  const calendarRange = args.startDate !== undefined || args.endDate !== undefined;
  const docRange = args.startDoc !== undefined || args.endDoc !== undefined;
  if (Number(calendarRange) + Number(docRange) + Number(asOfDoc !== null) > 1) throw new Error('Choose calendar dates, a DOC range, or asOfDoc');
  if (calendarRange && (!validDateKey(args.startDate) || !validDateKey(args.endDate) || args.startDate > args.endDate ||
    (Date.parse(args.endDate) - Date.parse(args.startDate)) / DAY_MS >= 366)) throw new Error('Invalid calendar range');
  if (docRange && (!Number.isInteger(args.startDoc) || !Number.isInteger(args.endDoc) || args.startDoc < 1 || args.endDoc > 200 || args.startDoc > args.endDoc)) throw new Error('Invalid DOC range');
  if (!comparePondId && !compareCycleId) {
    throw new Error(
      'Provide either comparePondId (to compare two ponds) or compareCycleId (to compare cycles for the same pond).',
    );
  }

  const isCrossPond = Boolean(comparePondId && comparePondId !== pondId);
  const secondaryPondId = isCrossPond ? comparePondId : pondId;

  const pondsRef = db.collection('companies').doc(companyId).collection('ponds');
  const primarySnap = await pondsRef.doc(pondId).get();
  if (!primarySnap.exists) {
      if (enterpriseScoped) throw new Error('Not permitted');
    return { status: 'not_found', message: `Primary pond ${pondId} not found.` };
  }
  let primaryData = { id: primarySnap.id, ...(primarySnap.data() || {}) };
  if (scopedData) {
    const scoped = await scopedData('ponds', primaryData);
    if (!scoped) throw new Error('Not permitted');
    primaryData = scoped;
  }

  let secondaryData = primaryData;
  if (isCrossPond) {
    const secondarySnap = await pondsRef.doc(secondaryPondId).get();
    if (!secondarySnap.exists) {
      if (enterpriseScoped) throw new Error('Not permitted');
      return { status: 'not_found', message: `Compare pond ${secondaryPondId} not found.` };
    }
    secondaryData = { id: secondarySnap.id, ...(secondarySnap.data() || {}) };
    if (scopedData) {
      const scoped = await scopedData('ponds', secondaryData);
      if (!scoped) throw new Error('Not permitted');
      secondaryData = scoped;
    }
  }

  const primaryPondCycle = cycleId || primaryData.pondCycleId || primaryData.cycleId || 'current';
  const secondaryPondCycle = compareCycleId || secondaryData.pondCycleId || secondaryData.cycleId || 'current';

  let primaryCycleDoc = null;
  if (cycleId && cycleId !== 'current' && cycleId !== primaryData.pondCycleId && cycleId !== primaryData.cycleId) {
    const cSnap = await db.collection('companies').doc(companyId).collection('cycles').doc(cycleId).get();
    if (!cSnap.exists) {
      if (enterpriseScoped) throw new Error('Not permitted');
      return { status: 'not_found', message: `Requested cycle ${cycleId} not found.` };
    }
    let cData = { id: cSnap.id, ...(cSnap.data() || {}) };
    if (scopedData) {
      const scoped = await scopedData('cycles', cData);
      if (!scoped) throw new Error('Not permitted');
      cData = scoped;
    }
    const isPondInCycle = cData.pondId === pondId || (Array.isArray(cData.ponds) && cData.ponds.some((p) => (p.pondId || p.id) === pondId));
    if (!isPondInCycle) {
      return { status: 'not_found', message: `Cycle ${cycleId} does not belong to pond ${pondId}.` };
    }
    primaryCycleDoc = cData;
  }

  let secondaryCycleDoc = null;
  if (compareCycleId && compareCycleId !== 'current' && compareCycleId !== secondaryData.pondCycleId && compareCycleId !== secondaryData.cycleId) {
    const cSnap = await db.collection('companies').doc(companyId).collection('cycles').doc(compareCycleId).get();
    if (!cSnap.exists) {
      if (enterpriseScoped) throw new Error('Not permitted');
      return { status: 'not_found', message: `Requested compare cycle ${compareCycleId} not found.` };
    }
    let cData = { id: cSnap.id, ...(cSnap.data() || {}) };
    if (scopedData) {
      const scoped = await scopedData('cycles', cData);
      if (!scoped) throw new Error('Not permitted');
      cData = scoped;
    }
    const isPondInCycle = cData.pondId === secondaryPondId || (Array.isArray(cData.ponds) && cData.ponds.some((p) => (p.pondId || p.id) === secondaryPondId));
    if (!isPondInCycle) {
      return { status: 'not_found', message: `Compare cycle ${compareCycleId} does not belong to pond ${secondaryPondId}.` };
    }
    secondaryCycleDoc = cData;
  }

  const filterCycleRecords = (records, targetCycleId, pond) => {
    return (Array.isArray(records) ? records : []).filter((r) => {
      if (targetCycleId && targetCycleId !== 'current') {
        const idMatches = r.pondCycleId === targetCycleId || r.cycleId === targetCycleId;
        if (!idMatches) return false;
      } else {
        if (!belongsToCurrentCycle(r, pond)) return false;
      }
      return true;
    });
  };

  const primarySamplings = filterCycleRecords(primaryData.samplings, cycleId, primaryData);
  const primaryMortality = filterCycleRecords(primaryData.mortalityRecords, cycleId, primaryData);

  const secondarySamplings = filterCycleRecords(secondaryData.samplings, compareCycleId, secondaryData);
  const secondaryMortality = filterCycleRecords(secondaryData.mortalityRecords, compareCycleId, secondaryData);

  const calculateTargetMetrics = (pondData, cycleDoc, samplings, mortalityRecords, alignDoc) => {
    const isHistorical = Boolean(cycleDoc);
    const cyclePondEntry = isHistorical && Array.isArray(cycleDoc.ponds)
      ? cycleDoc.ponds.find((p) => (p.pondId || p.id) === pondData.id)
      : null;
    const cycleSnapshot = cyclePondEntry || (cycleDoc?.pondId === pondData.id ? cycleDoc : null);
    const cycleStart = isHistorical
      ? cycleSnapshot?.cycleStartedAt || cycleSnapshot?.startDate || cycleSnapshot?.docStart
      : pondData.cycleStartedAt || pondData.docStart || (!docRange && alignDoc === null ? samplings.map(record => normalizeFarmDateKey(record.date, tz)).filter(Boolean).sort()[0] : null);
    const initialPop = isHistorical
      ? cycleSnapshot?.initialPopulation ?? cycleSnapshot?.initialStock ?? null
      : pondData.initialPopulation || pondData.initialStock;
    const initialWt = isHistorical
      ? cycleSnapshot?.initialWeight ?? null
      : pondData.initialWeight;
    const feedCost = isHistorical ? cycleSnapshot?.feedCost ?? null : pondData.feedCost ?? null;
    const harvestRecords = isHistorical
      ? cycleSnapshot?.harvestRecords ?? (Array.isArray(pondData.harvestRecords)
        ? pondData.harvestRecords.filter((record) => record?.pondCycleId === cycleDoc.id || record?.cycleId === cycleDoc.id)
        : [])
      : pondData.harvestRecords;

    if (isHistorical && (!cycleStart || finite(initialPop) === null || finite(initialPop) <= 0)) return null;
    if (alignDoc !== null && !cycleStart) return null;

    if (isHistorical && Array.isArray(cycleSnapshot?.samplings)) samplings = cycleSnapshot.samplings;
    if (isHistorical && Array.isArray(cycleSnapshot?.mortalityRecords)) mortalityRecords = cycleSnapshot.mortalityRecords;
    let filteredSamplings = samplings;
    let filteredMortality = mortalityRecords;
    let filteredHarvests = Array.isArray(harvestRecords) ? harvestRecords : [];
    let cutoffDate = null;

    const cycleStartKey = normalizeFarmDateKey(cycleStart, tz);
    const cycleThrough = normalizeFarmDateKey(cycleSnapshot?.cycleEndedAt || (isHistorical ? cycleDoc?.endDate : pondData.cycleEndedAt), tz) || farmToday(tz);
    const periodEnd = calendarRange ? args.endDate : docRange && cycleStartKey ? shiftDate(cycleStartKey, args.endDoc - 1)
      : alignDoc !== null && cycleStartKey ? shiftDate(cycleStartKey, alignDoc - 1) : cycleThrough;
    const periodStart = calendarRange ? args.startDate : docRange && cycleStartKey ? shiftDate(cycleStartKey, args.startDoc - 1) : cycleStartKey;
    if (!periodStart || !periodEnd || periodStart > periodEnd || (Date.parse(periodEnd) - Date.parse(periodStart)) / DAY_MS >= 366) return null;
    if (periodEnd > farmToday(tz)) return null;
    // Keep earlier observations/harvests for cumulative biology; the selected
    // period below independently bounds feed and financial comparisons.
    if (cycleStart) {
      const cycleStartKey = normalizeFarmDateKey(cycleStart, tz);
      if (!cycleStartKey) return null;
      cutoffDate = periodEnd;
      filteredSamplings = samplings.filter((s) => {
        const d = normalizeFarmDateKey(s.date, tz);
        return Boolean(d && d >= cycleStartKey && d <= cutoffDate);
      });
      filteredMortality = mortalityRecords.filter((m) => {
        const d = normalizeFarmDateKey(m.date, tz);
        return Boolean(d && d >= cycleStartKey && d <= cutoffDate);
      });
      filteredHarvests = filteredHarvests.filter((h) => {
        const d = normalizeFarmDateKey(h.date, tz);
        return Boolean(d && d >= cycleStartKey && d <= cutoffDate);
      });
    }

    let totalHarvestedPop = 0;
    let totalHarvestedBio = 0;
    for (const h of filteredHarvests) {
      const pEntry = Array.isArray(h.ponds) ? h.ponds.find((p) => (p.pondId || p.id) === pondData.id) : null;
      const bio = Number(pEntry?.biomass ?? h.biomass ?? h.harvestWeightKg ?? 0) || 0;
      const sz = Number(pEntry?.size ?? h.size ?? (pEntry?.mbw || h.mbw ? 1000 / Number(pEntry?.mbw || h.mbw) : 0)) || 0;
      totalHarvestedBio += bio;
      if (sz > 0 && bio > 0) {
        totalHarvestedPop += bio * sz;
      }
    }

    if (!Array.isArray(harvestRecords) || harvestRecords.length === 0) {
      // Mobile writes harvest details separately. Never copy the live pond's
      // totals into a historical cycle or backdate an undated aggregate.
      const source = isHistorical ? cycleSnapshot : pondData;
      totalHarvestedPop = finite(source?.totalHarvestedPopulation) ?? 0;
      totalHarvestedBio = finite(source?.totalHarvestedBiomass) ?? 0;
      const lastHarvest = normalizeFarmDateKey(source?.postHarvestBaselineDate, tz);
      if ((totalHarvestedPop > 0 || totalHarvestedBio > 0) && periodEnd < (lastHarvest || cycleThrough)) return null;
    }

    const effectivePond = {
      ...pondData,
      cycleId: cycleDoc?.id || pondData.cycleId,
      pondCycleId: cycleDoc?.id || pondData.pondCycleId,
      cycleStartedAt: cycleStart,
      docStart: cycleStart,
      cycleEndedAt: isHistorical ? cycleSnapshot?.cycleEndedAt ?? null : pondData.cycleEndedAt,
      cycleStatus: isHistorical ? cycleSnapshot?.cycleStatus ?? cycleDoc.status ?? 'ended' : pondData.cycleStatus,
      initialPopulation: initialPop,
      initialStock: initialPop,
      initialWeight: initialWt,
      baselinePopulation: isHistorical ? cycleSnapshot?.baselinePopulation ?? null : pondData.baselinePopulation,
      baselineDate: isHistorical ? cycleSnapshot?.baselineDate ?? null : pondData.baselineDate,
      baselineDoc: isHistorical ? cycleSnapshot?.baselineDoc ?? null : pondData.baselineDoc,
      baselineMbw: isHistorical ? cycleSnapshot?.baselineMbw ?? null : pondData.baselineMbw,
      postHarvestBaselineDate: isHistorical ? cycleSnapshot?.postHarvestBaselineDate ?? null : pondData.postHarvestBaselineDate,
      postHarvestRemainingPopulation: isHistorical ? cycleSnapshot?.postHarvestRemainingPopulation ?? null : pondData.postHarvestRemainingPopulation,
      postHarvestRemainingBiomass: isHistorical ? cycleSnapshot?.postHarvestRemainingBiomass ?? null : pondData.postHarvestRemainingBiomass,
      feedCost,
      harvestRecords: filteredHarvests,
      totalHarvestedPopulation: totalHarvestedPop,
      totalHarvestedBiomass: totalHarvestedBio,
      samplings: filteredSamplings,
      mortalityRecords: filteredMortality,
    };

    const calcOptions = { currentDateKey: cutoffDate || periodEnd };
    if (alignDoc !== null) calcOptions.currentDoc = alignDoc;

    const metrics = calculatePondMetricsWithHarvest(effectivePond, tz, calcOptions);

    const validMbwCount = filteredSamplings.filter((s) => Number(s.mbw ?? s.abw) > 0).length;
    const dailyFeed = selectDailyFeedEntries(filteredSamplings, { allowSamplingEstimate: false, asOfDate: periodEnd, timeZone: tz })
      .filter(entry => entry.farmDate >= periodStart && entry.farmDate <= periodEnd);
    const expectedDays = (Date.parse(periodEnd) - Date.parse(periodStart)) / DAY_MS + 1;
    const measured = filteredSamplings.filter(record => finite(record.mbw ?? record.abw) > 0)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const completeness = validMbwCount >= 3 && dailyFeed.length === expectedDays && filteredMortality.length > 0 ? 'complete' : validMbwCount >= 1 ? 'partial' : 'sparse';

    return {
      effectivePond,
      period: { startDate: periodStart, endDate: periodEnd, timeZone: tz },
      cycleStatus: effectivePond.cycleStatus || 'unknown',
      metrics: {
        mbwMeasuredAt: measured.at(-1)?.measuredAt || measured.at(-1)?.date || null,
        mbwBasis: measured.length ? 'recorded_observation' : 'stocking_fallback',
        populationBasis: metrics.biomassEstimate?.method || 'biological_estimate',
        biomassBasis: 'derived_from_estimated_population_and_mbw',
        mortalityBasis: filteredMortality.length ? 'recorded_observations_with_biological_fallback' : 'biological_fallback_no_observations',
        periodFeedAllocatedKg: dailyFeed.length ? round(dailyFeed.reduce((sum, entry) => sum + entry.feedKg, 0)) : null,
        doc: metrics.doc,
        latestMbw: round(metrics.latestMbw, 2),
        size: metrics.size,
        adg: round(metrics.adg, 3),
        currentBiomass: round(metrics.currentBiomass, 2),
        currentBiomassKg: round(metrics.currentBiomass, 2),
        currentPopulation: Math.round(metrics.currentPopulation),
        survivalRatePercent: round(metrics.adjustedSR, 1),
        totalFeedConsumedKg: round(metrics.totalFeedConsumed, 2),
        fcr: metrics.adjustedFCR > 0 ? round(metrics.adjustedFCR, 2) : null,
        totalMortality: Math.round(metrics.totalMortality),
      },
      coverage: {
        samplingsCount: filteredSamplings.length,
        validMbwObservations: validMbwCount,
        mortalityRecordsCount: filteredMortality.length,
        recordedFeedDays: dailyFeed.length,
        expectedFeedDays: expectedDays,
        warnings: metrics.biomassEstimate?.warnings || [],
        completeness,
      },
      feedCost: effectivePond.feedCost,
    };
  };

  const primaryResult = calculateTargetMetrics(primaryData, primaryCycleDoc, primarySamplings, primaryMortality, docRange ? args.endDoc : asOfDoc);
  const secondaryResult = calculateTargetMetrics(secondaryData, secondaryCycleDoc, secondarySamplings, secondaryMortality, docRange ? args.endDoc : asOfDoc);

  if (!primaryResult || !secondaryResult) {
    return {
      status: 'insufficient_data',
      reason: 'The cycle baseline, start date or harvest totals at the requested cutoff could not be established; the comparison was withheld.',
    };
  }

  const pM = primaryResult.metrics;
  const sM = secondaryResult.metrics;

  const deltas = {
    mbwDiffG: sM.latestMbw !== null && pM.latestMbw !== null ? round(sM.latestMbw - pM.latestMbw, 2) : null,
    adgDiffGPerDay: sM.adg !== null && pM.adg !== null ? round(sM.adg - pM.adg, 3) : null,
    survivalRateDiffPercent:
      sM.survivalRatePercent !== null && pM.survivalRatePercent !== null
        ? round(sM.survivalRatePercent - pM.survivalRatePercent, 1)
        : null,
    fcrDiff: sM.fcr !== null && pM.fcr !== null ? round(sM.fcr - pM.fcr, 2) : null,
    biomassDiff:
      sM.currentBiomass !== null && pM.currentBiomass !== null
        ? round(sM.currentBiomass - pM.currentBiomass, 2)
        : null,
    biomassDiffKg:
      sM.currentBiomassKg !== null && pM.currentBiomassKg !== null
        ? round(sM.currentBiomassKg - pM.currentBiomassKg, 2)
        : null,
    feedConsumedDiffKg:
      sM.totalFeedConsumedKg !== null && pM.totalFeedConsumedKg !== null
        ? round(sM.totalFeedConsumedKg - pM.totalFeedConsumedKg, 2)
        : null,
  };

  const labelA = `${primaryData.pondName || pondId} (${primaryPondCycle})`;
  const labelB = `${secondaryData.pondName || secondaryPondId} (${secondaryPondCycle})`;

  const comparable = (asOfDoc !== null || docRange || calendarRange) &&
    primaryResult.cycleStatus === secondaryResult.cycleStatus && pM.doc === sM.doc &&
    pM.mbwMeasuredAt === primaryResult.period.endDate && sM.mbwMeasuredAt === secondaryResult.period.endDate &&
    primaryResult.coverage.completeness === 'complete' && secondaryResult.coverage.completeness === 'complete';
  const insights = [];
  if (comparable && deltas.mbwDiffG !== null && Math.abs(deltas.mbwDiffG) > 0.05) {
    insights.push(
      deltas.mbwDiffG > 0
        ? `${labelB} has higher MBW (+${deltas.mbwDiffG}g) than ${labelA} (${sM.latestMbw}g vs ${pM.latestMbw}g).`
        : `${labelA} has higher MBW (+${Math.abs(deltas.mbwDiffG)}g) than ${labelB} (${pM.latestMbw}g vs ${sM.latestMbw}g).`,
    );
  }
  if (comparable && deltas.fcrDiff !== null && Math.abs(deltas.fcrDiff) > 0.05) {
    insights.push(
      deltas.fcrDiff < 0
        ? `${labelB} has better feed conversion efficiency with lower FCR (${sM.fcr} vs ${pM.fcr}).`
        : `${labelA} has better feed conversion efficiency with lower FCR (${pM.fcr} vs ${sM.fcr}).`,
    );
  }
  if (comparable && deltas.survivalRateDiffPercent !== null && Math.abs(deltas.survivalRateDiffPercent) >= 1.0) {
    insights.push(
      deltas.survivalRateDiffPercent > 0
        ? `${labelB} has higher survival rate (+${deltas.survivalRateDiffPercent}%) than ${labelA} (${sM.survivalRatePercent}% vs ${pM.survivalRatePercent}%).`
        : `${labelA} has higher survival rate (+${Math.abs(deltas.survivalRateDiffPercent)}%) than ${labelB} (${pM.survivalRatePercent}% vs ${sM.survivalRatePercent}%).`,
    );
  }

  // Strict Finance Gating
  const canViewFinance = Boolean(allowed('viewFinance'));
  let financeComparison = {
    financeAllowed: false,
    reason: 'User lacks viewFinance permission. Financial costs excluded.',
  };

  if (canViewFinance) {
    const summaries = [];
    for (const [id, requestedCycle, result] of [[pondId, cycleId, primaryResult], [secondaryPondId, compareCycleId, secondaryResult]]) {
      summaries.push(await summarizePeriodFeedAndCost({ pondId: id, cycleId: requestedCycle || 'current', startDate: result.period.startDate, endDate: result.period.endDate }, context));
    }
    const [primarySummary, secondarySummary] = summaries;
    const primaryFeedCost = primarySummary.finance?.consumedFeedCost ?? null;
    const secondaryFeedCost = secondarySummary.finance?.consumedFeedCost ?? null;
    const feedCurrency = summary => {
      const codes = summary.ponds?.[0]?.finance?.feedCurrencyCodes;
      return summary.finance?.currency || (codes?.length === 1 ? codes[0] : null);
    };
    const currency = feedCurrency(primarySummary);
    const sameCurrency = currency !== null && currency === feedCurrency(secondarySummary);
    financeComparison = {
      financeAllowed: true,
      basis: 'recorded_consumption_in_selected_period',
      currency: sameCurrency ? currency : null,
      primaryFeedCost,
      secondaryFeedCost,
      feedCostDiff: sameCurrency && primaryFeedCost !== null && secondaryFeedCost !== null ? round(secondaryFeedCost - primaryFeedCost) : null,
      primary: primarySummary.ponds?.[0]?.finance || null,
      secondary: secondarySummary.ponds?.[0]?.finance || null,
      completeness: sameCurrency && primarySummary.finance?.completeness === 'complete' && secondarySummary.finance?.completeness === 'complete' ? 'complete' : 'partial',
    };
  }

  return {
    status: 'ok',
    comparisonType: isCrossPond ? 'pond_to_pond' : 'cycle_to_cycle',
    scope: {
      companyId,
      alignedAtDoc: docRange ? args.endDoc : asOfDoc,
      alignment: docRange ? 'doc_range' : calendarRange ? 'calendar_period' : asOfDoc ? 'doc_cutoff' : 'unaligned_cycle_totals',
      enterpriseScoped: Boolean(enterpriseScoped),
    },
    primary: {
      pondId,
      pondName: String(primaryData.pondName || primaryData.name || pondId).slice(0, 160),
      cycleId: primaryPondCycle,
      period: primaryResult.period,
      cycleStatus: primaryResult.cycleStatus,
      metrics: primaryResult.metrics,
      coverage: primaryResult.coverage,
    },
    secondary: {
      pondId: secondaryPondId,
      pondName: String(secondaryData.pondName || secondaryData.name || secondaryPondId).slice(0, 160),
      cycleId: secondaryPondCycle,
      period: secondaryResult.period,
      cycleStatus: secondaryResult.cycleStatus,
      metrics: secondaryResult.metrics,
      coverage: secondaryResult.coverage,
    },
    comparable,
    warnings: comparable ? [] : ['Coverage, lifecycle, or age alignment is insufficient for a performance ranking; deltas are descriptive only.'],
    deltas,
    insights,
    finance: financeComparison,
  };
};

/**
 * Evaluate inventory stock levels, burn rate, days of supply, and replenishment requirements.
 * Analytical only: executes no procurement action and performs no Firestore writes.
 */
const evaluateInventoryReplenishment = async (args = {}, context = {}) => {
  const { db, company, companyId, allowed, enterpriseScoped, scopedData, timeZone } = context;
  if (!allowed || (!allowed('viewFarm') && !allowed('manageFeedInventory'))) {
    throw new Error('Not permitted');
  }

  const itemId = args.itemId ? args.itemId.trim() : null;
  const itemType = args.itemType || 'all';
  if (!['feed', 'additive', 'all'].includes(itemType)) throw new Error('Invalid item type');
  const requiredQuantity = args.requiredQuantity !== undefined ? finite(args.requiredQuantity) : null;
  const requiredUnit = args.unit ? String(args.unit).trim() : null;
  if (args.plannedDays !== undefined && (!Number.isInteger(args.plannedDays) || args.plannedDays < 1 || args.plannedDays > 90)) {
    throw new Error('Invalid planning horizon');
  }
  const plannedDays = Number.isInteger(args.plannedDays) && args.plannedDays > 0 ? args.plannedDays : 7;
  if (args.lookbackDays !== undefined && (!Number.isInteger(args.lookbackDays) || args.lookbackDays < 3 || args.lookbackDays > 60)) {
    throw new Error('Invalid lookback days');
  }
  const lookbackDays = Number.isInteger(args.lookbackDays) && args.lookbackDays > 0 ? args.lookbackDays : 14;

  if (itemId && !validId(itemId)) throw new Error('Invalid item ID');

  for (const key of ['requiredQuantity', 'safetyStock', 'incomingQuantity']) {
    if (args[key] !== undefined && (finite(args[key]) === null || finite(args[key]) < 0)) throw new Error(`Invalid ${key}`);
  }
  for (const key of ['leadTimeDays', 'incomingArrivalDays']) {
    if (args[key] !== undefined && (!Number.isInteger(args[key]) || args[key] < 0 || args[key] > 90)) throw new Error(`Invalid ${key}`);
  }
  if (args.incomingQuantity > 0 && args.incomingArrivalDays === undefined) throw new Error('Positive incoming supply requires an arrival day');
  const baseRef = db.collection('companies').doc(companyId);
  const itemsToEvaluate = [];
  let inventoryTruncated = false;
  const boundUsageHistory = (item) => {
    if (!Array.isArray(item?.usageHistory) || item.usageHistory.length <= 1000) return item;
    inventoryTruncated = true;
    const todayKey = farmToday(timeZone || company?.timeZone || 'UTC');
    const recent = item.usageHistory
      .map((row, index) => ({ row, index, date: normalizeFarmDateKey(row?.date, timeZone || company?.timeZone || 'UTC') }))
      .filter((entry) => entry.date && entry.date <= todayKey)
      .sort((a, b) => a.date.localeCompare(b.date) || a.index - b.index)
      .slice(-1000)
      .map((entry) => entry.row);
    return { ...item, usageHistory: recent };
  };

  const readCollection = async (collName, defaultType) => {
    const snap = await readBoundedCollection(baseRef.collection(collName));
    inventoryTruncated ||= snap.truncated;
    return snap.docs.map((doc) => ({
      id: doc.id,
      itemType: defaultType,
      ...doc.data(),
    }));
  };

  if (itemId) {
    let docSnap = null;
    let type = 'feed';
    if (itemType !== 'additive') {
      const snap = await baseRef.collection('feeds').doc(itemId).get();
      if (snap.exists) {
        docSnap = snap;
        type = 'feed';
      }
    }
    if (!docSnap && itemType !== 'feed') {
      const snap = await baseRef.collection('additives').doc(itemId).get();
      if (snap.exists) {
        docSnap = snap;
        type = 'additive';
      }
    }
    if (!docSnap) {
      return { status: 'not_found', message: `Inventory item ${itemId} not found.` };
    }
    let itemData = { id: docSnap.id, itemType: type, ...docSnap.data() };
    if (scopedData) {
      const scoped = await scopedData(type === 'feed' ? 'feeds' : 'additives', itemData);
      if (!scoped) throw new Error('Not permitted');
      itemData = scoped;
    }
    itemsToEvaluate.push(boundUsageHistory(itemData));
  } else {
    if (itemType === 'feed' || itemType === 'all') {
      const feeds = await readCollection('feeds', 'feed');
      for (let f of feeds) {
        if (scopedData) {
          f = await scopedData('feeds', f);
          if (!f) continue;
        }
        itemsToEvaluate.push(boundUsageHistory(f));
      }
    }
    if (itemType === 'additive' || itemType === 'all') {
      const additives = await readCollection('additives', 'additive');
      for (let a of additives) {
        if (scopedData) {
          a = await scopedData('additives', a);
          if (!a) continue;
        }
        itemsToEvaluate.push(boundUsageHistory(a));
      }
    }
  }

  const evaluations = itemsToEvaluate.map((item) => {
    const evaluation = evaluateReplenishmentScenario({
      item,
      requiredQuantity,
      requiredUnit,
      plannedDays,
      lookbackDays,
      leadTimeDays: args.leadTimeDays,
      safetyStock: args.safetyStock,
      incomingQuantity: args.incomingQuantity,
      incomingArrivalDays: args.incomingArrivalDays,
      todayKey: farmToday(timeZone || company?.timeZone || 'UTC'),
      timeZone: timeZone || company?.timeZone || 'UTC',
    });

    const canViewFinance = Boolean(allowed('viewFinance'));
    let financeAssessment = {
      financeAllowed: false,
      reason: 'User lacks viewFinance permission. Pricing withheld.',
    };

    if (canViewFinance) {
      const unitCost = finite(item.costPerUnit ?? item.price ?? item.averageCost);
      const reorderQty = evaluation.reorderAssessment.recommendedReorderQuantity;
      financeAssessment = {
        financeAllowed: true,
        currency: company?.currency || company?.currencyCode || null,
        basis: 'scenario_at_current_inventory_price',
        unitCost: unitCost !== null ? round(unitCost, 2) : null,
        estimateBasis: evaluation.planningNeed.purchaseQuantity === null ? 'gross_requirement_before_unknown_incoming_supply' : 'net_scenario_purchase_quantity',
        estimatedReplenishmentCost:
          unitCost !== null && reorderQty !== null ? round(unitCost * reorderQty, 2) : null,
      };
    }

    return {
      ...evaluation,
      finance: financeAssessment,
    };
  });

  return {
    status: 'ok',
    scope: {
      companyId,
      itemId,
      itemType,
      itemCount: evaluations.length,
      enterpriseScoped: Boolean(enterpriseScoped),
      planningHorizonDays: plannedDays,
      usageLookbackDays: lookbackDays,
    },
    items: evaluations,
    retrieval: { complete: !inventoryTruncated, itemCatalogTruncated: inventoryTruncated },
    summary: {
      totalItemsEvaluated: evaluations.length,
      itemsNeedingReorder: evaluations.filter((e) => e.reorderAssessment.isReorderNeeded).length,
      itemsWithZeroStock: evaluations.filter((e) => e.stockStatus.status === 'zero_stock').length,
      itemsWithUnknownStock: evaluations.filter((e) => e.stockStatus.status === 'unknown_stock').length,
      itemsWithCriticalRunway: evaluations.filter((e) => e.runway.runwayStatus === 'critical').length,
    },
    guardrails: {
      advisoryOnly: true,
      noProcurementExecuted: true,
      requiresUserConfirmation: true,
      notes: 'Pure advisory evaluation. No procurement action, purchase order, or Firestore mutation occurred.',
    },
  };
};

/**
 * Evaluate read-only harvest scenarios comparing harvesting today versus continuing to grow to target sizes or dates.
 * Strictly read-only: creates no harvest records and performs no Firestore writes.
 * Enforces strict finance isolation: non-finance callers receive operational metrics with finance margins withheld.
 */
const evaluateHarvestScenario = async (args = {}, context = {}) => {
  const { db, companyId, company, allowed, enterpriseScoped, scopedData, timeZone: ctxTimeZone } = context;
  if (!allowed || !allowed('viewFarm')) {
    throw new Error('Not permitted');
  }

  const pondId = args.pondId ? String(args.pondId).trim() : null;
  if (!pondId || !validId(pondId)) {
    throw new Error('Invalid pond ID');
  }

  const cycleId = args.cycleId ? String(args.cycleId).trim() : null;
  const targetMbwG = args.targetMbwG !== undefined ? finite(args.targetMbwG) : null;
  const targetSizeCountPerKg = args.targetSizeCountPerKg !== undefined ? finite(args.targetSizeCountPerKg) : null;
  const requestedDays = Number.isInteger(args.daysToHarvest) && args.daysToHarvest > 0
    ? Math.min(120, Math.max(1, args.daysToHarvest))
    : null;
  const expectedPricePerKg = args.pricePerKg !== undefined ? finite(args.pricePerKg) : null;
  const customPriceLadder = Array.isArray(args.priceLadder)
    ? args.priceLadder
        .map((tier) => ({
          sizeCountPerKg: finite(tier?.sizeCountPerKg),
          pricePerKg: finite(tier?.pricePerKg),
        }))
        .filter((tier) => tier.sizeCountPerKg !== null && tier.sizeCountPerKg > 0 && tier.pricePerKg !== null && tier.pricePerKg > 0)
        .sort((a, b) => b.sizeCountPerKg - a.sizeCountPerKg)
    : null;

  if (cycleId && !validId(cycleId)) throw new Error('Invalid cycle ID');
  for (const key of ['targetMbwG', 'targetSizeCountPerKg', 'pricePerKg']) {
    if (args[key] !== undefined && (finite(args[key]) === null || finite(args[key]) <= 0)) throw new Error(`Invalid ${key}`);
  }
  for (const key of ['daysToHarvest', 'exactDaysFromNow']) {
    if (args[key] !== undefined && (!Number.isInteger(args[key]) || args[key] < 1 || args[key] > 120)) throw new Error(`Invalid ${key}`);
  }
  if (args.exactDaysFromNow && requestedDays && args.exactDaysFromNow > requestedDays) throw new Error('Exact horizon exceeds projection cap');
  if (args.priceLadder !== undefined && (!Array.isArray(args.priceLadder) || args.priceLadder.length > 30 || customPriceLadder.length !== args.priceLadder.length)) throw new Error('Invalid price ladder');
  const baseRef = db.collection('companies').doc(companyId);
  const pondSnap = await baseRef.collection('ponds').doc(pondId).get();
  if (!pondSnap.exists) {
      if (enterpriseScoped) throw new Error('Not permitted');
    return { status: 'not_found', message: `Pond ${pondId} not found.` };
  }

  let pondData = { id: pondSnap.id, ...pondSnap.data() };
  if (scopedData) {
    const scoped = await scopedData('ponds', pondData);
    if (!scoped) throw new Error('Not permitted');
    pondData = scoped;
  }

  const currentCycleIds = [pondData.pondCycleId, pondData.cycleId].filter((value) => typeof value === 'string' && value);
  if (cycleId && cycleId !== 'current' && !currentCycleIds.includes(cycleId)) {
    return {
      status: 'insufficient_data',
      reason: 'Harvest scenarios require the active cycle snapshot; historical scenario inputs are not stored as a complete pond snapshot.',
      missingEvidence: ['historical_cycle_snapshot_unavailable'],
    };
  }

  const activeCycleId = currentCycleIds[0] || 'active';
  const cycleScope = {
    pondCycleId: pondData.pondCycleId || activeCycleId,
    cycleId: pondData.cycleId || activeCycleId,
  };
  const scopedPond = {
    ...pondData,
    samplings: (pondData.samplings || []).filter((s) =>
      belongsToCurrentCycle(s, cycleScope),
    ),
    mortalityRecords: (pondData.mortalityRecords || []).filter((m) =>
      belongsToCurrentCycle(m, cycleScope),
    ),
  };

  const timeZone = ctxTimeZone || company?.timeZone || 'UTC';
  const now = new Date();
  const canViewFinance = Boolean(allowed('viewFinance'));

  // Load full pond cohort across company for equitable shared cycle expense allocation
  const pondsSnap = await readBoundedCollection(baseRef.collection('ponds'));
  const pondsTruncated = pondsSnap.truncated;
  const cohortPonds = [];
  for (const doc of pondsSnap.docs) {
    let p = { id: doc.id, ...doc.data() };
    cohortPonds.push(p);
  }
  const allCycleCohortPonds = cohortPonds.filter((p) => p.id !== scopedPond.id).concat([scopedPond]);

  // Fetch feeds and additives for biological and nutritional projections
  const feedsSnap = await readBoundedCollection(baseRef.collection('feeds'));
  const feedsTruncated = feedsSnap.truncated;
  const feeds = [];
  let usageHistoryTruncated = false;
  for (const doc of feedsSnap.docs) {
    let f = { id: doc.id, ...doc.data() };
    if (scopedData) {
      f = await scopedData('feeds', f);
      if (!f) continue;
    }
    if (Array.isArray(f.usageHistory) && f.usageHistory.length > 1000) {
      usageHistoryTruncated = true;
      f = { ...f, usageHistory: f.usageHistory.slice().sort((a,b) => String(a.date || '').localeCompare(String(b.date || ''))).slice(-1000) };
    }
    if (!canViewFinance) {
      const { costPerUnit, averageCost, price, ...safeFeed } = f;
      f = {
        ...safeFeed,
        usageHistory: (safeFeed.usageHistory || []).map(({ totalCost, unitPrice, ...usage }) => usage),
      };
    }
    feeds.push(f);
  }

  const additivesSnap = await readBoundedCollection(baseRef.collection('additives'));
  const additivesTruncated = additivesSnap.truncated;
  const additives = [];
  for (const doc of additivesSnap.docs) {
    let a = { id: doc.id, ...doc.data() };
    if (scopedData) {
      a = await scopedData('additives', a);
      if (!a) continue;
    }
    if (Array.isArray(a.usageHistory) && a.usageHistory.length > 1000) {
      usageHistoryTruncated = true;
      a = { ...a, usageHistory: a.usageHistory.slice().sort((a,b) => String(a.date || '').localeCompare(String(b.date || ''))).slice(-1000) };
    }
    if (!canViewFinance) {
      const { costPerUnit, averageCost, price, ...safeAdditive } = a;
      a = {
        ...safeAdditive,
        usageHistory: (safeAdditive.usageHistory || []).map(({ totalCost, unitPrice, ...usage }) => usage),
      };
    }
    additives.push(a);
  }

  // Strict finance gating: expenses only queried if user has viewFinance
  const expenses = [];
  let expensesTruncated = false;
  let expenseReadFailed = false;
  if (canViewFinance) {
    try {
      const expSnap = await readBoundedCollection(baseRef.collection('expenses'));
      expensesTruncated = expSnap.truncated;
      expenseReadFailed = expSnap.failed;
      for (const doc of expSnap.docs) {
        const exp = { id: doc.id, ...doc.data() };
        if (exp.voided === true || exp.isVoid === true) continue;
        expenses.push(exp);
      }
    } catch (_) {
      expenseReadFailed = true;
    }
  }

  const configuredCurrency = String(company?.currency || company?.currencyCode || '').trim().toUpperCase() || null;
  const relevantCostRows = [
    ...feeds.concat(additives).flatMap(item => (item.usageHistory || []).filter(row =>
      usageMatchesPondsInPeriod(row, [scopedPond], normalizeFarmDateKey(scopedPond.cycleStartedAt || scopedPond.docStart, timeZone) || farmToday(timeZone), farmToday(timeZone), timeZone))),
    ...expenses.filter(row => !row.pondId || row.pondId === pondId),
  ];
  const explicitCurrencies = new Set(relevantCostRows.map(row => String(row.currency || row.currencyCode || '').trim().toUpperCase()).filter(Boolean));
  const currencyConflict = configuredCurrency ? [...explicitCurrencies].some(code => code !== configuredCurrency)
    : explicitCurrencies.size > 1 || (explicitCurrencies.size > 0 && relevantCostRows.some(row => !row.currency && !row.currencyCode));
  const feedUnitConflict = feeds.some(item => (item.usageHistory || []).some(row => row.pondId === pondId &&
    String(row.unit || item.unit || 'kg').trim().toLowerCase() !== 'kg'));

  const financeRetrievalComplete = !pondsTruncated && !feedsTruncated && !additivesTruncated &&
    !usageHistoryTruncated && !expensesTruncated && !expenseReadFailed;

  // Resolve price ladder
  let resolvedPriceLadder = customPriceLadder || [];
  if (!resolvedPriceLadder.length && canViewFinance && company?.harvestMarketPrices && typeof company.harvestMarketPrices === 'object') {
    resolvedPriceLadder = Object.entries(company.harvestMarketPrices)
      .map(([size, price]) => ({ sizeCountPerKg: finite(size), pricePerKg: finite(price) }))
      .filter((t) => t.sizeCountPerKg !== null && t.sizeCountPerKg > 0 && t.pricePerKg !== null && t.pricePerKg > 0)
      .sort((a, b) => b.sizeCountPerKg - a.sizeCountPerKg);
  }

  // Canonical evaluation
  const harvestEval = evaluateHarvestDecisionForPond({
    pond: scopedPond,
    options: {
      timeZone,
      priceLadder: resolvedPriceLadder,
      feeds,
      additives,
      expenses: canViewFinance ? expenses : [],
      ponds: allCycleCohortPonds,
      targetMbwG,
      targetSizeCountPerKg,
      daysToHarvest: requestedDays,
      exactDaysFromNow: args.exactDaysFromNow,
      pricePerKg: expectedPricePerKg,
      // The supported expense ledger below includes other operating expenses;
      // this separate bucket would double count them.
      projectedDailyOtherCost: 0,
      now,
    },
  });

  // Decision formulation
  let decision = harvestEval.result.decision;
  let decisionReason = harvestEval.result.decisionReason;
  let bestScenario = harvestEval.result.bestScenario;

  if (!canViewFinance) {
    // Non-finance callers receive operational recommendations based on biological growth
    if (harvestEval.missingEvidence.includes('missing_valid_sampling_mbw') || harvestEval.metrics.currentPopulation <= 0) {
      decision = 'review_data';
      decisionReason = 'Valid MBW observations and a population baseline are required for an operational recommendation.';
      bestScenario = harvestEval.result.today;
    } else if (harvestEval.metrics.adg > 0 && harvestEval.result.targets.length > 0) {
      decision = 'keep_growing';
      decisionReason = `Pond exhibits positive growth (ADG ${harvestEval.metrics.adg}g/day). Target size reachable within projection window.`;
      bestScenario = harvestEval.result.targets[0];
    } else if (harvestEval.metrics.adg <= 0) {
      decision = 'harvest_now';
      decisionReason = 'Growth has plateaued or historical ADG is zero/negative.';
      bestScenario = harvestEval.result.today;
    } else {
      decision = 'harvest_now';
      decisionReason = 'Current harvest size meets active cycle operational targets.';
      bestScenario = harvestEval.result.today;
    }
  }

  const canExposeFinance = canViewFinance && financeRetrievalComplete && !currencyConflict && !feedUnitConflict;
  if (canViewFinance && (!financeRetrievalComplete || currencyConflict || feedUnitConflict)) {
    decision = 'review_data';
    decisionReason = 'Financial reads, currencies, or feed units are incompatible; the financial comparison is withheld.';
    bestScenario = harvestEval.result.today;
  }

  // Map today scenario
  const todayScenario = {
    ...harvestEval.result.today,
    currentBiomass: harvestEval.result.today.projectedBiomassKg,
    currentBiomassKg: harvestEval.result.today.projectedBiomassKg,
  };
  if (!canExposeFinance) {
    delete todayScenario.pricePerKg;
    delete todayScenario.revenue;
    delete todayScenario.futureCosts;
    delete todayScenario.totalCosts;
    delete todayScenario.operatingProfit;
    delete todayScenario.incrementalProfitVsToday;
  }

  // Map targets
  const targets = harvestEval.result.targets.map((t) => {
    const mapped = {
      ...t,
      projectedMbwG: t.targetMbwG,
      projectedBiomass: t.projectedBiomassKg,
      projectedBiomassKg: t.projectedBiomassKg,
    };
    if (!canExposeFinance) {
      delete mapped.pricePerKg;
      delete mapped.revenue;
      delete mapped.futureCosts;
      delete mapped.totalCosts;
      delete mapped.operatingProfit;
      delete mapped.incrementalProfitVsToday;
    }
    return mapped;
  });

  // Map best scenario
  const finalBestScenario = {
    ...bestScenario,
    projectedBiomass: bestScenario.projectedBiomassKg,
    projectedBiomassKg: bestScenario.projectedBiomassKg,
  };
  if (!canExposeFinance) {
    delete finalBestScenario.pricePerKg;
    delete finalBestScenario.revenue;
    delete finalBestScenario.futureCosts;
    delete finalBestScenario.totalCosts;
    delete finalBestScenario.operatingProfit;
    delete finalBestScenario.incrementalProfitVsToday;
  }

  const sanitizedAssumptions = { ...harvestEval.assumptions };
  if (!canExposeFinance) {
    delete sanitizedAssumptions.feedCostUnitPerKg;
  }

  return {
    status: 'ok',
    decision,
    decisionReason,
    scope: {
      companyId,
      pondId,
      pondName: String(pondData.pondName || pondData.name || pondId).slice(0, 160),
      cycleId: activeCycleId,
      enterpriseScoped: Boolean(enterpriseScoped),
    },
    assumptions: sanitizedAssumptions,
    missingEvidence: harvestEval.missingEvidence.filter(field => canViewFinance || !/cost|price/i.test(field)),
    marginBasis: canExposeFinance
      ? harvestEval.marginBasis
      : canViewFinance ? 'finance_unavailable' : 'none_finance_withheld',
    today: todayScenario,
    targets,
    bestScenario: finalBestScenario,
    finance: canExposeFinance
      ? {
          financeAllowed: true,
          currency: configuredCurrency,
          recordedFeedCostSubtotal: harvestEval.costSnapshot.recordedFeedCostSubtotal,
          feedCostCompleteness: harvestEval.costSnapshot.feedCostCompleteness,
          incurredCostsToDate: harvestEval.costSnapshot.costsToDate,
          feedUnitCostPerKg: harvestEval.costSnapshot.feedUnitCostPerKg,
          marginBasis: 'operating_profit_after_recorded_incurred_and_supported_projected_costs',
        }
      : canViewFinance
        ? {
            financeAllowed: true,
            status: 'incomplete',
            reason: 'Financial source reads were incomplete. Financial amounts and margins are withheld.',
          }
      : {
          financeAllowed: false,
          reason: 'User lacks viewFinance permission. Pricing, revenues, and operating profit withheld.',
          marginBasis: 'none_finance_withheld',
        },
    warnings: Array.from(new Set([
      ...(canViewFinance ? harvestEval.costSnapshot.warnings : []),
      ...harvestEval.result.warnings.filter(warning => canViewFinance || !/cost|price|profit|financial/i.test(warning)),
      ...(currencyConflict && canViewFinance ? ['Cost currencies are incompatible; financial amounts are withheld.'] : []),
      ...(feedUnitConflict ? ['Feed units are incompatible with kg; feed cost and financial comparison are withheld.'] : []),
      ...(canViewFinance && !financeRetrievalComplete ? ['Financial source reads were incomplete; no full financial result is available.'] : []),
    ])),
    retrieval: {
      complete: financeRetrievalComplete,
      pondCohortTruncated: pondsTruncated,
      feedsTruncated,
      additivesTruncated,
      usageHistoryTruncated,
      expensesTruncated: canViewFinance ? expensesTruncated : null,
      expenseReadFailed: canViewFinance ? expenseReadFailed : null,
    },
    guardrails: harvestEval.guardrails,
  };
};

/**
 * Router for executing decision tools by name.
 */
const executeDecisionTool = async (name, args = {}, context = {}) => {
  const schema = decisionToolSchemas.find(tool => tool.name === name);
  if (!schema) throw new Error(`Unknown decision tool: ${name}`);
  if (!args || typeof args !== 'object' || Array.isArray(args)) throw new Error('Invalid decision inputs');
  for (const key of schema.parameters.required || []) if (args[key] === undefined) throw new Error(`Missing ${key}`);
  for (const [key, value] of Object.entries(args)) {
    const property = schema.parameters.properties[key];
    if (!property) throw new Error(`Unexpected ${key}`);
    const validType = property.type === 'integer' ? Number.isInteger(value)
      : property.type === 'array' ? Array.isArray(value) : typeof value === property.type;
    if (!validType || (typeof value === 'number' && !Number.isFinite(value)) ||
      (property.minimum !== undefined && value < property.minimum) || (property.maximum !== undefined && value > property.maximum) ||
      (property.enum && !property.enum.includes(value))) throw new Error(`Invalid ${key}`);
  }
  const handlers = { summarize_period_feed_and_cost: summarizePeriodFeedAndCost, compare_pond_cycles: comparePondCycles,
    evaluate_inventory_replenishment: evaluateInventoryReplenishment, evaluate_harvest_scenario: evaluateHarvestScenario };
  const kinds = { summarize_period_feed_and_cost: 'period_totals', compare_pond_cycles: 'comparison',
    evaluate_inventory_replenishment: 'replenishment', evaluate_harvest_scenario: 'harvest_scenarios' };
  const session = createDecisionReadSession(context.db, context.decisionBudget);
  let result;
  let evidence = { asOf: new Date().toISOString(), sourceDigest: null, consistency: 'source_verification_unavailable' };
  try {
    if (context.uid && context.user) {
      // Request snapshots can predate a revocation. Include both documents in
      // the decision session so its final consistency check revalidates them.
      const [companySnap, userSnap] = await Promise.all([
        session.db.collection('companies').doc(context.companyId).get(),
        session.db.collection('users').doc(context.uid).get(),
      ]);
      const currentCompany = { id: context.companyId, ...companySnap.data() };
      const currentUser = userSnap.data();
      if (!companySnap.exists || !userSnap.exists || currentUser.founderAccessSuspended || currentUser.role !== context.user.role ||
        currentCompany.businessSize !== context.company.businessSize ||
        !hasUserPermission({ company: currentCompany, user: currentUser, uid: context.uid, permission: 'useOrson' }) ||
        ['viewFarm', 'viewFinance', 'manageFeedInventory'].some(permission =>
          context.allowed(permission) && !hasUserPermission({ company: currentCompany, user: currentUser, uid: context.uid, permission }))) throw new Error('Not permitted');
    }
    result = await handlers[name](args, { ...context, db: session.db });
    if (context.verifyScope && !(await context.verifyScope(session.db))) result = { status: 'insufficient_data', missingEvidence: ['authorization_scope_changed'], warnings: ['Authorized pond assignments changed. Request a fresh evaluation.'] };
    evidence = await session.verify();
    if (evidence.changed) result = { status: 'insufficient_data', missingEvidence: ['sources_changed_during_read'],
      warnings: ['Source records changed during analysis. Request a fresh evaluation; totals and recommendations were withheld.'] };
  } catch (error) {
    if (!/^decision_(read_budget|deadline)_exceeded$/.test(error.message)) throw error;
    result = { status: 'insufficient_data', missingEvidence: [error.message], warnings: ['Analysis exceeded its bounded read or time budget. Narrow the request.'] };
  }
  if (context.enterpriseScoped && result.retrieval?.recordsRead) {
    const { recordsRead, ...retrieval } = result.retrieval;
    void recordsRead;
    result = { ...result, retrieval }; // Company enumeration counts are internal allocation evidence.
  }
  const partial = result.retrieval?.complete === false || result.finance?.completeness === 'partial' || result.finance?.status === 'incomplete' || result.status === 'partial' || result.decision === 'review_data' ||
    (result.primary && (result.primary.coverage.completeness !== 'complete' || result.secondary.coverage.completeness !== 'complete')) ||
    result.items?.some(item => item.burnRate.completeness !== 'complete' || item.stockStatus.availableStock === null || item.planningNeed.incomingSupplyStatus === 'unknown' || item.planningNeed.leadTimeDays === null || item.stockAsOf === null);
  const expectedObservationDays = result.coverage?.expectedPondDays ??
    (result.items ? result.items.length * (args.lookbackDays || 14) : result.primary ? result.primary.coverage.expectedFeedDays + result.secondary.coverage.expectedFeedDays : null);
  const recordedObservationDays = result.coverage?.recordedPondDays ??
    (result.items ? result.items.reduce((sum, item) => sum + (item.burnRate.recordedObservationDays || 0), 0) : result.primary ? result.primary.coverage.recordedFeedDays + result.secondary.coverage.recordedFeedDays : null);
  const coverage = { ...result.coverage, retrievalComplete: Boolean(evidence.sourceDigest) && !evidence.changed && result.retrieval?.complete !== false,
    expectedObservationDays, recordedObservationDays, missingFields: result.missingEvidence || [],
    excludedRecordCount: result.items ? result.items.reduce((sum, item) => sum + item.burnRate.excludedRows, 0) : null };
  const metadata = { version: 1, kind: kinds[name], resultStatus: ['insufficient_data', 'not_found', 'unavailable'].includes(result.status)
    ? 'insufficient_data' : partial ? 'partial' : 'complete', writesPerformed: 0, coverage, formulaVersion: 'orson-decision-v2', ...evidence };
  if (!isDecisionMetadata(metadata)) throw new Error('Invalid decision result metadata');
  const stats = context.enterpriseScoped ? { elapsedMs: session.stats().elapsedMs } : session.stats();
  const measuredOutput = output => {
    output.performance.outputBytes = 0;
    for (let iteration = 0; iteration < 3; iteration += 1) output.performance.outputBytes = Buffer.byteLength(JSON.stringify(output));
    return output;
  };
  let output = measuredOutput({ ...result, ...metadata, scope: { ...result.scope, boundary: context.enterpriseScoped ? 'assigned_ponds' : 'company' },
    performance: stats, warnings: result.warnings || [], units: { feed: 'kg', biomass: 'kg', mbw: 'g', currency: context.allowed?.('viewFinance') ? context.company?.currency || context.company?.currencyCode || null : null } });
  if (Buffer.byteLength(JSON.stringify(output)) > session.budget.limits.maxOutputBytes) {
    output = measuredOutput({ ...metadata, status: 'insufficient_data', resultStatus: 'insufficient_data', performance: stats,
      missingEvidence: ['decision_output_budget_exceeded'], warnings: ['Result is too large. Request one pond/item or a shorter period; totals and recommendations were withheld.'] });
  }
  return output;
};

module.exports = {
  decisionToolSchemas,
  periodFeedCostTool,
  comparePondCyclesTool,
  inventoryReplenishmentTool,
  harvestScenarioTool,
  executeDecisionTool,
  summarizePeriodFeedAndCost,
  comparePondCycles,
  evaluateInventoryReplenishment,
  evaluateHarvestScenario,
  belongsToCurrentCycle,
  farmToday,
  shiftDate,
  validDateKey,
  validId,
  finite,
  round,
};
