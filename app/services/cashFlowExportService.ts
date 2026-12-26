import { PDF_REPORT_STYLES } from '../../shared/pdfReportStyles';
import { AppAlert as Alert } from '../../components/alerts/appAlert';
// services/cashFlowExportService.ts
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

const PDF_BACKGROUND_ASSET = require('../../assets/pdf/shrimply-pdf-background-portrait.png');
const PDF_LOGO_ASSET = require('../../assets/pdf/shrimply-logo.png');

interface PdfBrandAssets {
  backgroundBase64: string;
  logoBase64: string;
}

interface CashFlowData {
  period: string;
  startDate: string;
  endDate: string;
  companyName: string;
  openingBalance: number;
  
  // Operating Activities
  operatingActivities: {
    cashFromSales: number;
    cashFromCustomers: number;
    paymentToSuppliers: number;
    paymentForExpenses: number;
    otherOperatingCash: number;
  };
  
  // Investing Activities
  investingActivities: {
    purchaseOfAssets: number;
    saleOfAssets: number;
    purchaseOfInvestments: number;
    saleOfInvestments: number;
  };
  
  // Financing Activities
  financingActivities: {
    loansReceived: number;
    loanRepayments: number;
    capitalContributed: number;
    dividendsPaid: number;
    ownerWithdrawals: number;
  };
  basisNote?: string;
  currencyCode: string;
  currencySymbol: string;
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

const loadCashFlowBrandAssets = async (): Promise<PdfBrandAssets> => {
  const [backgroundBase64, logoBase64] = await Promise.all([
    loadBase64Asset(PDF_BACKGROUND_ASSET),
    loadBase64Asset(PDF_LOGO_ASSET),
  ]);

  return { backgroundBase64, logoBase64 };
};

const formatCurrency = (amount: number, currencyCode: string, currencySymbol: string, language: PdfLanguage): string => {
  const decimalPlaces = currencyCode === 'IDR' || currencyCode === 'VND' ? 0 : 2;
  const formatted = formatPdfNumber(amount, language, {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
  });
  
  return `${currencySymbol} ${formatted}`;
};

const formatDate = (dateStr: string, language: PdfLanguage): string => formatPdfDate(dateStr, language);

const calculateCashFlowTotals = (data: CashFlowData) => {
  const { openingBalance, operatingActivities, investingActivities, financingActivities } = data;
  const totalInflows =
    operatingActivities.cashFromSales +
    operatingActivities.cashFromCustomers +
    Math.max(operatingActivities.otherOperatingCash, 0) +
    investingActivities.saleOfAssets +
    investingActivities.saleOfInvestments +
    financingActivities.loansReceived +
    financingActivities.capitalContributed;

  const totalOutflows =
    operatingActivities.paymentToSuppliers +
    operatingActivities.paymentForExpenses +
    Math.max(-operatingActivities.otherOperatingCash, 0) +
    investingActivities.purchaseOfAssets +
    investingActivities.purchaseOfInvestments +
    financingActivities.loanRepayments +
    financingActivities.dividendsPaid +
    financingActivities.ownerWithdrawals;

  const netOperatingCash =
    operatingActivities.cashFromSales +
    operatingActivities.cashFromCustomers -
    operatingActivities.paymentToSuppliers -
    operatingActivities.paymentForExpenses +
    operatingActivities.otherOperatingCash;

  const netInvestingCash =
    investingActivities.saleOfAssets +
    investingActivities.saleOfInvestments -
    investingActivities.purchaseOfAssets -
    investingActivities.purchaseOfInvestments;

  const netFinancingCash =
    financingActivities.loansReceived +
    financingActivities.capitalContributed -
    financingActivities.loanRepayments -
    financingActivities.dividendsPaid -
    financingActivities.ownerWithdrawals;

  const netCashChange = netOperatingCash + netInvestingCash + netFinancingCash;
  const closingBalance = openingBalance + netCashChange;

  return {
    totalInflows,
    totalOutflows,
    netOperatingCash,
    netInvestingCash,
    netFinancingCash,
    netCashChange,
    closingBalance,
  };
};

const getCashFlowAnalysis = (data: CashFlowData, language: PdfLanguage) => {
  const {
    openingBalance,
    operatingActivities,
    investingActivities,
    financingActivities,
  } = data;
  const {
    totalInflows,
    totalOutflows,
    netOperatingCash,
    netInvestingCash,
    netFinancingCash,
    netCashChange,
    closingBalance,
  } = calculateCashFlowTotals(data);
  const money = (amount: number) => formatCurrency(amount, data.currencyCode, data.currencySymbol, language);

  const operatingOutflows = operatingActivities.paymentToSuppliers + operatingActivities.paymentForExpenses + Math.max(-operatingActivities.otherOperatingCash, 0);
  const ownerFunding = financingActivities.capitalContributed + financingActivities.loansReceived;
  const ownerFundingShare = totalInflows > 0 ? (ownerFunding / totalInflows) * 100 : 0;
  const liquidityStatus = closingBalance < 0
    ? 'negative'
    : closingBalance < Math.max(totalOutflows * 0.1, 1)
      ? 'tight'
      : 'stable';

  const mainDriver = [
    { label: 'operating activities', amount: Math.abs(netOperatingCash), value: netOperatingCash },
    { label: 'investing activities', amount: Math.abs(netInvestingCash), value: netInvestingCash },
    { label: 'financing activities', amount: Math.abs(netFinancingCash), value: netFinancingCash },
  ].sort((a, b) => b.amount - a.amount)[0];

  const executiveSummary = [
    `Opening cash was ${money(openingBalance)}. Cash inflows totaled ${money(totalInflows)}, cash outflows totaled ${money(totalOutflows)}, and net cash movement was ${netCashChange >= 0 ? money(netCashChange) : `(${money(Math.abs(netCashChange))})`}.`,
    totalInflows === 0 && totalOutflows === 0
      ? 'No confirmed cash movements were recorded for this period. Liquidity cannot be assessed from these records alone.'
      : `Closing cash was ${closingBalance >= 0 ? money(closingBalance) : `(${money(Math.abs(closingBalance))})`}. Liquidity status is ${liquidityStatus}, based on the ending cash position and recorded outflows for the period.`,
    totalInflows === 0 && totalOutflows === 0
      ? 'There was no recorded cash movement driver for this period.'
      : `The largest cash movement driver was ${mainDriver.label}, which ${mainDriver.value >= 0 ? 'increased' : 'reduced'} cash by ${money(Math.abs(mainDriver.value))}.`,
  ];

  const riskAssessment = [
    netOperatingCash < 0
      ? 'Operating activities consumed cash this period. Supplier payments, operating expenses, and other operating payments should be reviewed before the next operating cycle.'
      : netOperatingCash > 0
        ? 'Operating activities generated positive cash flow for the selected period.'
        : 'Recorded operating cash inflows and outflows were equal; net operating cash flow was zero.',
    totalInflows === 0 && totalOutflows === 0
      ? 'Confirm payment records and reconcile the bank balance before assessing the available cash buffer.'
      : closingBalance < 0
      ? 'Closing cash is negative, indicating immediate liquidity pressure if the recorded balances are complete.'
      : liquidityStatus === 'tight'
        ? 'Closing cash appears tight relative to recorded outflows. A minimum cash buffer should be maintained before new commitments are made.'
        : 'Closing cash appears adequate against the selected period outflow profile.',
    totalInflows === 0
      ? 'Funding dependency cannot be assessed because no confirmed cash inflows were recorded.'
      : ownerFundingShare > 40
      ? `Owner funding or loan proceeds represented ${ownerFundingShare.toFixed(2)}% of recorded inflows. The farm may be dependent on external funding rather than operating receipts.`
      : 'No high dependency on owner funding or loans was detected from the recorded inflow mix.',
  ];

  if (operatingOutflows > 0 && totalInflows > 0 && operatingOutflows / totalInflows > 0.7) {
    riskAssessment.push('Operating outflows are high relative to inflows. Review payment timing and upcoming production-cycle cash needs.');
  }

  if (investingActivities.purchaseOfAssets + investingActivities.purchaseOfInvestments > 0) {
    riskAssessment.push('Investing cash outflows were recorded. Confirm that asset or investment purchases do not reduce the cash buffer needed for pond operations.');
  }

  return { executiveSummary, riskAssessment };
};

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));

