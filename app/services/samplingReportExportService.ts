import { PDF_REPORT_STYLES, paginatePdfRows, pdfTextLines } from '../../shared/pdfReportStyles';
import { AppAlert as Alert } from '../../components/alerts/appAlert';
// services/samplingReportExportService.ts
import { Asset } from 'expo-asset';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import {
  formatPdfDate,
  formatPdfDateTime,
  formatPdfNumber,
  localizePdfHtml,
  localizePdfText,
  type PdfLanguage,
} from '../../shared/pdfReportI18n';
import {
  buildSamplingGrowthMovementRows,
  renderSamplingGrowthMovementChartSvg,
} from '../../shared/samplingGrowthMovementChart';

const PDF_BACKGROUND_ASSET = require('../../assets/pdf/shrimply-pdf-background.png');
const PDF_LOGO_ASSET = require('../../assets/pdf/shrimply-logo.png');

interface PdfBrandAssets {
  backgroundBase64: string;
  logoBase64: string;
}

interface SamplingData {
  samplingNumber: number;
  samplingDate: string;
  doc: number; // Days of Culture
  abw?: number; // Average Body Weight
  mbw?: number; // Mean Body Weight, same biological value as ABW in Shrimply reports
  adg: number; // Average Daily Growth
  size: number; // Size (shrimp per kg)
  sr: number; // Survival Rate
  biomass: number;
  feedCumulative: number;
  fcr: number; // Feed Conversion Ratio
  mortality: number;
  mortalityPercentage: number;
}

interface PondData {
  pondNumber: string;
  supplier: string;
  stockingDate: string;
  area: number; // in hectares
  initialStock: number;
  density: number; // per m²
  latestLabStatus?: {
    sampleDate?: string;
    status?: 'good' | 'info' | 'watch' | 'warning' | 'critical';
    mainIssue?: string;
    keyRisks?: string[];
    recommendations?: string[];
  };
  isMidcycleBaseline?: boolean;
  baselineDate?: string;
  samplingHistory: SamplingData[];
}

interface SamplingReportData {
  farmName: string;
  block: string;
  technician: string;
  preparedByConsultant?: boolean;
  reportDate: string;
  reportPeriod: string;
  companyName: string;
  ponds: PondData[];
}

const loadBase64Asset = async (assetModule: number): Promise<string> => {
  const asset = Asset.fromModule(assetModule);
  await asset.downloadAsync();

  const assetUri = asset.localUri || asset.uri;
  if (!assetUri) {
    throw new Error('Unable to resolve PDF asset URI');
  }

  return FileSystem.readAsStringAsync(assetUri, {
    encoding: FileSystem.EncodingType.Base64,
  });
};

const loadSamplingReportBrandAssets = async (): Promise<PdfBrandAssets> => {
  const [backgroundBase64, logoBase64] = await Promise.all([
    loadBase64Asset(PDF_BACKGROUND_ASSET),
    loadBase64Asset(PDF_LOGO_ASSET),
  ]);

  return { backgroundBase64, logoBase64 };
};

