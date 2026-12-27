/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS regression tests. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file);
  const loaded = { exports: {} };
  cache.set(file, loaded.exports);
  const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  new Function('module', 'exports', 'require', compiled)(loaded, loaded.exports,
    name => load(path.resolve(path.dirname(file), name + '.ts')));
  return loaded.exports;
}
const { buildCogsReport } = load(path.resolve(__dirname, '../../../shared/cogsReport.ts'));
const base = () => ({
  ponds: [{ id: 'p1', pondName: 'A1', cycleId: 'c1' }, { id: 'p2', pondName: 'A2', cycleId: 'c1' }, { id: 'p3', pondName: 'B1', cycleId: 'c2' }],
  expenses: [], revenues: [], feedUsage: [], additiveUsage: [], harvests: [],
  cycleScope: 'c1', scopeLabel: 'Cycle 1', startDateKey: '2026-09-01', endDateKey: '2026-09-30', normalizeCategory: value => value,
});
const record = (extra = {}) => ({ date: '2026-09-09', cycleId: 'c1', ...extra });
test('pond costs use actual usage and stored expense allocations, with exact reconciliation', () => {
  const result = buildCogsReport({ ...base(),
    feedUsage: [record({ pondId: 'p1', totalCost: '100' }), record({ pondId: 'p2', totalCost: 200 }), record({ totalCost: 30 })],
    additiveUsage: [record({ pondId: 'p1', totalCost: 20 })],
    expenses: [record({ category: 'Labor', amount: 90, pondAllocations: [{ pondId: 'p1', amount: 40 }, { pondId: 'p2', amount: 50 }] }), record({ category: 'Seed', amount: 60 }), record({ category: 'Feed', amount: 1000, reference: 'INVENTORY-feed-x' }), record({ category: 'Equipment', amount: 700 })],
  });
  assert.equal(result.totalProductionCost, 500);
  assert.deepEqual(result.details.pondRows.map(row => row.total), [160, 250]);
  assert.equal(result.details.unallocatedCost, 90);
  assert.equal(result.details.excludedExpenseAmount, 700);
  assert.equal(result.details.pondRows.reduce((sum, row) => sum + row.total, 0) + result.details.unallocatedCost, result.totalProductionCost);
});
test('recorded harvest revenue is included exactly once and allocated to the correct ponds', () => {
  const input = { ...base(),
    harvests: [{ id: 'h1', date: '2026-09-09', cycleId: 'c1', ponds: [{ pondId: 'p1', biomass: '10', price: '5', subBiomass: '', subPrice: '' }, { pondId: 'p2', biomass: 20, price: 6 }] }],
    revenues: [record({ amount: '170', reference: 'HARVEST-h1' }), record({ amount: 20 })],
  };
  const result = buildCogsReport(input);
  assert.equal(result.revenue, 190);
  assert.deepEqual(result.details.pondRows.map(row => row.revenue), [50, 120]);
  assert.equal(result.details.unallocatedRevenue, 20);
  assert.equal(result.details.harvestSales, 170);
  assert.equal(result.details.harvestedKg, 30);
  assert.equal(result.details.missingHarvestRevenueCount, 0);
  assert.equal(result.details.mismatchedHarvestRevenueCount, 0);
  const missing = buildCogsReport({ ...input, revenues: [] });
  assert.equal(missing.revenue, 0);
  assert.equal(missing.details.missingHarvestRevenueCount, 1);
  const mismatch = buildCogsReport({ ...input, revenues: [record({ amount: 150, reference: 'HARVEST-h1' })] });
  assert.equal(mismatch.details.mismatchedHarvestRevenueCount, 1);
  assert.equal(mismatch.details.unallocatedRevenue, 150);
  const duplicate = buildCogsReport({ ...input, revenues: [...input.revenues, input.revenues[0]] });
  assert.equal(duplicate.details.duplicateHarvestRevenueCount, 1);
});
test('scope filtering, missing amounts, and malformed allocations cannot fabricate pond costs', () => {
  const result = buildCogsReport({ ...base(),
    feedUsage: [record({ totalCost: 50, cycleId: 'c2', pondId: 'p3' }), record({ totalCost: 50, date: '2026-08-31' }), record({ pondId: 'p1' }), record({ totalCost: 10, cycleId: undefined, pondId: 'p1' })],
    expenses: [record({ amount: 90, category: 'Labor', pondAllocations: [{ pondId: 'p1', amount: 100 }] })],
    revenues: [record({ amount: 'invalid' })],
  });
  assert.equal(result.totalProductionCost, 100);
  assert.equal(result.details.unallocatedCost, 90);
  assert.equal(result.details.pondRows[0].total, 10);
  assert.equal(result.details.missingCostCount, 1);
  assert.equal(result.details.missingRevenueAmountCount, 1);
});
test('COGS export uses isolated styles, escaped data, and explicit unavailable margin', () => {
  const { prepareCOGSData, generateCOGSHTML } = load(path.join(__dirname, 'generated/mobileCogsReport.ts'));
  const cogs = buildCogsReport(base());
  const data = prepareCOGSData('This Month', '2026-09-01', '2026-09-30', '<script>alert(1)</script>', 50, 100, 20, 30, 10, 0, { '<bad>': 150 }, 'USD', '$', cogs.details);
  assert.equal(data.totalCOGS, 190);
  const html = generateCOGSHTML(data, { backgroundBase64: '', logoBase64: '' }, 'en');
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('cogs-page'));
  assert.ok(!html.includes('class="section"'));
  assert.ok(html.includes('Gross Profit Margin</span><strong>N/A'));
  assert.ok(html.includes('COGS by pond'));
  assert.ok(html.includes('Revenue reconciliation'));
  assert.ok(html.includes('Unallocated production costs'));
});


