// Shared by native print templates and their generated web counterparts.
// Keep these rules scoped: a website's heading fonts must not enter a report.
export const PDF_REPORT_STYLES = `
  .shrimply-pdf, .shrimply-pdf * { font-family: Arial, Helvetica, sans-serif; }
  .shrimply-pdf { color: #16324A; font-size: 12px; line-height: 1.4; }
  .shrimply-pdf .pdf-page { font-family: Arial, Helvetica, sans-serif; line-height: 1.4; }
  .shrimply-pdf .title, .shrimply-pdf .cogs-title, .shrimply-pdf .shell header h1 {
    font-family: Arial, Helvetica, sans-serif; font-size: 24px; font-weight: 700;
    line-height: 1.2; color: #0F4C75; text-transform: none; letter-spacing: 0;
    overflow-wrap: anywhere; margin-top: 0;
  }
  .shrimply-pdf h2, .shrimply-pdf .section-title, .shrimply-pdf .cash-section-title,
  .shrimply-pdf .report-heading, .shrimply-pdf .cogs-section h2 {
    font-family: Arial, Helvetica, sans-serif; font-size: 14px; font-weight: 700;
    line-height: 1.3; color: #0F4C75; text-transform: none; letter-spacing: 0;
    overflow-wrap: anywhere;
  }
  .shrimply-pdf h3, .shrimply-pdf .analysis-title, .shrimply-pdf .panel-title {
    font-family: Arial, Helvetica, sans-serif; font-size: 12px; font-weight: 700;
    line-height: 1.3; color: #0F4C75; text-transform: none; letter-spacing: 0;
    overflow-wrap: anywhere;
  }
  .shrimply-pdf .company-name, .shrimply-pdf .cogs-company { font-size: 12px; font-weight: 700; line-height: 1.4; }
  .shrimply-pdf .subtitle, .shrimply-pdf .date-range, .shrimply-pdf .farm-info,
  .shrimply-pdf .metadata, .shrimply-pdf .cogs-meta, .shrimply-pdf .report-info,
  .shrimply-pdf .shell header p { font-size: 10px; line-height: 1.4; overflow-wrap: anywhere; }
  .shrimply-pdf .report-row, .shrimply-pdf .analysis-line, .shrimply-pdf .analysis-list,
  .shrimply-pdf .cogs-line, .shrimply-pdf .cogs-list, .shrimply-pdf .data-quality,
  .shrimply-pdf section p, .shrimply-pdf .priorities p { font-size: 12px; line-height: 1.4; }
  .shrimply-pdf .note, .shrimply-pdf .notes, .shrimply-pdf .cogs-note,
  .shrimply-pdf .section-note, .shrimply-pdf .scope-note, .shrimply-pdf .threshold-note,
  .shrimply-pdf .basis p { font-size: 10px; line-height: 1.4; }
  .shrimply-pdf .indicator-label, .shrimply-pdf .indicator-value,
  .shrimply-pdf .summary-label, .shrimply-pdf .summary-unit,
  .shrimply-pdf .shell label { font-size: 9px; line-height: 1.35; }
  .shrimply-pdf table { table-layout: fixed; }
  .shrimply-pdf th { font-weight: 700; text-transform: none; letter-spacing: 0; }
  .shrimply-pdf th, .shrimply-pdf td { font-size: 9px; line-height: 1.35; overflow-wrap: anywhere; word-break: normal; }
  .shrimply-pdf td { font-variant-numeric: tabular-nums; }
  .shrimply-pdf th small { font-size: 8px; line-height: 1.3; }
  .shrimply-pdf .footer, .shrimply-pdf footer, .shrimply-pdf .cogs-footer { font-size: 9px; line-height: 1.35; color: #526879; }
  .shrimply-pdf .footer > *, .shrimply-pdf footer > * { min-width: 0; overflow-wrap: anywhere; }
  .shrimply-pdf strong, .shrimply-pdf b { font-weight: 700; }
  .shrimply-pdf .header, .shrimply-pdf .cogs-header, .shrimply-pdf .header-main { flex-shrink: 0; min-width: 0; }
  .shrimply-pdf .header-main, .shrimply-pdf .header-left { overflow-wrap: anywhere; }
  .shrimply-pdf .header-right { flex-shrink: 0; margin-left: 16px; }
  .shrimply-pdf tr { break-inside: avoid; page-break-inside: avoid; }
  .shrimply-pdf thead { display: table-header-group; }
  .shrimply-pdf .summary-card strong { max-width: none; white-space: normal; overflow-wrap: anywhere; text-overflow: clip; }
  .shrimply-pdf .summary-card { align-items: flex-start; }
  .shrimply-pdf .amount { font-variant-numeric: tabular-nums; }
  .shrimply-pdf .line-item, .shrimply-pdf .analysis-title { letter-spacing: 0; }
  .shrimply-pdf .line-item > span:first-child { min-width: 0; overflow-wrap: anywhere; }
  .shrimply-pdf .line-item > :last-child { flex-shrink: 0; }
  .shrimply-pdf .shell .meta > div, .shrimply-pdf .shell .metric,
  .shrimply-pdf .shell .summary-strip > div, .shrimply-pdf .shell .profit-grid > div { min-width: 0; overflow-wrap: anywhere; }
  .shrimply-pdf .shell .metric strong { font-size: 18px; }
  .shrimply-pdf .detail-copy, .shrimply-pdf td strong, .shrimply-pdf .number { font-size: 9px; line-height: 1.35; }
  .shrimply-pdf .number { letter-spacing: 0; }
  .shrimply-pdf .lab-table td, .shrimply-pdf .lab-table th,
  .shrimply-pdf .lab-results td, .shrimply-pdf .lab-results th,
  .shrimply-pdf .water-table td, .shrimply-pdf .water-table th { font-size: 9px; line-height: 1.35; overflow-wrap: anywhere; }
`;

// Conservative line budgets also work in native printing, before a DOM exists.
export const pdfTextLines = (text: unknown, charactersPerLine: number): number =>
  String(text ?? '').split(/\r?\n/).reduce((sum, line) => sum + Math.max(1, Math.ceil(Array.from(line).length / charactersPerLine)), 0);

export const paginatePdfRows = <T,>(rows: T[], budget: number, height: (row: T) => number): T[][] => {
  const pages: T[][] = [];
  let page: T[] = [];
  let used = 0;
  for (const row of rows) {
    const rowHeight = height(row);
    if (page.length && used + rowHeight > budget) { pages.push(page); page = []; used = 0; }
    page.push(row);
    used += rowHeight;
  }
  if (page.length) pages.push(page);
  return pages.length ? pages : [[]];
};
