import {
  allocateCostsToPond,
  buildDailyFeedTotalsForPond,
  buildPondProfitabilityCostSnapshot,
  calculateDailyFeedIncreaseRate,
  calculateHarvestProfitability,
  calculateRecordedDailyMortalityRate,
  evaluateHarvestDecisionForPond,
  expenseToCostRecord,
  inventoryUsageToCostRecord,
  type AllocatableCostRecord,
  type ProfitabilityPond,
} from './harvestProfitability';
import {
  buildPersistedHarvestMarketPrices,
  harvestMarketPriceInputsEqual,
  normalizeHarvestMarketPriceInputs,
} from './harvestProjectionSettings';

const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};

const closeTo = (actual: number, expected: number, tolerance = 0.01): boolean =>
  Math.abs(actual - expected) <= tolerance;

export const runHarvestProfitabilitySelfTest = () => {
  const storedPrices = normalizeHarvestMarketPriceInputs({ 100: 4.2, 50: '6.5', 40: 0, invalid: 99 });
  assert(storedPrices[100] === '4.2' && storedPrices[50] === '6.5' && storedPrices[40] === '', 'normalizes only supported positive saved market prices');
  assert(harvestMarketPriceInputsEqual(storedPrices, normalizeHarvestMarketPriceInputs({ 100: 4.2, 50: 6.5 })), 'compares normalized market-price drafts');
  const persistedPrices = buildPersistedHarvestMarketPrices(storedPrices);
  assert(persistedPrices['100'] === 4.2 && persistedPrices['50'] === 6.5, 'serializes valid market prices for Firestore');

  const ponds: ProfitabilityPond[] = [
    { id: 'p1', pondCycleId: 'pc1', cycleId: 'c1', cycleStartedAt: '2026-07-01', cycleStatus: 'active' },
    { id: 'p2', pondCycleId: 'pc2', cycleId: 'c1', cycleStartedAt: '2026-07-01', cycleStatus: 'active' },
    { id: 'p3', pondCycleId: 'pc3', cycleId: 'c2', cycleStartedAt: '2026-07-10', cycleEndedAt: '2026-07-15', cycleStatus: 'ended' },
  ];
  const records: AllocatableCostRecord[] = [
    { id: 'direct', date: '2026-07-12', amount: 90, pondId: 'p1', pondCycleId: 'pc1', cycleId: 'c1', source: 'expense' },
    { id: 'cycle-shared', date: '2026-07-12', amount: 100, cycleId: 'c1', source: 'expense' },
    { id: 'company-shared', date: '2026-07-12', amount: 300, source: 'additive_usage' },
    { id: 'unallocated-cycle', date: '2026-07-12', amount: 40, cycleId: 'missing-cycle', source: 'expense' },
    { id: 'after-ended', date: '2026-07-16', amount: 200, source: 'expense' },
  ];
  const allocation = allocateCostsToPond({
    pond: ponds[0],
    ponds,
    records,
    startDate: '2026-07-01',
    endDate: '2026-07-19',
  });
  assert(closeTo(allocation.directAmount, 90), 'assigns pond-specific cost directly');
  assert(closeTo(allocation.sharedAmount, 250), 'shares cycle and company costs only across active ponds on each date');
  assert(closeTo(allocation.unallocatedAmount, 40), 'retains costs with no eligible active pond');
  assert(closeTo(allocation.allocatedAmount, 340), 'returns total pond allocation');

  const purchase = {
    id: 'purchase', date: '2026-07-12', amount: 500, reference: 'INVENTORY-additive-a1-s1', linkedInventory: 'Probiotic',
  };
  assert(expenseToCostRecord(purchase) === null, 'does not count stock-in purchase as consumed operating cost');
  const usage = inventoryUsageToCostRecord({
    id: 'usage', date: '2026-07-12', quantity: 2, unitPrice: 15, totalCost: 30,
  }, 'additive_usage', 'fallback');
  assert(usage?.amount === 30 && !usage.pondId, 'keeps unassigned additive usage as a general consumed cost');

  const costSnapshot = buildPondProfitabilityCostSnapshot({
    pond: ponds[0],
    ponds,
    feeds: [{ id: 'feed-1', usageHistory: [
      { id: 'feed-use', date: '2026-07-12', quantity: 10, totalCost: 20, pondId: 'p1', pondCycleId: 'pc1', cycleId: 'c1' },
    ] }],
    additives: [{ id: 'additive-1', usageHistory: [
      { id: 'general-use', date: '2026-07-12', quantity: 3, totalCost: 60 },
    ] }],
    expenses: [
      purchase,
      { id: 'salary', date: '2026-07-12', amount: 300 },
    ],
    startDate: '2026-07-01',
    endDate: '2026-07-19',
  });
  assert(costSnapshot.costsToDate.feed === 20, 'uses consumed feed cost');
  assert(costSnapshot.costsToDate.additives === 20, 'shares general consumed additive cost across active ponds');
  assert(costSnapshot.costsToDate.generalExpenses === 100, 'shares company expense across active ponds on its date');
  assert(costSnapshot.feedUnitCostPerKg === 2, 'derives feed unit cost from allocated consumed quantity and cost');
  assert(costSnapshot.excludedInventoryPurchaseIds.includes('purchase'), 'reports excluded inventory purchases');

  const zeroCostSnapshot = buildPondProfitabilityCostSnapshot({
    pond: ponds[0],
    ponds,
    feeds: [{ id: 'free-feed', usageHistory: [
      { id: 'free-use', date: '2026-07-12', quantity: 5, totalCost: 0, pondId: 'p1', pondCycleId: 'pc1', cycleId: 'c1' },
    ] }],
    additives: [{ id: 'free-additive', usageHistory: [
      { id: 'free-additive-use', date: '2026-07-12', quantity: 0, totalCost: 0, pondId: 'p1', pondCycleId: 'pc1', cycleId: 'c1' },
    ] }],
    expenses: [],
    startDate: '2026-07-01',
    endDate: '2026-07-19',
  });
  assert(zeroCostSnapshot.costsToDate.feed === 0, 'preserves an explicitly recorded zero feed cost');
  assert(zeroCostSnapshot.costsToDate.additives === 0, 'preserves an explicitly recorded zero additive cost');
  assert(zeroCostSnapshot.feedUnitCostPerKg === 0, 'derives a zero unit cost from explicitly recorded free feed');

  const missingCostSnapshot = buildPondProfitabilityCostSnapshot({
    pond: ponds[0],
    ponds,
    feeds: [{ id: 'unknown-cost-feed', usageHistory: [
      { id: 'unknown-cost-use', date: '2026-07-12', quantity: 5, pondId: 'p1', pondCycleId: 'pc1', cycleId: 'c1' },
    ] }],
    additives: [],
    expenses: [],
    startDate: '2026-07-01',
    endDate: '2026-07-19',
  });
  assert(missingCostSnapshot.costsToDate.feed === null, 'keeps feed cost unknown when usage has no price evidence');
  assert(missingCostSnapshot.feedUnitCostPerKg === null, 'does not infer a unit cost from quantity alone');

  const mortalityRate = calculateRecordedDailyMortalityRate({
    records: [
      { date: '2026-07-18', observationType: 'estimated_total', count: 90 },
      { date: '2026-07-19', observationType: 'none_observed', count: 0 },
      { date: '2026-07-19', observationType: 'observed_recovered', count: 10 },
    ],
    currentPopulation: 89910,
    now: new Date('2026-07-19T00:00:00Z'),
  });
  assert(mortalityRate.recordedDays === 2, 'distinguishes recorded zero mortality from missing days');
  assert(mortalityRate.estimatedDeaths === 90, 'only estimated-total mortality affects the projection rate');
  assert(closeTo(mortalityRate.dailyRatePercent, 0.05, 0.0001), 'derives daily mortality rate from recorded days');

  const feedTotals = buildDailyFeedTotalsForPond([
    { id: 'f1', usageHistory: [
      { date: '2026-07-18', quantity: 50, pondId: 'p1' },
      { date: '2026-07-18', quantity: -5, pondId: 'p1' },
    ] },
    { id: 'f2', usageHistory: [{ date: '2026-07-18', quantity: 10, pondId: 'p1' }] },
  ], 'p1');
  assert(feedTotals[0]?.quantityKg === 55, 'aggregates multi-brand feed and edit adjustments into the pond daily total');

  const feedRate = calculateDailyFeedIncreaseRate([
    { date: '2026-07-15', quantityKg: 100 },
    { date: '2026-07-16', quantityKg: 105 },
    { date: '2026-07-17', quantityKg: 110.25 },
  ], undefined, new Date('2026-07-19T00:00:00Z'));
  assert(closeTo(feedRate, 0.05, 0.0001), 'uses recent daily feed increase as the benchmark');

  const profitableGrowth = calculateHarvestProfitability({
    currentPopulation: 90000,
    initialPopulation: 100000,
    currentMbwG: 20,
    currentSurvivalRatePercent: 90,
    adgGPerDay: 0.3,
    historicalFcr: 1.4,
    dailyMortalityRatePercent: 0.02,
    recentDailyFeedTotals: [
      { date: '2026-07-17', quantityKg: 80 },
      { date: '2026-07-18', quantityKg: 82 },
      { date: '2026-07-19', quantityKg: 84 },
    ],
    feedUnitCostPerKg: 1.2,
    priceLadder: [
      { sizeCountPerKg: 50, pricePerKg: 5 },
      { sizeCountPerKg: 40, pricePerKg: 7.5 },
      { sizeCountPerKg: 30, pricePerKg: 9.5 },
      { sizeCountPerKg: 20, pricePerKg: 12 },
    ],
    costsToDate: { feed: 4000, additives: 500, generalExpenses: 1000, other: 0 },
    projectedDailyAdditiveCost: 10,
    projectedDailyGeneralExpense: 20,
    now: new Date('2026-07-19T00:00:00Z'),
  });
  assert(profitableGrowth.today.operatingProfit === 3500, 'calculates harvest-today operating profit after incurred costs');
  assert(profitableGrowth.targets.length > 0, 'builds reachable larger-size scenarios from the price ladder');
  const firstGrowthTarget = profitableGrowth.targets[0];
  assert(firstGrowthTarget.daysFromNow > Math.ceil((firstGrowthTarget.targetMbwG - 20) / 0.3), 'uses tapered growth instead of a straight-line forecast');
  const firstGrowthBiomassGain = firstGrowthTarget.projectedBiomassKg - profitableGrowth.today.projectedBiomassKg;
  assert(firstGrowthTarget.futureFeedKg !== null && firstGrowthTarget.futureFeedKg >= firstGrowthBiomassGain * 1.4 - 0.01, 'does not project feed below the quantity implied by historical FCR');
  assert(profitableGrowth.bestScenario.operatingProfit !== null && profitableGrowth.today.operatingProfit !== null && profitableGrowth.bestScenario.operatingProfit >= profitableGrowth.today.operatingProfit, 'selects the highest-profit scenario');
  assert(profitableGrowth.decision === 'keep_growing', 'recommends growth when price uplift exceeds mortality and future cost');

  const highMortality = calculateHarvestProfitability({
    ...{
      currentPopulation: 90000,
      initialPopulation: 100000,
      currentMbwG: 20,
      currentSurvivalRatePercent: 90,
      adgGPerDay: 0.15,
      historicalFcr: 1.8,
      recentDailyFeedTotals: [{ date: '2026-07-19', quantityKg: 120 }],
      feedUnitCostPerKg: 2,
      priceLadder: [
        { sizeCountPerKg: 50, pricePerKg: 5 },
        { sizeCountPerKg: 40, pricePerKg: 5.2 },
        { sizeCountPerKg: 30, pricePerKg: 5.4 },
      ],
      costsToDate: { feed: 4000, additives: 500, generalExpenses: 1000, other: 0 },
      projectedDailyAdditiveCost: 30,
      projectedDailyGeneralExpense: 50,
      now: new Date('2026-07-19T00:00:00Z'),
    },
    dailyMortalityRatePercent: 0.8,
  });
  assert(highMortality.decision === 'harvest_now', 'recommends harvest when waiting destroys operating profit');

  const hiddenMortalityFallback = calculateHarvestProfitability({
    ...profitableGrowth,
    currentPopulation: 90000,
    currentMbwG: 20,
    adgGPerDay: 0.3,
    historicalFcr: 1.4,
    dailyMortalityRatePercent: 0,
    fallbackDailyMortalityRatePercent: 0.25,
    recentDailyFeedTotals: [],
    feedUnitCostPerKg: 1.2,
    priceLadder: [{ sizeCountPerKg: 40, pricePerKg: 7.5 }],
    costsToDate: { feed: 4000, additives: 500, generalExpenses: 1000, other: 0 },
    projectedDailyAdditiveCost: 10,
    projectedDailyGeneralExpense: 20,
  });
  assert(hiddenMortalityFallback.dailyMortalityRatePercent === 0.25, 'uses the biological mortality fallback when logs show zero deaths');

  const fullPond = {
    id: 'p1',
    pondName: 'Pond 1',
    pondCycleId: 'pc1',
    cycleId: 'c1',
    cycleStartedAt: '2026-07-01',
    docStart: '2026-07-01',
    initialPopulation: 100000,
    initialWeight: 0.5,
    samplings: [
      { id: 's1', date: '2026-07-10', mbw: 10, feed: 30 },
      { id: 's2', date: '2026-07-19', mbw: 20, feed: 50 },
    ],
    mortalityRecords: [
      { date: '2026-07-18', observationType: 'estimated_total', count: 50 },
      { date: '2026-07-19', observationType: 'none_observed', count: 0 },
    ],
  };

  const decisionEvaluation = evaluateHarvestDecisionForPond({
    pond: fullPond as any,
    options: {
      now: new Date('2026-07-19T00:00:00Z'),
      currentDateKey: '2026-07-19',
      priceLadder: [
        { sizeCountPerKg: 50, pricePerKg: 5 },
        { sizeCountPerKg: 40, pricePerKg: 7.5 },
        { sizeCountPerKg: 30, pricePerKg: 9.5 },
        { sizeCountPerKg: 20, pricePerKg: 12 },
      ],
      feeds: [
        {
          id: 'feed-1',
          usageHistory: [
            { id: 'u1', date: '2026-07-17', quantity: 80, totalCost: 96, pondId: 'p1', pondCycleId: 'pc1', cycleId: 'c1' },
            { id: 'u2', date: '2026-07-18', quantity: 82, totalCost: 98.4, pondId: 'p1', pondCycleId: 'pc1', cycleId: 'c1' },
            { id: 'u3', date: '2026-07-19', quantity: 84, totalCost: 100.8, pondId: 'p1', pondCycleId: 'pc1', cycleId: 'c1' },
          ],
        },
      ],
      additives: [{ id: 'additive-1', usageHistory: [
        { id: 'zero-additive-use', date: '2026-07-19', quantity: 0, totalCost: 0, pondId: 'p1', pondCycleId: 'pc1', cycleId: 'c1' },
      ] }],
      expenses: [{ id: 'e1', date: '2026-07-10', amount: 500, pondId: 'p1', pondCycleId: 'pc1', cycleId: 'c1' }],
      projectedDailyOtherCost: 0,
    },
  });

  assert(decisionEvaluation.result.decision === 'keep_growing', 'evaluates profitable harvest growth scenario from canonical pond data');
  assert(decisionEvaluation.scope.pondId === 'p1', 'records explicit pondId scope');
  assert(decisionEvaluation.scope.cycleId === 'c1', 'records explicit cycleId scope');
  assert(decisionEvaluation.assumptions.growthModel === 'von_bertalanffy_tapered_growth', 'explicitly cites tapered growth model');
  assert(decisionEvaluation.assumptions.mortalityBasis === 'recorded_mortality_trend', 'explicitly cites recorded mortality basis');
  assert(decisionEvaluation.marginBasis === 'operating_profit_after_recorded_incurred_and_supported_projected_costs', 'explicitly states the supported operating profit margin basis');
  assert(decisionEvaluation.guardrails.advisoryOnly === true, 'enforces advisory-only guardrail');
  assert(decisionEvaluation.guardrails.noFarmWrites === true, 'enforces no-writes guardrail');
  assert(decisionEvaluation.missingEvidence.length === 0, 'flags zero missing evidence when all critical inputs present');

  const missingFeedEvaluation = evaluateHarvestDecisionForPond({
    pond: fullPond as any,
    options: {
      now: new Date('2026-07-19T00:00:00Z'),
      currentDateKey: '2026-07-19',
      priceLadder: [{ sizeCountPerKg: 50, pricePerKg: 5 }, { sizeCountPerKg: 40, pricePerKg: 7.5 }],
      feeds: [],
    },
  });
  assert(missingFeedEvaluation.missingEvidence.includes('missing_recent_daily_feed_records'), 'flags missing recent daily feed evidence');
  assert(missingFeedEvaluation.missingEvidence.includes('missing_historical_feed_unit_cost'), 'flags missing feed unit cost');

  const missingPriceEvaluation = evaluateHarvestDecisionForPond({
    pond: fullPond as any,
    options: {
      now: new Date('2026-07-19T00:00:00Z'),
      currentDateKey: '2026-07-19',
      priceLadder: [],
      feeds: [{ id: 'feed-1', usageHistory: [{ date: '2026-07-19', quantity: 50, totalCost: 100, pondId: 'p1' }] }],
    },
  });
  assert(missingPriceEvaluation.missingEvidence.includes('missing_market_price_ladder'), 'flags missing price ladder evidence');
  assert(missingPriceEvaluation.result.decision === 'review_data', 'recommends review_data when market prices are missing');

  const unrecordedMortalityEvaluation = evaluateHarvestDecisionForPond({
    pond: { ...fullPond, mortalityRecords: [] } as any,
    options: {
      now: new Date('2026-07-19T00:00:00Z'),
      currentDateKey: '2026-07-19',
      priceLadder: [{ sizeCountPerKg: 50, pricePerKg: 5 }, { sizeCountPerKg: 40, pricePerKg: 7.5 }],
      feeds: [{ id: 'feed-1', usageHistory: [{ date: '2026-07-19', quantity: 50, totalCost: 100, pondId: 'p1' }] }],
    },
  });
  assert(unrecordedMortalityEvaluation.missingEvidence.includes('missing_recorded_mortality_observations'), 'flags missing recorded mortality observations');
  assert(unrecordedMortalityEvaluation.assumptions.mortalityBasis === 'biological_fallback', 'falls back to biological mortality model');

  const missingMbwEvaluation = evaluateHarvestDecisionForPond({
    pond: { ...fullPond, samplings: [] } as any,
    options: {
      now: new Date('2026-07-19T00:00:00Z'),
      currentDateKey: '2026-07-19',
      priceLadder: [{ sizeCountPerKg: 50, pricePerKg: 5 }, { sizeCountPerKg: 40, pricePerKg: 7.5 }],
    },
  });
  assert(missingMbwEvaluation.result.decision === 'review_data', 'recommends review_data when current MBW cannot be reliably established');

  return profitableGrowth;
};