test('reused physical pond identities cannot receive costs from another cycle', () => {
  const result = buildCogsReport({ ...base(), cycleScope: 'all',
    feedUsage: [record({ pondId: 'p1', pondCycleId: 'old-cycle-pond', totalCost: 90 })],
  });
  assert.equal(result.details.unallocatedCost, 90);
  assert.equal(result.details.pondRows.reduce((sum, row) => sum + row.total, 0), 0);
});

test('financial PDFs enable lossless compression and preserve PNG rendering', () => {
  const exporter = fs.readFileSync(path.join(__dirname, 'mobilePdfExport.ts'), 'utf8');
  const page = fs.readFileSync(path.join(__dirname, '../app/dashboard/reports/financial/page.tsx'), 'utf8');
  assert.match(exporter, /compress = true/);
  assert.match(exporter, /image: \{ type: 'png' \}/);
  assert.match(exporter, /jsPDF: \{\s*compress,/);
  assert.match(page, /compress: true/);
});


test('COGS/kg includes main and sub-grade harvest and production carry-forward', () => {
  const { prepareCOGSData, generateCOGSHTML } = load(path.join(__dirname, 'generated/mobileCogsReport.ts'));
  const cogs = buildCogsReport({ ...base(), feedUsage: [record({ pondId: 'p1', totalCost: 100 })],
    harvests: [{ id: 'h1', date: '2026-09-09', cycleId: 'c1', ponds: [{ pondId: 'p1', biomass: 8, price: 20, subBiomass: 2, subPrice: 10 }] }],
  });
  assert.equal(cogs.details.harvestedKg, 10);
  const data = prepareCOGSData('Period', '2026-09-01', '2026-09-09', 'Test', 30, cogs.purchases, cogs.directLabor, cogs.directMaterials, 10, cogs.revenue, cogs.categoryBreakdown, 'USD', '$', cogs.details);
  assert.equal(data.totalCOGS / cogs.details.harvestedKg, 12);
  const html = generateCOGSHTML(data, { backgroundBase64: '', logoBase64: '' }, 'en');
  assert.ok(html.includes('COGS per kg of harvested shrimp</span><strong>$ 12.00 / kg'));
  const empty = { ...data, details: { ...cogs.details, harvestedKg: 0 } };
  assert.ok(generateCOGSHTML(empty, { backgroundBase64: '', logoBase64: '' }, 'en').includes('COGS per kg of harvested shrimp</span><strong>N/A'));
});

test('harvest/revenue matching preserves exact semantics for duplicates, voided/out-of-period harvests, orphans, boundaries, and scoped datasets', () => {
  const input = {
    ponds: [
      { id: 'p1', pondName: 'A1', pondCycleId: 'pc1', cycleId: 'c1', cycleName: 'Cycle 1' },
      { id: 'p2', pondName: 'A2', pondCycleId: 'pc2', cycleId: 'c1', cycleName: 'Cycle 1' },
      { id: 'p3', pondName: 'B1', pondCycleId: 'pc3', cycleId: 'c2', cycleName: 'Cycle 2' },
    ],
    expenses: [
      { date: '2026-09-01', category: 'Labor', amount: 120, pondAllocations: [{ pondId: 'p1', pondCycleId: 'pc1', amount: 50 }, { pondId: 'p3', pondCycleId: 'pc3', amount: 70 }] },
    ],
    feedUsage: [
      { date: '2026-09-01', pondId: 'p1', totalCost: 40 }, // cycle inferred from pond
      { date: '2026-09-30', pondId: 'p2', pondCycleId: 'pc2', cycleId: 'c1', totalCost: 60 },
      { date: '2026-10-01', pondId: 'p1', cycleId: 'c1', totalCost: 999 }, // outside period end
    ],
    additiveUsage: [],
    harvests: [
      // Duplicate id: first entry is out of period (2026-08-31), second is in period (2026-09-10).
      // Revenue reference lookup must still match the first input harvest before period filtering.
      { id: 'dup', date: '2026-08-31', cycleId: 'c1', ponds: [{ pondId: 'p1', biomass: 10, price: 10 }] },
      { id: 'dup', date: '2026-09-10', cycleId: 'c1', ponds: [{ pondId: 'p2', biomass: 5, price: 10 }] },
      // Voided harvest in period: excluded from harvest reconciliation, still visible in input.harvests lookup.
      { id: 'voided', voided: true, date: '2026-09-12', cycleId: 'c1', ponds: [{ pondId: 'p1', biomass: 4, price: 25 }] },
      // Normal multi-pond harvest with duplicate sales (one valid, one invalid amount).
      { id: 'h-dup-sale', date: '2026-09-15', cycleId: 'c1', ponds: [{ pondId: 'p1', biomass: 10, price: 10 }, { pondId: 'p2', biomass: 5, price: 20 }] },
      // Direct-pond revenue carrying a harvest reference must still link during harvest reconciliation.
      { id: 'h-direct', date: '2026-09-20', cycleId: 'c1', ponds: [{ pondId: 'p2', biomass: 8, price: 10 }] },
      // Harvest whose only matching revenue is non-operating income (excluded from revenues -> missing sale).
      { id: 'h-nonop', date: '2026-09-22', cycleId: 'c1', ponds: [{ pondId: 'p1', biomass: 2, price: 15 }] },
      // Harvest with zero sales and no linked revenue (not counted as missing).
      { id: 'h-zero', date: '2026-09-25', cycleId: 'c1', ponds: [{ pondId: 'p1', biomass: 0, price: 10 }] },
      // Harvest in another cycle (c2) must be ignored in c1 scope.
      { id: 'h-other', date: '2026-09-18', cycleId: 'c2', ponds: [{ pondId: 'p3', biomass: 10, price: 50 }] },
    ],
    revenues: [
      { date: '2026-09-10', cycleId: 'c1', amount: 100, reference: 'HARVEST-dup', category: 'Shrimp Sales' },
      { date: '2026-09-12', cycleId: 'c1', amount: 100, reference: 'HARVEST-voided', category: 'Shrimp Sales' },
      { date: '2026-09-15', cycleId: 'c1', amount: 200, reference: 'HARVEST-h-dup-sale', category: 'Shrimp Sales' },
      { date: '2026-09-15', cycleId: 'c1', amount: 'not-a-number', reference: 'HARVEST-h-dup-sale', category: 'Shrimp Sales' },
      { date: '2026-09-20', pondId: 'p2', amount: 80, reference: 'HARVEST-h-direct', category: 'Shrimp Sales' }, // cycle inferred from pondId
      { date: '2026-09-22', cycleId: 'c1', amount: 30, reference: 'HARVEST-h-nonop', category: 'Loan Received' },
      { date: '2026-09-26', cycleId: 'c1', amount: 45, reference: 'HARVEST-missing-id', category: 'Shrimp Sales' }, // orphan harvest ref
      { date: '2026-09-27', cycleId: 'c1', amount: 25, reference: 'MANUAL-REF-1', category: 'Shrimp Sales' }, // fallback non-harvest ref
      { date: '2026-09-28', cycleId: 'c1', amount: 15, category: 'Shrimp Sales' }, // missing ref
      { date: '2026-09-28', cycleId: 'c1', amount: 999, voided: true, reference: 'HARVEST-h-nonop', category: 'Shrimp Sales' }, // voided revenue
      { date: '2026-08-31', cycleId: 'c1', amount: 999, reference: 'HARVEST-h-nonop', category: 'Shrimp Sales' }, // before start boundary
      { date: '2026-09-18', cycleId: 'c2', amount: 500, reference: 'HARVEST-h-other', category: 'Shrimp Sales' }, // other cycle
    ],
    cycleScope: 'c1',
    scopeLabel: 'Cycle 1',
    startDateKey: '2026-09-01',
    endDateKey: '2026-09-30',
    normalizeCategory: value => value,
  };

  const result = buildCogsReport(input);
  assert.equal(result.totalProductionCost, 150);
  assert.equal(result.revenue, 565);
  assert.deepEqual(
    result.details.pondRows.map(row => ({ pondId: row.pondId, total: row.total, revenue: row.revenue, harvestedKg: row.harvestedKg })),
    [
      { pondId: 'p1', total: 90, revenue: 300, harvestedKg: 12 },
      { pondId: 'p2', total: 60, revenue: 180, harvestedKg: 18 },
    ],
  );
  assert.equal(result.details.unallocatedCost, 0);
  assert.equal(result.details.unallocatedRevenue, 85); // 45 orphan + 25 manual + 15 no-ref
  assert.equal(result.details.revenueRecordCount, 7);
  assert.equal(result.details.missingRevenueAmountCount, 1);
  assert.equal(result.details.harvestSales, 360); // dup(in-period:50) + h-dup-sale(200) + h-direct(80) + h-nonop(30) + h-zero(0)
  assert.equal(result.details.harvestedKg, 30);
  assert.equal(result.details.linkedHarvestRevenue, 380); // dup(100) + h-dup-sale(200+0) + h-direct(80)
  assert.equal(result.details.missingHarvestRevenueCount, 1); // h-nonop
  assert.equal(result.details.mismatchedHarvestRevenueCount, 1); // dup in-period sales 50 vs linked 100
  assert.equal(result.details.duplicateHarvestRevenueCount, 1); // h-dup-sale has 2 linked revenues (valid + invalid)
});

test('partial and reconnected pond/harvest datasets reconcile identically across open-start boundaries', () => {
  const result = buildCogsReport({
    ponds: [
      { id: 'p1', pondName: 'P1', pondCycleId: 'pc-new', cycleId: 'c2', cycleName: 'Cycle 2' },
    ],
    expenses: [],
    feedUsage: [
      { date: '2026-08-15', pondId: 'p1', pondCycleId: 'pc-old', cycleId: 'c1', totalCost: 75 },
      { date: '2026-09-10', pondId: 'p1', pondCycleId: 'pc-new', cycleId: 'c2', totalCost: 125 },
    ],
    additiveUsage: [],
    harvests: [
      { id: 'old-h', date: '2026-08-20', cycleId: 'c1', ponds: [{ pondId: 'p1', pondCycleId: 'pc-old', biomass: 20, price: 5 }] },
      { id: 'new-h', date: '2026-09-20', cycleId: 'c2', ponds: [{ pondId: 'p1', pondCycleId: 'pc-new', biomass: 30, price: 6 }] },
    ],
    revenues: [
      { date: '2026-08-20', cycleId: 'c1', amount: 100, reference: 'HARVEST-old-h', category: 'Shrimp Sales' },
      { date: '2026-09-20', cycleId: 'c2', amount: 180, reference: 'HARVEST-new-h', category: 'Shrimp Sales' },
    ],
    cycleScope: 'all',
    scopeLabel: 'All',
    startDateKey: null,
    endDateKey: '2026-09-30',
    normalizeCategory: value => value,
  });

  assert.equal(result.totalProductionCost, 200);
  assert.equal(result.details.unallocatedCost, 75);
  assert.equal(result.revenue, 280);
  assert.equal(result.details.unallocatedRevenue, 100);
  assert.equal(result.details.pondRows[0].total, 125);
  assert.equal(result.details.pondRows[0].revenue, 180);
  assert.equal(result.details.pondRows[0].harvestedKg, 30);
  assert.equal(result.details.harvestSales, 280);
  assert.equal(result.details.linkedHarvestRevenue, 280);
  assert.equal(result.details.missingHarvestRevenueCount, 0);
  assert.equal(result.details.mismatchedHarvestRevenueCount, 0);
});

test('harvest and revenue matching uses O(N) reference reads instead of nested O(H * R) scans', () => {
  const count = 400;
  const ponds = Array.from({ length: 40 }, (_, i) => ({ id: `p${i}`, pondName: `P${i}`, cycleId: 'c1' }));
  const harvests = Array.from({ length: count }, (_, i) => ({
    id: `h${i}`,
    date: '2026-09-15',
    cycleId: 'c1',
    ponds: [{ pondId: ponds[i % ponds.length].id, biomass: 100, price: 5 }],
  }));
  const revenues = harvests.map(harvest => ({
    date: harvest.date,
    cycleId: harvest.cycleId,
    amount: 500,
    reference: `HARVEST-${harvest.id}`,
    category: 'Shrimp Sales',
  }));
  revenues.push({
    date: '2026-09-16',
    cycleId: 'c1',
    amount: 500,
    reference: 'HARVEST-h0',
    category: 'Shrimp Sales',
  });
  revenues.push({
    date: '2026-09-17',
    cycleId: 'c1',
    amount: 90,
    reference: 'HARVEST-orphan',
    category: 'Shrimp Sales',
  });

  let referenceReads = 0;
  for (const row of revenues) {
    const value = row.reference;
    Object.defineProperty(row, 'reference', {
      enumerable: true,
      get() {
        referenceReads++;
        return value;
      },
    });
  }

  const result = buildCogsReport({
    ponds,
    expenses: [],
    revenues,
    feedUsage: [],
    additiveUsage: [],
    harvests,
    cycleScope: 'all',
    scopeLabel: 'All',
    startDateKey: '2026-09-01',
    endDateKey: '2026-09-30',
    normalizeCategory: value => value,
  });

  assert.equal(result.revenue, count * 500 + 590);
  assert.equal(result.details.harvestSales, count * 500);
  assert.equal(result.details.linkedHarvestRevenue, (count + 1) * 500);
  assert.equal(result.details.duplicateHarvestRevenueCount, 1);
  assert.equal(result.details.mismatchedHarvestRevenueCount, 1);
  assert.equal(result.details.unallocatedRevenue, 90);
  // Nested scans perform ~240,000+ reads here; per-report Map indexing reads each reference at most once.
  assert.ok(referenceReads <= revenues.length, `expected <= ${revenues.length} reference reads, got ${referenceReads}`);
});

test('report sorts cycles then ponds with one lazy numeric collator per report', t => {
  const ponds = [
    ['Cycle 10', 'Pond 1'], ['Cycle 2', 'Pond 10'], ['Cycle 02', 'Pond 2'],
    ['Cycle 2', 'Pond 02'], ['Å', 'Z'], ['Z', 'Å'], ['Z', 'Z'],
  ].map(([cycleName, pondName], i) => ({ id: String(i), cycleName, pondName }));
  const input = { ...base(), cycleScope: 'all', ponds };
  const Original = Intl.Collator;
  let locale;
  const collator = t.mock.method(Intl, 'Collator', function (requested, options) {
    return new Original(requested ?? locale, options);
  });
  buildCogsReport({ ...input, ponds: ponds.slice(0, 1) });
  assert.equal(collator.mock.callCount(), 0);
  for (locale of ['en', 'sv']) {
    const expected = [...ponds].sort((a, b) =>
      a.cycleName.localeCompare(b.cycleName, locale, { numeric: true }) ||
      a.pondName.localeCompare(b.pondName, locale, { numeric: true }));
    assert.deepEqual(buildCogsReport(input).details.pondRows.map(row => row.pondId), expected.map(p => p.id));
  }
  assert.equal(collator.mock.callCount(), 2);
});

test('report keeps numeric cycle and pond order when Collator is unavailable', t => {
  t.mock.property(Intl, 'Collator', undefined);
  const ponds = [
    { id: 'a', cycleName: 'Cycle 10', pondName: 'Pond 1' },
    { id: 'b', cycleName: 'Cycle 2', pondName: 'Pond 10' },
    { id: 'c', cycleName: 'Cycle 2', pondName: 'Pond 2' },
  ];
  const report = buildCogsReport({ ...base(), cycleScope: 'all', ponds });
  assert.deepEqual(report.details.pondRows.map(row => row.pondId), ['c', 'b', 'a']);
});
