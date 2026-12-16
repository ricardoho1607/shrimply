export type OrsonTrend = {
  label: string;
  before: string;
  after: string;
  unit: string;
  direction: 'up' | 'down' | 'steady';
  change?: string;
};

// Only promote a complete label and two explicit measurements. Keep the original
// decimal spelling. Three decimal places could instead be a thousands separator.
const LABEL = /^(\p{L}[\p{L}\p{M}\p{N} .()/%°-]{0,63})[:：]\s*(.+)$/u;
const READING = /^(\d{1,9}(?:[.,]\d{1,2})?)\s*(kg|g|mg|(?:kg|g)\/(?:day|hari|ngày|วัน|天|d)|(?:mg|g)\/[lL]|ppm|ppt|°C|°F|cm|mm|m|%)?$/;
const CHANGE = /\s*\(([+−-]?\d{1,9}(?:[.,]\d{1,2})?%)\)$/;
const numeric = (value: string) => Number(value.replace(',', '.').replace('−', '-').replace('%', ''));

export function parseOrsonTrend(line: string): OrsonTrend | null {
  if (line.length > 160 || !(line.includes('→') || line.includes('->'))) return null;
  const match = line.trim().replace(/^•\s+/, '').match(LABEL);
  if (!match) return null;
  const label = match[1].trim();
  const readings = match[2].split(/\s*(?:→|->)\s*/);
  if (readings.length !== 2) return null;
  const change = readings[1].match(CHANGE)?.[1];
  const start = readings[0].match(READING);
  const end = readings[1].replace(CHANGE, '').match(READING);
  if (!start || !end) return null;

  const before = start[1], after = end[1], unit = end[2] ?? '';
  // A single trailing unit applies to both values. Never convert or guess units.
  if (start[2] && start[2] !== unit) return null;
  const unitless = /\b(?:pH|FCR)\b/i.test(label);
  if (unitless !== !unit) return null;
  const labelUnit = label.match(/\(([^()]+)\)$/)?.[1];
  if (labelUnit && READING.test('1 ' + labelUnit) && labelUnit !== unit) return null;
  const values = before + after + (change ?? '');
  if (values.includes(',') && values.includes('.')) return null;
  const from = numeric(before), to = numeric(after);
  const direction = to > from ? 'up' : to < from ? 'down' : 'steady';

  // Validate a supplied percentage at its printed precision, never invent one.
  if (change) {
    if (from === 0 || (direction === 'up' && !change.startsWith('+'))
      || (direction === 'down' && !/^[−-]/.test(change))
      || (direction === 'steady' && numeric(change) !== 0)) return null;
    const decimals = change.match(/[.,](\d+)/)?.[1].length ?? 0;
    const scale = 10 ** decimals;
    const expected = Math.abs(100 * (to - from) / from);
    if (Math.round((expected + 1e-9) * scale) / scale !== Math.abs(numeric(change))) return null;
  }
  return { label, before, after, unit, direction, ...(change ? { change } : {}) };
}

export const trendSymbols = { up: '↑', down: '↓', steady: '=' } as const;

const words: Record<string, Record<OrsonTrend['direction'] | 'to', string>> = {
  en: { up: 'increased from', down: 'decreased from', steady: 'unchanged from', to: 'to' },
  id: { up: 'naik dari', down: 'turun dari', steady: 'tetap dari', to: 'ke' },
  th: { up: 'เพิ่มขึ้นจาก', down: 'ลดลงจาก', steady: 'คงที่จาก', to: 'เป็น' },
  vi: { up: 'tăng từ', down: 'giảm từ', steady: 'không đổi từ', to: 'đến' },
  zh: { up: '上升，从', down: '下降，从', steady: '保持不变，从', to: '到' },
};

export function trendDescription(trend: OrsonTrend, language: string): string {
  const { label, direction, before, after, unit, change } = trend;
  const copy = words[language] ?? words.en;
  const suffix = unit ? ' ' + unit : '';
  return label + ': ' + copy[direction] + ' ' + before + suffix + ' ' + copy.to + ' ' + after + suffix
    + (change ? ' (' + change + ')' : '');
}