const toFiniteNumber = (value: unknown): number => {
  const parsed = typeof value === 'number' ? value : Number(String(value ?? '').replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
};

const getSamplingWeight = (sampling?: SamplingData): number => {
  return toFiniteNumber(sampling?.mbw ?? sampling?.abw);
};

const escapeXml = (value: string): string => (
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
);

const calculateAverages = (ponds: PondData[]) => {
  const latestSamplings = ponds
    .map(pond => getLatestSampling(pond))
    .filter((sampling): sampling is SamplingData => Boolean(sampling));

  const sampledPondCount = latestSamplings.length || 1;
  const totalPonds = ponds.length || 1;
  const avgABW = latestSamplings.reduce((sum, s) => sum + getSamplingWeight(s), 0) / sampledPondCount;
  const avgADG = latestSamplings.reduce((sum, s) => sum + toFiniteNumber(s.adg), 0) / sampledPondCount;
  const avgSize = latestSamplings.reduce((sum, s) => sum + toFiniteNumber(s.size), 0) / sampledPondCount;
  const avgSR = latestSamplings.reduce((sum, s) => sum + toFiniteNumber(s.sr), 0) / sampledPondCount;
  const avgFCR = latestSamplings.reduce((sum, s) => sum + toFiniteNumber(s.fcr), 0) / sampledPondCount;
  const totalBiomass = latestSamplings.reduce((sum, s) => sum + toFiniteNumber(s.biomass), 0);
  const totalFeed = latestSamplings.reduce((sum, s) => sum + toFiniteNumber(s.feedCumulative), 0);
  const avgDensity = ponds.reduce((sum, p) => sum + toFiniteNumber(p.density), 0) / totalPonds;
  
  // Calculate average previous ABW
  const previousABWs = ponds.map(pond => getPreviousABW(pond)).filter(abw => abw > 0);
  const avgPrevABW = previousABWs.length > 0 ? previousABWs.reduce((sum, abw) => sum + abw, 0) / previousABWs.length : 0;

  return {
    avgABW,
    avgADG,
    avgSize,
    avgSR,
    avgFCR,
    totalBiomass,
    totalFeed,
    avgDensity,
    avgPrevABW,
  };
};

const getPreviousABW = (pond: PondData): number => {
  if (pond.samplingHistory.length < 2) return 0;
  return getSamplingWeight(pond.samplingHistory[pond.samplingHistory.length - 2]);
};

const getLatestSampling = (pond: PondData): SamplingData | undefined => {
  return pond.samplingHistory[pond.samplingHistory.length - 1];
};

const getReportAnalysis = (ponds: PondData[], language: PdfLanguage) => {
  const reportNumber = (value: number, decimals = 2) => formatPdfNumber(value, language, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const latestSamplings = ponds
    .map((pond) => ({ pond, sampling: getLatestSampling(pond), previousABW: getPreviousABW(pond) }))
    .filter((item): item is { pond: PondData; sampling: SamplingData; previousABW: number } => Boolean(item.sampling));

  if (latestSamplings.length === 0) {
    return {
      executiveSummary: [
        'No valid sampling records were available for the selected ponds. Growth performance cannot be assessed until ABW/MBW, mortality, feed, and sampling date records are entered.',
      ],
      riskAssessment: [
        'Missing sampling history is the primary report risk. Record at least one valid sampling entry per selected pond before using this report for production decisions.',
      ],
    };
  }

  const avgABW = latestSamplings.reduce((sum, item) => sum + getSamplingWeight(item.sampling), 0) / latestSamplings.length;
  const avgADG = latestSamplings.reduce((sum, item) => sum + toFiniteNumber(item.sampling.adg), 0) / latestSamplings.length;
  const avgSR = latestSamplings.reduce((sum, item) => sum + toFiniteNumber(item.sampling.sr), 0) / latestSamplings.length;
  const avgFCR = latestSamplings.reduce((sum, item) => sum + toFiniteNumber(item.sampling.fcr), 0) / latestSamplings.length;
  const totalFeed = latestSamplings.reduce((sum, item) => sum + toFiniteNumber(item.sampling.feedCumulative), 0);
  const midcyclePonds = ponds.filter((pond) => pond.isMidcycleBaseline);
  const incompleteFeedHistory = totalFeed > 0 && avgFCR < 0.5;
  const highRiskPonds = latestSamplings.filter(({ pond, sampling }) => {
    const totalMortality = pond.samplingHistory.reduce((sum, s) => sum + toFiniteNumber(s.mortality), 0);
    const mortalityPct = pond.initialStock > 0 ? (totalMortality / pond.initialStock) * 100 : 0;
    return getSamplingWeight(sampling) <= 0 || toFiniteNumber(sampling.adg) <= 0 || toFiniteNumber(sampling.sr) < 80 || toFiniteNumber(sampling.fcr) > 1.8 || mortalityPct > 15;
  });
  const moderateRiskPonds = latestSamplings.filter(({ sampling }) => {
    return toFiniteNumber(sampling.adg) < 0.15 || toFiniteNumber(sampling.sr) < 90 || toFiniteNumber(sampling.fcr) > 1.5;
  });

  const bestPond = [...latestSamplings].sort((a, b) => {
    const score = (item: { sampling: SamplingData }) => (toFiniteNumber(item.sampling.adg) * 4) + (toFiniteNumber(item.sampling.sr) / 20) - toFiniteNumber(item.sampling.fcr);
    return score(b) - score(a);
  })[0];

  const weakestPond = [...latestSamplings].sort((a, b) => {
    const score = (item: { sampling: SamplingData }) => {
      const lowGrowthPenalty = toFiniteNumber(item.sampling.adg) < 0.15 ? 2 : 0;
      const survivalPenalty = toFiniteNumber(item.sampling.sr) < 90 ? 2 : 0;
      const fcrPenalty = toFiniteNumber(item.sampling.fcr) > 1.5 ? 2 : 0;
      return lowGrowthPenalty + survivalPenalty + fcrPenalty;
    };
    return score(b) - score(a);
  })[0];

  const executiveSummary = [
    `The report covers ${latestSamplings.length} sampled pond${latestSamplings.length === 1 ? '' : 's'} out of ${ponds.length} selected pond${ponds.length === 1 ? '' : 's'}. Average ABW/MBW is ${reportNumber(avgABW)} g, average ADG is ${reportNumber(avgADG, 2)} g/day, average survival is ${reportNumber(avgSR, 0)}%, and average FCR is ${reportNumber(avgFCR, 2)}.`,
    avgADG >= 0.25
      ? 'Growth performance is currently strong based on the latest sampled records.'
      : avgADG >= 0.15
        ? 'Growth performance is within a normal operating range, but should be checked against the next sampling round.'
        : 'Growth performance requires attention because average daily growth is below the expected operating range.',
  ];

  if (midcyclePonds.length > 0) {
    executiveSummary.push(`${midcyclePonds.length} pond${midcyclePonds.length === 1 ? ' was' : 's were'} onboarded mid-cycle. Pre-onboarding feed, survival, and biomass values are user-provided estimates and should be treated as baseline assumptions.`);
  }

  if (bestPond) {
    executiveSummary.push(`${bestPond.pond.pondNumber} is currently the strongest pond based on latest ADG, survival rate, and FCR balance.`);
  }

  if (weakestPond && (highRiskPonds.length > 0 || moderateRiskPonds.length > 0)) {
    executiveSummary.push(`${weakestPond.pond.pondNumber} should be reviewed first because its latest growth, survival, or FCR indicators are weaker than the rest of the selected ponds.`);
  }

  const riskAssessment = [
    highRiskPonds.length > 0
      ? `${highRiskPonds.length} pond${highRiskPonds.length === 1 ? '' : 's'} show high-risk indicators such as low survival, elevated FCR, flat growth, or high mortality.`
      : 'No high-risk pond indicators were detected from the latest sampling records.',
    moderateRiskPonds.length > 0
      ? `${moderateRiskPonds.length} pond${moderateRiskPonds.length === 1 ? '' : 's'} should remain under watch because one or more indicators are outside the preferred range.`
      : 'No moderate-risk growth or feed-efficiency warnings were detected from the latest sampling records.',
    'Biomass, FCR, and survival values should be treated as operational estimates until confirmed by consistent sampling and harvest records.',
    incompleteFeedHistory
      ? 'Average FCR is unusually low for shrimp production. This usually means feed history is incomplete or the report is only seeing partial feed records, so FCR should not be used as a final efficiency result yet.'
      : 'Recorded feed history is sufficient for a basic FCR estimate, but it should still be reconciled against inventory and feeding logs.',
    midcyclePonds.length > 0
      ? 'For mid-cycle onboarded ponds, compare future Shrimply-tracked sampling records against the baseline before making strong conclusions about historical growth trends.'
      : 'No mid-cycle baseline assumptions were detected in the selected ponds.',
  ];

  return { executiveSummary, riskAssessment };
};

const generateSamplingReportHTML = (
  data: SamplingReportData,
  brandAssets: PdfBrandAssets,
  language: PdfLanguage,
  useIosPrintLayout = false,
): string => {
  const {
    farmName,
    block,
    technician,
    reportDate,
    reportPeriod,
    companyName,
    ponds,
  } = data;
  const printViewportWidth = useIosPrintLayout ? 1000 : 1056;
  const printPageSize = useIosPrintLayout ? '792px 612px' : '11in 8.5in';
  const printPageWidth = useIosPrintLayout ? '100%' : '11in';
  const printPageHeight = useIosPrintLayout ? '100%' : '8.5in';

  const averages = calculateAverages(ponds);
  const reportAnalysis = getReportAnalysis(ponds, language);
  const midcyclePonds = ponds.filter((pond) => pond.isMidcycleBaseline);
  const generatedAt = formatPdfDateTime(new Date(), language, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const formatNumber = (value: number, decimals = 2) => formatPdfNumber(value, language, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const formatOptionalNumber = (value: number | undefined, decimals = 2) =>
    Number.isFinite(value) ? formatNumber(value as number, decimals) : '-';
  const formatDate = (value: string) => formatPdfDate(value, language);
  const formatShortDate = (value: string) => formatPdfDate(value, language, {
    month: 'short',
    day: 'numeric',
    year: '2-digit',
  });
  const formatCompactNumber = (value: number, decimals = 0) => {
    const safeValue = Number.isFinite(value) ? value : 0;
    if (Math.abs(safeValue) >= 1000000) return `${formatNumber(safeValue / 1000000, 1)}M`;
    if (Math.abs(safeValue) >= 10000) return `${formatNumber(safeValue / 1000, 1)}k`;
    return formatNumber(safeValue, decimals);
  };

  const renderHeader = (title = 'Sampling Report') => `
    <div class="header">
      <div class="header-main">
        <div class="title">${title}</div>
        <div class="farm-info"><strong>Farm:</strong> ${escapeXml(farmName)} - ${escapeXml(block)}</div>
        <div class="farm-info"><strong>${data.preparedByConsultant ? 'Consultant:' : 'Technician:'}</strong> ${escapeXml(technician)}</div>
        <div class="farm-info"><strong>Company:</strong> ${escapeXml(companyName)}</div>
        <div class="subtitle">Report Period: ${escapeXml(reportPeriod)} | Generated: ${formatDate(reportDate)}</div>
      </div>
      <img class="header-logo" src="data:image/png;base64,${brandAssets.logoBase64}" alt="Shrimply" />
    </div>
    <div class="divider"></div>
  `;

  const renderFooter = (pageNumber: number, pageCount: number) => `
    <div class="footer">
      <span>Generated by Shrimply Aquaculture Management on ${generatedAt} | ${escapeXml(companyName)}</span>
      <span>Page ${pageNumber} of ${pageCount}</span>
    </div>
  `;

  const renderPondRows = (pagePonds: PondData[]) => pagePonds.map((pond, index) => {
    const latestSampling = pond.samplingHistory[pond.samplingHistory.length - 1];
    const previousABW = getPreviousABW(pond);
    const latestWeight = getSamplingWeight(latestSampling);
    const totalMortality = pond.samplingHistory.reduce((sum, s) => sum + toFiniteNumber(s.mortality), 0);
    const initialStock = toFiniteNumber(pond.initialStock);
    const totalMortalityPct = initialStock > 0 ? (totalMortality / initialStock) * 100 : 0;
    const sr = toFiniteNumber(latestSampling?.sr);
    const fcr = toFiniteNumber(latestSampling?.fcr);

    return `
      <tr class="${index % 2 === 0 ? 'row-alt' : ''}">
        <td class="strong pond-cell">${escapeXml(pond.pondNumber)}</td>
        <td class="supplier-cell">${escapeXml(pond.supplier || 'N/A')}</td>
        <td class="stock-date-cell">${formatShortDate(pond.stockingDate)}</td>
        <td>${latestSampling ? formatNumber(toFiniteNumber(latestSampling.doc), 0) : '-'}</td>
        <td>${formatCompactNumber(toFiniteNumber(pond.area), 0)}</td>
        <td>${formatCompactNumber(initialStock, 0)}</td>
        <td>${formatNumber(toFiniteNumber(pond.density), 0)}</td>
        <td>${previousABW > 0 ? formatNumber(previousABW) : '-'}</td>
        <td class="strong">${latestWeight > 0 ? formatNumber(latestWeight) : '-'}</td>
        <td>${formatOptionalNumber(latestSampling ? toFiniteNumber(latestSampling.adg) : undefined, 2)}</td>
        <td>${formatOptionalNumber(latestSampling ? toFiniteNumber(latestSampling.size) : undefined, 0)}</td>
        <td class="${sr >= 90 ? 'good' : sr >= 80 ? 'watch' : 'bad'}">${latestSampling ? `${formatNumber(sr, 0)}%` : '-'}</td>
        <td>${formatCompactNumber(toFiniteNumber(latestSampling?.biomass), 0)}</td>
        <td>${formatCompactNumber(toFiniteNumber(latestSampling?.feedCumulative), 1)}</td>
        <td class="${fcr < 0.5 ? 'watch' : fcr <= 1.5 ? 'good' : 'bad'}">${latestSampling ? formatNumber(fcr, 2) : '-'}</td>
        <td>${formatCompactNumber(totalMortality, 0)}</td>
        <td>${formatNumber(totalMortalityPct, 2)}%</td>
      </tr>
    `;
  }).join('');

  const renderLabRows = (pagePonds: PondData[]) => pagePonds
    .filter((pond) => pond.latestLabStatus)
    .map((pond) => {
      const lab = pond.latestLabStatus;
      const status = lab?.status === 'info' ? 'good' : lab?.status || 'good';
      const riskText = (lab?.keyRisks || []).slice(0, 2).join('; ') || lab?.mainIssue || 'No warning-level issue detected';
      const recommendation = (lab?.recommendations || [])[0] || 'Continue routine monitoring and compare against the next lab result.';
      return `
        <tr>
          <td class="strong">${escapeXml(pond.pondNumber)}</td>
          <td>${lab?.sampleDate ? formatShortDate(lab.sampleDate) : '-'}</td>
          <td class="${status === 'critical' ? 'bad' : status === 'warning' || status === 'watch' ? 'watch' : 'good'}">${status.toUpperCase()}</td>
          <td>${escapeXml(lab?.mainIssue || 'Lab result reviewed')}</td>
          <td>${escapeXml(riskText)}</td>
          <td>${escapeXml(recommendation)}</td>
        </tr>
      `;
    }).join('');

  const renderLabSection = (pagePonds: PondData[]) => {
    const labRows = renderLabRows(pagePonds);
    return labRows
    ? `
      <div class="lab-section">
        <div class="analysis-title">Latest Lab Analysis</div>
        <table class="lab-table">
          <thead>
            <tr><th>Pond</th><th>Date</th><th>Status</th><th>Main Issue</th><th>Risks</th><th>Recommended Action</th></tr>
          </thead>
          <tbody>${labRows}</tbody>
        </table>
      </div>
    `
    : `
      <div class="lab-section">
        <div class="analysis-title">Latest Lab Analysis</div>
        <div class="data-quality">No confirmed lab analysis was attached to the selected ponds at export time. This report only reflects operational sampling, feed, mortality, and water quality logs.</div>
      </div>
    `;

  };

  const midcycleNote = midcyclePonds.length > 0
    ? `<br/><strong>Data Quality:</strong> ${midcyclePonds.map((pond) => `${escapeXml(pond.pondNumber)}${pond.baselineDate ? ` baseline ${formatDate(pond.baselineDate)}` : ''}`).join(', ')} ${midcyclePonds.length === 1 ? 'was' : 'were'} onboarded mid-cycle. Pre-onboarding values are estimates, not exact historical logs.`
    : '';

  const lowFcrNote = averages.totalFeed > 0 && averages.avgFCR < 0.5
    ? '<br/><strong>FCR Note:</strong> Average FCR is unusually low, which usually means feed history is incomplete or only partial feed records are available.'
    : '';
  const renderPageChart = (pagePonds: PondData[]) => {
  const chartRows = buildSamplingGrowthMovementRows(pagePonds.map((pond) => ({
    label: pond.pondNumber,
    samples: pond.samplingHistory.map((sampling) => ({
      mbw: getSamplingWeight(sampling),
      doc: sampling.doc,
    })),
  })));
  return renderSamplingGrowthMovementChartSvg(chartRows, {
    language,
    width: 1000,
    height: 195,
    compact: true,
  });
  };
  const pondPages = paginatePdfRows(ponds, 260, pond => Math.max(23, Math.max(pdfTextLines(pond.pondNumber, 14), pdfTextLines(pond.supplier, 16)) * 13 + 10));
  // Long lab prose continues in complete rows instead of being hidden below a page.
  const labPonds = ponds.filter(pond => pond.latestLabStatus).flatMap(pond => {
    const lab = pond.latestLabStatus!;
    const split = (text: string) => text.match(/[\s\S]{1,180}/g) || [''];
    const issue = split(lab.mainIssue || 'Lab result reviewed');
    const risks = split((lab.keyRisks || []).slice(0, 2).join('; ') || lab.mainIssue || 'No warning-level issue detected');
    const action = split((lab.recommendations || [])[0] || 'Continue routine monitoring and compare against the next lab result.');
    return Array.from({ length: Math.max(issue.length, risks.length, action.length) }, (_, index) => ({ ...pond, pondNumber: `${pond.pondNumber}${index ? ' (continued)' : ''}`,
      latestLabStatus: { ...lab, mainIssue: issue[index] || '', keyRisks: [risks[index] || ' '], recommendations: [action[index] || ' '] },
    }));
  });
  const labPages = paginatePdfRows(labPonds, 330, pond => {
    const lab = pond.latestLabStatus!;
    return Math.max(30, Math.max(...[pond.pondNumber, lab.mainIssue, lab.keyRisks?.join('; '), lab.recommendations?.[0]].map(value => pdfTextLines(value, 24))) * 13 + 12);
  });
  if (!labPonds.length) labPages.length = 0;
  const totalPages = pondPages.length + 1 + labPages.length;

  return localizePdfHtml(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=${printViewportWidth}, initial-scale=1.0, maximum-scale=1.0">
      <title>Sampling Report</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        @page { size: ${printPageSize}; margin: 0; }
        html {
          width: 100%;
          height: 100%;
        }
        body {
          margin: 0;
          width: 100%;
          height: 100%;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          color: #1B262C;
          background: #0F4C75;
          font-size: 8px;
          line-height: 1.2;
        }
        .pdf-page {
          width: ${printPageWidth};
          height: ${printPageHeight};
          padding: 26px 36px 26px 26px;
          position: relative;
          overflow: hidden;
          background: #0F4C75;
          page-break-after: always;
          ${useIosPrintLayout ? '' : 'break-inside: avoid; page-break-inside: avoid;'}
        }
        .page-bg {
          position: absolute;
          left: -18px;
          top: -18px;
          width: calc(100% + 36px);
          height: calc(100% + 36px);
          object-fit: cover;
          z-index: 0;
        }
        .pdf-page:last-child { page-break-after: auto; }
        .report-shell {
          position: relative;
          z-index: 1;
          height: 100%;
          padding: 0;
          display: flex;
          flex-direction: column;
          background: transparent;
          border: 0;
          border-radius: 0;
        }
        .header { position: relative; min-height: 62px; margin-bottom: 8px; break-inside: avoid; page-break-inside: avoid; }
        .header-main { padding-right: 76px; }
        .header-logo { position: absolute; top: 0; right: 0; width: 62px; height: 62px; object-fit: contain; }
        .title { font-size: 20px; font-weight: 800; color: #0F4C75; margin-bottom: 3px; }
        .farm-info { font-size: 9px; color: #1B262C; margin-bottom: 1px; }
        .farm-info strong { color: #0F4C75; }
        .subtitle { font-size: 8px; color: #4A5568; }
        .divider { height: 2px; background: linear-gradient(to right, #0F4C75, #3282B8); margin: 7px 0 9px; border-radius: 2px; }
        .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; margin-bottom: 8px; }
        .summary-card { background: transparent; padding: 5px 7px; border-radius: 0; }
        .summary-label { font-size: 7px; color: #4A5568; text-transform: uppercase; letter-spacing: 0.3px; margin-bottom: 2px; }
        .summary-value { font-size: 13px; font-weight: 800; color: #26384A; }
        .summary-unit { font-size: 7px; color: #4A5568; margin-left: 2px; }
        .table-container { width: 100%; margin-bottom: 8px; }
        table { width: 100%; border-collapse: collapse; background: transparent; table-layout: fixed; box-shadow: none; }
        th { background: rgba(15, 76, 117, 0.90); color: white; padding: 4px 2px; text-align: center; font-size: 5.8px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1px; border-right: 1px solid rgba(255,255,255,0.22); line-height: 1.05; }
        td { padding: 5px 2px; text-align: center; vertical-align: middle; font-size: 7px; color: #26384A; border-bottom: 1px solid rgba(15, 76, 117, 0.18); white-space: normal; overflow: hidden; line-height: 1.15; font-variant-numeric: tabular-nums; background: rgba(255, 255, 255, 0.50); }
        .sampling-table th, .sampling-table td { overflow-wrap: anywhere; word-break: normal; }
        .pond-cell { padding-left: 2px; padding-right: 2px; text-align: center; overflow-wrap: anywhere; word-break: normal; }
        .supplier-cell { overflow-wrap: anywhere; word-break: normal; }
        .stock-date-cell { overflow-wrap: normal; word-break: normal; }
        .row-alt td { background: rgba(255, 255, 255, 0.64); }
        .strong { font-weight: 800; }
        .good { color: #2D7A4F; font-weight: 800; }
        .watch { color: #B45309; font-weight: 800; }
        .bad { color: #C0392B; font-weight: 800; }
        .totals-row td { background: rgba(232, 244, 248, 0.74); font-weight: 800; border-top: 2px solid #0F4C75; border-bottom: 1px solid #0F4C75; }
        .chart-panel { padding: 0; background: transparent; border: 0; border-radius: 0; margin-bottom: 8px; }
        .growth-chart-panel { margin-top: 12px; }
        .panel-title { font-size: 11px; font-weight: 800; color: #0F4C75; margin-bottom: 5px; }
        .chart-svg { width: 100%; height: 140px; border-radius: 0; background: transparent; }
        .indicator-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 5px; }
        .indicator { display: flex; justify-content: space-between; align-items: center; gap: 4px; padding: 5px; background: transparent; border-radius: 0; }
        .indicator-label { font-size: 7px; color: #4A5568; }
        .indicator-value { font-size: 8px; font-weight: 800; color: #0F4C75; text-align: right; }
        .notes { margin-top: 8px; padding: 7px; background: transparent; border-radius: 0; font-size: 6.6px; color: #92400E; line-height: 1.25; }
        .notes-title { font-weight: 800; margin-bottom: 3px; color: #B45309; }
        .analysis-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 8px; }
        .analysis-box { min-height: 104px; padding: 11px; background: rgba(255, 255, 255, 0.52); border-radius: 0; border: 0; }
        .analysis-box.risk { background: rgba(255, 255, 255, 0.52); }
        .analysis-title { font-size: 12px; font-weight: 800; color: #0F4C75; margin-bottom: 7px; }
        .analysis-box.risk .analysis-title { color: #B45309; }
        .analysis-list { margin-left: 13px; font-size: 8px; color: #26384A; line-height: 1.35; }
        .analysis-list li { margin-bottom: 5px; }
        .lab-section { margin-top: 10px; padding: 9px; background: rgba(255, 255, 255, 0.52); }
        .lab-table { margin-top: 7px; }
        .lab-table th { font-size: 7px; }
        .lab-table td { font-size: 6.5px; white-space: normal; line-height: 1.25; text-align: left; padding: 4px; }
        .data-quality { margin-top: 10px; padding: 9px; background: rgba(255, 255, 255, 0.42); border: 0; border-radius: 0; color: #26384A; font-size: 8px; line-height: 1.35; }
        .footer { margin-top: auto; padding-top: 7px; border-top: 1px solid rgba(15, 76, 117, 0.18); display: flex; justify-content: space-between; gap: 10px; color: #4A5568; font-size: 7px; }
      ${PDF_REPORT_STYLES}
</style>
    </head>
    <body class="shrimply-pdf">
      ${pondPages.map((pagePonds, pageIndex) => { const averages = calculateAverages(pagePonds); return `
      <div class="pdf-page">
        <img class="page-bg" src="data:image/png;base64,${brandAssets.backgroundBase64}" alt="" />
        <div class="report-shell">
          ${renderHeader()}
          <div class="summary-grid">
            <div class="summary-card"><div class="summary-label">Avg Body Weight</div><div class="summary-value">${formatNumber(averages.avgABW)}<span class="summary-unit">g</span></div></div>
            <div class="summary-card"><div class="summary-label">Avg Daily Growth</div><div class="summary-value">${formatNumber(averages.avgADG, 2)}<span class="summary-unit">g/day</span></div></div>
            <div class="summary-card"><div class="summary-label">Avg Size</div><div class="summary-value">${formatNumber(averages.avgSize, 0)}<span class="summary-unit">pcs/kg</span></div></div>
            <div class="summary-card"><div class="summary-label">Avg Survival Rate</div><div class="summary-value">${formatNumber(averages.avgSR, 0)}<span class="summary-unit">%</span></div></div>
          </div>
          <div class="table-container">
            <table class="sampling-table">
              <colgroup>
                <col style="width:7.8%" />
                <col style="width:10.6%" />
                <col style="width:9%" />
                <col style="width:4.2%" />
                <col style="width:4.2%" />
                <col style="width:6.9%" />
                <col style="width:4.8%" />
                <col style="width:5.8%" />
                <col style="width:5.3%" />
                <col style="width:4.8%" />
                <col style="width:4.8%" />
                <col style="width:4.8%" />
                <col style="width:5.3%" />
                <col style="width:5.3%" />
                <col style="width:4.8%" />
                <col style="width:5.8%" />
                <col style="width:5.8%" />
              </colgroup>
              <thead>
                <tr>
                  <th>Pond</th><th>Supplier</th><th>Stock<br/>Date</th><th>DOC</th><th>Area<br/>m2</th><th>Stock</th><th>Dens.</th><th>Prev<br/>MBW</th><th>MBW</th><th>ADG</th><th>Size</th><th>SR</th><th>Bio</th><th>Feed</th><th>FCR</th><th>Mort</th><th>Mort %</th>
                </tr>
              </thead>
              <tbody>
                ${renderPondRows(pagePonds)}
                <tr class="totals-row">
                  <td colspan="5">Page Totals / Averages</td>
                  <td>${formatCompactNumber(pagePonds.reduce((sum, p) => sum + toFiniteNumber(p.initialStock), 0), 0)}</td>
                  <td>${formatNumber(averages.avgDensity, 0)}</td>
                  <td>${averages.avgPrevABW > 0 ? formatNumber(averages.avgPrevABW) : '-'}</td>
                  <td>${formatNumber(averages.avgABW)}</td>
                  <td>${formatNumber(averages.avgADG, 2)}</td>
                  <td>${formatNumber(averages.avgSize, 0)}</td>
                  <td>${formatNumber(averages.avgSR, 0)}%</td>
                  <td>${formatCompactNumber(averages.totalBiomass, 0)}</td>
                  <td>${formatCompactNumber(averages.totalFeed, 1)}</td>
                  <td>${formatNumber(averages.avgFCR, 2)}</td>
                  <td colspan="2">-</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="chart-panel growth-chart-panel">
            <div class="chart-svg">${renderPageChart(pagePonds)}</div>
          </div>
          <div class="chart-panel">
            <div class="panel-title">Performance Indicators</div>
            <div class="indicator-grid">
              <div class="indicator"><span class="indicator-label">Biomass</span><span class="indicator-value">${formatCompactNumber(averages.totalBiomass, 1)} kg</span></div>
              <div class="indicator"><span class="indicator-label">Feed</span><span class="indicator-value">${formatCompactNumber(averages.totalFeed, 1)} kg</span></div>
              <div class="indicator"><span class="indicator-label">Avg FCR</span><span class="indicator-value">${formatNumber(averages.avgFCR, 2)}</span></div>
              <div class="indicator"><span class="indicator-label">Ponds</span><span class="indicator-value">${ponds.length}</span></div>
              <div class="indicator"><span class="indicator-label">Area</span><span class="indicator-value">${formatCompactNumber(pagePonds.reduce((sum, p) => sum + toFiniteNumber(p.area), 0), 0)} m2</span></div>
              <div class="indicator"><span class="indicator-label">Stock</span><span class="indicator-value">${formatCompactNumber(pagePonds.reduce((sum, p) => sum + toFiniteNumber(p.initialStock), 0), 0)}</span></div>
            </div>
          </div>
          <div class="notes">
            <div class="notes-title">Legend & Data Notes</div>
            MBW and ABW refer to the same average shrimp weight value in this report. DOC = Days of Culture | ADG = Average Daily Growth | SR = Survival Rate | FCR = Feed Conversion Ratio.
            ${midcycleNote}${lowFcrNote}
          </div>
          ${renderFooter(pageIndex + 1, totalPages)}
        </div>
      </div>
      `; }).join('')}
      <div class="pdf-page">
        <img class="page-bg" src="data:image/png;base64,${brandAssets.backgroundBase64}" alt="" />
        <div class="report-shell">
          ${renderHeader('Sampling Report Analysis')}
          <div class="analysis-grid">
            <div class="analysis-box">
              <div class="analysis-title">Executive Summary</div>
              <ul class="analysis-list">
                ${reportAnalysis.executiveSummary.map((item) => `<li>${escapeXml(item)}</li>`).join('')}
              </ul>
            </div>
            <div class="analysis-box risk">
              <div class="analysis-title">Risk Assessment</div>
              <ul class="analysis-list">
                ${reportAnalysis.riskAssessment.map((item) => `<li>${escapeXml(item)}</li>`).join('')}
              </ul>
            </div>
          </div>
          <div class="data-quality">
            <strong>Assumptions and Data Quality:</strong> Biomass, survival, and FCR are calculated from the sampling and feed records available at export time. If feed history is incomplete, FCR can appear unrealistically low. Use this report as an operational snapshot and reconcile it against feeding logs, inventory deductions, and harvest records before final cycle decisions.
          </div>
          ${labPages.length ? '<div class="data-quality">Confirmed lab analyses continue on the following pages.</div>' : data.preparedByConsultant ? '' : renderLabSection([])}
          ${renderFooter(pondPages.length + 1, totalPages)}
        </div>
      </div>
      ${labPages.map((pagePonds, index) => `<div class="pdf-page"><img class="page-bg" src="data:image/png;base64,${brandAssets.backgroundBase64}" alt=""/><div class="report-shell">${renderHeader('Latest Lab Analysis')}${renderLabSection(pagePonds)}${renderFooter(pondPages.length + 2 + index, totalPages)}</div></div>`).join('')}
    </body>
    </html>
  `, language);
};

export const exportSamplingReportPDF = async (data: SamplingReportData, language: PdfLanguage = 'en', output: 'share' | 'temporary' = 'share') => {
  try {
    const brandAssets = await loadSamplingReportBrandAssets();
    const html = generateSamplingReportHTML(data, brandAssets, language, Platform.OS === 'ios');
    
    const { uri } = await Print.printToFileAsync({
      html,
      textZoom: 100,
      width: 792,
      height: 612,
      margins: {
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
      },
      base64: false,
    });
    
    if (output === 'temporary') return uri;
    // Create Custom Filename
    const cleanDate = data.preparedByConsultant && /^\d{4}-\d{2}-\d{2}$/.test(data.reportPeriod)
      ? data.reportPeriod
      : new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }).replace(' ', '');
    const pondNames = data.ponds.map(p => p.pondNumber).join('_').replace(/[\\/]/g, '_').substring(0, 20);
    const safeFarmName = data.farmName.replace(/[^a-zA-Z0-9]/g, '');
    const filename = `SamplingReport_${safeFarmName}_${pondNames}_${cleanDate}.pdf`;
    
    const newUri = `${FileSystem.documentDirectory}${filename}`;
    await FileSystem.copyAsync({
      from: uri,
      to: newUri
    });
    
    const canShare = await Sharing.isAvailableAsync();
    
    if (canShare) {
      await Sharing.shareAsync(newUri, {
        mimeType: 'application/pdf',
        dialogTitle: localizePdfText('Share Shrimp Sampling Report', language),
        UTI: 'com.adobe.pdf',
      });
    } else {
      Alert.alert(
        localizePdfText('PDF Generated', language),
        localizePdfText(`Your sampling report has been saved to: ${newUri}`, language),
        [{ text: localizePdfText('OK', language) }]
      );
    }
    
    return newUri;
  } catch (error) {
    console.error('Error generating shrimp PDF:', error);
    Alert.alert(localizePdfText('Error', language), localizePdfText('Failed to generate sampling report PDF', language));
    throw error;
  }
};

export const prepareSamplingReportData = (
  farmName: string,
  block: string,
  technician: string,
  reportDate: string,
  reportPeriod: string,
  companyName: string,
  ponds: PondData[]
): SamplingReportData => {
  return {
    farmName,
    block,
    technician,
    reportDate,
    reportPeriod,
    companyName,
    ponds,
  };
};