{
  const pond = { id: 'partial', cycleId: 'c', cycleStartedAt: '2026-10-01', cycleStatus: 'active' };
  const result = buildPondProfitabilityCostSnapshot({ pond, ponds: [pond], feeds: [{ id: 'f', usageHistory: [
    { date: '2026-10-08', pondId: 'partial', cycleId: 'c', quantity: 10, totalCost: 20 },
    { date: '2026-10-08', pondId: 'partial', cycleId: 'c', quantity: 10 },
  ] }], additives: [], expenses: [], startDate: '2026-10-01', endDate: '2026-10-08', timeZone: 'UTC' });
  assert(result.feedUnitCostPerKg === null, 'partial feed valuation must not dilute the unit price');
  assert(result.costsToDate.feed === null, 'partial feed subtotal must not be presented as the complete cost');
  assert(result.recordedFeedCostSubtotal === 20, 'preserves the known subtotal as partial evidence');
  assert(result.warnings.some(warning => warning.includes('unpriced')), 'discloses unpriced usage');
}

{
  const pond = { id: 'returns', cycleId: 'c', cycleStartedAt: '2026-10-01', cycleStatus: 'active' };
  const result = buildPondProfitabilityCostSnapshot({ pond, ponds: [pond], feeds: [{ id: 'f', usageHistory: [
    { date: '2026-10-08', pondId: 'returns', cycleId: 'c', quantity: 10, totalCost: 20 },
    { date: '2026-10-08', pondId: 'returns', cycleId: 'c', quantity: -5, totalCost: -10, source: 'daily_feed_record', feedRecordId: 'deleted-feed' },
  ] }], additives: [], expenses: [], startDate: '2026-10-01', endDate: '2026-10-08', timeZone: 'UTC' });
  assert(result.feedUnitCostPerKg === 2, 'signed recorded returns preserve unit valuation');
  assert(result.costsToDate.feed === 10, 'recorded returns reduce incurred consumption cost');
}

