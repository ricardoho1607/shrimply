// translations/index.ts
import type { en as EnBase } from './en';
import { cycleFeatureTranslations } from '../../shared/cycleFeatureTranslations';
import { dailyOperationsTranslations } from '../../shared/dailyOperationsI18n';
import { harvestGuardTranslations } from '../../shared/harvestGuardI18n';

export type Language = 'en' | 'id' | 'th' | 'zh' | 'vi';

export type Translations = typeof EnBase & typeof cycleFeatureTranslations.en & {
  harvest: typeof EnBase['harvest'] & typeof harvestGuardTranslations.en;
  dailyOperationsReports: typeof dailyOperationsTranslations.en;
};

const SUPPORTED_LANGUAGES = new Set<Language>(['en', 'id', 'th', 'zh', 'vi']);

export const isSupportedLanguage = (lang: string | null | undefined): lang is Language =>
  typeof lang === 'string' && SUPPORTED_LANGUAGES.has(lang as Language);

const translationCache: Partial<Record<Language, Translations>> = {};

const loadLanguageTranslations = (lang: Language): Translations => {
  switch (lang) {
    case 'en': {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { en } = require('./en') as typeof import('./en');
      return {
        ...en,
        ...cycleFeatureTranslations.en,
        harvest: { ...en.harvest, ...harvestGuardTranslations.en },
        dailyOperationsReports: dailyOperationsTranslations.en,
      };
    }
    case 'id': {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { id } = require('./id') as typeof import('./id');
      return {
        ...id,
        ...cycleFeatureTranslations.id,
        harvest: { ...id.harvest, ...harvestGuardTranslations.id },
        dailyOperationsReports: dailyOperationsTranslations.id,
      } as unknown as Translations;
    }
    case 'th': {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { th } = require('./th') as typeof import('./th');
      return {
        ...th,
        ...cycleFeatureTranslations.th,
        harvest: { ...th.harvest, ...harvestGuardTranslations.th },
        dailyOperationsReports: dailyOperationsTranslations.th,
      } as unknown as Translations;
    }
    case 'zh': {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { zh } = require('./zh') as typeof import('./zh');
      return {
        ...zh,
        ...cycleFeatureTranslations.zh,
        harvest: { ...zh.harvest, ...harvestGuardTranslations.zh },
        dailyOperationsReports: dailyOperationsTranslations.zh,
      } as unknown as Translations;
    }
    case 'vi': {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { vi } = require('./vi') as typeof import('./vi');
      return {
        ...vi,
        ...cycleFeatureTranslations.vi,
        harvest: { ...vi.harvest, ...harvestGuardTranslations.vi },
        dailyOperationsReports: dailyOperationsTranslations.vi,
      } as unknown as Translations;
    }
  }
};

export const getTranslations = (lang: Language): Translations => {
  const cached = translationCache[lang];
  if (cached) return cached;
  const loaded = loadLanguageTranslations(lang);
  translationCache[lang] = loaded;
  return loaded;
};

export const translations: Record<Language, Translations> = {
  get en() {
    return getTranslations('en');
  },
  get id() {
    return getTranslations('id');
  },
  get th() {
    return getTranslations('th');
  },
  get zh() {
    return getTranslations('zh');
  },
  get vi() {
    return getTranslations('vi');
  },
};
