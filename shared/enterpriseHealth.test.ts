import { localizeAlert, readingLabel } from './enterpriseHealthCopy.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  visiblePondAlerts,
  getEnterprisePondStatus,
  type EnterprisePond,
  type EnterpriseSampling,
} from './enterpriseBlocks.ts';

const now = new Date('2026-08-19T12:00:00Z');
const date = '2026-08-19';
const daily = { id: 'reading', date, doMorning: 5.2, phMorning: 7.9, salinity: 20, temperature: 29 };
const status = (samplings: EnterpriseSampling[], overrides: Partial<EnterprisePond> = {}) =>
  getEnterprisePondStatus(
    {
      id: 'a',
      pondName: 'A',
      initialPopulation: 100000,
      docStart: '2026-08-01',
      pondCycleId: 'pc',
      samplings,
      ...overrides,
    },
    'Asia/Jakarta',
    now,
  );

test('missing oxygen or pH cannot establish stable health; evidence of harm takes priority', () => {
  for (const sample of [
    { date, temperature: 29 },
    { date, doMorning: 5 },
    { ...daily, doMorning: undefined },
  ]) {
    assert.equal(status([sample]).risk, 'unknown');
  }
  assert.equal(status([]).risk, 'unknown');
  assert.equal(status([{ date, doMorning: 0 }]).risk, 'high-risk');
  assert.equal(status([{ date, phEvening: 9.1 }]).risk, 'high-risk');
  assert.equal(status([daily]).risk, 'stable');
});

test('historical, future and other cycle readings cannot establish current health', () => {
  for (const sample of [
    { date: '2026-08-18' },
    { date: '2026-08-09' },
    { date: '2026-08-20' },
    { pondCycleId: 'old' },
    { observedAtByField: { doMorning: '2026-08-17T01:00:00Z' } },
  ]) {
    assert.equal(status([{ ...daily, doMorning: 3, ...sample }]).risk, 'unknown');
  }
  assert.equal(
    status([daily], {
      mortalityRecords: [{ date: '2026-08-02', count: 1200, observationType: 'estimated_total' }],
    }).risk,
    'stable',
  );
});

test('farm local day and timestamp precision govern freshness', () => {
  const pond = { id: 'a', pondName: 'A', samplings: [daily] };
  const nextDay = new Date('2026-08-19T18:00:00Z');
  assert.equal(getEnterprisePondStatus(pond, 'Asia/Jakarta', nextDay).risk, 'unknown');
  assert.equal(getEnterprisePondStatus(pond, 'UTC', nextDay).risk, 'stable');
  assert.equal(
    getEnterprisePondStatus(
      { ...pond, samplings: [{ ...daily, observedAt: '2026-08-19T11:00:00Z' }] },
      'Asia/Jakarta',
      nextDay,
    ).risk,
    'stable',
  );
});

test('same-day split samples keep both pH values and the oxygen minimum', () => {
  assert.equal(
    status([
      { ...daily, phMorning: 7.55 },
      { date, phEvening: 8.45 },
    ]).risk,
    'warning',
  );
  assert.equal(
    status([
      { ...daily, doMorning: 3 },
      { date, doEvening: 6 },
    ]).risk,
    'high-risk',
  );
  assert.equal(
    status([
      { ...daily, doMorning: 4 },
      { date: '2026-08-18', temperature: 36 },
    ]).risk,
    'warning',
  );
});

test('field chemistry keeps the reported basis, checks combinations and separates estimates', () => {
  const read = (ammonia: number, ammoniaBasis: string) => status([{ ...daily, ammonia, ammoniaBasis }]);
  assert.equal(read(0.06, 'NH3').risk, 'high-risk');
  assert.equal(read(0.05, 'NH3-N').risk, 'high-risk');
  assert.equal(read(0.06, 'TAN-N').risk, 'stable');
  assert.equal(read(0.06, '').risk, 'unknown');
  assert.equal(read(0.05, 'NH3').risk, 'warning');
  assert.equal(status([{ ...daily, ammonia: 1.2, ammoniaBasis: 'TAN-N', phMorning: 8.7 }]).risk, 'high-risk');
  const estimated = status([{ ...daily, ammonia: 0.8, ammoniaBasis: 'TAN-N', phMorning: 8.3 }]);
  assert.ok(estimated.warnings.some((w) => w.label.includes('Estimated NH3')));
  assert.equal(estimated.risk, 'warning');
  assert.equal(status([{ ...daily, nitriteMgL: 0.15, nitriteBasis: 'NO2-N' }]).risk, 'warning');
  assert.equal(status([{ ...daily, nitriteMgL: 0.15, nitriteBasis: 'NO2' }]).risk, 'stable');
  assert.equal(status([{ ...daily, nitriteMgL: 2 }]).risk, 'unknown');
});

