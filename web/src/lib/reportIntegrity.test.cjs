/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'), test = require('node:test'), ts = require('typescript');
const root = path.resolve(__dirname, '../../..'), cache = new Map();
function load(file) {
  file = path.resolve(file);
  if (!path.extname(file)) file += fs.existsSync(file + '.ts') ? '.ts' : '.js';
  if (cache.has(file)) return cache.get(file).exports;
  const m = { exports: {} }; cache.set(file, m);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  new Function('module', 'exports', 'require', js)(m, m.exports, name => name.startsWith('.') ? load(path.resolve(path.dirname(file), name)) : require(name));
  return m.exports;
}
const integrity = load(root + '/shared/reportingIntegrity.ts');
const snapshots = load(root + '/shared/reportSnapshots.ts');
const cycle = load(root + '/web/src/lib/cycleReport.ts');
const projection = load(root + '/shared/harvestProfitability.ts');
const daily = load(root + '/shared/dailyOperationsReport.ts');
const transactions = load(root + '/web/src/lib/generated/mobileTransactionHistoryReport.ts');
const pond = { id: 'p1', pondName: 'P1', cycleId: 'c1', docStart: '2026-08-01', initialPopulation: 100000, initialWeight: 0.5, pondArea: 1000, samplings: [] };
const base = { cycle: { id: 'c1', cycleName: 'C1', status: 'closed', closedAt: '2026-09-09' }, ponds: [pond], harvestRecords: [], feeds: [], additives: [], expenses: [], assets: [], includeComparison: false };
const assets = { backgroundBase64: '', logoBase64: '' };
test('cycle PDF leaves zero-denominator margin, cost shares, and unit economics unavailable', () => {
  const { generateCycleReportHtml } = load(root + '/web/src/lib/generated/mobileCycleReport.ts');
  const report = cycle.buildWebCycleReport(base);
  const html = generateCycleReportHtml({ report, companyName: 'Test', formatCurrency: value => `Rp ${value}`, language: 'en' }, '', '');
  assert.match(html, /<label>Gross margin<\/label><b>N\/A<\/b>/);
  for (const label of ['Cost per kg', 'Revenue per kg', 'Profit per kg']) assert.ok(html.includes(`<label>${label}</label><b>N/A</b>`));
  assert.doesNotMatch(html, /<td>100%<\/td>/);
  assert.match(html, /<label>Overall actual SR<\/label><b>N\/A<\/b>/);
  assert.match(html, /<label>Overall survival<\/label><b>N\/A<\/b>/);
  const finalHarvestReport = { ...report, ponds: report.ponds.map(pond => ({ ...pond, hasFinalHarvest: true })), totals: { ...report.totals, overallActualSurvivalRate: 85, harvestRevenue: 100, grossProfit: -20 } };
  const finalHarvestHtml = generateCycleReportHtml({ report: finalHarvestReport, companyName: 'Test', formatCurrency: String, language: 'en' }, '', '');
  assert.match(finalHarvestHtml, /<label>Overall survival<\/label><b>85%<\/b>/);
  assert.match(finalHarvestHtml, /<label>Gross margin<\/label><b>-20%<\/b><span class="signal bad">Review/);
});
test('zero recorded cash flow does not imply positive flow or a liquidity assessment', () => {
  const { generateCashFlowHTML } = load(root + '/web/src/lib/generated/mobileCashFlowReport.ts');
  const html = generateCashFlowHTML({ period: 'Test', startDate: '2026-10-01', endDate: '2026-10-29', companyName: 'Test', openingBalance: 0, operatingActivities: { cashFromSales: 0, cashFromCustomers: 0, paymentToSuppliers: 0, paymentForExpenses: 0, otherOperatingCash: 0 }, investingActivities: { purchaseOfAssets: 0, saleOfAssets: 0, purchaseOfInvestments: 0, saleOfInvestments: 0 }, financingActivities: { loansReceived: 0, loanRepayments: 0, capitalContributed: 0, dividendsPaid: 0, ownerWithdrawals: 0 }, currencyCode: 'IDR', currencySymbol: 'Rp' }, assets, 'en');
  assert.match(html, /net operating cash flow was zero/);
  assert.match(html, /Liquidity cannot be assessed/);
  assert.doesNotMatch(html, /generated positive cash flow|largest cash movement driver was/);
  assert.doesNotMatch(html, /class="section"|class="summary-item highlight"/);
});
test('profit and loss does not claim zero margins or safe cost ratios without revenue', () => {
  const { generateProfitLossHTML } = load(root + '/web/src/lib/generated/mobileProfitLossReport.ts');
  const data = { period: 'Test', startDate: '2026-10-01', endDate: '2026-10-29', companyName: 'Test', totalRevenue: 0, revenueBreakdown: {}, totalCOGS: 100, cogsBreakdown: { Feed: 100 }, grossProfit: -100, totalOPEX: 0, opexBreakdown: {}, operatingIncome: -100, totalOtherExpenses: 0, otherExpenseBreakdown: {}, netProfit: -100, currencyCode: 'IDR', currencySymbol: 'Rp' };
  const html = generateProfitLossHTML(data, assets, 'en');
  assert.equal((html.match(/class="amount">N\/A/g) || []).length, 3);
  assert.doesNotMatch(html, /did not exceed the high-risk threshold/);
  assert.match(html, /no positive revenue was recorded/);
  const withRevenue = generateProfitLossHTML({ ...data, totalRevenue: 1000, grossProfit: 900, operatingIncome: 900, netProfit: 900 }, assets, 'en');
  assert.match(withRevenue, /90\.00%/);
  assert.match(withRevenue, /did not exceed the high-risk threshold/);
});
test('cycle costs count Finance maintenance once and exclude capital and financing', () => {
  const report = cycle.buildWebCycleReport({ ...base, assets: [{ maintenanceHistory: [{ cycleId: 'c1', cost: 100 }] }], expenses: [{ cycleId: 'c1', category: 'Repairs', amount: 100 }, { cycleId: 'c1', category: 'Equipment', amount: 500 }, { cycleId: 'c1', category: 'Loan Payment', amount: 300 }] });
  assert.equal(report.totals.costs.total, 100);
  assert.equal(report.totals.costs.maintenance, 100);
  assert.ok(report.notes.some(note => note.key === 'maintenancePosting'));
});
test('cycle honors explicit ownership and signed stored corrections', () => {
  const usageHistory = [{ cycleId: 'c2', pondId: 'p1', quantity: 10, totalCost: 100 }, { cycleId: 'c1', quantity: 10, totalCost: 100 }, { cycleId: 'c1', quantity: -2, totalCost: -20 }];
  assert.equal(cycle.buildWebCycleReport({ ...base, feeds: [{ usageHistory }] }).totals.costs.feed, 80);
  assert.equal(integrity.savedUsageCost({ totalCost: 0, quantity: 10, unitPrice: 2 }), 0);
  assert.ok(Number.isNaN(integrity.savedUsageCost({ quantity: 10 })));
});
test('projection excludes manufacture transfers and includes only treatment application', () => {
  const costs = projection.buildPondProfitabilityCostSnapshot({ pond, ponds: [pond], feeds: [], additives: [{ usageHistory: [{ id: 'prep', date: '2026-08-10', source: 'treatmentMixProduction', quantity: 10, totalCost: 100 }, { id: 'apply', date: '2026-08-10', pondId: 'p1', cycleId: 'c1', source: 'treatmentMixApplication', quantity: 10, totalCost: 100 }] }], expenses: [{ id: 'capital', date: '2026-08-10', category: 'Equipment', amount: 500 }], startDate: '2026-08-01', endDate: '2026-09-09', timeZone: 'UTC' });
  assert.equal(costs.costsToDate.additives, 100); assert.equal(costs.costsToDate.generalExpenses, null, 'no recorded operating expense remains unknown rather than becoming zero');
});
test('historical snapshots exclude later harvests and future post-harvest state', () => {
  const harvests = [{ date: '2026-09-01', ponds: [{ pondId: 'p1', biomass: 400, size: 50 }] }];
  const current = { ...pond, totalHarvestedPopulation: 20000, totalHarvestedBiomass: 400, postHarvestBaselineDate: '2026-09-01', postHarvestRemainingBiomass: 900 };
  const before = snapshots.buildPondReportSnapshot(current, '2026-08-10', harvests, 'UTC');
  assert.equal(before.totalHarvestedPopulation, 0); assert.equal(before.postHarvestRemainingBiomass, null);
  assert.equal(snapshots.buildPondReportSnapshot(current, '2026-09-02', harvests, 'UTC').totalHarvestedPopulation, 20000);
  assert.throws(() => snapshots.buildPondReportSnapshot(current, '2026-08-10', [], 'UTC'), /history is missing/);
});
test('historical DOC respects farm date keys and midcycle baseline', () => {
  assert.equal(snapshots.reportCalculationOptions(pond, '2026-08-10', 'America/Los_Angeles').currentDoc, 9);
  assert.equal(snapshots.reportCalculationOptions({ ...pond, baselineDate: '2026-08-08', baselineDoc: 50 }, '2026-08-10', 'Asia/Jakarta').currentDoc, 52);
});
test('daily reports retain DO-only observations, measured zero ammonia, and dated populations', () => {
  const harvests = [{ date: '2026-09-01', ponds: [{ pondId: 'p1', biomass: 400, size: 50 }] }];
  const source = { ...pond, totalHarvestedPopulation: 20000, samplings: [{ date: '2026-08-10', doMorning: 3, doEvening: 4, ammonia: 0 }] };
  const report = daily.buildDailyOperationsReport({ reportDate: '2026-08-10', ponds: [source], harvests, timeZone: 'UTC' });
  assert.equal(report.siponRows[0].estimatedPopulation, 100000);
  assert.equal(report.waterQualityRows[0].doMorning, '3'); assert.equal(report.waterQualityRows[0].ammonia, '0');
  assert.ok(snapshots.pondExistsOnReportDate({ ...pond, cycleEndedAt: '2026-09-01' }, '2026-08-10'));
  assert.equal(snapshots.pondExistsOnReportDate({ ...pond, cycleEndedAt: '2026-09-01' }, '2026-09-02'), false);
});
test('register opening position uses recorded amounts, matching cycle and excluding voids', () => {
  const revenues = [{ date: '2026-08-01', amount: 100, voided: true }, { date: '2026-08-01', amount: '200', cycleId: 'c1' }, { date: '2026-08-01', amount: 300, cycleId: 'c2' }];
  assert.equal(integrity.transactionOpeningPosition({ revenues, expenses: [], startDateKey: '2026-09-01', cycleScope: 'c1' }), 200);
  assert.equal(integrity.transactionOpeningPosition({ revenues, expenses: [], startDateKey: '2026-09-01', cycleScope: 'all' }), 500);
});
test('transaction PDF includes source detail and confirmed/outstanding payments without changing totals', () => {
  const data = transactions.prepareTransactionHistoryData('Custom', '2026-09-01', '2026-09-09', 'Farm', 200, [{ id: 'e1', date: '2026-09-01', amount: 100, item: 'Feed pellets', reference: 'INVOICE-123', paymentType: 'Unconfirmed', settlements: [{ id: 'paid', date: '2026-09-02', amount: 40 }] }], [], 'USD', '$');
  const html = transactions.generateTransactionHistoryHTML(data, assets, 'en');
  assert.match(html, /Feed pellets/); assert.match(html, /INVOICE-123/); assert.match(html, /Confirmed: \$ 40\.00/); assert.match(html, /Outstanding: \$ 60\.00/);
  assert.doesNotMatch(html, /Unconfirmed/); assert.equal(data.closingBalance, 100);
});
test('projection template escapes untrusted report text before DOM insertion', () => {
  const source = fs.readFileSync(root + '/web/src/app/dashboard/projections/page.tsx', 'utf8');
  const { generateProjectionHTML } = load(root + '/web/src/app/dashboard/projections/projectionReport.ts');
  const costs = { feed: 1, additives: 1, generalExpenses: 1 };
  const html = generateProjectionHTML({ pondName: '<Farm>', companyName: '<Company>', insight: '<img src=x onerror=alert(1)>', operatingComparison: { decision: 'review_data', decisionReason: '<Reason>', costsToDate: costs, futureCosts: costs, feedDailyIncreaseRatePercent: 1, dailyMortalityRatePercent: 0.01 } }, 'en', value => value == null ? 'N/A' : String(value));
  assert.doesNotMatch(html, /<img src=x/); assert.match(html, /&lt;img src=x/); assert.match(html, /&lt;Farm&gt;/);
  assert.match(source, /if \(!canExportReports \|\| !selectedPond/);
});

test('register rejects missing amounts and invalid payments, and excludes voided rows', () => {
  const prepare = (expenses) => transactions.prepareTransactionHistoryData('Custom', '2026-09-01', '2026-09-09', 'Farm', 0, expenses, [], 'USD', '$');
  assert.throws(() => prepare([{ id: 'bad', date: '2026-09-01', amount: null }]), /amount is missing/);
  assert.throws(() => prepare([{ id: 'bad', date: '2026-09-01', amount: 10, settlements: [{ id: 'p', date: '2026-09-01', amount: 20 }] }]), /invalid payment/);
  assert.equal(prepare([{ id: 'credit', date: '2026-09-01', amount: -10 }]).totalExpenses, -10);
  assert.equal(prepare([{ id: 'void', date: '2026-09-01', amount: 10, voided: true }]).transactions.length, 0);
});

test('daily PDF paginates all ponds with repeating headings and complete page numbering', () => {
  const report = daily.buildDailyOperationsReport({ reportDate: '2026-08-10', ponds: Array.from({ length: 25 }, (_, i) => ({ ...pond, id: `p${i}`, pondName: `QA pond ${i}`, samplings: [{ date: '2026-08-10', doMorning: 4, ammonia: 0 }] })) });
  const html = daily.generateDailyOperationsReportHTML(report, assets, 'en');
  assert.equal((html.match(/class="pdf-page/g) || []).length, 7);
  assert.match(html, /QA pond 24/);
  assert.match(html, /7 of 7/);
});

test('new accounting labels and the maintenance basis are localized as complete phrases', () => {
  const i18n = load(root + '/shared/pdfReportI18n.ts');
  const note = 'Maintenance includes Finance entries only. Asset maintenance history is not added again; post each maintenance cost once in Finance.';
  assert.match(i18n.localizePdfHtml(`<p>${note}</p>`, 'id'), /Biaya pemeliharaan hanya mencakup/);
  assert.doesNotMatch(i18n.localizePdfHtml(`<p>${note}</p>`, 'id'), /includes Finance/);
  assert.equal(i18n.localizePdfText('Recorded Income', 'id'), 'Pendapatan Tercatat');
});

test('an interim cycle report preserves ended pond results alongside active ponds', () => {
  const report = cycle.buildWebCycleReport({ ...base,
    cycle: { ...base.cycle, status: 'active', closedAt: undefined },
    ponds: [{ ...pond, cycleStatus: 'ended', cycleEndedAt: '2026-09-09', cycleEndReason: 'harvested' },
      { ...pond, id: 'p2', pondName: 'P2', cycleStatus: 'active' }],
    harvestRecords: [{ id: 'h1', cycleId: 'c1', date: '2026-09-09', ponds: [{ pondId: 'p1', harvestType: 'final', biomass: '100', size: '100', price: '10' }] }],
  });
  assert.equal(report.cycle.status, 'active');
  assert.equal(report.ponds.find(p => p.id === 'p1').status, 'ended');
  assert.equal(report.ponds.find(p => p.id === 'p1').harvestedBiomass, 100);
  assert.equal(report.ponds.find(p => p.id === 'p2').status, 'active');
  assert.ok(report.notes.some(n => n.key === 'cycleNotClosed'));
});

test('pond report includes only its own harvest, feed and saved expense allocations', () => {
  const ponds = [{ ...pond, cycleStatus: 'ended' }, { ...pond, id: 'p2', pondName: 'P2', cycleStatus: 'active' }];
  const report = cycle.buildWebCycleReport({ ...base, ponds, pondId: 'p1', cycle: { ...base.cycle, status: 'active' },
    harvestRecords: [{ id: 'h1', cycleId: 'c1', date: '2026-09-09', ponds: [{ pondId: 'p1', biomass: '100', price: '10', size: '100' }, { pondId: 'p2', biomass: '900', price: '20', size: '100' }] }],
    feeds: [{ usageHistory: [{ cycleId: 'c1', pondId: 'p1', totalCost: 10, quantity: 1 }, { cycleId: 'c1', pondId: 'p2', totalCost: 80, quantity: 1 }, { cycleId: 'c1', totalCost: 30, quantity: 1 }] }],
    expenses: [{ cycleId: 'c1', category: 'Salary', amount: 100, pondAllocations: [{ pondId: 'p1', cycleId: 'c1', amount: 40 }, { pondId: 'p2', cycleId: 'c1', amount: 60 }] }, { cycleId: 'c1', category: 'Salary', amount: 500 }],
  });
  assert.equal(report.ponds.length, 1);
  assert.equal(report.totals.harvestRevenue, 1000);
  assert.equal(report.totals.costs.feed, 10);
  assert.equal(report.totals.costs.manualExpenses, 40);
  assert.equal(report.totals.costs.total, 50);
});

test('multiple selected ponds combine their shares once and exclude other ponds and unallocated bills', () => {
  const ponds = ['p1','p2','p3'].map(id => ({ ...pond, id, pondName: id }));
  const input = { ...base, ponds, pondIds: ['p1','p2','p2'],
    harvestRecords: [{ id: 'h', cycleId: 'c1', date: '2026-09-01', ponds: ponds.map((p, i) => ({ pondId: p.id, biomass: String((i + 1) * 100), price: '10', size: '100' })) }],
    feeds: [{ usageHistory: ponds.map((p, i) => ({ cycleId: 'c1', pondId: p.id, quantity: 1, totalCost: (i + 1) * 10 })) }],
    expenses: [{ cycleId:'c1', category:'Salary', amount:600, pondAllocations: [{pondId:'p1',cycleId:'c1',amount:100},{pondId:'p2',cycleId:'c1',amount:200},{pondId:'p3',cycleId:'c1',amount:300}] }, {cycleId:'c1',category:'Salary',amount:999}],
  };
  const report = cycle.buildWebCycleReport(input);
  assert.deepEqual(report.ponds.map(p => p.id), ['p1','p2']);
  assert.equal(report.totals.harvestRevenue,3000);
  assert.equal(report.totals.costs.feed,30);
  assert.equal(report.totals.costs.manualExpenses,300);
  assert.equal(report.totals.costs.total,330);
  const empty = cycle.buildWebCycleReport({...input,pondIds:[]});
  assert.equal(empty.ponds.length,0);
  assert.equal(empty.totals.harvestRevenue,0);
  assert.equal(empty.totals.costs.total,0);
});

test('large cycle PDFs keep every pond and move long reviews to a complete extra page', () => {
  const { generateCycleReportHtml } = load(root + '/web/src/lib/generated/mobileCycleReport.ts');
  const ponds = Array.from({ length: 24 }, (_, index) => ({
    ...pond, id: `p${index}`, pondName: `North Block Grow-out ${index + 1}`,
    supplier: 'Long hatchery supplier name', cycleStatus: 'ended',
    ...(index >= 18 ? { cycleEndReason: 'disease' } : {}),
  }));
  const harvestRecords = ponds.slice(0, 18).map((item, index) => ({
    id: `h${index}`, date: '2026-09-09', cycleId: 'c1',
    ponds: [{ pondId: item.id, harvestType: 'final', biomass: 400, size: 50, price: 65000 }],
  }));
  const report = cycle.buildWebCycleReport({ ...base, ponds, harvestRecords });
  const html = generateCycleReportHtml({
    report: { ...report, pondScopeName: ponds.map(item => item.pondName).join(', ') },
    companyName: 'Test & Farm', language: 'en', formatCurrency: value => `Rp ${value}`,
  }, '', '');
  const pages = html.split('<div class="pdf-page">').slice(1);
  assert.equal(pages.length, 10);
  assert.doesNotMatch(pages[0], /<div class="overview-columns">/);
  assert.match(pages[1], /Closure review/);
  assert.match(pages[1], /Survival review/);
  ponds.forEach(item => assert.ok(html.includes(`<td>${item.pondName}</td>`), item.pondName));
  assert.equal((html.match(/24 Ponds<\/p>/g) || []).length, pages.length);
  assert.ok(!html.includes(report.ponds.map(item => item.pondName).join(', ')));
  assert.match(html, /Test &amp; Farm/);
  assert.match(html, /Page 10 of 10/);
  const localized = generateCycleReportHtml({ report: { ...report, pondScopeName: 'Selection' }, companyName: 'Test', language: 'id', formatCurrency: String }, '', '');
  assert.match(localized, /24 Kolam/);
});


test('cycle PDF distinguishes recorded losses and break-even margins from missing revenue', () => {
  const { generateCycleReportHtml } = load(root + '/web/src/lib/generated/mobileCycleReport.ts');
  const report = cycle.buildWebCycleReport(base);
  for (const [revenue, profit, status] of [[100, -20, 'Review'], [100, 0, 'Watch'], [0, -20, 'No data']]) {
    const html = generateCycleReportHtml({
      report: { ...report, totals: { ...report.totals, harvestRevenue: revenue, grossProfit: profit } },
      companyName: 'Test', language: 'en', formatCurrency: String,
    }, '', '');
    assert.match(html, new RegExp(`<label>Gross margin</label><b>[^<]+</b><span class="signal [^"]+">${status}</span>`));
  }
});

test('sampling reports distinguish the consultant from the farm technician', () => {
  const { generateSamplingReportHTML } = load(root + '/web/src/lib/generated/mobileSamplingReport.ts');
  const report = {
    farmName: 'Farm', companyName: 'Company', technician: 'Name', reportPeriod: 'October',
    reportDate: '2026-10-22', block: 'Block', ponds: [{ pondNumber: 'A1', stockingDate: '2026-10-01',
      supplier: '-', initialStock: 10000, density: 50, area: 200, samplingHistory: [] }],
  };
  assert.match(generateSamplingReportHTML(report, assets, 'en'), /Technician:<\/strong> Name/);
  const consultant = { ...report, preparedByConsultant: true };
  assert.match(generateSamplingReportHTML(consultant, assets, 'en'), /Consultant:<\/strong> Name/);
  assert.doesNotMatch(generateSamplingReportHTML(consultant, assets, 'en'), /No confirmed lab analysis/);
  assert.match(generateSamplingReportHTML(consultant, assets, 'id'), /Konsultan:<\/strong> Name/);
});

test('cash flow closing row distinguishes a deficit from an equal positive balance in print', () => {
  const { generateCashFlowHTML } = load(root + '/web/src/lib/generated/mobileCashFlowReport.ts');
  for (const [paymentForExpenses, expected] of [[30, '($ 10.00)'], [10, '$ 10.00'], [20, '$ 0.00']]) {
    const html = generateCashFlowHTML({
      period: 'Test', startDate: '2026-10-01', endDate: '2026-10-29', companyName: 'Test',
      openingBalance: 20, currencyCode: 'USD', currencySymbol: '$',
      operatingActivities: { cashFromSales: 0, cashFromCustomers: 0, paymentToSuppliers: 0, paymentForExpenses, otherOperatingCash: 0 },
      investingActivities: { purchaseOfAssets: 0, saleOfAssets: 0, purchaseOfInvestments: 0, saleOfInvestments: 0 },
      financingActivities: { loansReceived: 0, loanRepayments: 0, capitalContributed: 0, dividendsPaid: 0, ownerWithdrawals: 0 },
    }, assets, 'en');
    const amount = html.match(/Cash at End of Period<\/span>\s*<div>\s*<span class="amount [^"]+">([^<]+)</);
    assert.equal(amount?.[1].trim(), expected);
  }
});