{
  const pond = { id: 'missing', cycleId: 'c', cycleStartedAt: '2026-10-01', cycleStatus: 'active' };
  const result = buildPondProfitabilityCostSnapshot({ pond, ponds: [pond], feeds: [{ id: 'f', usageHistory: [
    { date: '2026-10-08', pondId: 'missing', cycleId: 'c', quantity: 10, totalCost: 20 },
    { date: '2026-10-08', pondId: 'missing', cycleId: 'c', totalCost: 20 },
  ] }], additives: [], expenses: [
    { id: 'known', date: '2026-10-08', pondId: 'missing', amount: 20, category: 'Energy' },
    { id: 'unpriced', date: '2026-10-08', pondId: 'missing', amount: null, category: 'Energy' },
  ], startDate: '2026-10-01', endDate: '2026-10-08', timeZone: 'UTC' });
  assert(result.feedUnitCostPerKg === null, 'priced rows with missing quantity cannot produce a unit price');
  assert(result.costsToDate.generalExpenses === null, 'partially priced operating expenses cannot become a complete cost');
}

export const runHarvestProfitabilityCostOptimizationSelfTest = () => {
  // 1. Parity across direct, shared, explicit pondAllocations, ended ponds, and exact includedRecordIds order
  const ponds: ProfitabilityPond[] = [
    { id: 'p1', pondCycleId: 'pc1', cycleId: 'c1', cycleStartedAt: '2026-07-01', cycleStatus: 'active' },
    { id: 'p2', pondCycleId: 'pc2', cycleId: 'c1', docStart: '2026-07-05', cycleEndedAt: '2026-07-15', cycleStatus: 'ended' },
    { id: 'p3', pondCycleId: 'pc3', cycleId: 'c2', cycleStartedAt: '2026-07-01', cycleStatus: 'ended' }, // ended without date: never active
    { id: 'p4', pondCycleId: 'pc4', cycleId: 'c2', cycleStartedAt: '2026-07-01', cycleStatus: 'active' },
  ];

  const allocation = allocateCostsToPond({
    pond: ponds[0],
    ponds,
    records: [
      { id: 'out-before', date: '2026-06-30', amount: 999, pondId: 'p1', pondCycleId: 'pc1', source: 'expense' },
      { id: 'direct-hit', date: '2026-07-02', amount: 50, pondId: 'p1', pondCycleId: 'pc1', cycleId: 'c1', source: 'expense' },
      { id: 'direct-other', date: '2026-07-02', amount: 80, pondId: 'p2', pondCycleId: 'pc2', cycleId: 'c1', source: 'expense' },
      { id: 'explicit-valid', date: '2026-07-16', amount: 400, allocationMethod: 'active_pond_area', pondAllocations: [
        { pondId: 'p1', pondCycleId: 'pc1', cycleId: 'c1', amount: 150 },
        { pondId: 'p2', pondCycleId: 'pc2', cycleId: 'c1', amount: 250 },
      ], source: 'expense' },
      { id: 'explicit-invalid', date: '2026-07-16', amount: 300, allocationMethod: 'active_pond_area', pondAllocations: [
        { pondId: 'p1', pondCycleId: 'pc1', cycleId: 'c1', amount: 100 },
      ], source: 'expense' },
      { id: 'shared-c1-before-p2', date: '2026-07-03', amount: 100, cycleId: 'c1', source: 'expense' }, // only p1 active in c1
      { id: 'shared-c1-both', date: '2026-07-10', amount: 100, cycleId: 'c1', source: 'expense' }, // p1 + p2 active in c1
      { id: 'shared-company-3', date: '2026-07-10', amount: 300, source: 'additive_usage' }, // p1 + p2 + p4 active (p3 ended without date)
      { id: 'shared-after-p2-ended', date: '2026-07-16', amount: 200, source: 'expense' }, // p1 + p4 active
      { id: 'shared-unallocated', date: '2026-07-10', amount: 75, cycleId: 'missing', source: 'expense' },
      { id: 'out-after', date: '2026-07-21', amount: 999, source: 'expense' },
    ],
    startDate: '2026-07-01',
    endDate: '2026-07-20',
    excludedInventoryPurchaseIds: ['inv-1'],
    timeZone: 'UTC',
  });
  assert(allocation.directAmount === 200, 'combines direct pond cost and valid explicit pondAllocations');
  assert(allocation.sharedAmount === 350, 'splits shared costs across exact active ponds on each date');
  assert(allocation.allocatedAmount === 550, 'sums direct and shared allocation');
  assert(allocation.unallocatedAmount === 375, 'tracks invalid explicit allocations and empty-pool shared costs');
  assert(
    JSON.stringify(allocation.includedRecordIds) === JSON.stringify([
      'direct-hit',
      'explicit-valid',
      'shared-c1-before-p2',
      'shared-c1-both',
      'shared-company-3',
      'shared-after-p2-ended',
    ]),
    'preserves exact includedRecordIds order',
  );
  assert(JSON.stringify(allocation.excludedInventoryPurchaseIds) === JSON.stringify(['inv-1']), 'preserves excludedInventoryPurchaseIds');

  // 2. Timezone rollover and Firestore-like Timestamp objects without cache collisions
  const tzPonds: ProfitabilityPond[] = [
    { id: 'tz1', pondCycleId: 'tzpc1', cycleId: 'c1', cycleStartedAt: '2026-07-01T18:00:00Z', cycleStatus: 'active' }, // 2026-07-02 in Asia/Jakarta
    { id: 'tz2', pondCycleId: 'tzpc2', cycleId: 'c1', cycleStartedAt: '2026-07-01', cycleEndedAt: '2026-07-02T16:00:00Z', cycleStatus: 'ended' }, // ends 2026-07-02 in Jakarta
  ];
  const tzAlloc = allocateCostsToPond({
    pond: tzPonds[0],
    ponds: tzPonds,
    records: [
      { id: 'before-tz-start', date: '2026-07-01', amount: 100, cycleId: 'c1', source: 'expense' }, // only tz2 active in Jakarta
      { id: 'both-active', date: '2026-07-02T10:00:00Z', amount: 100, cycleId: 'c1', source: 'expense' }, // 2026-07-02 in Jakarta: both active
      { id: 'after-tz2-end', date: '2026-07-02T18:00:00Z', amount: 100, cycleId: 'c1', source: 'expense' }, // 2026-07-03 in Jakarta: only tz1 active
      { id: 'ts-day-1', date: { toDate: () => new Date('2026-07-02T05:00:00Z') } as any, amount: 60, cycleId: 'c1', source: 'expense' }, // both active -> 30
      { id: 'ts-day-2', date: { seconds: Math.floor(Date.parse('2026-07-03T05:00:00Z') / 1000) } as any, amount: 60, cycleId: 'c1', source: 'expense' }, // only tz1 active -> 60
    ],
    timeZone: 'Asia/Jakarta',
  });
  assert(tzAlloc.sharedAmount === 240, 'respects timezone date rollovers and avoids Timestamp object cache collisions');
  assert(
    JSON.stringify(tzAlloc.includedRecordIds) === JSON.stringify(['both-active', 'after-tz2-end', 'ts-day-1', 'ts-day-2']),
    'includes only records where pond is active in the target timezone',
  );

  // 3. Full snapshot parity: voided, transfers, returns, shared usage, unpriced, missing qty, PL, warning order and wording
  const complexSnapshot = buildPondProfitabilityCostSnapshot({
    pond: ponds[0],
    ponds,
    feeds: [
      {
        id: 'feed-a',
        usageHistory: [
          { id: 'f-other', date: '2026-07-06', pondId: 'p2', pondCycleId: 'pc2', quantity: 99, totalCost: 999 },
          { id: 'f-direct', date: '2026-07-06', pondId: 'p1', pondCycleId: 'pc1', quantity: 10, totalCost: 20 },
          { id: 'f-shared', date: '2026-07-10', cycleId: 'c1', quantity: 10, unitPrice: 4 }, // split 50/50 with p2 -> 5 kg, $20
          { id: 'f-return', date: '2026-07-10', pondId: 'p1', pondCycleId: 'pc1', quantity: -2, totalCost: -4, source: 'daily_feed_record', feedRecordId: 'fr-1' },
          { id: 'f-transfer', date: '2026-07-10', pondId: 'p1', pondCycleId: 'pc1', quantity: 50, totalCost: 100, transfer: true } as any,
          { id: 'f-void', date: '2026-07-10', pondId: 'p1', pondCycleId: 'pc1', quantity: 50, totalCost: 100, voided: true } as any,
          { id: 'f-unpriced-shared', date: '2026-07-10', cycleId: 'c1', quantity: 4 }, // shared unpriced gap
          { id: 'f-missing-qty', date: '2026-07-10', pondId: 'p1', pondCycleId: 'pc1', totalCost: 10 }, // missing quantity gap
        ],
      },
    ],
    additives: [
      {
        id: 'add-a',
        usageHistory: [
          { id: 'a-shared-unalloc', date: '2026-07-10', cycleId: 'no-such-cycle', quantity: 2, totalCost: 40 },
          { id: 'a-unpriced', date: '2026-07-10', pondId: 'p1', pondCycleId: 'pc1', quantity: 2 },
          { id: 'a-transfer', date: '2026-07-10', pondId: 'p1', pondCycleId: 'pc1', source: 'treatmentMixProduction', quantity: 5, totalCost: 50 },
        ],
      },
    ],
    expenses: [
      { id: 'inv-buy', date: '2026-07-05', amount: 500, reference: 'INVENTORY-feed-1', voided: true },
      { id: 'cap-equip', date: '2026-07-05', amount: 1000, category: 'Equipment' },
      { id: 'pl-seed', date: '2026-07-01', amount: 600, category: 'Bibit / PL', allocationMethod: 'pl_quantity', pondAllocations: [
        { pondId: 'p1', pondCycleId: 'pc1', cycleId: 'c1', amount: 250 },
        { pondId: 'p2', pondCycleId: 'pc2', cycleId: 'c1', amount: 350 },
      ] },
      { id: 'op-known', date: '2026-07-10', amount: 100, cycleId: 'c1', category: 'Maintenance' },
      { id: 'op-missing', date: '2026-07-10', amount: null, pondId: 'p1', pondCycleId: 'pc1', category: 'Maintenance' },
    ],
    startDate: '2026-07-01',
    endDate: '2026-07-20',
    timeZone: 'UTC',
  });
  assert(complexSnapshot.recordedFeedCostSubtotal === 46, 'preserves recorded feed cost subtotal across direct, shared, and return rows');
  assert(complexSnapshot.feedCostCompleteness === 'partial', 'marks feed cost partial when shared unpriced usage exists');
  assert(complexSnapshot.costsToDate.feed === null, 'withholds complete feed cost when unpriced usage exists');
  assert(complexSnapshot.costsToDate.additives === null, 'withholds complete additive cost when unpriced usage exists');
  assert(complexSnapshot.costsToDate.generalExpenses === null, 'withholds operating expenses when any allocated expense amount is missing');
  assert(complexSnapshot.costsToDate.other === 250, 'routes Seed / PL allocations to one-time other cost');
  assert(complexSnapshot.feedUnitCostPerKg === null, 'withholds feed unit cost when unpriced or missing-quantity rows exist');
  assert(JSON.stringify(complexSnapshot.excludedInventoryPurchaseIds) === JSON.stringify(['inv-buy']), 'tracks excluded inventory purchase ids');
  assert(
    JSON.stringify(complexSnapshot.warnings) === JSON.stringify([
      'Some costs could not be allocated. Review saved pond shares and the ponds active on the record date.',
      'Inventory stock-in purchases were excluded; only consumed feed and additive usage is counted.',
      'Consumed feed includes unpriced usage; complete feed cost and unit cost are unavailable.',
      'Consumed additives include unpriced usage; complete additive cost is unavailable.',
      'Some priced feed usage has no quantity; unit cost is unavailable.',
      'Some operating-expense amounts are missing; complete operating cost is unavailable.',
      'Recorded additive costs are unavailable for this pond and period.',
      'Recorded operating expenses are unavailable for this pond and period.',
    ]),
    'preserves exact warning order and wording',
  );

  // 4. Work-count bounds: O(P + R) date reads in allocateCostsToPond and single-pass direct skip in buildPondProfitabilityCostSnapshot
  let pondStartReads = 0;
  let pondEndReads = 0;
  const instrumentedPonds: ProfitabilityPond[] = Array.from({ length: 200 }, (_, i) => ({
    id: `P${i}`,
    cycleId: 'C1',
    cycleStatus: 'active',
    get cycleStartedAt() {
      pondStartReads += 1;
      return '2026-01-01';
    },
    get cycleEndedAt() {
      pondEndReads += 1;
      return null;
    },
  }));
  const sharedRecords: AllocatableCostRecord[] = Array.from({ length: 200 }, (_, i) => ({
    id: `E${i}`,
    date: `2026-01-${String(1 + (i % 20)).padStart(2, '0')}`,
    amount: 200,
    cycleId: 'C1',
    source: 'expense',
  }));
  const sharedAlloc = allocateCostsToPond({
    pond: instrumentedPonds[0],
    ponds: instrumentedPonds,
    records: sharedRecords,
    startDate: '2026-01-01',
    endDate: '2026-01-31',
    timeZone: 'Asia/Jakarta',
  });
  assert(sharedAlloc.sharedAmount === 200, 'allocates 200 shared records across 200 ponds accurately');
  assert(
    pondStartReads <= instrumentedPonds.length && pondEndReads <= instrumentedPonds.length,
    `expected at most ${instrumentedPonds.length} pond date reads, saw start=${pondStartReads} end=${pondEndReads}`,
  );

  let nonMatchingDateReads = 0;
  let matchingDateReads = 0;
  pondStartReads = 0;
  pondEndReads = 0;
  const instrumentedFeeds = Array.from({ length: 10 }, (_, f) => ({
    id: `feed-${f}`,
    usageHistory: Array.from({ length: 200 }, (_, i) => {
      const targetId = `P${i}`;
      return {
        id: `U-${f}-${i}`,
        pondId: targetId,
        cycleId: 'C1',
        quantity: 2,
        totalCost: 10,
        get date() {
          if (targetId === 'P0') matchingDateReads += 1;
          else nonMatchingDateReads += 1;
          return '2026-01-10';
        },
      };
    }),
  }));
  const fastSnapshot = buildPondProfitabilityCostSnapshot({
    pond: instrumentedPonds[0],
    ponds: instrumentedPonds,
    feeds: instrumentedFeeds,
    additives: [],
    expenses: [],
    startDate: '2026-01-01',
    endDate: '2026-01-31',
    timeZone: 'Asia/Jakarta',
  });
  assert(fastSnapshot.costsToDate.feed === 100, 'computes exact direct feed cost in single pass');
  assert(fastSnapshot.feedUnitCostPerKg === 5, 'computes exact feed unit cost in single pass');
  assert(nonMatchingDateReads === 0, `expected 0 date reads for other-pond direct rows, saw ${nonMatchingDateReads}`);
  assert(matchingDateReads === 10, `expected 1 date read per matching row (10 total), saw ${matchingDateReads}`);
  assert(pondStartReads === 0 && pondEndReads === 0, 'skips shared pond indexing completely when no shared records exist');
};

runHarvestProfitabilityCostOptimizationSelfTest();
