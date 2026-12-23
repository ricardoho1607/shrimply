import { en } from './en';
import type { Language, Translations } from './index';
import { sharedEn } from './sharedEn';

type TranslationBase = typeof en | typeof import('./id').id | typeof import('./th').th | typeof import('./zh').zh | typeof import('./vi').vi;
type SharedSlice = {
  cycleFeature: object;
  planktonOverwatch: object;
  dailyOperations: object;
  pondDetail: object;
  harvestGuard: object;
};

const merge = (base: TranslationBase, shared: SharedSlice): Translations => ({
  ...base,
  ...shared.cycleFeature,
  harvest: { ...base.harvest, ...shared.harvestGuard },
  dailyOperationsReports: shared.dailyOperations,
  pondDetail: shared.pondDetail,
  waterQuality: { ...base.waterQuality, ...shared.planktonOverwatch },
}) as Translations;

export const englishTranslations = merge(en, sharedEn);
export const isLanguage = (value: unknown): value is Language =>
  typeof value === 'string' && ['en', 'id', 'th', 'zh', 'vi'].includes(value);

// Literal imports let Next emit one chunk per language. Reuse successful loads,
// and keep non-English shared i18n slices out of the English startup bundle.
const loadNonEnglish = async (
  language: Exclude<Language, 'en'>,
  loadBase: () => Promise<TranslationBase>,
): Promise<Translations> => {
  const [base, { getSharedLocaleSlice }] = await Promise.all([
    loadBase(),
    import('./sharedAllLocales'),
  ]);
  return merge(base, getSharedLocaleSlice(language));
};

const loaders: Record<Language, () => Promise<Translations>> = {
  en: async () => englishTranslations,
  id: () => loadNonEnglish('id', async () => (await import('./id')).id),
  th: () => loadNonEnglish('th', async () => (await import('./th')).th),
  zh: () => loadNonEnglish('zh', async () => (await import('./zh')).zh),
  vi: () => loadNonEnglish('vi', async () => (await import('./vi')).vi),
};
const pending = new Map<Language, Promise<Translations>>();
export const loadTranslations = (language: Language): Promise<Translations> => {
  const existing = pending.get(language);
  if (existing) return existing;
  const request = loaders[language]().catch(error => {
    pending.delete(language);
    throw error;
  });
  pending.set(language, request);
  return request;
};
