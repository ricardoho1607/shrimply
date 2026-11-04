// Shared with the server read model; full history stays on the server for overview requests.
import { calculatePondMetricsWithHarvest, type SharedPond, type SharedSampling } from './pondCalculations';
type WebSampling = Omit<SharedSampling, 'date' | 'mbw' | 'mortality' | 'feed'> & {
  date: string; mbw: number; mortality: number; feed: number;
  phMorning?: number | string | null; phEvening?: number | string | null;
  doMorning?: number | string | null; doEvening?: number | string | null;
  transparency?: number | string | null; salinity?: number | string | null; temp?: number | string | null;
};

export const calculateWebPondMetrics = (pond: SharedPond, timeZone?: string, currentDateKey?: string) => {
  const samplings = (pond.samplings || []) as WebSampling[];
  const validSamplings = samplings.filter(s => s.mbw > 0 || s.mortality > 0 || s.feed > 0 || s.feedData);
  const sorted = [...validSamplings].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const latest = sorted[sorted.length - 1] || {};
  const environmentalSamplings = samplings
    .filter((sampling) => sampling.phMorning || sampling.phEvening || sampling.doMorning || sampling.doEvening || sampling.transparency || sampling.salinity || sampling.temp)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const latestEnvironmental = environmentalSamplings[environmentalSamplings.length - 1] || {};
  const biologicalMetrics = calculatePondMetricsWithHarvest(pond, timeZone, { currentDateKey });

  const phM = parseFloat(String(latestEnvironmental.phMorning || ''));
  const phE = parseFloat(String(latestEnvironmental.phEvening || ''));
  const validPhM = Number.isFinite(phM) && phM > 0 ? phM : null;
  const validPhE = Number.isFinite(phE) && phE > 0 ? phE : null;
  const ph = validPhM && validPhE ? (validPhM + validPhE) / 2 : (validPhM ?? validPhE);
  const doM = parseFloat(String(latestEnvironmental.doMorning || ''));
  const doE = parseFloat(String(latestEnvironmental.doEvening || ''));
  const validDoM = Number.isFinite(doM) && doM > 0 ? doM : null;
  const validDoE = Number.isFinite(doE) && doE > 0 ? doE : null;
  const dissolvedOxygen = validDoM && validDoE ? (validDoM + validDoE) / 2 : (validDoM ?? validDoE);
  const transparencyValue = parseFloat(String(latestEnvironmental.transparency || ''));
  const feedDataValue = parseFloat(String(latest.feedData?.totalDailyFeed || ''));
  const dailyFeed = latest.feed && latest.feed > 0
    ? latest.feed
    : Number.isFinite(feedDataValue) && feedDataValue > 0
      ? feedDataValue
      : null;

  return {
    biomass: biologicalMetrics.currentBiomass,
    population: biologicalMetrics.currentPopulation,
    sr: biologicalMetrics.adjustedSR,
    doc: biologicalMetrics.doc,
    size: biologicalMetrics.size,
    mbw: biologicalMetrics.latestMbw,
    adg: biologicalMetrics.adg,
    ph,
    transparency: Number.isFinite(transparencyValue) && transparencyValue > 0 ? transparencyValue : null,
    dissolvedOxygen,
    dailyFeed
  };
};
