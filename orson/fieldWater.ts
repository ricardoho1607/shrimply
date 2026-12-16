import { shiftDateKey } from '../shared/farmDate';
import { evaluateMeasurementFreshness } from '../shared/orsonEvidence';
import type { OrsonPondMetrics, OrsonPromptDailyRecord, OrsonRiskFinding, OrsonRiskId } from './types';

// Florida DEP, Calculation of Un-ionized Ammonia, Appendix III (saline waters).
// Only estimate within the documented range. TAN-N and NH3-N are expressed as nitrogen.
export function estimateFieldNh3(tanN: number, ph: number, temp: number, salt: number) {
  if (ph < 7.8 || ph > 8.3 || temp < 5 || temp > 35 || salt < 5 || salt > 35 || tanN < 0) return null;
  const ionicStrength = (19.973 * salt) / (1000 - 1.2005109 * salt);
  const pKa = 0.0901821 + 2729.92 / (temp + 273.2) + (0.1552 - 0.0003142 * temp) * ionicStrength;
  return (tanN * (17.031 / 14.007)) / (1 + 10 ** (pKa - ph));
}

export function currentWater(metrics: OrsonPondMetrics, now: Date) {
  const days = [...metrics.dailyRecords14d].reverse();
  function latest(key: string, read: (day: OrsonPromptDailyRecord) => number | null | undefined) {
    const day = days.find((row) => read(row) != null);
    if (!day) return null;
    const value = read(day)!;
    const source = day.measurementProvenance?.[key];
    const at = source?.measuredAt || day.date;
    if (!evaluateMeasurementFreshness(at, now, { domain: 'water', timeZone: metrics.evidence?.timeZone }).isFresh)
      return null;
    return { value, date: day.date, at, key, day, source };
  }
  const oxygen = [latest('doMorning', (d) => d.doMorning), latest('doEvening', (d) => d.doEvening)]
    .filter((x) => x != null)
    .filter((x) => x.value >= 0);
  const ph = [latest('phMorning', (d) => d.phMorning), latest('phEvening', (d) => d.phEvening)]
    .filter((x) => x != null)
    .filter((x) => x.value > 0 && x.value <= 14);
  const temps = [
    latest('temperatureC', (d) => d.temperatureC),
    latest('temperatureMorningC', (d) => d.diagnosticMeasurements?.temperatureMorningC),
    latest('temperatureEveningC', (d) => d.diagnosticMeasurements?.temperatureEveningC),
  ].filter((x) => x != null);
  const ammonia = latest('ammoniaMgL', (d) => d.ammoniaMgL);
  const nitrite = latest('nitriteMgL', (d) => d.diagnosticMeasurements?.nitriteMgL);
  return {
    oxygen,
    ph,
    temps,
    ammonia,
    nitrite,
    ammoniaBasis: ammonia?.day.diagnosticMeasurements?.ammoniaBasis ?? 'TAN-N',
    nitriteBasis: nitrite?.day.diagnosticMeasurements?.nitriteBasis,
    salt: latest('salinityPpt', (d) => d.salinityPpt),
    alkalinity: latest('alkalinityMgL', (d) => d.diagnosticMeasurements?.alkalinityMgL),
  };
}

