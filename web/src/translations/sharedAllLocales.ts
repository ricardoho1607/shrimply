import type { Language } from './index';
import { cycleFeatureTranslations } from '../../../shared/cycleFeatureTranslations';
import { planktonOverwatchLocalizedCopy } from '../../../shared/planktonOverwatchI18n';
import { dailyOperationsTranslations } from '../../../shared/dailyOperationsI18n';
import { pondDetailTranslations } from '../../../shared/pondDetailI18n';
import { harvestGuardTranslations } from '../../../shared/harvestGuardI18n';

export const getSharedLocaleSlice = (language: Language) => ({
  cycleFeature: cycleFeatureTranslations[language],
  planktonOverwatch: planktonOverwatchLocalizedCopy[language],
  dailyOperations: dailyOperationsTranslations[language],
  pondDetail: pondDetailTranslations[language],
  harvestGuard: harvestGuardTranslations[language],
});