const generateCashFlowHTML = (
  data: CashFlowData,
  brandAssets: PdfBrandAssets,
  language: PdfLanguage,
  useIosPrintLayout = false,
): string => {
  const basisNote = language === 'id' ? data.basisNote?.replace('Company-wide confirmed payments only.', 'Hanya pembayaran terkonfirmasi untuk seluruh perusahaan.').replace(/(\d+) entries have an unconfirmed balance\./, '$1 transaksi memiliki saldo yang belum dikonfirmasi.').replace('Opening cash is derived from recorded payments, not a reconciled bank balance.', 'Kas awal berasal dari pembayaran yang dicatat, bukan saldo bank yang telah direkonsiliasi.') : data.basisNote;
  const { 
    startDate, 
    endDate, 
    companyName, 
    openingBalance,
    operatingActivities,
    investingActivities,
    financingActivities,
    currencyCode,
    currencySymbol,
  } = data;

  const {
    netOperatingCash,
    netInvestingCash,
    netFinancingCash,
    netCashChange,
    closingBalance,
  } = calculateCashFlowTotals(data);
  const reportAnalysis = getCashFlowAnalysis(data, language);
  const money = (amount: number) => escapeHtml(formatCurrency(amount, currencyCode, currencySymbol, language));
  const printPageSize = useIosPrintLayout ? '612px 792px' : '8.5in 11in';
  const printPageWidth = useIosPrintLayout ? '100%' : '8.5in';
  const printPageHeight = useIosPrintLayout ? '100%' : '11in';

  return localizePdfHtml(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Statement of Cash Flows</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        @page { size: ${printPageSize}; margin: 0; }
        html { width: 100%; height: 100%; }
        body {
          width: ${printPageWidth};
          height: ${printPageHeight};
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          color: #2C3E50;
          background: #0F4C75;
          font-size: 12px;
          line-height: 1.4;
        }
        .pdf-page {
          width: 100%;
          height: 100%;
          padding: 38px 44px 34px;
          position: relative;
          overflow: hidden;
          background: #0F4C75;
          page-break-after: always;
          ${useIosPrintLayout ? '' : 'break-inside: avoid; page-break-inside: avoid;'}
        }
        .pdf-page:last-child { page-break-after: auto; }
        .page-bg {
          position: absolute;
          inset: -14px;
          width: calc(100% + 28px);
          height: calc(100% + 28px);
          object-fit: cover;
          z-index: 0;
        }
        .page-logo {
          position: absolute;
          top: -6px;
          right: 0;
          width: 64px;
          height: 64px;
          object-fit: contain;
        }
        .report-content {
          position: relative;
          z-index: 1;
          height: 100%;
          display: flex;
          flex-direction: column;
        }
        .header, .cash-section, .summary-box, .note, .analysis-section, .activity-grid, .cash-position-grid {
          flex-shrink: 0;
        }
        .header { position: relative; margin-bottom: 10px; padding-right: 82px; min-height: 58px; }
        .title { font-size: 28px; font-weight: 700; color: #27AE60; margin-bottom: 6px; }
        .company-name { font-size: 14px; color: #2C3E50; margin-bottom: 3px; }
        .subtitle { font-size: 12px; color: #2C3E50; }
        .date-range { font-size: 12px; color: #2C3E50; }
        .divider { height: 3px; background: linear-gradient(to right, #27AE60, #2ECC71); margin: 10px 0 12px; border-radius: 2px; }
        .cash-section { padding: 0; margin-bottom: 10px; page-break-inside: avoid; break-inside: avoid; }
        .cash-section-title { font-size: 14px; font-weight: 700; color: #2C3E50; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px; background: rgba(240, 249, 244, 0.78); padding: 7px 0; border-left: 4px solid #27AE60; border-radius: 0; }
        .line-item { display: flex; justify-content: space-between; padding: 5px 0 5px 18px; border-bottom: 1px solid #ECF0F1; }
        .line-item.main { padding-left: 0; font-weight: 600; color: #34495E; }
        .line-item.indent { padding-left: 26px; color: #7F8C8D; font-size: 12px; }
        .line-item.subtotal { font-weight: 700; font-size: 14px; border-bottom: 2px solid #34495E; padding: 8px 10px; margin-top: 5px; color: #2C3E50; background: rgba(248, 250, 251, 0.72); border-radius: 0; }
        .line-item.total { font-weight: 700; font-size: 15px; border-bottom: 3px solid #34495E; padding: 10px 12px; margin-top: 6px; color: #2C3E50; background: rgba(240, 249, 244, 0.78); border-radius: 0; }
        .line-item.balance { font-weight: 700; font-size: 15px; padding: 9px 12px; background: rgba(235, 245, 251, 0.76); border-radius: 0; border: 2px solid #3498DB; }
        .line-item.closing { font-weight: 700; font-size: 16px; color: #27AE60; border-bottom: 3px double #27AE60; padding: 10px 12px; margin-top: 7px; background: rgba(240, 249, 244, 0.78); border-radius: 0; }
        .line-item.closing.negative { color: #C0392B; border-bottom: 3px double #C0392B; background: rgba(250, 219, 216, 0.78); }
        .amount { text-align: right; font-variant-numeric: tabular-nums; }
        .amount.positive { color: #2D7A4F; }
        .amount.negative { color: #C0392B; }
        .amount.neutral { color: #2C3E50; }
        .currency { font-size: 12px; color: #2C3E50; display: block; text-align: right; margin-top: 2px; }
        .summary-box { background: rgba(248, 250, 251, 0.72); border-left: 4px solid #27AE60; padding: 10px 12px; margin-top: 8px; border-radius: 0; page-break-inside: avoid; break-inside: avoid; }
        .summary-item { display: flex; justify-content: space-between; padding: 4px 0; font-size: 13px; }
        .summary-item.cash-highlight { font-weight: 700; font-size: 15px; color: #2C3E50; border-top: 1px solid #BDC3C7; margin-top: 6px; padding-top: 7px; }
        .footer { margin-top: auto; padding-top: 12px; border-top: 1px solid rgba(15, 76, 117, 0.18); font-size: 10px; color: #2C3E50; display: flex; justify-content: space-between; gap: 12px; }
        .note { background: rgba(255, 249, 230, 0.78); border-left: 4px solid #F39C12; padding: 9px 12px; margin-top: 8px; border-radius: 0; font-size: 11px; color: #856404; page-break-inside: avoid; break-inside: avoid; }
        .activity-badge { display: inline-block; padding: 4px 10px; border-radius: 6px; font-size: 10px; font-weight: 700; text-transform: uppercase; margin-left: 8px; }
        .badge-operating { background: #D5F4E6; color: #27AE60; }
        .badge-investing { background: #FFF3CD; color: #F39C12; }
        .badge-financing { background: #D6EAF8; color: #3498DB; }
        .analysis-section {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-top: 0;
        }
        .activity-grid, .cash-position-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }
        .activity-grid .cash-section, .cash-position-grid .cash-section {
          margin-bottom: 0;
        }
        .activity-grid .cash-section-title {
          min-height: 42px;
          font-size: 12px;
          line-height: 1.3;
          padding-top: 4px;
          padding-bottom: 4px;
        }
        .activity-grid .activity-badge {
          display: block;
          margin: 3px 0 0;
        }
        .activity-grid .line-item {
          gap: 8px;
          font-size: 11px;
          padding-top: 3px;
          padding-bottom: 3px;
        }
        .activity-grid .line-item > span:first-child {
          flex: 1;
        }
        .activity-grid .amount {
          white-space: nowrap;
        }
        .activity-grid .line-item.subtotal {
          align-items: flex-start;
          font-size: 12px;
          padding: 6px 8px;
        }
        .cash-position-grid .line-item {
          align-items: flex-start;
          gap: 8px;
          font-size: 13px;
          padding: 8px 10px;
        }
        .cash-position-grid .line-item > span:first-child {
          flex: 1;
        }
        .cash-position-grid .line-item > div {
          white-space: nowrap;
        }
        .analysis-box {
          page-break-inside: avoid;
          break-inside: avoid;
          min-height: 0;
          padding: 12px;
          background: rgba(248, 250, 251, 0.72);
          border: 1px solid #DDEAF3;
          border-left: 4px solid #27AE60;
          border-radius: 0;
        }
        .analysis-box.risk {
          background: rgba(255, 251, 234, 0.76);
          border-color: #F5D08A;
          border-left-color: #F39C12;
        }
        .analysis-title {
          font-size: 14px;
          font-weight: 700;
          color: #27AE60;
          margin-bottom: 8px;
        }
        .analysis-box.risk .analysis-title {
          color: #B45309;
        }
        .analysis-list {
          margin-left: 18px;
          font-size: 11px;
          color: #2C3E50;
          line-height: 1.4;
        }
        .analysis-list li {
          margin-bottom: 5px;
        }
        body { color: #111827; }
        .page-logo { filter: grayscale(1); }
        .title, .company-name, .subtitle, .date-range, .cash-section-title,
        .line-item, .line-item.main, .line-item.indent,
        .line-item.subtotal, .line-item.total, .line-item.balance,
        .line-item.closing, .line-item.closing.negative,
        .amount, .amount.positive, .amount.negative, .amount.neutral,
        .currency, .summary-item, .summary-item.cash-highlight, .note,
        .activity-badge, .badge-operating, .badge-investing,
        .badge-financing, .analysis-title,
        .analysis-box.risk .analysis-title, .analysis-list, .footer {
          color: #111827;
        }
        .divider { background: #374151; }
        .cash-section-title, .line-item.subtotal, .line-item.total,
        .line-item.balance, .line-item.closing,
        .line-item.closing.negative, .summary-box, .note,
        .activity-badge, .badge-operating, .badge-investing,
        .badge-financing, .analysis-box, .analysis-box.risk {
          background: #FFFFFF;
          border-color: #6B7280;
        }
        .line-item, .analysis-title { letter-spacing: 0.4px; }
        .cash-section-title {
          padding-left: 0;
          border-left: 0;
          border-bottom: 1px solid #6B7280;
        }
        .activity-badge {
          padding: 0;
          margin-left: 8px;
          font-weight: 600;
        }
        .summary-box, .note {
          border: 1px solid #6B7280;
          border-left-width: 1px;
        }
        .analysis-box, .analysis-box.risk {
          border: 1px solid #9CA3AF;
          border-left: 3px solid #4B5563;
        }
      ${PDF_REPORT_STYLES}
</style>
    </head>
    <body class="shrimply-pdf">
      <div class="pdf-page">
        <img class="page-bg" src="data:image/png;base64,${brandAssets.backgroundBase64}" alt="" />
        <div class="report-content">
          <div class="header">
            <img class="page-logo" src="data:image/png;base64,${brandAssets.logoBase64}" alt="Shrimply" />
            <div class="title">Statement of Cash Flows</div>
            <div class="company-name">${escapeHtml(companyName)}</div>
            <div class="subtitle">Cash Flow Statement (Direct Method)</div>
            <div class="date-range">For the period ${formatDate(startDate, language)} - ${formatDate(endDate, language)}</div>
            ${basisNote ? `<div class="date-range">${escapeHtml(basisNote)}</div>` : ''}
          </div>
      
      <div class="divider"></div>
      
      <!-- OPENING BALANCE -->
      <div class="cash-section">
        <div class="line-item balance">
          <span>Cash at Beginning of Period</span>
          <div>
            <span class="amount neutral">${money(openingBalance)}</span>
            <span class="currency">${escapeHtml(currencyCode)}</span>
          </div>
        </div>
      </div>
      
      <!-- OPERATING ACTIVITIES -->
      <div class="cash-section">
        <div class="cash-section-title">
          Cash Flows from Operating Activities
          <span class="activity-badge badge-operating">Operations</span>
        </div>
        
        ${operatingActivities.cashFromSales > 0 ? `
        <div class="line-item main">
          <span>Cash Received from Sales</span>
          <span class="amount positive">${money(operatingActivities.cashFromSales)}</span>
        </div>` : ''}
        
        ${operatingActivities.cashFromCustomers > 0 ? `
        <div class="line-item main">
          <span>Cash Received from Customers</span>
          <span class="amount positive">${money(operatingActivities.cashFromCustomers)}</span>
        </div>` : ''}
        
        ${operatingActivities.paymentToSuppliers > 0 ? `
        <div class="line-item main">
          <span>Cash Paid to Suppliers</span>
          <span class="amount negative">(${money(operatingActivities.paymentToSuppliers)})</span>
        </div>` : ''}
        
        ${operatingActivities.paymentForExpenses > 0 ? `
        <div class="line-item main">
          <span>Cash Paid for Operating Expenses</span>
          <span class="amount negative">(${money(operatingActivities.paymentForExpenses)})</span>
        </div>` : ''}
        
        ${operatingActivities.otherOperatingCash !== 0 ? `
        <div class="line-item main">
          <span>Other Operating Cash ${operatingActivities.otherOperatingCash > 0 ? 'Receipts' : 'Payments'}</span>
          <span class="amount ${operatingActivities.otherOperatingCash > 0 ? 'positive' : 'negative'}">
            ${operatingActivities.otherOperatingCash > 0 ? money(operatingActivities.otherOperatingCash) : `(${money(Math.abs(operatingActivities.otherOperatingCash))})`}
          </span>
        </div>` : ''}
        
        <div class="line-item subtotal">
          <span>Net Cash from Operating Activities</span>
          <div>
            <span class="amount ${netOperatingCash >= 0 ? 'positive' : 'negative'}">
              ${netOperatingCash >= 0 ? money(netOperatingCash) : `(${money(Math.abs(netOperatingCash))})`}
            </span>
            <span class="currency">${escapeHtml(currencyCode)}</span>
          </div>
        </div>
      </div>

      <div class="activity-grid">
      <!-- INVESTING ACTIVITIES -->
      <div class="cash-section">
        <div class="cash-section-title">
          Cash Flows from Investing Activities
          <span class="activity-badge badge-investing">Investments</span>
        </div>
        
        ${investingActivities.saleOfAssets > 0 ? `
        <div class="line-item main">
          <span>Proceeds from Sale of Assets</span>
          <span class="amount positive">${money(investingActivities.saleOfAssets)}</span>
        </div>` : ''}
        
        ${investingActivities.saleOfInvestments > 0 ? `
        <div class="line-item main">
          <span>Proceeds from Sale of Investments</span>
          <span class="amount positive">${money(investingActivities.saleOfInvestments)}</span>
        </div>` : ''}
        
        ${investingActivities.purchaseOfAssets > 0 ? `
        <div class="line-item main">
          <span>Purchase of Property & Equipment</span>
          <span class="amount negative">(${money(investingActivities.purchaseOfAssets)})</span>
        </div>` : ''}
        
        ${investingActivities.purchaseOfInvestments > 0 ? `
        <div class="line-item main">
          <span>Purchase of Investments</span>
          <span class="amount negative">(${money(investingActivities.purchaseOfInvestments)})</span>
        </div>` : ''}
        
        ${netInvestingCash === 0 ? `
        <div class="line-item main">
          <span>No Investing Activities</span>
          <span class="amount neutral">-</span>
        </div>` : ''}
        
        <div class="line-item subtotal">
          <span>Net Cash from Investing Activities</span>
          <div>
            <span class="amount ${netInvestingCash >= 0 ? 'positive' : 'negative'}">
              ${netInvestingCash >= 0 ? money(netInvestingCash) : `(${money(Math.abs(netInvestingCash))})`}
            </span>
            <span class="currency">${escapeHtml(currencyCode)}</span>
          </div>
        </div>
      </div>

      <!-- FINANCING ACTIVITIES -->
      <div class="cash-section">
        <div class="cash-section-title">
          Cash Flows from Financing Activities
          <span class="activity-badge badge-financing">Financing</span>
        </div>

        ${financingActivities.loansReceived > 0 ? `
        <div class="line-item main">
          <span>Proceeds from Loans</span>
          <span class="amount positive">${money(financingActivities.loansReceived)}</span>
        </div>` : ''}

        ${financingActivities.capitalContributed > 0 ? `
        <div class="line-item main">
          <span>Capital Contributed by Owners</span>
          <span class="amount positive">${money(financingActivities.capitalContributed)}</span>
        </div>` : ''}

        ${financingActivities.loanRepayments > 0 ? `
        <div class="line-item main">
          <span>Repayment of Loans</span>
          <span class="amount negative">(${money(financingActivities.loanRepayments)})</span>
        </div>` : ''}

        ${financingActivities.dividendsPaid > 0 ? `
        <div class="line-item main">
          <span>Dividends Paid</span>
          <span class="amount negative">(${money(financingActivities.dividendsPaid)})</span>
        </div>` : ''}

        ${financingActivities.ownerWithdrawals > 0 ? `
        <div class="line-item main">
          <span>Owner Withdrawals</span>
          <span class="amount negative">(${money(financingActivities.ownerWithdrawals)})</span>
        </div>` : ''}

        ${netFinancingCash === 0 ? `
        <div class="line-item main">
          <span>No Financing Activities</span>
          <span class="amount neutral">-</span>
        </div>` : ''}

        <div class="line-item subtotal">
          <span>Net Cash from Financing Activities</span>
          <div>
            <span class="amount ${netFinancingCash >= 0 ? 'positive' : 'negative'}">
              ${netFinancingCash >= 0 ? money(netFinancingCash) : `(${money(Math.abs(netFinancingCash))})`}
            </span>
            <span class="currency">${escapeHtml(currencyCode)}</span>
          </div>
        </div>
      </div>
      </div>

      <div class="footer">
        <span>Generated by Shrimply - ${escapeHtml(companyName)}</span>
        <span>Page 1 of 2</span>
      </div>
        </div>
      </div>

      <div class="pdf-page">
        <img class="page-bg" src="data:image/png;base64,${brandAssets.backgroundBase64}" alt="" />
        <div class="report-content">
          <div class="header">
            <img class="page-logo" src="data:image/png;base64,${brandAssets.logoBase64}" alt="Shrimply" />
            <div class="title">Cash Flow Summary</div>
            <div class="company-name">${escapeHtml(companyName)}</div>
            <div class="subtitle">Closing Cash Position, Executive Review, and Liquidity Risks</div>
            <div class="date-range">For the period ${formatDate(startDate, language)} - ${formatDate(endDate, language)}</div>
            ${basisNote ? `<div class="date-range">${escapeHtml(basisNote)}</div>` : ''}
          </div>
          <div class="divider"></div>

      <div class="cash-position-grid">
      <!-- NET CHANGE -->
      <div class="cash-section">
        <div class="line-item total">
          <span>Net Increase/(Decrease) in Cash</span>
          <div>
            <span class="amount ${netCashChange >= 0 ? 'positive' : 'negative'}">
              ${netCashChange >= 0 ? money(netCashChange) : `(${money(Math.abs(netCashChange))})`}
            </span>
            <span class="currency">${escapeHtml(currencyCode)}</span>
          </div>
        </div>
      </div>
      
      <!-- CLOSING BALANCE -->
      <div class="cash-section">
        <div class="line-item closing ${closingBalance < 0 ? 'negative' : ''}">
          <span>Cash at End of Period</span>
          <div>
            <span class="amount ${closingBalance >= 0 ? 'positive' : 'negative'}">${closingBalance >= 0 ? money(closingBalance) : `(${money(Math.abs(closingBalance))})`}</span>
            <span class="currency">${escapeHtml(currencyCode)}</span>
          </div>
        </div>
      </div>
      </div>
      
      <!-- SUMMARY BOX -->
      <div class="summary-box">
        <div class="summary-item">
          <span>Operating Activities:</span>
          <span class="amount ${netOperatingCash >= 0 ? 'positive' : 'negative'}">${netOperatingCash >= 0 ? money(netOperatingCash) : `(${money(Math.abs(netOperatingCash))})`}</span>
        </div>
        <div class="summary-item">
          <span>Investing Activities:</span>
          <span class="amount ${netInvestingCash >= 0 ? 'positive' : 'negative'}">${netInvestingCash >= 0 ? money(netInvestingCash) : `(${money(Math.abs(netInvestingCash))})`}</span>
        </div>
        <div class="summary-item">
          <span>Financing Activities:</span>
          <span class="amount ${netFinancingCash >= 0 ? 'positive' : 'negative'}">${netFinancingCash >= 0 ? money(netFinancingCash) : `(${money(Math.abs(netFinancingCash))})`}</span>
        </div>
        <div class="summary-item cash-highlight">
          <span>Net Change in Cash:</span>
          <span class="amount ${netCashChange >= 0 ? 'positive' : 'negative'}">${netCashChange >= 0 ? money(netCashChange) : `(${money(Math.abs(netCashChange))})`}</span>
        </div>
      </div>
      
      <div class="note">
        <strong>Note:</strong> This statement focuses on cash movement and liquidity. It should not be interpreted as a Profit and Loss report.
      </div>

      <div class="analysis-section">
        <div class="analysis-box">
          <div class="analysis-title">Executive Summary</div>
          <ul class="analysis-list">
            ${reportAnalysis.executiveSummary.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
          </ul>
        </div>
        <div class="analysis-box risk">
          <div class="analysis-title">Risk Assessment</div>
          <ul class="analysis-list">
            ${reportAnalysis.riskAssessment.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
          </ul>
        </div>
      </div>

      <div class="footer">
        <span>Generated on ${formatPdfDateTime(new Date(), language, {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        })}</span>
        <span>Page 2 of 2</span>
      </div>
        </div>
      </div>
    </body>
    </html>
  `, language);
};

export const exportCashFlowPDF = async (data: CashFlowData, language: PdfLanguage = 'en') => {
  try {
    const brandAssets = await loadCashFlowBrandAssets();
    const html = generateCashFlowHTML(data, brandAssets, language, Platform.OS === 'ios');
    
    const { uri } = await Print.printToFileAsync({
      html,
      textZoom: 100,
      width: 612,
      height: 792,
      margins: {
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
      },
      base64: false,
    });
    
    // Create Custom Filename
    const cleanDate = new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }).replace(' ', '');
    const safeCompanyName = data.companyName.replace(/[^a-zA-Z0-9]/g, '');
    const filename = `CashFlow_${safeCompanyName}_${cleanDate}.pdf`;
    
    const newUri = `${FileSystem.documentDirectory}${filename}`;
    await FileSystem.copyAsync({
      from: uri,
      to: newUri
    });
    
    const canShare = await Sharing.isAvailableAsync();
    
    if (canShare) {
      await Sharing.shareAsync(newUri, {
        mimeType: 'application/pdf',
        dialogTitle: localizePdfText('Share Cash Flow Statement', language),
        UTI: 'com.adobe.pdf',
      });
    } else {
      Alert.alert(
        localizePdfText('PDF Generated', language),
        localizePdfText(`Your cash flow statement has been saved to: ${newUri}`, language),
        [{ text: localizePdfText('OK', language) }]
      );
    }
    
    return newUri;
  } catch (error) {
    console.error('Error generating PDF:', error);
    Alert.alert(localizePdfText('Error', language), localizePdfText('Failed to generate PDF report', language));
    throw error;
  }
};

export const prepareCashFlowData = (
  period: string,
  startDate: string,
  endDate: string,
  companyName: string,
  openingBalance: number,
  operatingActivities: CashFlowData['operatingActivities'],
  investingActivities: CashFlowData['investingActivities'],
  financingActivities: CashFlowData['financingActivities'],
  currencyCode: string,
  currencySymbol: string,
): CashFlowData => {
  return {
    period,
    startDate,
    endDate,
    companyName,
    openingBalance,
    operatingActivities,
    investingActivities,
    financingActivities,
    currencyCode,
    currencySymbol,
  };
};