type Measurement = ReturnType<typeof currentWater>['oxygen'][number];
export function evaluateFieldWater(metrics: OrsonPondMetrics, now: Date) {
  const { oxygen, ph, temps, ammonia, ammoniaBasis, nitrite, nitriteBasis, salt, alkalinity } = currentWater(
    metrics,
    now,
  );
  const findings: OrsonRiskFinding[] = [];
  const add = (
    id: OrsonRiskId,
    critical: boolean,
    title: string,
    summary: string,
    recommendation: string,
    details: NonNullable<OrsonRiskFinding['displayValues']>,
    ...sources: Measurement[]
  ) => {
    findings.push({
      id,
      displayValues: { value: sources[0].value, ...details },
      severity: critical ? 'critical' : 'warning',
      title,
      summary,
      recommendation,
      confidence: metrics.dataCompleteness.score,
      status: 'current',
      isHistorical: false,
      eventDate: sources[0].date,
      metricRefs: sources.map((s) => s.key),
      evidence: sources.map((s) => `${s.key}: ${s.value} (${s.at})`),
      measurementEvidence: sources.map((s) => ({
        metric: s.key,
        domain: 'water',
        sourceId: s.source?.sourceId ?? null,
        pondId: metrics.pondId,
        cycleId: metrics.evidence?.cycleId ?? null,
        date: s.date,
        precision: s.source?.precision ?? 'date-only',
        measuredAt: s.source?.measuredAt ?? null,
        ageDays: evaluateMeasurementFreshness(s.at, now, { domain: 'water', timeZone: metrics.evidence?.timeZone })
          .ageDays,
        isFresh: true,
        isStale: false,
      })),
    });
  };
  const minimum = oxygen.sort((a, b) => a.value - b.value)[0];
  let comparison = '';
  let previousOxygen: number | null = null;
  if (minimum && minimum.value < 5) {
    const previous = metrics.dailyRecords14d.find((d) => d.date === shiftDateKey(minimum.date, -1));
    const prior = minimum.key === 'doMorning' ? previous?.doMorning : previous?.doEvening;
    previousOxygen = prior ?? null;
    comparison = prior != null ? ` Previous day: ${prior} mg/L.` : '';
    add(
      'low_do',
      minimum.value < 3.5,
      'Low dissolved oxygen',
      `Dissolved oxygen ${minimum.value} mg/L (below 5).${comparison}`,
      'Verify the reading and check aerator operation now.',
      { previous: previousOxygen ?? '' },
      minimum,
    );
  }
  const outside = ph
    .filter((p) => p.value < 7.5 || p.value > 8.5)
    .sort((a, b) => Math.abs(b.value - 8) - Math.abs(a.value - 8))[0];
  if (outside)
    add(
      'unsafe_ph',
      outside.value < 7 || outside.value > 9,
      'Abnormal pH',
      `pH ${outside.value} is outside 7.5–8.5.`,
      'Recheck pH and alkalinity.',
      {},
      outside,
    );
  if (ph.length === 2 && ph[0].date === ph[1].date) {
    const swing = Math.round(Math.abs(ph[1].value - ph[0].value) * 100) / 100;
    if (swing > 0.7)
      add(
        'ph_instability',
        false,
        'Daily pH change',
        `pH changed by ${swing} (${ph[0].value} to ${ph[1].value}).`,
        'Check alkalinity and compare with the previous day.',
        { swing, evening: ph[1].value },
        ...ph,
      );
  }
  // Conservative screening prompts for grow-out ponds, not lethal limits.
  const extreme = temps.find((t) => t.value < 23 || t.value > 32);
  if (extreme)
    add(
      'temperature_stress',
      false,
      'Water temperature',
      `Water temperature ${extreme.value} °C is outside 23–32 °C.`,
      'Repeat the temperature check and measure oxygen.',
      {},
      extreme,
    );
  const hot = temps.find((t) => t.value > 32 && t.date === minimum?.date);
  if (minimum && minimum.value < 4 && hot)
    add(
      'low_do_high_temperature',
      true,
      'Low oxygen and warm water',
      `Oxygen ${minimum.value} mg/L with water at ${hot.value} °C.${comparison}`,
      'Verify oxygen and aeration immediately.',
      { previous: previousOxygen ?? '', temperature: hot.value },
      minimum,
      hot,
    );
  if (salt) {
    const prior = metrics.dailyRecords14d.find((d) => d.date === shiftDateKey(salt.date, -1))?.salinityPpt;
    if (prior != null && Math.abs(salt.value - prior) > 3)
      add(
        'salinity_change',
        false,
        'Salinity shift',
        `Salinity moved from ${prior} to ${salt.value} ppt since yesterday.`,
        'Confirm salinity and check recent rain or water exchange.',
        { prior },
        salt,
      );
  }
  if (alkalinity && alkalinity.value < 80)
    add(
      'low_alkalinity',
      false,
      'Low alkalinity',
      `Alkalinity ${alkalinity.value} mg/L as CaCO3 is below 80.`,
      'Confirm alkalinity and compare morning and evening pH.',
      {},
      alkalinity,
    );
  const recheck = 'Confirm the test-kit units and repeat ammonia, pH and temperature together.';
  if (ammonia && (ammoniaBasis === 'NH3' || ammoniaBasis === 'NH3-N')) {
    const nh3 = ammonia.value * (ammoniaBasis === 'NH3-N' ? 17.031 / 14.007 : 1);
    if (nh3 >= 0.01)
      add(
        'field_nh3',
        nh3 > 0.05,
        'Field NH3',
        `Field NH3 ${Number(nh3.toPrecision(4))} mg/L (${ammonia.value} mg/L ${ammoniaBasis}).`,
        recheck,
        { nh3: Number(nh3.toPrecision(4)), basis: ammoniaBasis },
        ammonia,
      );
  }
  if (ammonia && ['TAN-N', 'TAN'].includes(ammoniaBasis)) {
    const stress = [...oxygen, ...ph].find(
      (m) => m.date === ammonia.date && (m.key.startsWith('do') ? m.value < 4 : m.value > 8.5),
    );
    if (ammonia.value > 1 && stress)
      add(
        'field_tan_stress',
        true,
        'Elevated TAN with water stress',
        `TAN ${ammonia.value} mg/L with ${stress.key.startsWith('do') ? 'oxygen ' + stress.value + ' mg/L' : 'pH ' + stress.value}.`,
        recheck,
        { stress: stress.value, oxygen: stress.key.startsWith('do') },
        ammonia,
        stress,
      );
    // Estimate only from the same observation. Never mix separate field samples.
    const paired = (m: Measurement) =>
      m.at === ammonia.at && !!ammonia.source?.sourceId && m.source?.sourceId === ammonia.source.sourceId;
    const pairedPh = ph.filter(paired);
    const pairedTemps = temps.filter(paired);
    if (ammoniaBasis === 'TAN-N' && salt && paired(salt) && pairedPh.length === 1 && pairedTemps.length === 1) {
      const estimate = estimateFieldNh3(ammonia.value, pairedPh[0].value, pairedTemps[0].value, salt.value);
      if (estimate != null && estimate >= 0.01)
        add(
          'field_nh3',
          false,
          'Estimated NH3',
          `Estimated NH3 ${Number(estimate.toPrecision(3))} mg/L from TAN-N ${ammonia.value} mg/L.`,
          recheck,
          { nh3: Number(estimate.toPrecision(3)), estimated: true },
          ammonia,
          pairedPh[0],
          pairedTemps[0],
          salt,
        );
    }
  }
  if (nitrite && (nitriteBasis === 'NO2' || nitriteBasis === 'NO2-N' || nitriteBasis === 'NO2 as N')) {
    const no2 = nitrite.value * (nitriteBasis === 'NO2' ? 1 : 46.005 / 14.007);
    const lowSalt = salt && salt.date === nitrite.date && salt.value < 5;
    const lowDo = oxygen.find((o) => o.date === nitrite.date && o.value < 5);
    if (no2 >= 0.3)
      add(
        'nitrite_elevated',
        Boolean(lowDo && no2 > 0.3),
        'Elevated nitrite',
        `Nitrite ${Number(no2.toPrecision(3))} mg/L as NO2.${lowSalt ? ' Low salinity increases concern.' : ''}${lowDo ? ' Oxygen is also low.' : ''}`,
        'Verify the nitrite unit, salinity, chloride and oxygen.',
        { no2: Number(no2.toPrecision(3)), lowSalt: Boolean(lowSalt), lowDo: Boolean(lowDo) },
        nitrite,
        ...(lowDo ? [lowDo] : []),
      );
  }
  return findings;
}
