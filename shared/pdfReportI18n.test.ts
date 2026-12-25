import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  PDF_LANGUAGES,
  formatPdfDate,
  formatPdfDateTime,
  formatPdfNumber,
  getPdfLocale,
  localizePdfHtml,
  localizePdfText,
  normalizePdfLanguage,
  type PdfLanguage,
} from './pdfReportI18n.ts';

type TypeScriptCompiler = {
  ModuleKind: { CommonJS: number };
  ScriptTarget: { ES2022: number };
  transpileModule: (
    input: string,
    options: { compilerOptions: { module: number; target: number; esModuleInterop: boolean } },
  ) => { outputText: string };
};

// eslint-disable-next-line @typescript-eslint/no-require-imports
const ts = require('typescript') as TypeScriptCompiler;

test('PDF calendar dates remain on the same day across device time zones', () => {
  const previous = process.env.TZ;
  try {
    for (const zone of ['America/Los_Angeles', 'Australia/Melbourne', 'Asia/Jakarta']) {
      process.env.TZ = zone;
      assert.equal(formatPdfDate('2026-10-29', 'en'), '29 Oct 2026');
    }
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

const noOverwatchResult = 'No Plankton Overwatch result was available for the selected ponds. Missing observations were not treated as stable.';
const oneHighRiskPond = '1 pond shows high-risk indicators such as low survival, elevated FCR, flat growth, or high mortality.';
const savedOverwatchResult = 'Plankton Overwatch: A1 HIGH; A2 STABLE. No high or critical plankton state is currently saved for the selected ponds.';

test('sampling risk text is fully localized without mixed English pond wording', () => {
  const expected = {
    en: {
      noOverwatchResult,
      oneHighRiskPond,
    },
    id: {
      noOverwatchResult: 'Tidak tersedia hasil Pengawasan Plankton untuk kolam yang dipilih. Pengamatan yang tidak tersedia tidak dianggap stabil.',
      oneHighRiskPond: '1 kolam menunjukkan indikator risiko tinggi seperti kelangsungan hidup rendah, FCR tinggi, pertumbuhan datar, atau mortalitas tinggi.',
    },
    th: {
      noOverwatchResult: 'ไม่มีผลการเฝ้าระวังแพลงก์ตอนสำหรับบ่อที่เลือก ข้อมูลสังเกตการณ์ที่ขาดหายไม่ได้ถือว่ามีเสถียรภาพ',
      oneHighRiskPond: '1 บ่อแสดงตัวชี้วัดความเสี่ยงสูง เช่น อัตรารอดต่ำ FCR สูง การเติบโตคงที่ หรือการตายสูง',
    },
    vi: {
      noOverwatchResult: 'Không có kết quả Giám sát Sinh vật phù du cho các ao đã chọn. Các quan sát còn thiếu không được xem là ổn định.',
      oneHighRiskPond: '1 ao có chỉ báo rủi ro cao như tỷ lệ sống thấp, FCR cao, tăng trưởng chậm hoặc tỷ lệ chết cao.',
    },
    zh: {
      noOverwatchResult: '所选池塘没有浮游生物监测结果。缺失的观测不会被视为稳定。',
      oneHighRiskPond: '1 个池塘显示高风险指标，例如成活率低、FCR 偏高、生长停滞或死亡率高。',
    },
  } as const;

  for (const [language, copy] of Object.entries(expected)) {
    assert.equal(localizePdfText(noOverwatchResult, language), copy.noOverwatchResult, language);
    assert.equal(localizePdfText(oneHighRiskPond, language), copy.oneHighRiskPond, language);
  }
});

test('Indonesian PDF terminology distinguishes ponds from farms', () => {
  assert.equal(localizePdfText('Pond', 'id'), 'Kolam');
  assert.equal(localizePdfText('Pond Name', 'id'), 'Nama Kolam');
  assert.equal(localizePdfText('Pond Performance Summary', 'id'), 'Ringkasan Kinerja Kolam');
  assert.equal(localizePdfText('Farm', 'id'), 'Tambak');
});

test('cycle report average MBW copy is localized', () => {
  assert.equal(localizePdfText('Average MBW', 'id'), 'MBW Rata-rata');
  assert.equal(
    localizePdfText('Biomass-weighted average across all Partial and Final Harvest records.', 'id'),
    'Rata-rata tertimbang biomassa dari seluruh catatan Panen Parsial dan Final.',
  );
  for (const language of ['th', 'vi', 'zh']) {
    assert.notEqual(localizePdfText('Average MBW', language), 'Average MBW');
    assert.doesNotMatch(
      localizePdfText('Biomass-weighted average across all Partial and Final Harvest records.', language),
      /Biomass-weighted|Partial|Final Harvest/,
    );
  }
});

test('cycle report executive dashboard headings are localized', () => {
  const phrases = [
    'Executive performance snapshot',
    'Previous cycle comparison',
    'Priority review and next action',
    'Recent MBW movement',
    'Data quality and assumptions',
  ];
  for (const language of ['id', 'th', 'vi', 'zh'] as const) {
    phrases.forEach((phrase) => assert.notEqual(localizePdfText(phrase, language), phrase));
  }
});

test('cycle report comparison and action copy has no English leaks', () => {
  const cases = [
    ['Metric', /\bMetric\b/],
    ['Current', /\bCurrent\b/],
    ['Previous', /\bPrevious\b/],
    ['Change', /\bChange\b/],
    ['Yield', /\bYield\b/],
    ['Current vs Cycle 2', /\bCurrent vs\b/],
    ['Closure review', /\bClosure review\b/],
    ['1 non-harvest closure recorded.', /\bnon-harvest closure\b/],
    ['2 non-harvest closures recorded.', /\bnon-harvest closures\b/],
    ['Review the recorded cause and prevention steps before the next stocking.', /\brecorded cause|prevention steps|next stocking\b/],
    ['Feed efficiency', /\bFeed efficiency\b/],
    ['2 ponds exceeded the 1.80 FCR review level.', /\bponds exceeded|review level\b/],
    ['Check feed logs, biomass estimates, and harvest linkage.', /\bfeed logs|biomass estimates|harvest linkage\b/],
    ['Survival review', /\bSurvival review\b/],
    ['1 pond finished below 75% actual survival.', /\bpond finished below|actual survival\b/],
    ['85% of ponds have valid MBW sampling.', /\bof ponds have valid\b/],
    ['Complete missing MBW records before comparing growth performance.', /\bmissing MBW records|growth performance\b/],
    ['Profitability review', /\bProfitability review\b/],
    ['Recorded cycle costs exceeded recorded harvest revenue.', /\bcycle costs exceeded|harvest revenue\b/],
    ['Reconcile selling prices and every cycle-linked expense.', /\bReconcile selling prices|cycle-linked expense\b/],
    ['No major review flags', /\bNo major review flags\b/],
    ['The available records did not trigger the cycle screening checks.', /\bavailable records|cycle screening checks\b/],
    ['Confirm results against farm targets before the next stocking decision.', /\bConfirm results|farm targets|stocking decision\b/],
    ['21.00 g to 24.00 g', /\bg to\b/],
    ['40.54 t/ha yield', /\byield\b/],
    ['No valid MBW trend', /\bNo valid MBW trend\b/],
    ['Pond Performance - Continued', /\bPond Performance|Continued\b/],
  ] as const;

  for (const language of ['id', 'th', 'vi', 'zh'] as const) {
    cases.forEach(([text, englishLeak]) => {
      assert.doesNotMatch(localizePdfText(text, language), englishLeak, `${language}: ${text}`);
    });
  }
});

test('saved Overwatch statuses and summary are localized together', () => {
  assert.equal(
    localizePdfText(savedOverwatchResult, 'id'),
    'Pengawasan Plankton: A1 TINGGI; A2 STABIL. Saat ini tidak ada status plankton tinggi atau kritis yang tersimpan untuk kolam yang dipilih.',
  );
  for (const language of ['th', 'vi', 'zh']) {
    const localized = localizePdfText(savedOverwatchResult, language);
    assert.doesNotMatch(localized, /Plankton Overwatch|\bHIGH\b|\bSTABLE\b|No high or critical/);
  }
});

type ReferenceI18nModule = {
  normalizePdfLanguage: typeof normalizePdfLanguage;
  getPdfLocale: typeof getPdfLocale;
  localizePdfText: typeof localizePdfText;
  localizePdfHtml: typeof localizePdfHtml;
  formatPdfDate: typeof formatPdfDate;
  formatPdfDateTime: typeof formatPdfDateTime;
  formatPdfNumber: typeof formatPdfNumber;
};

const buildReferencePdfI18n = (): ReferenceI18nModule => {
  const source = fs.readFileSync(path.join(__dirname, 'pdfReportI18n.ts'), 'utf8');
  const wrapped = `${source}\nexport const __TEST_TABLES__ = { PDF_PHRASES, INLINE_STANDALONE_PDF_TERMS, PDF_OVERWATCH_RISK_COPY, PDF_CYCLE_REPORT_DYNAMIC_COPY };\n`;
  const compiled = ts.transpileModule(wrapped, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  const mod: { exports: Record<string, unknown> } = { exports: {} };
  new Function('exports', 'require', 'module', compiled)(mod.exports, require, mod);
  const tables = mod.exports.__TEST_TABLES__ as {
    PDF_PHRASES: Record<PdfLanguage, string>[];
    INLINE_STANDALONE_PDF_TERMS: Set<string>;
    PDF_OVERWATCH_RISK_COPY: Record<Exclude<PdfLanguage, 'en'>, {
      title: string;
      states: Record<string, string>;
      elevated: string;
      normal: string;
    }>;
    PDF_CYCLE_REPORT_DYNAMIC_COPY: Record<Exclude<PdfLanguage, 'en'>, {
      currentVs: (cycleName: string) => string;
      closureCount: (count: string) => string;
      highFcrCount: (count: string) => string;
      lowSurvivalCount: (count: string) => string;
      samplingCoverage: (coverage: string) => string;
      mbwMovement: (previous: string, current: string) => string;
      yield: (value: string) => string;
    }>;
  };

  const isStandalone = (value: string): boolean => /^[A-Za-z]+$/.test(value);
  const escapeRe = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const sorted = [...tables.PDF_PHRASES].sort((a, b) => b.en.length - a.en.length);
  const byEnglish = new Map(sorted.map((phrase) => [phrase.en, phrase]));
  const replaceable = sorted.filter(
    (phrase) => !isStandalone(phrase.en) || tables.INLINE_STANDALONE_PDF_TERMS.has(phrase.en),
  );
  const linearPattern = new RegExp(
    replaceable
      .map((phrase) => tables.INLINE_STANDALONE_PDF_TERMS.has(phrase.en)
        ? `\\b${escapeRe(phrase.en)}\\b`
        : escapeRe(phrase.en))
      .join('|'),
    'g',
  );

  const refLocalizeText = (value: string, language?: string | null): string => {
    const normalized = normalizePdfLanguage(language);
    if (normalized === 'en' || !value) return value;

    const overwatchMatch = value.match(
      /^(\s*)Plankton Overwatch:\s*(.+?)\.\s+(Review the saved evidence and next action for elevated ponds before changing feed or water management\.|No high or critical plankton state is currently saved for the selected ponds\.)(\s*)$/,
    );
    if (overwatchMatch) {
      const [, leading, statuses, conclusion, trailing] = overwatchMatch;
      const copy = tables.PDF_OVERWATCH_RISK_COPY[normalized];
      const localizedStatuses = statuses.replace(
        /\b(INSUFFICIENT|STABLE|WATCH|HIGH|CRITICAL)\b/g,
        (state) => copy.states[state] || state,
      );
      const localizedConclusion = conclusion.startsWith('Review') ? copy.elevated : copy.normal;
      return `${leading}${copy.title}: ${localizedStatuses}. ${localizedConclusion}${trailing}`;
    }

    const cycleCopy = tables.PDF_CYCLE_REPORT_DYNAMIC_COPY[normalized];
    const currentVsMatch = value.match(/^(\s*)Current vs (.+?)(\s*)$/);
    if (currentVsMatch) return `${currentVsMatch[1]}${cycleCopy.currentVs(currentVsMatch[2])}${currentVsMatch[3]}`;
    const closureCountMatch = value.match(/^(\s*)(\d+) non-harvest closures? recorded\.(\s*)$/);
    if (closureCountMatch) return `${closureCountMatch[1]}${cycleCopy.closureCount(closureCountMatch[2])}${closureCountMatch[3]}`;
    const highFcrCountMatch = value.match(/^(\s*)(\d+) ponds? exceeded the 1\.80 FCR review level\.(\s*)$/);
    if (highFcrCountMatch) return `${highFcrCountMatch[1]}${cycleCopy.highFcrCount(highFcrCountMatch[2])}${highFcrCountMatch[3]}`;
    const lowSurvivalCountMatch = value.match(/^(\s*)(\d+) ponds? finished below 75% actual survival\.(\s*)$/);
    if (lowSurvivalCountMatch) return `${lowSurvivalCountMatch[1]}${cycleCopy.lowSurvivalCount(lowSurvivalCountMatch[2])}${lowSurvivalCountMatch[3]}`;
    const samplingCoverageMatch = value.match(/^(\s*)(.+?)% of ponds have valid MBW sampling\.(\s*)$/);
    if (samplingCoverageMatch) return `${samplingCoverageMatch[1]}${cycleCopy.samplingCoverage(samplingCoverageMatch[2])}${samplingCoverageMatch[3]}`;
    const mbwMovementMatch = value.match(/^(\s*)(.+?) g to (.+?) g(\s*)$/);
    if (mbwMovementMatch) return `${mbwMovementMatch[1]}${cycleCopy.mbwMovement(mbwMovementMatch[2], mbwMovementMatch[3])}${mbwMovementMatch[4]}`;
    const yieldMatch = value.match(/^(\s*)(.+?) t\/ha yield(\s*)$/);
    if (yieldMatch) return `${yieldMatch[1]}${cycleCopy.yield(yieldMatch[2])}${yieldMatch[3]}`;

    const pageMatch = value.match(/^(\s*)Page\s+(\d+)\s+of\s+(\d+)(\s*)$/);
    if (pageMatch) {
      const [, leading, current, total, trailing] = pageMatch;
      const pageText: Record<Exclude<PdfLanguage, 'en'>, string> = {
        id: `Halaman ${current} dari ${total}`,
        th: `หน้า ${current} จาก ${total}`,
        vi: `Trang ${current} / ${total}`,
        zh: `第 ${current} 页，共 ${total} 页`,
      };
      return `${leading}${pageText[normalized]}${trailing}`;
    }

    const projectionSizeMatch = value.match(/^(\s*)Size (.+?) in (.+?) days; revenue (.+?)(\s*)$/);
    if (projectionSizeMatch) {
      const [, leading, size, days, revenue, trailing] = projectionSizeMatch;
      const projectionText: Record<Exclude<PdfLanguage, 'en'>, string> = {
        id: `Ukuran ${size} dalam ${days} hari; pendapatan ${revenue}`,
        th: `ขนาด ${size} ใน ${days} วัน; รายได้ ${revenue}`,
        vi: `Cỡ ${size} trong ${days} ngày; doanh thu ${revenue}`,
        zh: `规格 ${size}，用时 ${days} 天；收入 ${revenue}`,
      };
      return `${leading}${projectionText[normalized]}${trailing}`;
    }

    const trimmed = value.trim();
    const exactPhrase = byEnglish.get(trimmed);
    if (exactPhrase && isStandalone(exactPhrase.en)) {
      const leadingWhitespace = value.match(/^\s*/)?.[0] ?? '';
      const trailingWhitespace = value.match(/\s*$/)?.[0] ?? '';
      return `${leadingWhitespace}${exactPhrase[normalized]}${trailingWhitespace}`;
    }

    return value.replace(linearPattern, (matched) => byEnglish.get(matched)?.[normalized] ?? matched);
  };

  return {
    normalizePdfLanguage,
    getPdfLocale,
    localizePdfText: refLocalizeText,
    localizePdfHtml: (html: string, language?: string | null): string => {
      const normalized = normalizePdfLanguage(language);
      const localized = html.replace(/>([^<>]+)</g, (_match, text: string) => `>${refLocalizeText(text, normalized)}<`);
      return localized.replace(/<html(?![^>]*\blang=)([^>]*)>/i, `<html lang="${normalized}"$1>`);
    },
    formatPdfDate: (value, language, options = { year: 'numeric', month: 'short', day: 'numeric' }) => {
      const date = value instanceof Date ? value : new Date(value);
      if (!Number.isFinite(date.getTime())) return '-';
      const dateOnly = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
      return date.toLocaleDateString(getPdfLocale(language), dateOnly ? { ...options, timeZone: 'UTC' } : options);
    },
    formatPdfDateTime: (
      value,
      language,
      options = { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' },
    ) => {
      const date = value instanceof Date ? value : new Date(value);
      if (!Number.isFinite(date.getTime())) return '-';
      return date.toLocaleString(getPdfLocale(language), options);
    },
    formatPdfNumber: (value, language, options) =>
      new Intl.NumberFormat(getPdfLocale(language), options).format(Number.isFinite(value) ? value : 0),
  };
};

const loadGeneratorWithI18n = (
  relativePath: string,
  i18nBinding: ReferenceI18nModule,
  cache = new Map<string, { exports: Record<string, unknown> }>(),
): Record<string, unknown> => {
  const root = path.resolve(__dirname, '..');
  const fullPath = path.resolve(root, relativePath);
  const existing = cache.get(fullPath);
  if (existing) return existing.exports;
  const mod: { exports: Record<string, unknown> } = { exports: {} };
  cache.set(fullPath, mod);
  const compiled = ts.transpileModule(fs.readFileSync(fullPath, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  new Function('module', 'exports', 'require', compiled)(mod, mod.exports, (spec: string) => {
    if (spec.endsWith('pdfReportI18n') || spec.endsWith('pdfReportI18n.ts')) return i18nBinding;
    if (spec.startsWith('.')) {
      let resolved = path.resolve(path.dirname(fullPath), spec);
      if (!path.extname(resolved)) resolved += fs.existsSync(`${resolved}.ts`) ? '.ts' : '.js';
      return loadGeneratorWithI18n(path.relative(root, resolved), i18nBinding, cache);
    }
    return require(spec);
  });
  return mod.exports;
};

const withFixedClock = <T,>(iso: string, fn: () => T): T => {
  const RealDate = Date;
  const fixedMs = new RealDate(iso).getTime();
  class FixedDate extends RealDate {
    constructor(...args: unknown[]) {
      if (args.length === 0) super(fixedMs);
      else super(...(args as [string | number | Date]));
    }
    static override now(): number {
      return fixedMs;
    }
  }
  globalThis.Date = FixedDate as unknown as DateConstructor;
  try {
    return fn();
  } finally {
    globalThis.Date = RealDate;
  }
};

test('optimized PDF reports produce 100% byte-for-byte identical HTML across all 5 languages', () => {
  const referenceI18n = buildReferencePdfI18n();
  const optimizedI18n: ReferenceI18nModule = {
    normalizePdfLanguage,
    getPdfLocale,
    localizePdfText,
    localizePdfHtml,
    formatPdfDate,
    formatPdfDateTime,
    formatPdfNumber,
  };

  const brandAssets = { backgroundBase64: 'AA==', logoBase64: 'BB==' };
  const refTx = loadGeneratorWithI18n('web/src/lib/generated/mobileTransactionHistoryReport.ts', referenceI18n);
  const optTx = loadGeneratorWithI18n('web/src/lib/generated/mobileTransactionHistoryReport.ts', optimizedI18n);
  const refSampling = loadGeneratorWithI18n('web/src/lib/generated/mobileSamplingReport.ts', referenceI18n);
  const optSampling = loadGeneratorWithI18n('web/src/lib/generated/mobileSamplingReport.ts', optimizedI18n);
  const refCycle = loadGeneratorWithI18n('web/src/lib/generated/mobileCycleReport.ts', referenceI18n);
  const optCycle = loadGeneratorWithI18n('web/src/lib/generated/mobileCycleReport.ts', optimizedI18n);
  const refPL = loadGeneratorWithI18n('web/src/lib/generated/mobileProfitLossReport.ts', referenceI18n);
  const optPL = loadGeneratorWithI18n('web/src/lib/generated/mobileProfitLossReport.ts', optimizedI18n);
  const refCF = loadGeneratorWithI18n('web/src/lib/generated/mobileCashFlowReport.ts', referenceI18n);
  const optCF = loadGeneratorWithI18n('web/src/lib/generated/mobileCashFlowReport.ts', optimizedI18n);
  const refCogs = loadGeneratorWithI18n('web/src/lib/generated/mobileCogsReport.ts', referenceI18n);
  const optCogs = loadGeneratorWithI18n('web/src/lib/generated/mobileCogsReport.ts', optimizedI18n);

  const txExpenses = Array.from({ length: 12 }, (_, i) => ({
    id: `exp-${i}`,
    date: `2026-03-${String((i % 28) + 1).padStart(2, '0')}`,
    category: i % 2 === 0 ? 'Feed' : 'Pond Additives',
    item: i % 2 === 0 ? 'Starter Feed 25kg' : 'Probiotic Mix',
    description: `Batch ${i} cycle record`,
    amount: 1250000 + i * 17500,
    reference: `REF-${10000 + i}`,
    cycleName: 'Cycle 2026-Q1',
    settlements: [{ id: `s-${i}`, date: '2026-03-15', amount: 1250000 + i * 17500 }],
  }));
  const txRevenues = [{
    id: 'rev-1',
    date: '2026-03-25',
    category: 'Shrimp Sales',
    item: 'Harvest Pond A1',
    description: 'Partial harvest sale',
    amount: 45000000,
    reference: 'INV-9001',
    cycleName: 'Cycle 2026-Q1',
    settlements: [{ id: 'sr-1', date: '2026-03-25', amount: 45000000 }],
  }];
  const prepareTx = refTx.prepareTransactionHistoryData as (...args: unknown[]) => unknown;
  const txData = prepareTx('Q1 2026', '2026-01-01', '2026-04-30', 'PT Tambak Udang Nusantara', 50000000, txExpenses, txRevenues, 'IDR', 'Rp');

  const samplingData = {
    farmName: 'Nusantara Farm 1',
    block: 'Block A-D',
    technician: 'Budi Santoso',
    reportDate: '2026-04-15',
    reportPeriod: 'Jan - Apr 2026',
    companyName: 'PT Tambak Udang Nusantara',
    ponds: Array.from({ length: 6 }, (_, p) => ({
      pondNumber: `Pond A${p + 1}`,
      supplier: 'CP Prima Hatchery',
      stockingDate: '2026-01-05',
      area: 2500,
      initialStock: 250000,
      density: 100,
      latestLabStatus: p % 2 === 0 ? {
        sampleDate: '2026-03-18',
        status: p % 4 === 0 ? 'warning' : 'good',
        mainIssue: 'Moderate Vibrio count observed in pond water',
        keyRisks: ['Elevated yellow Vibrio CFU/mL'],
        recommendations: ['Apply probiotic protocol and monitor DO morning and evening'],
      } : undefined,
      samplingHistory: [1, 2, 3].map((s) => ({
        samplingNumber: s,
        samplingDate: `2026-0${s + 1}-10`,
        doc: s * 20,
        mbw: 4 + s * 6.5,
        adg: 0.25,
        size: Math.round(1000 / (4 + s * 6.5)),
        sr: 88,
        biomass: 2200 + s * 600,
        feedCumulative: 2500 + s * 800,
        fcr: 1.38,
        mortality: 120,
        mortalityPercentage: 0.2,
      })),
    })),
  };

  const makeCycleInput = (i18n: ReferenceI18nModule, language: PdfLanguage) => ({
    report: {
      cycle: { cycleName: 'Cycle 2026-Q1', status: 'closed', stockingStartDate: '2026-01-01', closedAt: '2026-04-10' },
      ponds: Array.from({ length: 5 }, (_, p) => ({
        id: `p-${p}`,
        pondName: `Pond A${p + 1}`,
        supplier: 'CP Prima',
        doc: 95,
        area: 2500,
        initialPopulation: 250000,
        initialWeight: 0.5,
        latestMbw: 21.5,
        previousMbw: 19.2,
        mbwTrend: [10.2, 13.4, 16.1, 19.2, 21.5],
        finalHarvestMbw: 21.5,
        averageHarvestMbw: 20.8,
        productivityKgPerHa: 14500,
        totalFeedUsed: 5200,
        hasFinalHarvest: p < 4,
        isNonHarvestClosure: p === 4,
        closureReason: 'disease',
        harvestedBiomass: p < 4 ? 3625 : 0,
        harvestedPopulation: p < 4 ? 174000 : 0,
        actualSurvivalRate: 84.5,
        actualFcr: 1.48,
      })),
      harvestRecords: [{ id: 'h1' }],
      notes: [],
      comparison: {
        cycleName: 'Cycle 2025-Q3',
        yieldTonPerHa: 13.8,
        overallActualSurvivalRate: 82.1,
        actualFcr: 1.54,
        averageHarvestMbw: 19.9,
        grossMargin: 28.4,
      },
      totals: {
        pondCount: 5,
        totalArea: 12500,
        initialPopulation: 1250000,
        harvestedPopulation: 696000,
        harvestedBiomass: 14500,
        harvestRevenue: 1120000000,
        averageHarvestMbw: 20.8,
        costs: { feed: 440000000, additives: 88000000, maintenance: 32000000, manualExpenses: 160000000, total: 720000000 },
        grossProfit: 400000000,
        costPerKg: 49655,
        revenuePerKg: 77241,
        profitPerKg: 27586,
        yieldTonPerHa: 14.5,
        overallActualSurvivalRate: 84.5,
        actualFcr: 1.48,
        sampledPondCount: 5,
        samplingCoverage: 100,
        waterQualityPondCount: 5,
        waterQualityRecordCount: 450,
      },
    },
    companyName: 'PT Tambak Udang Nusantara',
    formatCurrency: (amount: number) => `Rp ${i18n.formatPdfNumber(amount, language, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`,
    language,
  });

  const baseFin = {
    period: 'Q1 2026',
    startDate: '2026-01-01',
    endDate: '2026-04-30',
    companyName: 'PT Tambak Udang Nusantara',
    currencyCode: 'IDR',
    currencySymbol: 'Rp',
  };
  const plData = {
    ...baseFin,
    totalRevenue: 500000000,
    revenueBreakdown: { 'Shrimp Sales': 500000000 },
    totalCOGS: 250000000,
    cogsBreakdown: { Feed: 180000000, 'Pond Additives': 70000000 },
    grossProfit: 250000000,
    totalOPEX: 60000000,
    opexBreakdown: { Labor: 40000000, Utilities: 20000000 },
    operatingIncome: 190000000,
    totalOtherExpenses: 10000000,
    otherExpenseBreakdown: { Interest: 10000000 },
    netProfit: 180000000,
  };
  const cfData = {
    ...baseFin,
    openingBalance: 50000000,
    basisNote: 'Only confirmed recorded payments.',
    operatingActivities: {
      cashFromSales: 500000000,
      cashFromCustomers: 10000000,
      paymentToSuppliers: 200000000,
      paymentForExpenses: 50000000,
      otherOperatingCash: 5000000,
    },
    investingActivities: {
      saleOfAssets: 20000000,
      saleOfInvestments: 0,
      purchaseOfAssets: 40000000,
      purchaseOfInvestments: 0,
    },
    financingActivities: {
      loansReceived: 50000000,
      capitalContributed: 0,
      loanRepayments: 10000000,
      dividendsPaid: 0,
      ownerWithdrawals: 0,
    },
  };
  const prepareCogs = refCogs.prepareCOGSData as (...args: unknown[]) => unknown;
  const cogsData = prepareCogs(
    'Q1 2026', '2026-01-01', '2026-04-30', 'PT Tambak Udang Nusantara',
    0, 180000000, 40000000, 70000000, 0, 500000000,
    { Feed: 180000000, Labor: 40000000, 'Pond Additives': 70000000 },
    'IDR', 'Rp',
  );

  for (const lang of PDF_LANGUAGES) {
    assert.equal(
      withFixedClock('2026-04-15T08:30:00Z', () => (optTx.generateTransactionHistoryHTML as (...args: unknown[]) => string)(txData, brandAssets, lang)),
      withFixedClock('2026-04-15T08:30:00Z', () => (refTx.generateTransactionHistoryHTML as (...args: unknown[]) => string)(txData, brandAssets, lang)),
      `Transaction History HTML mismatch for ${lang}`,
    );
    assert.equal(
      withFixedClock('2026-04-15T08:30:00Z', () => (optSampling.generateSamplingReportHTML as (...args: unknown[]) => string)(samplingData, brandAssets, lang)),
      withFixedClock('2026-04-15T08:30:00Z', () => (refSampling.generateSamplingReportHTML as (...args: unknown[]) => string)(samplingData, brandAssets, lang)),
      `Sampling Report HTML mismatch for ${lang}`,
    );
    assert.equal(
      withFixedClock('2026-04-15T08:30:00Z', () => (optCycle.generateCycleReportHtml as (...args: unknown[]) => string)(makeCycleInput(optimizedI18n, lang), brandAssets.backgroundBase64, brandAssets.logoBase64)),
      withFixedClock('2026-04-15T08:30:00Z', () => (refCycle.generateCycleReportHtml as (...args: unknown[]) => string)(makeCycleInput(referenceI18n, lang), brandAssets.backgroundBase64, brandAssets.logoBase64)),
      `Cycle Report HTML mismatch for ${lang}`,
    );
    assert.equal(
      withFixedClock('2026-04-15T08:30:00Z', () => (optPL.generateProfitLossHTML as (...args: unknown[]) => string)(plData, brandAssets, lang)),
      withFixedClock('2026-04-15T08:30:00Z', () => (refPL.generateProfitLossHTML as (...args: unknown[]) => string)(plData, brandAssets, lang)),
      `Profit & Loss HTML mismatch for ${lang}`,
    );
    assert.equal(
      withFixedClock('2026-04-15T08:30:00Z', () => (optCF.generateCashFlowHTML as (...args: unknown[]) => string)(cfData, brandAssets, lang)),
      withFixedClock('2026-04-15T08:30:00Z', () => (refCF.generateCashFlowHTML as (...args: unknown[]) => string)(cfData, brandAssets, lang)),
      `Cash Flow HTML mismatch for ${lang}`,
    );
    assert.equal(
      withFixedClock('2026-04-15T08:30:00Z', () => (optCogs.generateCOGSHTML as (...args: unknown[]) => string)(cogsData, brandAssets, lang)),
      withFixedClock('2026-04-15T08:30:00Z', () => (refCogs.generateCOGSHTML as (...args: unknown[]) => string)(cogsData, brandAssets, lang)),
      `COGS HTML mismatch for ${lang}`,
    );
  }
});

test('localizePdfHtml skips style blocks cleanly even after whitespace and preserves non-ASCII text nodes', () => {
  const html = `<!DOCTYPE html><html><head><title>Cycle Report</title>\n  <style>.good { color: #2D7A4F; } .warning { color: #B45309; } .negative { color: #C0392B; }</style></head><body><p>123,456.78</p><p class="good">Good</p><p>Page 2 of 5</p></body></html>`;
  for (const lang of ['id', 'th', 'vi', 'zh'] as const) {
    const localized = localizePdfHtml(html, lang);
    assert.match(localized, new RegExp(`<html lang="${lang}">`));
    assert.ok(
      localized.includes('<style>.good { color: #2D7A4F; } .warning { color: #B45309; } .negative { color: #C0392B; }</style>'),
      `Style block CSS selectors must remain untouched for ${lang}`,
    );
    assert.ok(localized.includes('<p>123,456.78</p>'));
    assert.ok(!localized.includes('<p class="good">Good</p>'));
    assert.ok(!localized.includes('<p>Page 2 of 5</p>'));
  }

  const enHtml = localizePdfHtml(html, 'en');
  assert.equal(enHtml, html.replace('<html>', '<html lang="en">'));
});

test('phrase trie preserves exact longest-match priority, standalone boundaries, dynamic phrases, and whitespace padding', () => {
  const referenceI18n = buildReferencePdfI18n();
  const samples = [
    '',
    '   ',
    '123,456.78',
    'Cost of Goods Sold (COGS)',
    'Cost of Goods Sold Report',
    'Cost of Goods Sold',
    '  Cost of Goods Sold  ',
    'Feed cost',
    'Feed',
    '  Feed  ',
    'Feeding schedule',
    'Pond Performance - Continued',
    'Pond Performance',
    'Pond',
    '  Good  ',
    'Page ',
    'Page',
    '  Page  ',
    'Page 2 of 10',
    '  Page 2 of 10  ',
    'Current vs Cycle 2025-Q4',
    '1 non-harvest closure recorded.',
    '3 non-harvest closures recorded.',
    '2 ponds exceeded the 1.80 FCR review level.',
    '1 pond finished below 75% actual survival.',
    '92% of ponds have valid MBW sampling.',
    '12.50 g to 18.25 g',
    '14.50 t/ha yield',
    'Size 45 in 12 days; revenue $ 25,000',
    'Plankton Overwatch: A1 CRITICAL; A2 WATCH. Review the saved evidence and next action for elevated ponds before changing feed or water management.',
    'Plankton Overwatch: A1 STABLE. No high or critical plankton state is currently saved for the selected ponds.',
    'Starter Feed 25kg - Good quality with warning flag',
  ];

  for (const lang of PDF_LANGUAGES) {
    for (const sample of samples) {
      assert.equal(
        localizePdfText(sample, lang),
        referenceI18n.localizePdfText(sample, lang),
        `Mismatch for ${lang} on ${JSON.stringify(sample)}`,
      );
    }
  }
});

test('cached date, datetime, and number formatters match native Intl behavior on edge cases and TZ changes', () => {
  const referenceI18n = buildReferencePdfI18n();
  const previousTz = process.env.TZ;

  try {
    for (const lang of PDF_LANGUAGES) {
      for (const value of [0, -0, 1234567.89, -42.5, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
        for (const opts of [
          undefined,
          { maximumFractionDigits: 2 },
          { minimumFractionDigits: 2, maximumFractionDigits: 2 },
          { maximumFractionDigits: 2, minimumFractionDigits: 2 },
          { minimumFractionDigits: 0, maximumFractionDigits: 0 },
        ]) {
          assert.equal(
            formatPdfNumber(value, lang, opts),
            referenceI18n.formatPdfNumber(value, lang, opts),
            `formatPdfNumber mismatch for ${lang} ${String(value)} ${JSON.stringify(opts)}`,
          );
        }
      }

      for (const invalidDate of ['', 'not-a-date', Number.NaN, new Date('invalid')]) {
        assert.equal(formatPdfDate(invalidDate, lang), '-');
        assert.equal(formatPdfDateTime(invalidDate, lang), '-');
      }

      const dateValues: (string | number | Date)[] = [
        '2026-10-29',
        '2026-10-29T18:45:00Z',
        1793299500000,
        new Date('2026-10-29T18:45:00Z'),
      ];
      const dateOptionsList: (Intl.DateTimeFormatOptions | undefined)[] = [
        undefined,
        {},
        { timeZone: 'UTC' },
        { day: '2-digit', month: 'short', year: 'numeric' },
        { hour: '2-digit', minute: '2-digit' },
        { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' },
      ];

      for (const tz of ['America/Los_Angeles', 'Asia/Jakarta']) {
        process.env.TZ = tz;
        for (const dv of dateValues) {
          for (const opts of dateOptionsList) {
            assert.equal(
              formatPdfDate(dv, lang, opts),
              referenceI18n.formatPdfDate(dv, lang, opts),
              `formatPdfDate mismatch (${lang}, ${tz}, ${String(dv)}, ${JSON.stringify(opts)})`,
            );
            assert.equal(
              formatPdfDateTime(dv, lang, opts),
              referenceI18n.formatPdfDateTime(dv, lang, opts),
              `formatPdfDateTime mismatch (${lang}, ${tz}, ${String(dv)}, ${JSON.stringify(opts)})`,
            );
          }
        }
      }
    }
  } finally {
    if (previousTz === undefined) delete process.env.TZ;
    else process.env.TZ = previousTz;
  }
});

test('formatter caches reuse instances across repeated calls and stay bounded at 128 entries', () => {
  const OriginalNumberFormat = Intl.NumberFormat;
  const OriginalDateTimeFormat = Intl.DateTimeFormat;
  let numberConstructions = 0;
  let dateConstructions = 0;

  Intl.NumberFormat = function SpyNumberFormat(
    locales?: Intl.LocalesArgument,
    options?: Intl.NumberFormatOptions,
  ) {
    numberConstructions += 1;
    return new OriginalNumberFormat(locales, options);
  } as unknown as typeof Intl.NumberFormat;

  Intl.DateTimeFormat = function SpyDateTimeFormat(
    locales?: Intl.LocalesArgument,
    options?: Intl.DateTimeFormatOptions,
  ) {
    dateConstructions += 1;
    return new OriginalDateTimeFormat(locales, options);
  } as unknown as typeof Intl.DateTimeFormat;

  try {
    // Use an uncommon option combination so we observe the cold construction cleanly.
    const uniqueNumOptsA: Intl.NumberFormatOptions = { minimumIntegerDigits: 4, maximumFractionDigits: 3, minimumFractionDigits: 1 };
    const uniqueNumOptsB: Intl.NumberFormatOptions = { minimumFractionDigits: 1, maximumFractionDigits: 3, minimumIntegerDigits: 4 };
    numberConstructions = 0;
    for (let i = 0; i < 200; i += 1) {
      formatPdfNumber(i * 1.25, 'id', i % 2 === 0 ? uniqueNumOptsA : uniqueNumOptsB);
    }
    assert.equal(numberConstructions, 1, 'identical number options in different key orders should reuse one cached formatter');

    const uniqueDateOpts: Intl.DateTimeFormatOptions = { year: '2-digit', month: '2-digit', day: '2-digit', timeZone: 'UTC' };
    dateConstructions = 0;
    for (let i = 0; i < 200; i += 1) {
      formatPdfDate('2026-04-15', 'vi', uniqueDateOpts);
    }
    assert.equal(dateConstructions, 1, 'repeated formatPdfDate calls should reuse one cached formatter');

    const uniqueDateTimeOpts: Intl.DateTimeFormatOptions = { year: '2-digit', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'UTC' };
    dateConstructions = 0;
    for (let i = 0; i < 200; i += 1) {
      formatPdfDateTime('2026-04-15T08:30:00Z', 'th', uniqueDateTimeOpts);
    }
    assert.equal(dateConstructions, 1, 'repeated formatPdfDateTime calls should reuse one cached formatter');

    // Fill numberFormatters with 140 distinct keys (> 128 cap) to confirm FIFO eviction keeps cache bounded.
    const distinctNumberOptions: Intl.NumberFormatOptions[] = [];
    for (let minInt = 1; minInt <= 14; minInt += 1) {
      for (let maxFrac = 0; maxFrac <= 9; maxFrac += 1) {
        distinctNumberOptions.push({ minimumIntegerDigits: minInt, maximumFractionDigits: maxFrac, useGrouping: false });
      }
    }
    assert.equal(distinctNumberOptions.length, 140);
    for (const opts of distinctNumberOptions) {
      formatPdfNumber(123.45, 'zh', opts);
    }

    // Most recently inserted key must still be cached (0 new constructions).
    numberConstructions = 0;
    formatPdfNumber(123.45, 'zh', distinctNumberOptions[139]);
    assert.equal(numberConstructions, 0, 'most recent entry should remain in bounded number formatter cache');

    // Oldest key (inserted 140 entries ago, beyond the 128-entry limit) must have been evicted (1 reconstruction).
    numberConstructions = 0;
    formatPdfNumber(123.45, 'zh', distinctNumberOptions[0]);
    assert.equal(numberConstructions, 1, 'oldest entry beyond 128-entry cap should be evicted');
  } finally {
    Intl.NumberFormat = OriginalNumberFormat;
    Intl.DateTimeFormat = OriginalDateTimeFormat;
  }
});
