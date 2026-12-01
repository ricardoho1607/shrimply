import { PDF_REPORT_STYLES } from '../../../../../shared/pdfReportStyles';
import { escapeReportText } from '../../../../../shared/reportingIntegrity';
import {
  formatPdfDate,
  localizePdfHtml,
} from '../../../../../shared/pdfReportI18n';

interface ProjectionRisk {
  severity: string;
  summary: string;
}

interface ProjectionExportData {
  pondName: string;
  futureDoc?: number | null;
  projectedMbwG?: number | null;
  projectedBiomassKg?: number | null;
  projectedRevenue: number;
  projectedProfit: number;
  insight?: string | null;
  companyName?: string;
  confidenceScore?: number | null;
  assumedSurvivalPercent?: number | null;
  survivalConfidence?: string;
  projectedFcr?: number | null;
  marketSizeRisk?: string;
  risks?: ProjectionRisk[];
  operatingComparison: {
    decision: 'harvest_now' | 'keep_growing' | 'review_data';
    decisionReason: string;
    currentSizeCountPerKg: number;
    feedDailyIncreaseRatePercent: number;
    dailyMortalityRatePercent: number;
    mortalityRecordedDays: number;
    todayRevenue: number | null;
    todayOperatingProfit: number | null;
    bestTargetSizeCountPerKg: number;
    bestDaysFromNow: number;
    bestRevenue: number | null;
    bestOperatingProfit: number | null;
    incrementalProfit: number | null;
    costsToDate: {
      feed: number | null;
      additives: number | null;
      generalExpenses: number | null;
      other: number | null;
    };
    futureCosts: {
      feed: number | null;
      additives: number | null;
      generalExpenses: number | null;
      other: number | null;
    };
    inventoryPurchasesExcluded: boolean;
    dataQualityWarning: boolean;
  };
}

  export function generateProjectionHTML(
  data: ProjectionExportData,
  currentLanguage: string,
  formatNullableCurrency: (value: number | null | undefined) => string,
): string {
    const { pondName, futureDoc, projectedMbwG, projectedBiomassKg, insight, companyName, confidenceScore, assumedSurvivalPercent, survivalConfidence, projectedFcr, marketSizeRisk, risks = [], operatingComparison } = data;
    const decisionTitle = operatingComparison.decision === 'keep_growing'
      ? 'Keep Growing'
      : operatingComparison.decision === 'harvest_now'
        ? 'Harvest Now'
        : 'Review Data';
    const summary = `<div class="grid">
          <div class="card"><div class="label">Harvest DOC</div><div class="value">${futureDoc ?? '-'}</div></div>
          <div class="card"><div class="label">Projected MBW</div><div class="value">${projectedMbwG?.toFixed(1) ?? '-'}g</div></div>
          <div class="card"><div class="label">Projected Biomass</div><div class="value">${projectedBiomassKg?.toFixed(0) ?? '-'} kg</div></div>
          <div class="card"><div class="label">Survival</div><div class="value">${assumedSurvivalPercent ?? '-'}%</div></div>
          <div class="card"><div class="label">Projection FCR</div><div class="value">${projectedFcr ?? '-'}</div></div>
          <div class="card"><div class="label">Confidence</div><div class="value">${confidenceScore ? `${Math.round(confidenceScore * 100)}%` : '-'}</div></div>
        </div>
        <div class="financial-card">
          <div class="label">Recommended action</div>
          <div class="profit">${decisionTitle}</div>
          <div style="margin-top: 8px; color: #334155;">${escapeReportText(operatingComparison.decisionReason)}</div>
          <div class="comparison">
            <div class="scenario">
              <div class="label">Harvest today</div>
              <div class="value">${formatNullableCurrency(operatingComparison.todayOperatingProfit)}</div>
              <div class="note">Revenue: ${formatNullableCurrency(operatingComparison.todayRevenue)}</div>
            </div>
            <div class="scenario">
              <div class="label">Best projected scenario</div>
              <div class="value">${formatNullableCurrency(operatingComparison.bestOperatingProfit)}</div>
              <div class="note">Size ${operatingComparison.bestTargetSizeCountPerKg} in ${operatingComparison.bestDaysFromNow} days; revenue ${formatNullableCurrency(operatingComparison.bestRevenue)}</div>
            </div>
          </div>
        </div>`;
    const basis = `<div class="projection-section">
          <div class="section-title">Cost Basis</div>
          <table class="table">
            <tr><td>Consumed feed to date</td><td>${formatNullableCurrency(operatingComparison.costsToDate.feed)}</td></tr>
            <tr><td>Consumed additives to date</td><td>${formatNullableCurrency(operatingComparison.costsToDate.additives)}</td></tr>
            <tr><td>Allocated general expenses to date</td><td>${formatNullableCurrency(operatingComparison.costsToDate.generalExpenses)}</td></tr>
            <tr><td>Projected future feed at best scenario</td><td>${formatNullableCurrency(operatingComparison.futureCosts.feed)}</td></tr>
            <tr><td>Projected future additives at best scenario</td><td>${formatNullableCurrency(operatingComparison.futureCosts.additives)}</td></tr>
            <tr><td>Projected future general expenses at best scenario</td><td>${formatNullableCurrency(operatingComparison.futureCosts.generalExpenses)}</td></tr>
          </table>
          ${operatingComparison.inventoryPurchasesExcluded ? '<div class="note">Unused feed and additive inventory is excluded. Only recorded consumption is treated as production cost.</div>' : ''}
        </div>
        <div class="projection-section">
          <div class="section-title">Key Assumptions and Sensitivities</div>
          <table class="table">
            <tr><td>Current market size</td><td>${operatingComparison.currentSizeCountPerKg} count/kg</td></tr>
            <tr><td>Feed change benchmark</td><td>${operatingComparison.feedDailyIncreaseRatePercent.toFixed(2)}% per day</td></tr>
            <tr><td>Mortality benchmark</td><td>${operatingComparison.dailyMortalityRatePercent.toFixed(4)}% per day</td></tr>
            <tr><td>Mortality data coverage</td><td>${operatingComparison.mortalityRecordedDays} recorded days</td></tr>
            <tr><td>Projected FCR</td><td>${projectedFcr ?? 'Not available'}</td></tr>
            <tr><td>Survival assumption</td><td>${assumedSurvivalPercent ?? 'Not available'}%</td></tr>
          </table>
          <div class="note">The recommendation changes if selling prices, feed cost, ADG, mortality, or allocated operating expenses differ from the recorded trend.</div>
          ${operatingComparison.dataQualityWarning ? '<div class="warning">Some projection inputs are incomplete. Review source records and recalculate after the next sampling, feed, mortality, or expense update.</div>' : ''}
        </div>`;
    const analysisText = insight || 'No AI analysis performed for this projection.';
    const analysisParts = analysisText.match(/[\s\S]{1,1400}/g) || [''];
    const analysisPages = Math.max(analysisParts.length, Math.ceil(risks.length / 8), 1);
    const pages = [summary, basis, ...Array.from({ length: analysisPages }, (_, index) => `
      <div class="orson-box">
        <h2>Orson AI Risk Analysis${index ? ' - Continued' : ''}</h2>
        ${analysisParts[index] ? `<p>${escapeReportText(analysisParts[index])}</p>` : ''}
        ${index === 0 ? `<p class="note">Survival confidence: ${escapeReportText(survivalConfidence)}. Market size status: ${escapeReportText(marketSizeRisk)}.</p>` : ''}
        ${risks.slice(index * 8, index * 8 + 8).length ? `<h3>Structured Projection Risks</h3><ul>${risks.slice(index * 8, index * 8 + 8).map((risk: ProjectionRisk) => `<li><strong>${escapeReportText(risk.severity)}:</strong> ${escapeReportText(risk.summary)}</li>`).join('')}</ul>` : index === 0 && !risks.length ? '<p>No projection-specific risks were detected from the available data.</p>' : ''}
      </div>` )];
    return localizePdfHtml(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: 'Plus Jakarta Sans', Arial, sans-serif; padding: 40px; color: #2C3E50; background: #ffffff; font-size: 14px; line-height: 1.6; }
          .header { margin-bottom: 30px; }
          .title { font-size: 32px; font-weight: 600; color: #E74C3C; margin-bottom: 8px; }
          .company-name { font-size: 15px; color: #2C3E50; margin-bottom: 4px; font-weight: 600; }
          .divider { height: 3px; background: linear-gradient(to right, #E74C3C, #F39C12); margin: 20px 0; border-radius: 2px; }
          .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin-bottom: 30px; }
          .card { background: #F8FAFB; padding: 15px; border-radius: 8px; text-align: center; border-bottom: 3px solid #E74C3C; }
          .label { font-size: 10px; color: #64748B; text-transform: uppercase; margin-bottom: 4px; }
          .value { font-size: 20px; font-weight: 600; color: #2C3E50; }
          .financial-card { background: #F0F9FF; padding: 25px; border-radius: 12px; border-left: 5px solid #3282B8; margin-bottom: 25px; }
          .profit { color: #10B981; font-size: 36px; font-weight: 600; }
          .projection-section { margin-top: 24px; page-break-inside: avoid; }
          .section-title { font-size: 18px; font-weight: 600; color: #0F4C75; margin-bottom: 10px; }
          .comparison { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-top: 15px; }
          .scenario { background: #FFFFFF; border: 1px solid #BAE6FD; border-radius: 10px; padding: 16px; }
          .table { width: 100%; border-collapse: collapse; margin-top: 8px; }
          .table td { border-bottom: 1px solid #E2E8F0; padding: 8px 4px; }
          .table td:last-child { text-align: right; font-weight: 600; }
          .note { font-size: 12px; color: #64748B; margin-top: 10px; }
          .warning { background: #fff9f4; border: 1px solid #f3d6bc; color: #934219; padding: 12px; border-radius: 8px; margin-top: 10px; }
          .orson-box { background: #FFFBEA; border: 1px solid #FDE68A; padding: 20px; border-radius: 12px; margin-top: 30px; }
          .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #64748B; }
          @page { size: A4; margin: 0; }
          html, body { margin: 0; padding: 0; width: 100%; height: 100%; }
          .pdf-page { width: 210mm; height: 297mm; padding: 40px; position: relative; overflow: hidden; page-break-after: always; }
          .pdf-page:last-child { page-break-after: auto; }
          .projection-shell { height: 100%; display: flex; flex-direction: column; }
          .projection-shell > .header { flex-shrink: 0; margin-bottom: 10px; }
          .projection-shell > main { flex: 1; min-height: 0; overflow: hidden; }
          .projection-shell > .footer { flex-shrink: 0; margin-top: 12px; padding-top: 10px; border-top: 1px solid #D7E7F2; text-align: left; }
          .projection-shell .orson-box { margin-top: 0; font-size: 12px; line-height: 1.5; }
          .projection-shell .orson-box p { overflow-wrap: anywhere; margin: 10px 0; }
          .projection-shell .orson-box ul { padding-left: 18px; }
          .projection-shell .orson-box li { margin: 8px 0; overflow-wrap: anywhere; }
          .projection-shell .grid { margin-bottom: 16px; gap: 10px; }
          .projection-shell .card { padding: 10px; }
          .projection-shell .financial-card { padding: 16px; margin-bottom: 12px; }
          .projection-shell .comparison { gap: 10px; }
          .projection-shell .scenario { min-width: 0; padding: 10px; overflow-wrap: anywhere; }
          .projection-shell .profit { color: #0F4C75; font-size: 24px; font-weight: 700; }
          .projection-shell .divider { background: #0F4C75; margin: 10px 0; }
        ${PDF_REPORT_STYLES}
</style>
      </head>
      <body class="shrimply-pdf">
        ${pages.map((content, index) => `<div class="pdf-page"><div class="projection-shell">
          <div class="header">
          <div class="title">Financial Harvest Projection</div>
          <div class="company-name">${escapeReportText(companyName)}</div>
          <div class="metadata">Pond: ${escapeReportText(pondName)} | Generated on ${formatPdfDate(new Date(), currentLanguage)}</div>
        </div>
        <div class="divider"></div>
          <main>${content}</main>
          <div class="footer">This projection is based on available app data and user-entered market prices. Actual results may vary due to market price, survival, feed cost, disease events, harvest timing, and operating conditions. Generated by Shrimply. Page ${index + 1} of ${pages.length}.</div>
        </div></div>`).join('')}
      </body>
      </html>
    `, currentLanguage);
  }
