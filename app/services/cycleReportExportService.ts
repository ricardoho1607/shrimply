import { PDF_REPORT_STYLES, paginatePdfRows, pdfTextLines } from '../../shared/pdfReportStyles';
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import type { CycleReport, CycleReportPond } from './cycleReportService';
import {
  formatPdfDate,
  formatPdfNumber,
  localizePdfHtml,
  localizePdfText,
  type PdfLanguage,
} from '../../shared/pdfReportI18n';

const PDF_BACKGROUND_ASSET = require('../../assets/pdf/shrimply-pdf-background-portrait.png');
const PDF_LOGO_ASSET = require('../../assets/pdf/shrimply-logo.png');

type ExportCycleReportInput = {
  report: CycleReport;
  companyName: string;
  formatCurrency: (amount: number) => string;
  language: PdfLanguage;
};

const loadBase64Asset = async (assetModule: number) => {
  const asset = Asset.fromModule(assetModule);
  await asset.downloadAsync();
  const uri = asset.localUri || asset.uri;
  if (!uri) throw new Error('Unable to resolve Cycle Report PDF asset.');
  return FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
};

const safeNumber = (value: number, digits = 0, language: PdfLanguage = 'en') =>
  Number.isFinite(value) ? formatPdfNumber(value, language, { maximumFractionDigits: digits }) : '-';

