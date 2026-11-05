// Exports real browser downloads using synthetic records; never touches farm data.
// Run with the Node version in .nvmrc. PDFs and layout evidence stay in output/.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
require('./register-typescript.cjs');
const ts = require('typescript');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const { PDF_REPORT_STYLES } = require('../shared/pdfReportStyles.ts');
const i18n = require('../shared/pdfReportI18n.ts');
const { escapeReportText } = require('../shared/reportingIntegrity.ts');
const { generateProfitLossHTML } = require('../web/src/lib/generated/mobileProfitLossReport.ts');
const { generateCashFlowHTML } = require('../web/src/lib/generated/mobileCashFlowReport.ts');
const { generateCOGSHTML, prepareCOGSData } = require('../web/src/lib/generated/mobileCogsReport.ts');
const { generateTransactionHistoryHTML, prepareTransactionHistoryData } = require('../web/src/lib/generated/mobileTransactionHistoryReport.ts');
const { generateSamplingReportHTML } = require('../web/src/lib/generated/mobileSamplingReport.ts');
const { generateCycleReportHtml } = require('../web/src/lib/generated/mobileCycleReport.ts');
const { buildDailyOperationsReport, generateDailyOperationsReportHTML } = require('../shared/dailyOperationsReport.ts');
const { generateManualLabReportHTML } = require('../web/src/lib/manualLabReport.ts');
const styles = require('../shared/pdfReportStyles.ts');
const money = n => `$ ${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
function extracted(file, start, end, name, bindings) {
  const source = read(file), code = source.slice(source.indexOf(start), source.indexOf(end));
  return new Function(...Object.keys(bindings), ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText + `\nreturn ${name};`)(...Object.values(bindings));
}
const generatePondReportHTML = extracted('app/services/pondReportExportService.ts', 'const generatePondReportHTML =', 'export const exportPondReportPDF', 'generatePondReportHTML', { ...i18n, ...styles });
const generateProjectionHTML = extracted('web/src/app/dashboard/projections/page.tsx', '  const generateProjectionHTML =', '  const handleExport =', 'generateProjectionHTML', { ...i18n, PDF_REPORT_STYLES, currentLanguage: 'en', formatCurrency: money, formatNullableCurrency: n => n == null ? 'N/A' : money(n), escapeReportText });
const base64 = file => fs.readFileSync(path.join(root, 'assets/pdf', file)).toString('base64');
const portrait = { backgroundBase64: base64('shrimply-pdf-background-portrait.png'), logoBase64: base64('shrimply-logo.png') };
const landscape = { ...portrait, backgroundBase64: base64('shrimply-pdf-background.png') };
const long = 'North Eastern Coastal Aquaculture Operations and Sustainable Production Research Division';
function fixtures(stress, language = 'en', useIos = false) {
  const count = stress ? 36 : 4;
  const companyName = stress ? `${long} - ${long}` : 'Shrimply Demonstration Farm';
  const pondName = i => stress && i < 3 ? `Pond ${i + 1} - ${long}` : `Pond A${i + 1}`;
  const supplier = stress ? long : 'Coastal Hatchery';
  const entries = Object.fromEntries(Array.from({ length: stress ? 36 : 3 }, (_, i) => [stress && i < 3 ? `Category ${i + 1}: ${long} ${long}` : stress ? `Production category ${i + 1}` : ['Feed', 'Seed', 'Utilities'][i], 1200 + i]));
  const base = { period: 'Custom', startDate: '2026-10-01', endDate: '2026-10-31', companyName, currencyCode: 'USD', currencySymbol: '$' };
  const revenueRows = stress ? entries : { 'Shrimp sales': 100000 };
  const costRows = stress ? entries : { Feed: 18000, Seed: 6000, Utilities: 6000 };
  const overheadRows = stress ? entries : { Labor: 8000, Administration: 2000 };
  const sum = rows => Object.values(rows).reduce((a, b) => a + b, 0);
  const revenue = sum(revenueRows), cost = sum(costRows), overhead = sum(overheadRows);

  const ponds = Array.from({ length: count }, (_, i) => ({ pondNumber: pondName(i), supplier, stockingDate: '2026-08-01', area: 0.3, initialStock: 300000, density: 100, samplingHistory: [0, 1].map((j) => ({ samplingNumber: j + 1, samplingDate: '2026-10-30', doc: 90, mbw: 20 + j * 2, adg: 0.3, size: 45, sr: 90, biomass: 6000, feedCumulative: 8500, fcr: 1.4, mortality: 120, mortalityPercentage: 0.04 })), latestLabStatus: { sampleDate: '2026-10-30', status: 'watch', mainIssue: stress && i === 0 ? `${long} ${long}` : 'Review water quality trend', keyRisks: [stress && i === 0 ? `${long} `.repeat(5) : 'Alkalinity requires review'], recommendations: [stress && i === 0 ? 'Review the source records and compare results with the next laboratory sample. '.repeat(20) : 'Compare with the next lab sample.'] } }));
  const daily = buildDailyOperationsReport({ companyName, reportDate: '2026-10-31', generatedBy: stress ? long : 'Farm Manager', ponds: ponds.map((p, i) => ({ id: `p${i}`, pondName: p.pondNumber, pondArea: 3000, docStart: '2026-08-01', initialPopulation: 300000, samplings: [{ date: '2026-10-31', phMorning: 7.8, phEvening: 8.1, temperatureMorning: 28, temperatureEvening: 30, salinity: 18, doMorning: 5.2, doEvening: 6.3, ammonia: 0.01, waterAppearanceMorning: stress && i < 3 ? 'Light green water with moderate suspended particles and even colour' : 'Green', waterAppearanceEvening: stress && i < 3 ? 'Dark green water with even colour across the pond surface' : 'Green', waterQualityRecordedByName: stress && i < 3 ? long : 'Manager' }] })) });
  const cyclePonds = ponds.map((p, i) => ({ id: `p${i}`, pondName: p.pondNumber, supplier, doc: 90, area: 3000, initialPopulation: 300000, initialWeight: 0.01, latestMbw: 22, previousMbw: 20, mbwTrend: [10, 14, 18, 22], finalHarvestMbw: 22, averageHarvestMbw: 21, productivityKgPerHa: 20000, totalFeedUsed: 8400, hasFinalHarvest: i < count - (stress ? 8 : 1), isNonHarvestClosure: i >= count - (stress ? 8 : 1), closureReason: stress ? 'Disease investigation and water quality review' : 'other', harvestedBiomass: i < count - (stress ? 8 : 1) ? 6000 : 0, harvestedPopulation: i < count - (stress ? 8 : 1) ? 270000 : 0, actualSurvivalRate: 90, actualFcr: 1.4 }));
  const total = count * 6000;
  const cycleBiomass = cyclePonds.reduce((n, pond) => n + pond.harvestedBiomass, 0);
  const cyclePopulation = cyclePonds.reduce((n, pond) => n + pond.harvestedPopulation, 0);
  const report = { cycle: { cycleName: stress ? long : 'October Production Cycle', status: 'closed', stockingStartDate: '2026-08-01', closedAt: '2026-10-31' }, ponds: cyclePonds, harvestRecords: [{ id: 'h1' }], notes: [], totals: { pondCount: count, totalArea: 3000 * count, initialPopulation: 300000 * count, harvestedPopulation: cyclePopulation, harvestedBiomass: cycleBiomass, harvestRevenue: cycleBiomass * 5, averageHarvestMbw: 21, costs: { feed: 12000, additives: 2000, maintenance: 1000, manualExpenses: 3000, total: 18000 }, grossProfit: cycleBiomass * 5 - 18000, costPerKg: 18000 / cycleBiomass, revenuePerKg: 5, profitPerKg: 5 - 18000 / cycleBiomass, yieldTonPerHa: 20, overallActualSurvivalRate: cyclePopulation / (300000 * count) * 100, actualFcr: 1.4, sampledPondCount: count, samplingCoverage: 100, waterQualityPondCount: count, waterQualityRecordCount: count } };
  const details = { basis: 'consumption', scopeLabel: stress ? long : 'All cycles', pondRows: ponds.map((p, i) => ({ pondId: `p${i}`, pondName: p.pondNumber, cycleName: stress && i < 3 ? long : 'October Cycle', feed: 1000, additives: 200, labor: 300, other: 100, total: 1600, revenue: 30000, harvestedKg: 6000 })), unallocatedCost: 0, unallocatedRevenue: 0, revenueRecordCount: count, harvestSales: total * 5, harvestedKg: total, linkedHarvestRevenue: total * 5, missingHarvestRevenueCount: 0, mismatchedHarvestRevenueCount: 0, duplicateHarvestRevenueCount: 0, missingCostCount: 0, missingRevenueAmountCount: 0, excludedExpenseAmount: 0 };
  const transactions = Array.from({ length: stress ? 45 : 5 }, (_, i) => ({ id: `transaction-${i}`, date: '2026-10-15', category: stress && i < 3 ? long : 'Feed', item: stress ? long : 'Feed pellets', description: stress ? 'Detailed recorded purchase, supplier invoice, allocation and delivery reference. '.repeat(i === 0 ? 20 : 4) : 'Recorded feed delivery', reference: `INV-${i}`, amount: 1500 + i, settlements: [{ id: `payment-${i}`, date: '2026-10-15', amount: 1000 }] }));
  const costs = { feed: 1000, additives: 200, generalExpenses: 300 };
  return [
    { name: 'profit-loss', html: generateProfitLossHTML({ ...base, totalRevenue: revenue, revenueBreakdown: revenueRows, totalCOGS: cost, cogsBreakdown: costRows, grossProfit: revenue - cost, totalOPEX: overhead, opexBreakdown: overheadRows, operatingIncome: revenue - cost - overhead, totalOtherExpenses: 1000, otherExpenseBreakdown: { Interest: 1000 }, netProfit: revenue - cost - overhead - 1000 }, portrait, language, useIos), orientation: 'portrait' },
    { name: 'cash-flow', html: generateCashFlowHTML({ ...base, openingBalance: 10000, basisNote: stress ? 'Only confirmed recorded payments. '.repeat(18) : 'Only confirmed recorded payments.', operatingActivities: { cashFromSales: 100000, cashFromCustomers: 1000, paymentToSuppliers: 10000, paymentForExpenses: 5000, otherOperatingCash: 500 }, investingActivities: { saleOfAssets: 2000, saleOfInvestments: 1500, purchaseOfAssets: 4000, purchaseOfInvestments: 1000 }, financingActivities: { loansReceived: 5000, capitalContributed: 3000, loanRepayments: 1000, dividendsPaid: 500, ownerWithdrawals: 300 } }, portrait, language, useIos), orientation: 'portrait' },
    { name: 'cogs', html: generateCOGSHTML(prepareCOGSData(base.period, base.startDate, base.endDate, companyName, 0, 1000 * count, 300 * count, 300 * count, 0, 30000 * count, stress ? entries : { 'Feed consumed': 1000 * count, Labor: 300 * count, 'Additives consumed': 300 * count }, 'USD', '$', details), portrait, language, useIos), orientation: 'portrait' },
    { name: 'transactions', html: generateTransactionHistoryHTML(prepareTransactionHistoryData(base.period, base.startDate, base.endDate, companyName, 1000000, transactions, [], 'USD', '$'), portrait, language, useIos), orientation: 'portrait' },
    { name: 'sampling', html: generateSamplingReportHTML({ farmName: companyName, block: stress ? long : 'Block A', technician: stress ? long : 'Farm Manager', reportDate: '2026-10-31', reportPeriod: 'October 2026', companyName, ponds }, landscape, language, useIos), orientation: 'landscape', separate: true },
    { name: 'daily-operations', html: generateDailyOperationsReportHTML(daily, landscape, language, useIos), orientation: 'landscape', separate: true },
    ...['water_quality', 'plankton', 'combined'].map(type => ({ name: type === 'water_quality' ? 'mineral-lab' : type === 'plankton' ? 'plankton-lab' : 'combined-lab', html: generateManualLabReportHTML({ farmName: companyName, labName: stress ? long : 'Coastal Laboratory', reportType: type, sampleDate: '2026-10-31', pondResults: ponds.map((p, i) => ({ pondId: `p${i}`, pondCode: p.pondNumber, doc: 90, waterQuality: { salinityCustomer: 18, salinityLab: 18, alkalinityTotal: 130, hardnessCa: 400, hardnessMg: 1200 }, plankton: { chlorophytaSpecies: stress && i === 0 ? 'Chlorella vulgaris and Scenedesmus species observed in the sample. '.repeat(12) : 'Chlorella vulgaris', chlorophytaCellPerMl: 120000, diatomCellPerMl: 80000 } })) }, landscape), orientation: 'landscape', separate: true })),
    { name: 'cycle', html: generateCycleReportHtml({ report, companyName, formatCurrency: money, language }, portrait.backgroundBase64, portrait.logoBase64, useIos), orientation: 'portrait', separate: true },
    { name: 'pond-summary', html: generatePondReportHTML({ companyName, reportDate: '2026-10-31', totalPonds: count, totalArea: count * 3000, totalBiomass: total, avgSR: 90, ponds: ponds.map(p => ({ name: p.pondNumber, area: 3000, density: 100, doc: 90, population: 270000, biomass: 6000, sr: '90', fcr: '1.4', waterQuality: { doMorning: '5.2', doEvening: '6.3', phMorning: '7.8', phEvening: '8.1', transparency: '30', salinity: '18' } })) }, language, useIos), orientation: 'portrait', flowing: true },
    { name: 'projection', html: generateProjectionHTML({ companyName, pondName: pondName(0), futureDoc: 100, projectedMbwG: 25, projectedBiomassKg: 6500, confidenceScore: 0.8, assumedSurvivalPercent: 90, projectedFcr: 1.4, survivalConfidence: 'Moderate', marketSizeRisk: 'Review market prices', insight: stress ? 'Review the latest sampling, feed, mortality and market records before choosing a harvest date. '.repeat(80) : 'Compare the next sampling result before deciding.', risks: Array.from({ length: stress ? 25 : 2 }, () => ({ severity: 'watch', summary: stress ? long : 'Confirm market prices before harvest.' })), operatingComparison: { decision: 'review_data', decisionReason: stress ? long.repeat(3) : 'Review current data before choosing a harvest date.', costsToDate: costs, futureCosts: costs, todayOperatingProfit: 10000, todayRevenue: 20000, bestOperatingProfit: 12000, bestRevenue: 25000, currentSizeCountPerKg: 45, feedDailyIncreaseRatePercent: 1, dailyMortalityRatePercent: 0.01, mortalityRecordedDays: 10, bestTargetSizeCountPerKg: 40, bestDaysFromNow: 10 } }), orientation: 'portrait', a4: true },
  ];
}

async function main() {
  const output = path.join(root, 'output/pdf/unified-reports');
  const auditOnly = process.argv.includes('--audit-only');
  const nativeLayout = process.argv.includes('--native-layout');
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const results = [];
  try {
    const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 1000 } });
    const page = await context.newPage();
    const compiled = ts.transpileModule(read('web/src/lib/mobilePdfExport.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const variants = process.argv.includes('--normal-only') ? [false] : process.argv.includes('--stress-only') ? [true] : [false, true];
    for (const stress of variants) for (const report of fixtures(stress, process.env.PDF_LANGUAGE || 'en', nativeLayout)) {
      if (process.env.PDF_REPORT_FILTER && !new RegExp(process.env.PDF_REPORT_FILTER).test(report.name)) continue;
      const name = `${report.name}-${stress ? 'stress' : 'normal'}`;
      await page.setContent('<html><head><style>' + read('web/src/app/globals.css').split('\n').slice(1).join('\n') + '</style></head><body></body></html>');
      await page.addScriptTag({ path: path.join(root, 'web/node_modules/html2pdf.js/dist/html2pdf.bundle.min.js') });
      await page.addScriptTag({ path: path.join(root, 'web/node_modules/html2canvas/dist/html2canvas.min.js') });
      await page.addScriptTag({ path: path.join(root, 'web/node_modules/jspdf/dist/jspdf.umd.min.js') });
      await page.evaluate(({ compiled, auditOnly }) => {
        window.scanReport = root => {
          const pages = [...root.querySelectorAll('.pdf-page')];
          const issues = [];
          for (const [index, page] of pages.entries()) {
            const p = page.getBoundingClientRect();
            const footer = page.querySelector('.footer,footer');
            const bottom = footer ? footer.getBoundingClientRect().top : p.bottom - 20;
            for (const el of page.querySelectorAll('td,th,.title,.cogs-title,.report-row,.analysis-line,.cogs-note,.note,.notes,.analysis-list li,.data-quality,.section-note,.basis,.signals,.growth-grid,.company-name,.cogs-company,.farm-info,.metadata,.shell header p,.cogs-meta,.summary-card strong,.line-item,.projection-shell p,.orson-box li')) {
              const box = el.getBoundingClientRect();
              if (box.bottom > bottom + 1 && !footer?.contains(el)) issues.push({ page: index + 1, type: 'bottom', tag: el.className || el.tagName, text: el.textContent.trim().slice(0, 100), bottom: Math.round(box.bottom - bottom) });
              if (box.right > p.right + 1 || box.left < p.left - 1 || el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0) issues.push({ page: index + 1, type: 'width', tag: el.className || el.tagName, text: el.textContent.trim().slice(0, 100) });
            }
          }
          for (const el of root.querySelectorAll('h1,h2,h3,.title,.cogs-title,p,td,th,li,span,label,svg text')) {
            if (!getComputedStyle(el).fontFamily.startsWith('Arial')) issues.push({ type: 'font', text: el.textContent.trim().slice(0, 80), font: getComputedStyle(el).fontFamily });
          }
          const title = root.querySelector('.title,.cogs-title,h1');
          const titleStyle = title && getComputedStyle(title);
          return { pages: pages.length, issues, title: titleStyle && { font: titleStyle.fontFamily, size: titleStyle.fontSize, weight: titleStyle.fontWeight, color: titleStyle.color } };
        };
        const realHtml2pdf = window.html2pdf;
        const html2pdf = () => { if (auditOnly) return { from(el) { window.reportAudit = window.scanReport(el); return this; }, set() { return this; }, async save() {} }; const w = realHtml2pdf(); const from = w.from; w.from = function(el) { window.reportAudit = window.scanReport(el); return from.call(this, el); }; return w; };
        const exports = {};
        new Function('exports', 'require', compiled)(exports, name => {
          if (name === 'html2pdf.js') return { __esModule: true, default: html2pdf };
          if (name === 'html2canvas') return { __esModule: true, default: async (el, options) => { window.reportAudit = window.scanReport(el.parentElement); if (auditOnly) { const canvas = document.createElement('canvas'); canvas.width = 1; canvas.height = 1; return canvas; } return window.html2canvas(el, options); } };
          if (name === 'jspdf') return auditOnly ? { jsPDF: class { addPage() {} addImage() {} save() {} } } : window.jspdf;
          throw Error(name);
        });
        window.reportExporter = exports;
      }, { compiled, auditOnly });
      if (nativeLayout && !report.flowing) {
        await page.setViewportSize(report.orientation === 'landscape' ? { width: 792, height: 612 } : { width: 612, height: 792 });
        await page.setContent(report.html);
        const audit = await page.evaluate(() => window.scanReport(document.body));
        results.push({ name, ...audit });
      } else if (report.flowing) {
        // The Pond export uses the native print path. Projection's HTML is also
        // checked with real print pagination so long notes remain searchable.
        await page.setContent(report.html);
        await page.emulateMedia({ media: 'print' });
        const file = path.join(output, `${name}.pdf`);
        if (!auditOnly) await page.pdf({ path: file, format: report.a4 ? 'A4' : 'Letter', printBackground: true, preferCSSPageSize: true, margin: { top: '20px', bottom: '20px' } });
        const audit = await page.evaluate(() => ({ pages: null, issues: [...document.querySelectorAll('td,th,.title')].filter(e => e.scrollWidth > e.clientWidth + 2).map(e => ({ type: 'width', text: e.textContent.slice(0, 80) })) }));
        results.push({ name, ...audit });
      } else {
        const downloadPromise = auditOnly ? Promise.resolve(null) : page.waitForEvent('download', { timeout: 600000 });
        downloadPromise.catch(() => {});
        await page.evaluate(async report => { await window.reportExporter.downloadMobilePdf({ html: report.html, filename: report.name + '.pdf', orientation: report.orientation, renderPagesSeparately: report.separate, paperFormat: report.a4 ? 'a4' : 'letter' }); }, report);
        const download = await downloadPromise;
        if (download) await download.saveAs(path.join(output, `${name}.pdf`));
        const audit = await page.evaluate(() => window.reportAudit);
        assert.ok(audit.title.font.startsWith('Arial'), `${name}: wrong font ${audit.title.font}`);
        assert.equal(audit.title.size, '24px', `${name}: title size`);
        results.push({ name, ...audit });
      }
      fs.writeFileSync(path.join(output, nativeLayout ? 'native-layout-results.json' : auditOnly ? 'audit-results.json' : 'layout-results.json'), JSON.stringify(results, null, 2));
      console.log(`${name}: ${results.at(-1).pages ?? 'print'} pages, ${results.at(-1).issues.length} layout issues`);
    }
  } finally { await browser.close(); }
  const issues = results.flatMap(r => r.issues.map(i => ({ report: r.name, ...i })));
  if (issues.length) { console.log(JSON.stringify(issues.slice(0, 45), null, 2)); process.exitCode = 1; }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
