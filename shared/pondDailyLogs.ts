import { isBaselineSampling, toFiniteNumber, type SharedSampling } from './pondCalculations.ts';

const waterQualityFields = [
  'phMorning', 'phEvening', 'doMorning', 'doEvening', 'salinity', 'alkalinity', 'ammonia', 'nitriteMgL',
  'transparency', 'transparencyMorning', 'transparencyEvening',
  'temperature', 'temperatureMorning', 'temperatureEvening',
  'waterAppearance', 'waterAppearanceMorning', 'waterAppearanceEvening',
  'waterDepthCm', 'waterDepthCmMorning', 'waterDepthCmEvening',
  'weatherEvent', 'operationalNotes', 'waterExchangePercent', 'sludgeLoad', 'surfaceScum', 'shrimpBehaviour',
] as const;

type DailySampling = SharedSampling & Partial<Record<typeof waterQualityFields[number], unknown>>;

export function getPondDailyLogs(samplings: readonly DailySampling[] | undefined, date: string) {
  let feed: 'missing' | 'recorded' | 'fasted' = 'missing';
  let waterQuality = false;

  for (let i = (samplings?.length ?? 0) - 1; i >= 0; i -= 1) {
    const sampling = samplings?.[i];
    if (!sampling || sampling.date !== date || isBaselineSampling(sampling)) continue;

    if (feed === 'missing') {
      if (sampling.feedEntryStatus === 'fasted') {
        feed = 'fasted';
      } else if (
        sampling.feedEntryStatus === 'recorded' ||
        toFiniteNumber(sampling.feed) > 0 ||
        toFiniteNumber(sampling.feedData?.totalDailyFeed) > 0
      ) {
        feed = 'recorded';
      }
    }

    if (!waterQuality) {
      waterQuality = waterQualityFields.some((field) => {
        const value = sampling[field];
        return value != null && String(value).trim() !== '';
      });
    }

    if (feed !== 'missing' && waterQuality) break;
  }

  return { feed, waterQuality };
}