test('temperature, salinity movement and alkalinity are evaluated independently', () => {
  for (const sample of [{ temperature: 36 }, { temperature: 19 }, { alkalinity: 65 }])
    assert.equal(status([{ ...daily, ...sample }]).risk, 'warning');
  assert.equal(
    status([
      { ...daily, date: '2026-08-18', salinity: 8 },
      { ...daily, salinity: 4 },
    ]).risk,
    'warning',
  );
  assert.equal(
    status([
      { ...daily, date: '2026-08-18', salinity: 4 },
      { ...daily, salinity: 4 },
    ]).risk,
    'stable',
  );
});

test('daily losses aggregate, observed recoveries never become population estimates', () => {
  const observed = status([daily], {
    mortalityRecords: [{ date, count: 1200, observationType: 'observed_recovered' }],
  });
  assert.equal(observed.risk, 'warning');
  assert.equal(observed.mortalityCount, 0);
  const summed = status([daily], {
    mortalityRecords: [
      { date, count: 600, observationType: 'estimated_total' },
      { date, count: 600, observationType: 'estimated_total' },
    ],
  });
  assert.equal(summed.risk, 'high-risk');
  assert.equal(summed.mortalityCount, 1200);
});

test('decimal commas and precision survive field entry', () => {
  assert.equal(status([{ ...daily, doMorning: '3,2' }]).risk, 'high-risk');
  assert.equal(status([{ ...daily, ammonia: '0,0501', ammoniaBasis: 'NH3' }]).risk, 'high-risk');
});

test('a combined heat alert keeps the comparison without repeating the oxygen event', () => {
  const result = status([
    { ...daily, date: '2026-08-18' },
    { ...daily, doMorning: 3.2, temperature: 33 },
  ]);
  const alerts = visiblePondAlerts(result.warnings);
  assert.equal(result.risk, 'high-risk');
  assert.equal(alerts.length, 1);
  assert.match(alerts[0].label, /5.2 mg\/L/);
});

test('TAN estimates require a matching sample within the formula range', () => {
  const chemistry = { date, id: 'chemistry', ammonia: 0.8, ammoniaBasis: 'TAN-N' };
  for (const rows of [
    [daily, chemistry],
    [{ ...daily, ...chemistry, salinity: 2 }],
    [{ ...daily, ...chemistry, phMorning: 8.4 }],
  ]) {
    assert.ok(!status(rows).warnings.some((w) => w.label.includes('Estimated NH3')));
  }
});

test('an unrelated fresh lab report cannot renew a stale critical result', () => {
  const oldWater = {
    labReportId: 'old',
    reportType: 'water_quality',
    status: 'critical',
    sampleDate: '2026-08-02',
    metrics: { schemaVersion: 2, waterQuality: { date: '2026-08-02', nh3MgL: 0.2 } },
  };
  const latestLabStatus = {
    labReportId: 'today',
    reportType: 'microbiology',
    sampleDate: date,
    status: 'good',
    byType: { water_quality: oldWater },
  };
  assert.equal(status([daily], { latestLabStatus }).risk, 'stable');
  assert.equal(status([daily], { latestLabStatus: { ...latestLabStatus, status: 'warning' } }).risk, 'warning');
});


test('the same warning retains its evidence across all dashboard languages', () => {
  const hot = visiblePondAlerts(
    status([
      { ...daily, date: '2026-08-18' },
      { ...daily, doMorning: 3.2, temperature: 32.4 },
    ]).warnings,
  )[0];
  const samples = [
    hot,
    ...[
      { doMorning: 4.4 },
      { phMorning: 7.1 },
      { phMorning: 7.55, phEvening: 8.45 },
      { temperature: 35 },
      { alkalinity: 65 },
      { ammonia: 0.06, ammoniaBasis: 'NH3' },
      { ammonia: 0.8, ammoniaBasis: 'TAN-N', phMorning: 8.3 },
      { nitriteMgL: 0.15, nitriteBasis: 'NO2-N' },
      { ammonia: 1.2, ammoniaBasis: 'TAN-N', phMorning: 8.7 },
    ].flatMap((values) => status([{ ...daily, ...values }]).warnings),
    ...status([daily], {
      mortalityRecords: [
        { date, count: 340, observationType: 'estimated_total' },
        { date, count: 9, observationType: 'observed_recovered' },
      ],
    }).warnings,
  ];
  for (const language of ['id', 'vi', 'th', 'zh']) {
    for (const warning of samples) {
      const translated = localizeAlert(warning, language);
      assert.notEqual(translated.label, warning.label, language + ' ' + warning.code);
      assert.notEqual(translated.recommendation, warning.recommendation);
      assert.doesNotMatch(translated.label, /undefined|NaN|null/);
      assert.equal(translated.severity, warning.severity);
    }
    const { label } = localizeAlert(hot, language);
    for (const value of ['3.2 mg/L', '32.4 °C', '5.2 mg/L']) assert.ok(label.includes(value));
    assert.notEqual(readingLabel('DO AM', language), 'DO AM');
  }
  assert.equal(localizeAlert(hot, 'en'), hot);
});