const escapeHtml = (value: unknown) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const renderSparkline = (values: number[]) => {
  const valid = values.filter((value) => Number.isFinite(value) && value > 0);
  if (valid.length === 0) return '<span class="no-trend">No valid MBW trend</span>';
  const width = 78;
  const height = 24;
  const minimum = Math.min(...valid);
  const maximum = Math.max(...valid);
  const range = maximum - minimum || 1;
  const points = valid.map((value, index) => {
    const x = valid.length === 1 ? width / 2 : (index / (valid.length - 1)) * width;
    const y = height - 3 - (((value - minimum) / range) * (height - 6));
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  return `<svg class="sparkline" viewBox="0 0 ${width} ${height}" role="img" aria-label="Recent MBW movement"><polyline points="${points}" fill="none" stroke="#0F4C75" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
};

const reviewTone = (value: number, good: number, watch: number, lowerIsBetter = false) => {
  if (!Number.isFinite(value)) return { label: 'No data', tone: 'neutral' };
  if (lowerIsBetter) {
    if (value <= good) return { label: 'Strong', tone: 'good' };
    if (value <= watch) return { label: 'Watch', tone: 'watch' };
    return { label: 'Review', tone: 'bad' };
  }
  if (value >= good) return { label: 'Strong', tone: 'good' };
  if (value >= watch) return { label: 'Watch', tone: 'watch' };
  return { label: 'Review', tone: 'bad' };
};

const renderPondRow = (pond: CycleReportPond, language: PdfLanguage) => `
  <tr>
    <td>${escapeHtml(pond.pondName)}</td><td>${escapeHtml(pond.supplier || '-')}</td>
    <td>${safeNumber(pond.doc, 0, language)}</td><td>${pond.hasFinalHarvest ? `${safeNumber(pond.finalHarvestMbw, 2, language)} g` : '-'}</td>
    <td>${pond.averageHarvestMbw > 0 ? `${safeNumber(pond.averageHarvestMbw, 2, language)} g` : '-'}</td>
    <td>${safeNumber(pond.harvestedBiomass, 1, language)} kg</td><td>${safeNumber(pond.harvestedPopulation, 0, language)}</td>
    <td>${pond.hasFinalHarvest ? `${safeNumber(pond.actualSurvivalRate, 1, language)}%` : '-'}</td>
    <td>${pond.hasFinalHarvest && pond.actualFcr > 0 ? safeNumber(pond.actualFcr, 2, language) : '-'}</td>
  </tr>`;

const renderClosureRow = (pond: CycleReportPond, language: PdfLanguage) => `
  <tr>
    <td>${escapeHtml(pond.pondName)}</td><td>${escapeHtml(pond.supplier || '-')}</td>
    <td><span class="reason">${escapeHtml(pond.closureReason || 'other')}</span></td>
    <td>${safeNumber(pond.doc, 0, language)}</td><td>${pond.latestMbw > 0 ? `${safeNumber(pond.latestMbw, 2, language)} g` : '-'}</td>
    <td>${safeNumber(pond.harvestedBiomass, 1, language)} kg</td>
  </tr>`;

export const generateCycleReportHtml = (
  { report, companyName, formatCurrency, language }: ExportCycleReportInput,
  backgroundBase64: string,
  logoBase64: string,
  useIosPrintLayout = false,
) => {
  const printPageSize = useIosPrintLayout ? '612px 792px' : '8.5in 11in';
  const printPageWidth = useIosPrintLayout ? '100%' : '8.5in';
  const printPageHeight = useIosPrintLayout ? '100%' : '11in';
  const safeNumber = (value: number, digits = 0) =>
    Number.isFinite(value) ? formatPdfNumber(value, language, { maximumFractionDigits: digits }) : '-';
  const formatDate = (value?: string) =>
    value ? formatPdfDate(value, language, { day: '2-digit', month: 'short', year: 'numeric' }) : '-';
  const pondRow = (pond: CycleReportPond) => renderPondRow(pond, language);
  const closureRow = (pond: CycleReportPond) => renderClosureRow(pond, language);
  const harvested = report.ponds.filter((pond) => !pond.isNonHarvestClosure && (pond.hasFinalHarvest || pond.harvestedBiomass > 0));
  const closures = report.ponds.filter((pond) => pond.isNonHarvestClosure);
  const harvestedPages = paginatePdfRows(harvested, 220, pond => Math.max(42, Math.max(pdfTextLines(pond.pondName, 12), pdfTextLines(pond.supplier, 16)) * 14 + 20));
  const pondPages: { harvested: CycleReportPond[]; closures: CycleReportPond[] }[] = harvested.length
    ? harvestedPages.map(items => ({ harvested: items, closures: [] })) : [];
  if (closures.length) paginatePdfRows(closures, 220, pond => Math.max(42,
    Math.max(pdfTextLines(pond.pondName, 12), pdfTextLines(pond.supplier, 16), pdfTextLines(pond.closureReason, 12)) * 14 + 20,
  )).forEach(items => pondPages.push({ harvested: [], closures: items }));
  if (!pondPages.length) pondPages.push({ harvested: [], closures: [] });

  const totalPopulation = report.ponds.reduce((sum, pond) => sum + pond.harvestedPopulation, 0);
  const totalInitialPopulation = report.ponds.reduce((sum, pond) => sum + pond.initialPopulation, 0);
  const overallSr = totalInitialPopulation > 0 ? (totalPopulation / totalInitialPopulation) * 100 : 0;
  const margin = report.totals.harvestRevenue > 0 ? (report.totals.grossProfit / report.totals.harvestRevenue) * 100 : Number.NaN;
  const marginLabel = Number.isFinite(margin) ? `${safeNumber(margin, 1)}%` : 'N/A';
  const perKg = (value: number) => report.totals.harvestedBiomass > 0 ? escapeHtml(formatCurrency(value)) : 'N/A';
  const hasFinalHarvest = report.ponds.some((pond) => pond.hasFinalHarvest);
  const survival = hasFinalHarvest ? (report.totals.overallActualSurvivalRate || overallSr) : Number.NaN;
  const survivalLabel = Number.isFinite(survival) ? `${safeNumber(survival, 1)}%` : 'N/A';
  const survivalSignal = reviewTone(survival, 85, 75);
  const fcrSignal = reviewTone(report.totals.actualFcr > 0 ? report.totals.actualFcr : Number.NaN, 1.5, 1.8, true);
  const marginSignal = reviewTone(margin, 20, 0);
  const samplingSignal = reviewTone(report.totals.samplingCoverage, 90, 70);
  const signals = [
    ['Harvest yield', `${safeNumber(report.totals.yieldTonPerHa, 2)} t/ha`, 'Recorded', 'neutral'],
    ['Overall survival', survivalLabel, survivalSignal.label, survivalSignal.tone],
    ['Actual FCR', report.totals.actualFcr > 0 ? safeNumber(report.totals.actualFcr, 2) : '-', fcrSignal.label, fcrSignal.tone],
    ['Average harvest MBW', report.totals.averageHarvestMbw > 0 ? `${safeNumber(report.totals.averageHarvestMbw, 2)} g` : '-', report.totals.averageHarvestMbw > 0 ? 'Recorded' : 'No data', 'neutral'],
    ['Gross margin', marginLabel, marginSignal.label, marginSignal.tone],
    ['Sampling coverage', `${safeNumber(report.totals.samplingCoverage, 0)}%`, samplingSignal.label, samplingSignal.tone],
  ] as const;
  const comparisonRows = report.comparison ? [
    ['Yield', report.totals.yieldTonPerHa, report.comparison.yieldTonPerHa, 't/ha', 2, false],
    ['Survival', survival, report.comparison.overallActualSurvivalRate, '%', 1, false],
    ['FCR', report.totals.actualFcr, report.comparison.actualFcr, '', 2, true],
    ['Average MBW', report.totals.averageHarvestMbw, report.comparison.averageHarvestMbw, 'g', 2, false],
    ['Gross margin', margin, report.comparison.grossMargin, '%', 1, false],
  ] as const : [];
  const renderComparisonRow = ([label, current, previous, unit, digits, lowerIsBetter]: typeof comparisonRows[number]) => {
    if (!Number.isFinite(current) || !Number.isFinite(previous)) {
      return `<div class="comparison-row"><span>${label}</span><b>${Number.isFinite(current) ? `${safeNumber(current, digits)} ${unit}` : 'N/A'}</b><em>${Number.isFinite(previous) ? `${safeNumber(previous, digits)} ${unit}` : 'N/A'}</em><u class="neutral">N/A</u></div>`;
    }
    const delta = current - previous;
    const isBetter = lowerIsBetter ? delta < 0 : delta > 0;
    const deltaClass = Math.abs(delta) < 0.005 ? 'neutral' : isBetter ? 'good' : 'bad';
    const deltaLabel = `${delta >= 0 ? '+' : ''}${safeNumber(delta, digits)}${unit ? ` ${unit}` : ''}`;
    return `<div class="comparison-row"><span>${label}</span><b>${safeNumber(current, digits)}${unit ? ` ${unit}` : ''}</b><em>${safeNumber(previous, digits)}${unit ? ` ${unit}` : ''}</em><u class="${deltaClass}">${deltaLabel}</u></div>`;
  };
  const priorities: { tone: 'bad' | 'watch' | 'good'; title: string; finding: string; action: string }[] = [];
  if (closures.length > 0) priorities.push({ tone: 'bad', title: 'Closure review', finding: `${closures.length} non-harvest closure${closures.length === 1 ? '' : 's'} recorded.`, action: 'Review the recorded cause and prevention steps before the next stocking.' });
  const highFcrPonds = harvested.filter((pond) => pond.actualFcr > 1.8);
  if (highFcrPonds.length > 0) priorities.push({ tone: 'watch', title: 'Feed efficiency', finding: `${highFcrPonds.length} pond${highFcrPonds.length === 1 ? '' : 's'} exceeded the 1.80 FCR review level.`, action: 'Check feed logs, biomass estimates, and harvest linkage.' });
  const lowSurvivalPonds = harvested.filter((pond) => pond.hasFinalHarvest && pond.actualSurvivalRate > 0 && pond.actualSurvivalRate < 75);
  if (lowSurvivalPonds.length > 0) priorities.push({ tone: 'bad', title: 'Survival review', finding: `${lowSurvivalPonds.length} pond${lowSurvivalPonds.length === 1 ? '' : 's'} finished below 75% actual survival.`, action: 'Review mortality, water records, and stocking quality.' });
  if (report.totals.samplingCoverage < 90) priorities.push({ tone: 'watch', title: 'Sampling coverage', finding: `${safeNumber(report.totals.samplingCoverage, 0)}% of ponds have valid MBW sampling.`, action: 'Complete missing MBW records before comparing growth performance.' });
  if (report.totals.grossProfit < 0) priorities.push({ tone: 'bad', title: 'Profitability review', finding: 'Recorded cycle costs exceeded recorded harvest revenue.', action: 'Reconcile selling prices and every cycle-linked expense.' });
  if (priorities.length === 0) priorities.push({ tone: 'good', title: 'No major review flags', finding: 'The available records did not trigger the cycle screening checks.', action: 'Confirm results against farm targets before the next stocking decision.' });
  const growthPonds = [...report.ponds]
    .filter((pond) => pond.mbwTrend.length > 0)
    .sort((a, b) => b.harvestedBiomass - a.harvestedBiomass)
    .slice(0, 4);

  // Longer reviews need their own page instead of being clipped by the fixed print area.
  const separateReviewPage = priorities.length > 1 || Boolean(report.comparison);
  const review = `
    <div class="overview-columns"><section><h3>Previous cycle comparison</h3>${report.comparison ? `<p class="section-note">Current vs ${escapeHtml(report.comparison.cycleName)}</p><div class="comparison-head"><span>Metric</span><b>Current</b><em>Previous</em><u>Change</u></div><div class="comparison">${comparisonRows.map(renderComparisonRow).join('')}</div>` : '<p>No completed earlier cycle was available for comparison.</p>'}</section><section><h3>Priority review and next action</h3><div class="priorities">${priorities.slice(0, 3).map((item) => `<div><i class="${item.tone}"></i><p><b>${item.title}</b><span>${item.finding}</span><em>${item.action}</em></p></div>`).join('')}</div></section></div>
    <p class="threshold-note">Review signals use screening levels, not farm targets. Strong: survival 85% or higher, FCR 1.50 or lower, margin 20% or higher, and sampling coverage 90% or higher.</p>`;

  const overview = `
    <h2>1. Cycle Overview</h2>
    <div class="meta"><div><label>Cycle name</label><b>${escapeHtml(report.cycle.cycleName)}</b></div><div><label>Start date</label><b>${formatDate(report.cycle.stockingStartDate || report.cycle.plannedStartDate)}</b></div><div><label>End date</label><b>${formatDate(report.cycle.closedAt || report.cycle.stockingEndDate)}</b></div><div><label>Ponds / area</label><b>${report.totals.pondCount} / ${safeNumber(report.totals.totalArea)} m2</b></div></div>
    <div class="metrics"><div class="metric"><label>Total harvested biomass</label><strong>${safeNumber(report.totals.harvestedBiomass, 1)} kg</strong><small>Recorded partial and final harvests</small></div><div class="metric"><label>Total harvested revenue</label><strong>${escapeHtml(formatCurrency(report.totals.harvestRevenue))}</strong><small>Recorded harvest sales</small></div><div class="metric"><label>Total recorded cycle cost</label><strong>${escapeHtml(formatCurrency(report.totals.costs.total))}</strong><small>Feed, additives, maintenance and general</small></div><div class="metric"><label>Estimated gross profit</label><strong>${escapeHtml(formatCurrency(report.totals.grossProfit))}</strong><small>Revenue minus recorded cycle costs</small></div></div>
    <h3>Executive performance snapshot</h3><div class="signals">${signals.map(([label, value, status, tone]) => `<div><label>${label}</label><b>${value}</b><span class="signal ${tone}">${status}</span></div>`).join('')}</div>
    ${separateReviewPage ? '' : review}`;

  const pondBodies = pondPages.map((page, index) => `
    <h2>2. Pond Performance${index ? ' - Continued' : ''}</h2>
    ${index === 0 ? `<div class="summary-strip"><div><label>Total biomass</label><b>${safeNumber(report.totals.harvestedBiomass, 1)} kg</b></div><div><label>Harvested population</label><b>${safeNumber(totalPopulation)}</b></div><div><label>Overall actual SR</label><b>${survivalLabel}</b></div></div>` : ''}
    ${index === 0 ? `<h3>Recent MBW movement</h3>${growthPonds.length ? `<div class="growth-grid">${growthPonds.map((pond) => `<div><b>${escapeHtml(pond.pondName)}</b>${renderSparkline(pond.mbwTrend)}<span>${pond.previousMbw > 0 ? `${safeNumber(pond.previousMbw, 2)} g` : '-'} to ${pond.latestMbw > 0 ? `${safeNumber(pond.latestMbw, 2)} g` : '-'}</span><em>${safeNumber(pond.productivityKgPerHa / 1_000, 2)} t/ha yield</em></div>`).join('')}</div>` : '<p class="empty-note">No valid MBW trend was available.</p>'}` : ''}
    ${page.harvested.length ? `<h3>Harvested ponds</h3><table class="pond-table"><colgroup><col style="width:13%"/><col style="width:18%"/><col style="width:6%"/><col style="width:8%"/><col style="width:8%"/><col style="width:13%"/><col style="width:14%"/><col style="width:10%"/><col style="width:10%"/></colgroup><thead><tr><th>Pond</th><th>Supplier</th><th>DOC</th><th>Final MBW</th><th>Average MBW</th><th>Harvested biomass</th><th>Harvested population</th><th>Actual SR</th><th>Actual FCR</th></tr></thead><tbody>${page.harvested.map(pondRow).join('')}</tbody></table>` : ''}
    ${page.closures.length ? `<h3 class="closure-title">Non-Harvest Closures</h3><table class="closure-table"><colgroup><col style="width:14%"/><col style="width:26%"/><col style="width:16%"/><col style="width:8%"/><col style="width:18%"/><col style="width:18%"/></colgroup><thead><tr><th>Pond</th><th>Supplier</th><th>Reason</th><th>DOC</th><th>Last sampled MBW</th><th>Partial harvest</th></tr></thead><tbody>${page.closures.map(closureRow).join('')}</tbody></table>` : ''}
    ${index === pondPages.length - 1 ? `<section class="basis"><h3>Calculation basis</h3><p><b>Final harvest MBW:</b> Latest Final Harvest only; Partial Harvest MBW does not replace pond MBW.<br/><b>Average MBW:</b> Biomass-weighted average across all Partial and Final Harvest records.<br/><b>Harvest totals:</b> Sum of every Partial and Final Harvest linked to the pond cycle.<br/><b>Actual SR:</b> Harvested population divided by initial stocked population.<br/><b>Actual FCR:</b> Recorded feed consumed divided by net harvested biomass gain.</p></section>` : ''}`);

  const costItems = [
    ['Feed cost', report.totals.costs.feed], ['Additive cost', report.totals.costs.additives],
    ['Maintenance cost', report.totals.costs.maintenance], ['General expenses', report.totals.costs.manualExpenses],
  ] as const;
  const costs = `
    <h2>3. Cost and Profitability</h2><h3>Recorded cycle cost breakdown</h3>
    <table class="cost-table"><thead><tr><th>Category</th><th>Amount</th><th>Share of total</th></tr></thead><tbody>${costItems.map(([label, value]) => `<tr><td>${label}</td><td>${escapeHtml(formatCurrency(value))}</td><td>${report.totals.costs.total > 0 ? `${safeNumber((value / report.totals.costs.total) * 100, 1)}%` : 'N/A'}</td></tr>`).join('')}<tr class="total"><td>Total recorded cost</td><td>${escapeHtml(formatCurrency(report.totals.costs.total))}</td><td>${report.totals.costs.total > 0 ? '100%' : 'N/A'}</td></tr></tbody></table>
    <p class="section-note">Maintenance includes Finance entries only. Asset maintenance history is not added again; post each maintenance cost once in Finance.</p><h3>Cost composition</h3><div class="bars">${costItems.map(([label, value]) => { const percent = report.totals.costs.total > 0 ? (value / report.totals.costs.total) * 100 : 0; return `<div><span>${label}</span><i><u style="width:${Math.min(100, percent)}%"></u></i><b>${report.totals.costs.total > 0 ? `${safeNumber(percent, 1)}%` : 'N/A'}</b></div>`; }).join('')}</div>
    <h3>Profitability summary</h3><div class="profit-grid"><div><label>Revenue</label><b>${escapeHtml(formatCurrency(report.totals.harvestRevenue))}</b></div><div><label>Total cost</label><b>${escapeHtml(formatCurrency(report.totals.costs.total))}</b></div><div class="${report.totals.grossProfit > 0 ? 'positive' : report.totals.grossProfit < 0 ? 'negative' : ''}"><label>Gross profit</label><b>${escapeHtml(formatCurrency(report.totals.grossProfit))}</b></div><div class="${margin > 0 ? 'positive' : margin < 0 ? 'negative' : ''}"><label>Gross margin</label><b>${marginLabel}</b></div></div>
    <h3>Unit economics</h3><div class="summary-strip"><div><label>Cost per kg</label><b>${perKg(report.totals.costPerKg)}</b></div><div><label>Revenue per kg</label><b>${perKg(report.totals.revenuePerKg)}</b></div><div><label>Profit per kg</label><b>${perKg(report.totals.profitPerKg)}</b></div></div>`;

  const bodies = [overview, ...(separateReviewPage ? [`<h2>Executive performance snapshot</h2>${review}`] : []), ...pondBodies, costs];
  const generatedDate = formatDate(new Date().toISOString());
  // A selection can contain dozens of names; keep the repeated header compact.
  const scopeLabel = report.pondScopeName
    ? report.ponds.length > 1 ? `${report.ponds.length} ${localizePdfText('Ponds', language)}` : report.pondScopeName
    : '';
  const renderPage = (body: string, index: number) => `<div class="pdf-page"><img class="page-bg" src="data:image/png;base64,${backgroundBase64}"/><div class="shell"><header><img class="logo" src="data:image/png;base64,${logoBase64}"/><div><h1>Cycle Report</h1>${report.cycle.status !== 'closed' ? '<p>Interim report — cycle totals and profit may change.</p>' : ''}<p>${escapeHtml(companyName)} | ${escapeHtml(report.cycle.cycleName)}${scopeLabel ? ` | ${escapeHtml(scopeLabel)}` : ''}</p></div></header><main>${report.pondScopeName ? '<p class="scope-note">Unallocated cycle costs are excluded from this pond report.</p>' : ''}${body}</main><footer><span>Generated by Shrimply | ${generatedDate}</span><b>Page ${index + 1} of ${bodies.length}</b></footer></div></div>`;

  const reportStyles = `
    *{box-sizing:border-box} @page{size:${printPageSize};margin:0} html{width:100%;height:100%;margin:0;padding:0} body{margin:0;padding:0;width:${printPageWidth};height:${printPageHeight};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:#16324A;background:#0F4C75}
    .pdf-page{width:100%;height:100%;padding:0;position:relative;overflow:hidden;page-break-after:always;${useIosPrintLayout ? '' : 'break-inside: avoid; page-break-inside: avoid;' }}.pdf-page:last-child{page-break-after:auto}.page-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0}.shell{position:absolute;inset:30pt 40pt 25pt;z-index:1;display:flex;flex-direction:column}.shell header{min-height:66pt;flex-shrink:0;padding-bottom:10pt;display:flex;align-items:center;border-bottom:1.5pt solid #3282B8;gap:10pt}.shell header>div{min-width:0;overflow-wrap:anywhere}.logo{flex-shrink:0;width:48pt;height:48pt;object-fit:contain;background:transparent}.shell header h1{margin:0;color:#0F4C75;font-size:21pt;line-height:1.15;text-transform:uppercase}.shell header p{margin:3pt 0 0;color:#5D7488;font-size:8pt;line-height:1.35}.closed{margin-left:auto;border:1pt solid #98D0AC;background:#EAF7EF;color:#2D8A57;border-radius:12pt;padding:5pt 10pt;font-size:7pt;font-weight:800}main{flex:1;min-height:0;padding-top:12pt;overflow:hidden}h2{font-size:13pt;color:#0F4C75;margin:0 0 10pt;text-transform:uppercase}h3{font-size:9pt;color:#0F4C75;margin:12pt 0 7pt;text-transform:uppercase}label{display:block;color:#5D7488;font-size:7.4pt;text-transform:uppercase;margin-bottom:6pt}.meta,.summary-strip,.profit-grid{display:grid;gap:8pt}.meta{grid-template-columns:repeat(4,1fr);background:#fff;border:1pt solid #D7E7F2;border-radius:10pt;padding:12pt}.meta>div+div{border-left:1pt solid #D7E7F2;padding-left:10pt}.meta b,.summary-strip b,.profit-grid b{font-size:10pt}.metrics{display:grid;grid-template-columns:1fr 1fr;gap:9pt;margin-top:10pt}.metric{min-height:70pt;background:#fff;border:1pt solid #D7E7F2;border-left:4pt solid #0F4C75;border-radius:9pt;padding:11pt}.metric.blue{border-left-color:#3282B8}.metric.green{border-left-color:#2D8A57}.metric strong{display:block;font-size:15pt;color:#0F4C75}.metric.green strong{color:#2D8A57}.metric small{display:block;color:#5D7488;font-size:7.4pt;margin-top:7pt}section{background:#fff;border:1pt solid #D7E7F2;border-radius:9pt;padding:10pt 14pt;margin-top:10pt}section p{font-size:8pt;line-height:1.45;margin:0}.highlights{display:grid;grid-template-columns:1.7fr 1fr 1fr;gap:0;font-size:8pt}.highlights>*{padding:6pt 0;border-bottom:1pt solid #D7E7F2}.highlights em{text-align:right;color:#0F4C75;font-style:normal;font-weight:700}.summary-strip{grid-template-columns:repeat(3,1fr);margin-bottom:12pt}.summary-strip>div,.profit-grid>div{background:#EAF4FB;border:1pt solid #D7E7F2;border-radius:9pt;padding:11pt}.summary-strip b{font-size:12pt;color:#0F4C75}table{width:100%;border-collapse:collapse;table-layout:fixed;background:#fff;font-size:7.2pt}th{background:#0F4C75;color:#fff;text-align:left;padding:7pt 4pt;line-height:1.15}td{padding:8pt 4pt;border:1pt solid #D7E7F2;vertical-align:middle;word-break:break-word}.pond-table th:nth-child(n+3),.pond-table td:nth-child(n+3),.closure-table th:nth-child(n+4),.closure-table td:nth-child(n+4){text-align:right}.cost-table th:nth-child(n+2){text-align:right}.reason{background:#FFF5DF;color:#B76E00;border-radius:8pt;padding:3pt 5pt;text-transform:uppercase;font-weight:800}.closure-title{margin-top:14pt}.basis{margin-top:12pt;padding:8pt 11pt}.basis h3{margin:0 0 5pt}.basis p{font-size:7.3pt}.cost-table{font-size:8pt}.cost-table th:nth-child(1){width:44%}.cost-table th:nth-child(2){width:36%}.cost-table td:nth-child(n+2){text-align:right}.cost-table .total{background:#EAF4FB;font-weight:800}.bars>div{display:grid;grid-template-columns:105pt 1fr 40pt;gap:8pt;align-items:center;margin:8pt 0;font-size:7.4pt}.bars i{height:8pt;background:#E5EEF4;border-radius:5pt;overflow:hidden}.bars u{display:block;height:100%;background:#0F4C75;border-radius:5pt}.bars b{text-align:right}.profit-grid{grid-template-columns:repeat(4,1fr);margin-bottom:10pt}.profit-grid>div{background:#fff}.profit-grid .positive{background:#EAF7EF}.profit-grid .positive b{color:#2D8A57}.profit-grid .negative{background:#FDECEC}.profit-grid .negative b{color:#B64242}footer{flex-shrink:0;height:20pt;border-top:1pt solid #D7E7F2;padding-top:7pt;display:flex;justify-content:space-between;color:#5D7488;font-size:7pt}
    body{-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}.metric{border-left-width:1pt}.metric{border-left-color:#D7E7F2}label{font-size:7.4pt}.metric small{font-size:7.4pt}table{font-size:7.2pt}.basis p{font-size:7.3pt}footer{font-size:7pt}
    .pdf-page{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;font-size:10pt;line-height:1.35}
    .shell header h1{font-family:inherit;font-weight:700;line-height:1.2}
    .metric{height:auto;min-height:78pt;padding:10pt;display:flex;flex-direction:column;gap:5pt;line-height:1.25}
    .metric label{margin:0;line-height:1.25}.metric strong{line-height:1.15}.metric small{margin:0;line-height:1.25}
    .section-note{font-size:7.4pt;line-height:1.4}
    .closure-table th:nth-child(1){width:14%}.closure-table th:nth-child(2){width:26%}
    .signals{display:grid;grid-template-columns:repeat(3,1fr);gap:6pt}.signals>div{position:relative;min-height:48pt;background:#fff;border:1pt solid #D7E7F2;border-radius:8pt;padding:8pt}.signals label{margin-bottom:4pt;padding-right:45pt;min-height:18pt;line-height:1.2}.signals b{font-size:11pt;color:#0F4C75}.signal{display:inline-block;border-radius:8pt;padding:2pt 5pt;font-size:7pt;font-weight:800;text-transform:uppercase}.signals .signal{position:absolute;right:7pt;top:7pt}.signal.good{background:#EAF7EF;color:#28794D}.signal.watch{background:#FFF5DF;color:#9A6300}.signal.bad{background:#FDECEC;color:#B64242}.signal.neutral{background:#EAF4FB;color:#0F4C75}.overview-columns{display:grid;grid-template-columns:1.06fr .94fr;gap:8pt}.overview-columns section{margin-top:9pt;padding:8pt 10pt}.overview-columns h3{margin:0 0 5pt}.section-note,.scope-note{color:#5D7488;font-size:7.4pt;line-height:1.4;margin:8pt 0}.scope-note{margin:0 0 10pt}.comparison-head,.comparison-row{display:grid;grid-template-columns:1.15fr .85fr .85fr .75fr;gap:4pt;align-items:center}.comparison-head{color:#5D7488;font-size:7pt;text-transform:uppercase;padding:2pt 0 4pt}.comparison-head>*:not(:first-child),.comparison-row>*:not(:first-child){text-align:right}.comparison-row{border-top:1pt solid #E5EEF4;padding:4pt 0;font-size:7.2pt}.comparison-row em{font-style:normal;color:#5D7488}.comparison-row u{text-decoration:none;font-weight:800}.comparison-row u.good{color:#28794D}.comparison-row u.bad{color:#B64242}.comparison-row u.neutral{color:#5D7488}.priorities>div{display:grid;grid-template-columns:6pt 1fr;gap:6pt;border-top:1pt solid #E5EEF4;padding:5pt 0}.priorities>div:first-child{border-top:0}.priorities i{width:5pt;height:5pt;border-radius:50%;margin-top:3pt}.priorities i.good{background:#2D8A57}.priorities i.watch{background:#D28A00}.priorities i.bad{background:#D9534F}.priorities p{font-size:7.2pt;line-height:1.3}.priorities p>*{display:block}.priorities p span{color:#16324A}.priorities p em{color:#5D7488;font-style:normal}.threshold-note{margin:5pt 1pt 0;color:#5D7488;font-size:7pt}.growth-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6pt;margin-bottom:10pt}.growth-grid>div{display:grid;grid-template-columns:1fr auto;grid-template-rows:1fr auto auto;align-items:center;background:#fff;border:1pt solid #D7E7F2;border-radius:8pt;padding:6pt 7pt}.growth-grid b{grid-column:1/-1;font-size:7.7pt;line-height:1.3;margin-bottom:5pt;overflow-wrap:anywhere}.growth-grid span,.growth-grid em{font-size:7pt;color:#5D7488;font-style:normal}.growth-grid em{grid-column:1/-1;margin-top:5pt}.sparkline{width:54pt;height:18pt;grid-column:2;grid-row:2}.no-trend{font-size:7pt;color:#5D7488}.empty-note{font-size:7.2pt;color:#5D7488}.bars>div{margin:7pt 0}.profit-grid{margin-bottom:10pt}
  `;
  const normalizedReportStyles = useIosPrintLayout
    ? reportStyles.replace(/(-?\d+(?:\.\d+)?)pt\b/g, '$1px')
    : reportStyles;

  return localizePdfHtml(`<!DOCTYPE html><html><head><meta charset="utf-8"/><style>${normalizedReportStyles}${PDF_REPORT_STYLES}</style></head><body class="shrimply-pdf">${bodies.map(renderPage).join('')}</body></html>`, language);
};

export const exportCycleReportPDF = async (input: ExportCycleReportInput) => {
  const [backgroundBase64, logoBase64] = await Promise.all([
    loadBase64Asset(PDF_BACKGROUND_ASSET), loadBase64Asset(PDF_LOGO_ASSET),
  ]);
  const html = generateCycleReportHtml(input, backgroundBase64, logoBase64, Platform.OS === 'ios');
  const { uri } = await Print.printToFileAsync({ html, textZoom: 100, width: 612, height: 792, margins: { top: 0, right: 0, bottom: 0, left: 0 }, base64: false });
  const safeCompany = input.companyName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 24) || 'Company';
  const safeCycle = input.report.cycle.cycleName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 24) || 'Cycle';
  const filename = `CycleReport_${safeCompany}_${safeCycle}.pdf`;
  const outputUri = `${FileSystem.documentDirectory}${filename}`;
  await FileSystem.copyAsync({ from: uri, to: outputUri });
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(outputUri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: localizePdfText('Share Cycle Report', input.language) });
  return outputUri;
};
