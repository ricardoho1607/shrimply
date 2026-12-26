const test = require('node:test');
const { Buffer } = require('node:buffer');
const assert = require('node:assert/strict');
const { createOrsonAppDataReader, loadFocusedOrsonTimeline } = require('./orsonAppData');
const {
  toWaterQualityRecordDto,
  toPondSummaryDto,
  hasWaterQualityData,
} = require('./readOnlyFarmApi');
const fixture = (role = 'technician', data = {}, more = false, timeZone = 'UTC') => {
  const paths = [];
  const makeRef = path => ({
    collection: name => makeRef(`${path}/${name}`), doc: id => makeRef(`${path}/${id}`),
    where: (field, op, value) => { paths.push({ field, op, value }); return makeRef(path); },
    orderBy: () => makeRef(path), startAfter: cursor => { paths.push({ cursor }); return makeRef(path); },
    limit: () => makeRef(path + '/list'),
    get: async () => {
      paths.push(path);
      const doc = id => ({ id, exists: true, data: () => path === 'companies/company' ? { ownerId: 'owner', teamMembers: ['member'], timeZone }
        : path.startsWith('users/') ? { role, companyId: 'company' } : data });
      return path.endsWith('/list') ? { docs: Array.from({ length: more ? 11 : 1 }, (_, i) => doc(`record-${i}`)) } : doc('record');
    },
  });
  const reader = createOrsonAppDataReader({ db: { collection: name => makeRef(name) }, company: { ownerId: 'owner', teamMembers: ['member'], timeZone }, user: { role, companyId: 'company' }, uid: role === 'owner' ? 'owner' : 'member', companyId: 'company' });
  return { ...reader, paths };
};
test('data tool enforces permissions and cannot read another company or arbitrary path', async () => {
  const reader = fixture();
  for (const args of [{ dataset: 'expenses' }, { dataset: '../users' }, { dataset: 'ponds', documentId: '../other' }, { dataset: 'ponds', after: 'other/path' }]) {
    await assert.rejects(reader.execute('read_app_records', args));
  }
  await assert.rejects(reader.execute('read_pond_timeline', { pondId: '../other', days: 30 }));
  assert.deepEqual(reader.paths, []);
  assert.ok(!reader.tools[0].parameters.properties.dataset.enum.includes('expenses'));
});
test('pond lists disclose pagination and use only the authorized company path', async () => {
  const reader = fixture('technician', { pondName: 'A1', feedCost: 500, samplings: [{ mbw: 5 }], secret: 'private' }, true);
  const result = await reader.execute('read_app_records', { dataset: 'ponds' });
  assert.equal(result.complete, false);
  assert.equal(result.nextCursor, 'record-9');
  assert.equal(result.records.length, 10);
  assert.equal(result.documentDetailsOmitted, true);
  assert.deepEqual(result.records[0].data, { pondName: 'A1' });
  assert.ok(reader.paths.includes('companies/company/ponds/list'));
});
test('historical arrays are reachable beyond the initial page without turning nulls into zero', async () => {
  const reader = fixture('technician', { samplings: Array.from({ length: 35 }, (_, i) => ({ mbw: i === 34 ? null : i, cost: 100 })) });
  const first = await reader.execute('read_app_records', { dataset: 'ponds', documentId: 'a1', field: 'samplings' });
  assert.equal(first.nextOffset, 30);
  const next = await reader.execute('read_app_records', { dataset: 'ponds', documentId: 'a1', field: 'samplings', offset: 30 });
  assert.equal(next.complete, true);
  assert.deepEqual(next.data.at(-1), { mbw: null });
});
test('historical array pages shrink to the byte limit and offsets never skip records', async () => {
  const records = Array.from({ length: 30 }, (_, i) => ({ id: `row-${i}`, note: 'x'.repeat(1800) }));
  const reader = fixture('technician', { samplings: records });
  const first = await reader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-a', field: 'samplings' });
  assert.ok(Buffer.byteLength(JSON.stringify(first.data), 'utf8') <= 24000);
  assert.ok(first.data.length < 30);
  assert.equal(first.nextOffset, first.data.length);
  const received = [...first.data];
  let offset = first.nextOffset;
  while (offset !== null) {
    const page = await reader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-a', field: 'samplings', offset });
    assert.ok(Buffer.byteLength(JSON.stringify(page.data), 'utf8') <= 24000);
    received.push(...page.data);
    offset = page.nextOffset;
  }
  assert.deepEqual(received, records);
});
test('oversized single array item is reported with its exact offset, never silently omitted', async () => {
  const reader = fixture('technician', { samplings: [{ note: 'x'.repeat(25000) }] });
  const result = await reader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-a', field: 'samplings' });
  assert.equal(result.status, 'array_item_too_large');
  assert.equal(result.offset, 0);
});
test('owners can read finance but private credentials and contact fields stay excluded', async () => {
  const reader = fixture('owner', { amount: 123, date: '2026-09-09', token: 'private', email: 'private' });
  const result = await reader.execute('read_app_records', { dataset: 'expenses', documentId: 'expense' });
  assert.deepEqual(result.data, { amount: 123, date: '2026-09-09' });
});
test('a focused timeline keeps requested readings and provenance in one pond read', async () => {
  const reader = fixture('owner', { pondName: 'A1', samplings: [
    { id: 'recorded', date: '2026-11-10', doMorning: 5, doEvening: 6, feedData: { totalDailyFeed: 0 } },
    { id: 'estimate', date: '2026-11-12', feed: 27 },
  ] });
  const range = { pondId: 'a1', days: 7, endDate: '2026-11-16' };
  const result = await reader.execute('read_pond_timeline', { ...range, fields: ['feedKg', 'doMorningMgL'] });
  assert.equal(result.lineSeries, undefined);
  assert.equal(result.coverage.recordedDays, 2);
  assert.deepEqual(result.timeline[0], {
    date: '2026-11-10', feedKg: 0, doMorningMgL: 5,
    feedBasis: 'recorded_daily_feed', feedSourceId: 'recorded', feedMeasuredAt: '2026-11-10',
    waterQualitySourceId: null, waterQualityMeasuredAt: null,
  });
  assert.deepEqual(result.timeline[1], { date: '2026-11-11', feedKg: null, doMorningMgL: null });
  assert.equal(result.timeline[2].feedBasis, 'sampling_estimate');
  assert.equal(result.timeline[2].doEveningMgL, undefined);
  const prefetched = await loadFocusedOrsonTimeline({ ...range, fields: ['feedKg', 'doMorningMgL'] }, reader.execute);
  assert.match(prefetched, /^ORSON PRELOADED POND TIMELINE:\n/);
  await reader.execute('read_pond_timeline', { ...range, fields: ['doMorningMgL', 'feedKg'] });
  assert.equal(reader.paths.length, 1);
  const full = await reader.execute('read_pond_timeline', range);
  assert.ok(full.lineSeries);
  assert.equal(full.coverage.recordedDays, 2);
  assert.equal(full.timeline.length, 7);
  assert.ok(JSON.stringify(result).length < JSON.stringify(full).length / 2);
  await assert.rejects(reader.execute('read_pond_timeline', { ...range, fields: ['private'] }), /Invalid timeline fields/);
});
test('top-level assets require company ownership even for an exact ID', async () => {
  const reader = fixture('owner', { companyId: 'other' });
  await assert.rejects(reader.execute('read_app_records', { dataset: 'assets', documentId: 'asset' }));
  await reader.execute('read_app_records', { dataset: 'assets' });
  assert.ok(reader.paths.some(item => item.value === 'company' && item.field === 'companyId'));
});

test('focused calendar history uses the farm date, including short, leap-month, and empty windows', async () => {
  const hint = { pondId: 'a1', fields: ['feedKg'] };
  for (const [period, today, endDate, days] of [
    ['this_month', '2026-11-02', '2026-11-02', 2],
    ['this_month', '2026-12-31', '2026-12-31', 31],
    ['last_month', '2028-03-01', '2028-02-29', 29],
    ['this_week', '2026-11-23', '2026-11-23', 1],
    ['last_week', '2026-11-23', '2026-11-22', 7],
  ]) {
    let called = false;
    const result = await loadFocusedOrsonTimeline({ ...hint, period }, async (name, args) => {
      called = true;
      assert.equal(name, 'read_pond_timeline');
      assert.deepEqual(args, { ...hint, days, endDate });
      return { status: 'ok', coverage: { recordedDays: 0 } };
    }, today);
    assert.ok(called);
    assert.match(result, /"recordedDays":0/);
  }
});

test('pond timeline returns date-aligned chart series without inventing missing mortality', async () => {
  const reader = fixture('technician', {
    pondName: 'Pond A', pondCycleId: 'cycle-a',
    samplings: [
      { date: '2026-09-08', pondCycleId: 'cycle-a', mortality: 7, mbw: 0 },
      { date: '2026-09-09', pondCycleId: 'cycle-a', doMorning: '5.2', doEvening: '6.1', phMorning: '7.8', phEvening: '8.2', feedData: { totalDailyFeed: 20, feedingResponse: 'normal' } },
      { date: '2026-09-10', pondCycleId: 'old-cycle', doMorning: '1.2' },
      { date: '2026-09-11', pondCycleId: 'cycle-a', doMorning: '4.1', doEvening: '5.4', weatherEvent: 'heavy_rain', mbw: 8.4 },
    ],
    mortalityRecords: [
      { date: '2026-09-09', pondCycleId: 'cycle-a', observationType: 'none_observed', count: 0 },
      { date: '2026-09-11', pondCycleId: 'cycle-a', observationType: 'observed_recovered', count: 118 },
    ],
  });
  const result = await reader.execute('read_pond_timeline', { pondId: 'pond-a', days: 7, endDate: '2026-09-12' });

  assert.deepEqual(result.lineSeries.mortalityCount, [{ date: '2026-09-08', value: 7 }, { date: '2026-09-09', value: 0 }, { date: '2026-09-11', value: 118 }]);
  assert.deepEqual(result.lineSeries.doMinimumMgL, [{ date: '2026-09-09', value: 5.2 }, { date: '2026-09-11', value: 4.1 }]);
  assert.equal(result.timeline.some(day => day.date === '2026-09-10'), true, 'unrecorded dates are present with unknown values');
  assert.equal(result.timeline.find(day => day.date === '2026-09-10').mbwG, null);
  assert.equal(result.lineSeries.mbwG.some(point => point.date === '2026-09-08'), false);
  assert.equal(result.coverage.missingDatesAreUnknown, true);
  assert.ok(reader.tools.some(item => item.name === 'read_pond_timeline'));
  await assert.rejects(reader.execute('read_pond_timeline', { pondId: 'pond-a', days: 91, endDate: '2026-09-12' }));
  await assert.rejects(reader.execute('read_pond_timeline', { pondId: 'pond-a', days: 30, endDate: '2026-02-31' }));
});

test('pond timeline preserves zero feed, authoritative daily-feed precedence, and prevents duplicate summing', async () => {
  const reader = fixture('technician', {
    pondName: 'Pond Feed',
    samplings: [
      // 2026-09-07: authoritative feed (25kg) and sampling (40kg)
      { date: '2026-09-07', feed: 40 },
      { date: '2026-09-07', feedData: { totalDailyFeed: 25, feedingResponse: 'normal' } },
      // 2026-09-08: duplicate daily feed totals (30kg and 30kg)
      { date: '2026-09-08', feedData: { totalDailyFeed: 30 } },
      { date: '2026-09-08', feedData: { totalDailyFeed: 30 } },
      // 2026-09-09: explicit zero feed (0kg) and sampling (15kg)
      { date: '2026-09-09', feedData: { totalDailyFeed: 0, isExplicitZero: true } },
      { date: '2026-09-09', feed: 15 },
      // 2026-09-10: no feed logged at all
      { date: '2026-09-10', doMorning: '5.0' },
    ],
  });

  const result = await reader.execute('read_pond_timeline', { pondId: 'pond-feed', days: 7, endDate: '2026-09-10' });
  const d7 = result.timeline.find(d => d.date === '2026-09-07');
  const d8 = result.timeline.find(d => d.date === '2026-09-08');
  const d9 = result.timeline.find(d => d.date === '2026-09-09');
  const d10 = result.timeline.find(d => d.date === '2026-09-10');

  // Authoritative feed wins over sampling
  assert.equal(d7?.feedKg, 25, 'authoritative feed wins over sampling');
  // Duplicate totals do not sum
  assert.equal(d8?.feedKg, 30, 'duplicate feed totals do not sum to 60');
  // Explicit zero is preserved
  assert.equal(d9?.feedKg, 0, 'explicit zero feed is preserved as 0');
  // Missing feed remains null
  assert.equal(d10?.feedKg, null, 'missing feed remains null, not zero');

  // Chart lineSeries includes zero but excludes null
  const feedSeries = result.lineSeries.feedKg;
  assert.deepEqual(feedSeries, [
    { date: '2026-09-07', value: 25 },
    { date: '2026-09-08', value: 30 },
    { date: '2026-09-09', value: 0 },
  ]);
});

test('pond timeline selects latest feed correction and zero correction after positive', async () => {
  const reader = fixture('technician', {
    pondName: 'Pond Corrections',
    samplings: [
      // Day 1: unequal corrections (20kg at 08:00, 35kg at 16:00)
      { id: 'z-old', date: '2026-09-01', updatedAt: '2026-09-01T16:00:00Z', feedData: { totalDailyFeed: 20, feedingResponse: 'weak', measuredAt: '2026-09-01T08:00:00Z' } },
      { id: 'a-new', date: '2026-09-01', updatedAt: '2026-09-01T08:00:00Z', feedData: { totalDailyFeed: 35, feedingResponse: 'strong', measuredAt: '2026-09-01T16:00:00Z' } },
      // Day 2: positive (50kg at 08:00), then zero correction (0kg at 12:00)
      { id: 'z-positive', date: '2026-09-02', updatedAt: '2026-09-02T14:00:00Z', feedData: { totalDailyFeed: 50, measuredAt: '2026-09-02T08:00:00Z' } },
      { id: 'a-zero', date: '2026-09-02', updatedAt: '2026-09-02T07:00:00Z', feedData: { totalDailyFeed: 0, isExplicitZero: true, measuredAt: '2026-09-02T12:00:00Z' } },
    ],
  });

  const result = await reader.execute('read_pond_timeline', { pondId: 'pond-corr', days: 7, endDate: '2026-09-03' });
  const d1 = result.timeline.find(d => d.date === '2026-09-01');
  const d2 = result.timeline.find(d => d.date === '2026-09-02');

  assert.equal(d1?.feedKg, 35, 'later correction of 35kg must win over 20kg without summing to 55kg');
  assert.equal(d1.feedingResponse, 'strong', 'use the response from the selected feed correction');
  assert.equal(d2?.feedKg, 0, 'zero correction after positive must be selected as 0kg');
});

test('pond timeline assigns exact measurement timestamps to farm-local dates', async () => {
  const reader = fixture('technician', {
    pondName: 'Jakarta Boundary',
    samplings: [{
      id: 'boundary-feed',
      date: '2026-08-31',
      feedData: { totalDailyFeed: 12, measuredAt: '2026-08-31T17:30:00Z', feedingResponse: 'weak' },
    }],
  }, false, 'Asia/Jakarta');

  const result = await reader.execute('read_pond_timeline', { pondId: 'pond-boundary', days: 7, endDate: '2026-09-01' });
  const farmDay = result.timeline.find(day => day.date === '2026-09-01');
  assert.equal(farmDay?.feedKg, 12);
  assert.equal(farmDay?.feedMeasuredAt, '2026-08-31T17:30:00Z');
  assert.equal(farmDay?.feedPrecision, 'timestamp');
  assert.equal(farmDay.feedingResponse, 'weak');
  assert.equal(result.timeline.find(day => day.date === '2026-08-31').feedingResponse, null);
  assert.equal(result.coverage.recordedDays, 1);
});

test('observation values: false and zero survive, basis and sessions retained, missing stays unknown', async () => {
  const reader = fixture('technician', {
    pondName: 'Observation Pond',
    samplings: [
      {
        id: 'obs-d1',
        date: '2026-09-01',
        surfaceScum: false,
        nitriteMgL: 0,
        nitriteBasis: 'NO2',
        waterDepthCmMorning: 110,
        waterExchangePercent: 0,
        temperatureMorning: 27.5,
      },
      {
        id: 'obs-d2',
        date: '2026-09-02',
        surfaceScum: true,
        nitriteMgL: 0.25,
        nitriteBasis: 'NO2',
        waterDepthCmEvening: 115,
        waterExchangePercent: 15,
        temperatureEvening: 29.0,
      },
      {
        id: 'obs-d3',
        date: '2026-09-03',
        phMorning: 7.8,
      },
    ],
  });

  const timelineResult = await reader.execute('read_pond_timeline', { pondId: 'pond-obs', days: 7, endDate: '2026-09-03' });
  const d1 = timelineResult.timeline.find(d => d.date === '2026-09-01');
  const d2 = timelineResult.timeline.find(d => d.date === '2026-09-02');
  const d3 = timelineResult.timeline.find(d => d.date === '2026-09-03');

  // Day 1: false and zero survive, basis and morning session retained
  assert.equal(d1?.surfaceScum, false, 'surfaceScum: false must survive as boolean false');
  assert.equal(d1?.nitriteMgL, 0, 'nitriteMgL: 0 must survive as number 0');
  assert.equal(d1?.nitriteBasis, 'NO2', 'nitriteBasis: NO2 must be retained');
  assert.equal(d1?.waterDepthCmMorning, 110, 'waterDepthCmMorning must be 110');
  assert.equal(d1?.waterDepthCmEvening, null, 'waterDepthCmEvening must be null when omitted');
  assert.equal(d1?.waterDepthCm, 110, 'waterDepthCm should reflect morning depth');
  assert.equal(d1?.waterExchangePercent, 0, 'waterExchangePercent: 0 must survive as 0');
  assert.equal(d1?.temperatureMorningC, 27.5);
  assert.equal(d1?.temperatureEveningC, null);
  assert.ok(d1?.events.includes('No surface scum'));
  assert.ok(d1?.events.includes('Water exchange: 0%'));

  // Day 2: positive values and evening session retained
  assert.equal(d2?.surfaceScum, true);
  assert.equal(d2?.nitriteMgL, 0.25);
  assert.equal(d2?.nitriteBasis, 'NO2');
  assert.equal(d2?.waterDepthCmMorning, null, 'waterDepthCmMorning must remain null when omitted');
  assert.equal(d2?.waterDepthCmEvening, 115, 'waterDepthCmEvening must be 115');
  assert.equal(d2?.waterDepthCm, 115);
  assert.equal(d2?.waterExchangePercent, 15);
  assert.ok(d2?.events.includes('Surface scum observed'));
  assert.ok(d2?.events.includes('Water exchange: 15%'));

  // Day 3: missing stays unknown (null), never converted to 0 or false
  assert.equal(d3?.surfaceScum, null, 'missing surfaceScum remains null');
  assert.equal(d3?.nitriteMgL, null, 'missing nitriteMgL remains null');
  assert.equal(d3?.nitriteBasis, null, 'missing nitriteBasis remains null');
  assert.equal(d3?.waterDepthCmMorning, null, 'missing waterDepthCmMorning remains null');
  assert.equal(d3?.waterDepthCmEvening, null, 'missing waterDepthCmEvening remains null');
  assert.equal(d3?.waterDepthCm, null, 'missing waterDepthCm remains null');
  assert.equal(d3?.waterExchangePercent, null, 'missing waterExchangePercent remains null');

  // lineSeries: zero survives, missing dates are excluded without converting to 0
  assert.deepEqual(timelineResult.lineSeries.nitriteMgL, [
    { date: '2026-09-01', value: 0 },
    { date: '2026-09-02', value: 0.25 },
  ]);
  assert.deepEqual(timelineResult.lineSeries.waterDepthCmMorning, [
    { date: '2026-09-01', value: 110 },
  ]);
  assert.deepEqual(timelineResult.lineSeries.waterDepthCmEvening, [
    { date: '2026-09-02', value: 115 },
  ]);
  assert.deepEqual(timelineResult.lineSeries.waterExchangePercent, [
    { date: '2026-09-01', value: 0 },
    { date: '2026-09-02', value: 15 },
  ]);

  // read_app_records: raw array read preserves primitives
  const appRecords = await reader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-obs', field: 'samplings' });
  assert.equal(appRecords.data[0].surfaceScum, false);
  assert.equal(appRecords.data[0].nitriteMgL, 0);
  assert.equal(appRecords.data[0].waterExchangePercent, 0);
  assert.equal(appRecords.data[0].waterDepthCmMorning, 110);
  assert.equal(appRecords.data[2].surfaceScum ?? null, null);
});

test('feed and size records cannot replace the source of the last water reading', async () => {
  const reader = fixture('owner', { samplings: [
    { id: 'water', measuredAt: '2026-09-05T06:00:00Z', doMorning: 5 },
    { id: 'feed', measuredAt: '2026-09-05T08:00:00Z', feedData: { totalDailyFeed: 0 } },
    { id: 'size', measuredAt: '2026-09-05T10:00:00Z', mbw: 10 },
    { id: 'response', date: '2026-09-06', feedData: { feedingResponse: 'strong' } },
    { id: 'event', date: '2026-09-07', surfaceScum: false },
  ] });
  const range = { pondId: 'pond-1', days: 7, endDate: '2026-09-07' };
  const full = await reader.execute('read_pond_timeline', range);
  assert.equal(full.timeline[4].waterQualitySourceId, 'water');
  assert.equal(full.timeline[4].waterQualityMeasuredAt, '2026-09-05T06:00:00Z');
  assert.equal(full.timeline[5].feedingResponse, 'strong');
  assert.equal(full.coverage.recordedDays, 3);
  const focused = await reader.execute('read_pond_timeline', { ...range, fields: ['doMorningMgL'] });
  assert.equal(focused.timeline[4].waterQualitySourceId, 'water');
  assert.equal(focused.coverage.recordedDays, 1);
});

test('observation freshness: later corrections on same day overwrite earlier values without dropping unaffected sessions', async () => {
  const reader = fixture('technician', {
    pondName: 'Correction Pond',
    samplings: [
      {
        id: 'obs-am',
        date: '2026-09-05',
        measuredAt: '2026-09-05T07:00:00Z',
        updatedAt: '2026-09-05T07:05:00Z',
        waterDepthCmMorning: 100,
        nitriteMgL: 0.4,
        surfaceScum: true,
        doMorning: 4.5,
      },
      {
        id: 'obs-pm',
        date: '2026-09-05',
        measuredAt: '2026-09-05T18:00:00Z',
        updatedAt: '2026-09-05T18:05:00Z',
        waterDepthCmEvening: 108,
        nitriteMgL: 0,
        surfaceScum: false,
        doEvening: 5.8,
      },
    ],
  });

  const result = await reader.execute('read_pond_timeline', { pondId: 'pond-corr', days: 7, endDate: '2026-09-05' });
  const day = result.timeline.find(d => d.date === '2026-09-05');

  // Both morning and evening sessions survive
  assert.equal(day?.waterDepthCmMorning, 100, 'morning session is preserved');
  assert.equal(day?.waterDepthCmEvening, 108, 'evening session is preserved');

  // Later correction of 0 wins over 0.4
  assert.equal(day?.nitriteMgL, 0, 'later correction to 0 wins');
  assert.equal(day?.nitriteBasis, 'NO2');

  // Later correction of false wins over true, and conflicting event is deduplicated
  assert.equal(day?.surfaceScum, false, 'later correction to false wins');
  assert.ok(day?.events.includes('No surface scum'));
  assert.ok(!day?.events.includes('Surface scum observed'), 'superseded surface scum event is removed');

  // Evidence freshness metadata tracks the latest record
  assert.equal(day?.waterQualitySourceId, 'obs-pm');
  assert.equal(day?.waterQualityPrecision, 'timestamp');
});

test('readOnlyFarmApi DTOs preserve canonical values, units, basis, sessions and freshness', () => {
  // hasWaterQualityData recognizes false and 0
  assert.equal(hasWaterQualityData({ surfaceScum: false }), true);
  assert.equal(hasWaterQualityData({ nitriteMgL: 0 }), true);
  assert.equal(hasWaterQualityData({ waterDepthCmMorning: 0 }), true);
  assert.equal(hasWaterQualityData({ waterExchangePercent: 0 }), true);
  assert.equal(hasWaterQualityData({ mbw: 12, feed: 25 }), false);

  // toWaterQualityRecordDto: canonical values, units, basis and sessions
  const dto1 = toWaterQualityRecordDto({
    id: 'wq-1',
    date: '2026-09-01',
    surfaceScum: false,
    nitriteMgL: 0,
    nitriteBasis: 'NO2',
    waterDepthCmMorning: 120,
    waterExchangePercent: 0,
  }, 'pond-1');

  assert.equal(dto1.surfaceScum, false);
  assert.equal(dto1.nitriteMgL, 0);
  assert.equal(dto1.nitriteBasis, 'NO2');
  assert.equal(dto1.waterDepthCmMorning, 120);
  assert.equal(dto1.waterDepthCmEvening, null);
  assert.equal(dto1.waterDepthCm, 120);
  assert.equal(dto1.waterExchangePercent, 0);
  assert.equal(dto1.units.nitriteMgL, 'mg/L NO2');
  assert.equal(dto1.units.waterDepthCm, 'cm');
  assert.equal(dto1.units.waterDepthCmMorning, 'cm');
  assert.equal(dto1.units.waterDepthCmEvening, 'cm');
  assert.equal(dto1.units.waterExchangePercent, '%');

  // toWaterQualityRecordDto: evening depth does not leak into morning
  const dtoEvening = toWaterQualityRecordDto({
    id: 'wq-2',
    date: '2026-09-02',
    waterDepthCmEvening: 125,
    waterDepthCm: 125,
  }, 'pond-1');
  assert.equal(dtoEvening.waterDepthCmMorning, null, 'evening depth must not leak into morningDepth');
  assert.equal(dtoEvening.waterDepthCmEvening, 125);
  assert.equal(dtoEvening.waterDepthCm, 125);

  // toWaterQualityRecordDto: missing stays null
  const dtoEmpty = toWaterQualityRecordDto({
    id: 'wq-3',
    date: '2026-09-03',
    phMorning: 7.5,
  }, 'pond-1');
  assert.equal(dtoEmpty.surfaceScum, null);
  assert.equal(dtoEmpty.nitriteMgL, null);
  assert.equal(dtoEmpty.nitriteBasis, null);
  assert.equal(dtoEmpty.waterDepthCmMorning, null);
  assert.equal(dtoEmpty.waterDepthCmEvening, null);
  assert.equal(dtoEmpty.waterDepthCm, null);

  // toPondSummaryDto: latestWaterQuality selects the freshest update on the same date
  const summary = toPondSummaryDto({
    id: 'pond-summary-test',
    samplings: [
      {
        id: 'old-obs',
        date: '2026-09-01',
        measuredAt: '2026-09-01T08:00:00Z',
        updatedAt: '2026-09-01T08:00:00Z',
        nitriteMgL: 0.5,
        surfaceScum: true,
      },
      {
        id: 'new-obs',
        date: '2026-09-01',
        measuredAt: '2026-09-01T16:00:00Z',
        updatedAt: '2026-09-01T16:00:00Z',
        nitriteMgL: 0,
        surfaceScum: false,
      },
    ],
  }, 'pond-summary-test');

  assert.equal(summary.latestWaterQuality?.nitriteMgL, 0, 'freshest observation wins');
  assert.equal(summary.latestWaterQuality?.surfaceScum, false, 'freshest surfaceScum wins');
  assert.equal(summary.latestWaterQuality?.nitriteBasis, 'NO2');
});

test('decision input baseline fixtures: data isolation, no synthetic values, and read-path gaps', async () => {
  const deterministicPond = {
    pondName: 'Decision Pond 1',
    pondCycleId: 'cycle-q3',
    cycleId: 'cycle-q3',
    initialStock: 100000,
    initialWeight: 0.5,
    feedCost: 8500,
    seedCost: 1500,
    samplings: [
      {
        id: 'samp-1',
        date: '2026-08-20',
        pondCycleId: 'cycle-q3',
        mbw: 3.2,
        feed: 45,
        doMorning: 5.8,
        doEvening: 6.2,
        phMorning: 7.8,
        phEvening: 8.2,
        salinity: 25,
        feedData: { totalDailyFeed: 45, feedingResponse: 'normal' },
        cost: 90,
      },
      {
        id: 'samp-2',
        date: '2026-08-25',
        pondCycleId: 'cycle-q3',
        mbw: 4.8,
        feed: 50,
        doMorning: 5.5,
        doEvening: 6.0,
        phMorning: 7.7,
        phEvening: 8.1,
        salinity: 25,
        feedData: { totalDailyFeed: 50, feedingResponse: 'normal' },
        cost: 100,
      },
      {
        id: 'samp-3',
        date: '2026-08-30',
        pondCycleId: 'cycle-q3',
        mbw: 6.5,
        doMorning: null,
        doEvening: 5.9,
        feedData: { totalDailyFeed: 0, isExplicitZero: true },
      },
      {
        id: 'samp-old',
        date: '2026-08-27',
        pondCycleId: 'cycle-q2',
        mbw: 18.0,
        feed: 120,
      },
    ],
    mortalityRecords: [
      { date: '2026-08-25', pondCycleId: 'cycle-q3', observationType: 'estimated_total', count: 15 },
      { date: '2026-08-29', pondCycleId: 'cycle-q3', observationType: 'none_observed', count: 0 },
    ],
  };

  const techReader = fixture('technician', deterministicPond);
  await assert.rejects(techReader.execute('read_app_records', { dataset: 'expenses' }), /Not permitted/);
  await assert.rejects(techReader.execute('read_app_records', { dataset: 'revenues' }), /Not permitted/);

  const techPondRead = await techReader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-1' });
  assert.equal(techPondRead.status, 'ok');
  assert.equal(techPondRead.data.feedCost, undefined, 'feedCost must be stripped from technician read');
  assert.equal(techPondRead.data.seedCost, undefined, 'seedCost must be stripped from technician read');

  const techSamplings = await techReader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-1', field: 'samplings' });
  assert.equal(techSamplings.status, 'ok');
  assert.equal(techSamplings.data[0].cost, undefined, 'sampling cost must be stripped from technician view');
  assert.equal(techSamplings.data[0].mbw, 3.2, 'biological values remain accessible');

  const ownerReader = fixture('owner', deterministicPond);
  const ownerPondRead = await ownerReader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-1' });
  assert.equal(ownerPondRead.data.feedCost, 8500, 'owner can view feedCost');
  assert.equal(ownerPondRead.data.seedCost, 1500, 'owner can view seedCost');

  const timeline = await techReader.execute('read_pond_timeline', {
    pondId: 'pond-1',
    days: 7,
    endDate: '2026-08-31',
  });
  assert.equal(timeline.status, 'ok');

  assert.equal(timeline.timeline.some(day => day.mbwG === 18.0), false, 'previous cycle mbw must not leak into current cycle');
  assert.equal(timeline.timeline.find(day => day.date === '2026-08-27').feedKg, null, 'exclude old-cycle feed inside the date window');

  const day30 = timeline.timeline.find(d => d.date === '2026-08-30');
  assert.ok(day30, 'day 2026-08-30 exists');
  assert.equal(day30.feedKg, 0, 'explicit zero feed is preserved as 0');
  assert.equal(day30.doMorningMgL, null, 'missing morning DO must be null, never fabricated as 0');
  assert.equal(day30.doEveningMgL, 5.9, 'measured evening DO is preserved');
  assert.equal(day30.mortalityCount, null, 'missing mortality on 2026-08-30 must be null, never fabricated as 0');

  const day31 = timeline.timeline.find(d => d.date === '2026-08-31');
  assert.ok(day31, 'day 2026-08-31 exists in window');
  assert.equal(day31.feedKg, null, 'unrecorded feed day must be null, never fabricated as 0');
  assert.equal(day31.mortalityCount, null, 'unrecorded mortality day must be null, never fabricated as 0');

  const day29 = timeline.timeline.find(d => d.date === '2026-08-29');
  assert.ok(day29);
  assert.equal(day29.mortalityCount, 0, 'explicit none_observed mortality is preserved as 0');

  const pondList = await techReader.execute('read_app_records', { dataset: 'ponds' });
  assert.equal(pondList.status, 'ok');
  assert.equal(pondList.documentDetailsOmitted, true, 'read_app_records list mode omits nested array details');
  assert.equal(pondList.records[0].data.samplings, undefined, 'samplings array omitted in list view');
});

test('createOrsonAppDataReader registers decision tools and routes period feed and comparison requests', async () => {
  const farmData = {
    pondName: 'Pond A',
    cycleStatus: 'active',
    pondCycleId: 'cycle-1',
    initialPopulation: 100000,
    initialWeight: 0.5,
    samplings: [
      { id: 's1', date: '2026-09-01', pondCycleId: 'cycle-1', mbw: 3.0, feedData: { totalDailyFeed: 50 } },
      { id: 's2', date: '2026-09-02', pondCycleId: 'cycle-1', mbw: 3.4, feedData: { totalDailyFeed: 55 } },
    ],
  };

  const reader = fixture('technician', farmData);
  const toolNames = reader.tools.map((t) => t.name);
  assert.ok(toolNames.includes('summarize_period_feed_and_cost'), 'summarize_period_feed_and_cost must be in tools');
  assert.ok(toolNames.includes('compare_pond_cycles'), 'compare_pond_cycles must be in tools');

  const feedSummary = await reader.execute('summarize_period_feed_and_cost', {
    pondId: 'pond-1',
    startDate: '2026-09-01',
    endDate: '2026-09-02',
  });
  assert.equal(feedSummary.status, 'partial');
  assert.equal(feedSummary.feed.totalFeedKg, 105);
  assert.equal(Object.hasOwn(feedSummary, 'finance'), false, 'Technician cannot access finance in period summary');

  const comparison = await reader.execute('compare_pond_cycles', {
    pondId: 'pond-1',
    comparePondId: 'pond-2',
  });
  assert.equal(comparison.status, 'ok');
  assert.equal(comparison.primary.metrics.latestMbw, 3.4);
  assert.equal(comparison.comparisonType, 'pond_to_pond');
  assert.equal(comparison.finance.financeAllowed, false, 'Technician cannot access finance in cycle comparison');
});

test('request-local read_app_records and read_pond_timeline dedup queries, support refresh, and evict failures', async () => {
  let docGets = 0;
  const db = {
    collection: (colName) => ({
      doc: (docId) => ({
        collection: (subCol) => ({
          doc: (subDocId) => ({
            get: async () => {
              docGets++;
              if (docGets === 3) throw new Error('transient_db_error');
              return {
                id: subDocId,
                exists: true,
                data: () => ({ pondName: 'Pond 1', samplings: [] }),
              };
            },
          }),
        }),
      }),
    }),
  };

  const reader = createOrsonAppDataReader({
    db,
    company: { ownerId: 'owner-1', teamMembers: ['member-1'], timeZone: 'UTC' },
    user: { role: 'admin', companyId: 'company-1' },
    uid: 'owner-1',
    companyId: 'company-1',
  });

  // Call 1: read_app_records
  const res1 = await reader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-1' });
  assert.equal(res1.status, 'ok');
  assert.equal(res1.dataset, 'ponds');
  assert.equal(res1.id, 'pond-1');
  assert.equal(res1.complete, true);
  assert.equal(res1.nextOffset, null);
  assert.deepEqual(res1.data, { pondName: 'Pond 1', samplings: [] });
  assert.equal(docGets, 1);

  // Call 2: duplicate query in same reader should be deduplicated
  const res2 = await reader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-1' });
  assert.equal(res2.status, 'ok');
  assert.equal(res2.id, 'pond-1');
  assert.equal(docGets, 1, 'Duplicate read_app_records must reuse cached promise');

  // Call 3: explicit refresh forces fresh DB read
  const res3 = await reader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-1', refresh: true });
  assert.equal(res3.status, 'ok');
  assert.equal(res3.id, 'pond-1');
  assert.equal(docGets, 2, 'Explicit refresh must bypass cache');

  // Call 4: failure should be evicted and not permanently cached
  await assert.rejects(
    reader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-1', refresh: true }),
    /transient_db_error/
  );
  assert.equal(docGets, 3);

  // Subsequent call after failure should retry and succeed
  const res4 = await reader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-1' });
  assert.equal(res4.status, 'ok');
  assert.equal(res4.id, 'pond-1');
  assert.equal(docGets, 4, 'Failed read was evicted and subsequent read succeeded');

  // Timeline dedup
  const initialTimelineGets = docGets;
  const time1 = await reader.execute('read_pond_timeline', { pondId: 'pond-1', days: 14 });
  assert.equal(time1.status, 'ok');
  assert.equal(time1.pond.id, 'pond-1');
  assert.equal(time1.pond.name, 'Pond 1');
  assert.equal(time1.coverage.requestedDays, 14);
  assert.equal(time1.coverage.recordedDays, 0, 'empty calendar rows are not observations');
  assert.equal(time1.coverage.missingDatesAreUnknown, true);
  assert.ok(Array.isArray(time1.timeline));
  assert.equal(time1.timeline.length, 14);
  assert.equal(docGets, initialTimelineGets + 1);

  const time2 = await reader.execute('read_pond_timeline', { pondId: 'pond-1', days: 14 });
  assert.equal(time2.status, 'ok');
  assert.equal(time2.pond.id, 'pond-1');
  assert.equal(time2.coverage.requestedDays, 14);
  assert.equal(docGets, initialTimelineGets + 1, 'Duplicate read_pond_timeline must be deduplicated');
});

test('reader cache isolation: separate reader instances do not share caches', async () => {
  let docGets = 0;
  const db = {
    collection: (colName) => ({
      doc: (docId) => ({
        collection: (subCol) => ({
          doc: (subDocId) => ({
            get: async () => {
              docGets++;
              return {
                id: subDocId,
                exists: true,
                data: () => ({ pondName: `Pond ${subDocId}`, samplings: [] }),
              };
            },
          }),
        }),
      }),
    }),
  };

  const readerA = createOrsonAppDataReader({
    db,
    company: { ownerId: 'owner-1', teamMembers: ['member-1'], timeZone: 'UTC' },
    user: { role: 'admin', companyId: 'company-1' },
    uid: 'owner-1',
    companyId: 'company-1',
  });

  const readerB = createOrsonAppDataReader({
    db,
    company: { ownerId: 'owner-1', teamMembers: ['member-1'], timeZone: 'UTC' },
    user: { role: 'admin', companyId: 'company-1' },
    uid: 'owner-1',
    companyId: 'company-1',
  });

  // Call on readerA: reads from db
  const resA1 = await readerA.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-1' });
  assert.equal(resA1.status, 'ok');
  assert.equal(docGets, 1);

  // Repeat on readerA: hits readerA cache
  const resA2 = await readerA.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-1' });
  assert.equal(resA2.status, 'ok');
  assert.equal(docGets, 1);

  // Call on readerB: must not use readerA cache, must fetch from db
  const resB1 = await readerB.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-1' });
  assert.equal(resB1.status, 'ok');
  assert.equal(docGets, 2);

  // Timeline isolation
  const timeA = await readerA.execute('read_pond_timeline', { pondId: 'pond-1', days: 7 });
  assert.equal(timeA.pond.id, 'pond-1');
  assert.equal(docGets, 3);

  const timeA2 = await readerA.execute('read_pond_timeline', { pondId: 'pond-1', days: 7 });
  assert.equal(timeA2.pond.id, 'pond-1');
  assert.equal(docGets, 3);

  const timeB = await readerB.execute('read_pond_timeline', { pondId: 'pond-1', days: 7 });
  assert.equal(timeB.pond.id, 'pond-1');
  assert.equal(docGets, 4);
});

test('concurrent deduplication: identical concurrent calls execute once', async () => {
  let docGets = 0;
  const db = {
    collection: (colName) => ({
      doc: (docId) => ({
        collection: (subCol) => ({
          doc: (subDocId) => ({
            get: async () => {
              await new Promise(resolve => setTimeout(resolve, 10));
              docGets++;
              return {
                id: subDocId,
                exists: true,
                data: () => ({ pondName: 'Pond Conc', samplings: [] }),
              };
            },
          }),
        }),
      }),
    }),
  };

  const reader = createOrsonAppDataReader({
    db,
    company: { ownerId: 'owner-1', teamMembers: ['member-1'], timeZone: 'UTC' },
    user: { role: 'admin', companyId: 'company-1' },
    uid: 'owner-1',
    companyId: 'company-1',
  });

  // Launch 3 concurrent identical calls for read_app_records
  const [p1, p2, p3] = await Promise.all([
    reader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-conc' }),
    reader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-conc' }),
    reader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-conc' }),
  ]);

  assert.equal(p1.status, 'ok');
  assert.equal(p2.status, 'ok');
  assert.equal(p3.status, 'ok');
  assert.equal(docGets, 1, 'Concurrent identical read_app_records must share the single in-flight promise');

  // Launch 3 concurrent identical calls for read_pond_timeline
  const [t1, t2, t3] = await Promise.all([
    reader.execute('read_pond_timeline', { pondId: 'pond-conc', days: 14 }),
    reader.execute('read_pond_timeline', { pondId: 'pond-conc', days: 14 }),
    reader.execute('read_pond_timeline', { pondId: 'pond-conc', days: 14 }),
  ]);

  assert.equal(t1.pond.id, 'pond-conc');
  assert.equal(t2.pond.id, 'pond-conc');
  assert.equal(t3.pond.id, 'pond-conc');
  assert.equal(docGets, 2, 'Concurrent identical read_pond_timeline must share the single in-flight promise');
});

test('retry after failure: transient failure is evicted and subsequent identical call succeeds', async () => {
  let attempts = 0;
  const db = {
    collection: (colName) => ({
      doc: (docId) => ({
        collection: (subCol) => ({
          doc: (subDocId) => ({
            get: async () => {
              attempts++;
              if (attempts === 1) throw new Error('network_timeout');
              return {
                id: subDocId,
                exists: true,
                data: () => ({ pondName: 'Pond Retry', samplings: [] }),
              };
            },
          }),
        }),
      }),
    }),
  };

  const reader = createOrsonAppDataReader({
    db,
    company: { ownerId: 'owner-1', teamMembers: ['member-1'], timeZone: 'UTC' },
    user: { role: 'admin', companyId: 'company-1' },
    uid: 'owner-1',
    companyId: 'company-1',
  });

  await assert.rejects(
    reader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-retry' }),
    /network_timeout/
  );
  assert.equal(attempts, 1);

  // Subsequent call retries and succeeds
  const res = await reader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-retry' });
  assert.equal(res.status, 'ok');
  assert.equal(attempts, 2);

  // Subsequent call hits cache
  const cached = await reader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-retry' });
  assert.equal(cached.status, 'ok');
  assert.equal(attempts, 2);
});

test('canonical cache keys distinguish result-affecting parameters: dataset, document, field, cursor, offset, days, and endDate', async () => {
  let docGets = 0;
  const db = {
    collection: (colName) => ({
      doc: (docId) => ({
        collection: (subCol) => ({
          doc: (subDocId) => ({
            get: async () => {
              docGets++;
              return {
                id: subDocId,
                exists: true,
                data: () => ({
                  pondName: `Pond ${subDocId}`,
                  samplings: [{ mbw: 5.5, date: '2026-09-01' }, { mbw: 6.2, date: '2026-09-02' }],
                  otherField: 'value',
                }),
              };
            },
          }),
          where: () => ({
            orderBy: () => ({
              limit: () => ({
                get: async () => {
                  docGets++;
                  return { docs: [{ id: 'p1', data: () => ({ pondName: 'P1' }) }] };
                },
              }),
              startAfter: (cursor) => ({
                limit: () => ({
                  get: async () => {
                    docGets++;
                    return { docs: [{ id: 'p2', data: () => ({ pondName: 'P2' }) }] };
                  },
                }),
              }),
            }),
          }),
          orderBy: () => ({
            limit: () => ({
              get: async () => {
                docGets++;
                return { docs: [{ id: 'p1', data: () => ({ pondName: 'P1' }) }] };
              },
            }),
            startAfter: (cursor) => ({
              limit: () => ({
                get: async () => {
                  docGets++;
                  return { docs: [{ id: 'p2', data: () => ({ pondName: 'P2' }) }] };
                },
              }),
            }),
          }),
        }),
      }),
    }),
  };

  const reader = createOrsonAppDataReader({
    db,
    company: { ownerId: 'owner-1', teamMembers: ['member-1'], timeZone: 'UTC' },
    user: { role: 'admin', companyId: 'company-1' },
    uid: 'owner-1',
    companyId: 'company-1',
  });

  // Document reads with different documentId
  await reader.execute('read_app_records', { dataset: 'ponds', documentId: 'p1' });
  assert.equal(docGets, 1);
  await reader.execute('read_app_records', { dataset: 'ponds', documentId: 'p2' });
  assert.equal(docGets, 2, 'Different documentId must not share cache');

  // Same document, different field
  await reader.execute('read_app_records', { dataset: 'ponds', documentId: 'p1', field: 'samplings' });
  assert.equal(docGets, 3, 'Different field must not share cache');
  await reader.execute('read_app_records', { dataset: 'ponds', documentId: 'p1', field: 'otherField' });
  assert.equal(docGets, 4, 'Different field must not share cache');

  // Same document & field, with offset
  await reader.execute('read_app_records', { dataset: 'ponds', documentId: 'p1', field: 'samplings', offset: 0 });
  assert.equal(docGets, 4, 'offset: 0 matches offset 0 in cache key');

  await reader.execute('read_app_records', { dataset: 'ponds', documentId: 'p1', field: 'samplings', offset: 1 });
  assert.equal(docGets, 5, 'Different offset must not share cache');

  // List query with cursor (after)
  await reader.execute('read_app_records', { dataset: 'ponds' });
  assert.equal(docGets, 6);
  await reader.execute('read_app_records', { dataset: 'ponds' });
  assert.equal(docGets, 6, 'Duplicate list query hits cache');

  await reader.execute('read_app_records', { dataset: 'ponds', after: 'p1' });
  assert.equal(docGets, 7, 'Different after cursor must query DB');
  await reader.execute('read_app_records', { dataset: 'ponds', after: 'p1' });
  assert.equal(docGets, 7, 'Duplicate list query with cursor hits cache');

  // Timeline with different days and endDate
  const t1 = await reader.execute('read_pond_timeline', { pondId: 'p1', days: 14, endDate: '2026-09-10' });
  assert.equal(t1.coverage.requestedDays, 14);
  assert.equal(t1.coverage.endDate, '2026-09-10');
  assert.equal(docGets, 8);

  const t1_cached = await reader.execute('read_pond_timeline', { pondId: 'p1', days: 14, endDate: '2026-09-10' });
  assert.equal(docGets, 8, 'Same pondId, days, endDate hits cache');

  const t2 = await reader.execute('read_pond_timeline', { pondId: 'p1', days: 30, endDate: '2026-09-10' });
  assert.equal(t2.coverage.requestedDays, 30);
  assert.equal(docGets, 9, 'Different days must not share cache');

  const t3 = await reader.execute('read_pond_timeline', { pondId: 'p1', days: 14, endDate: '2026-09-11' });
  assert.equal(t3.coverage.endDate, '2026-09-11');
  assert.equal(docGets, 10, 'Different endDate must not share cache');
});

test('pending failure after refresh replacement: older rejected promise does not evict newer refresh promise', async () => {
  let callCount = 0;
  let slowReject;
  const db = {
    collection: (colName) => ({
      doc: (docId) => ({
        collection: (subCol) => ({
          doc: (subDocId) => ({
            get: async () => {
              callCount++;
              if (callCount === 1) {
                // Call 1: hangs until slowReject is invoked
                return new Promise((_, reject) => {
                  slowReject = () => reject(new Error('slow_call_failure'));
                });
              }
              // Call 2: succeeds immediately
              return {
                id: subDocId,
                exists: true,
                data: () => ({ pondName: 'Pond Fresh', samplings: [] }),
              };
            },
          }),
        }),
      }),
    }),
  };

  const reader = createOrsonAppDataReader({
    db,
    company: { ownerId: 'owner-1', teamMembers: ['member-1'], timeZone: 'UTC' },
    user: { role: 'admin', companyId: 'company-1' },
    uid: 'owner-1',
    companyId: 'company-1',
  });

  // 1. Start Call 1 (no refresh). It will hang.
  const promise1 = reader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-replace' });

  // 2. While Call 1 is in-flight, start Call 2 with refresh: true. It succeeds immediately.
  const promise2 = reader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-replace', refresh: true });
  const result2 = await promise2;
  assert.equal(result2.status, 'ok');
  assert.equal(result2.data.pondName, 'Pond Fresh');
  assert.equal(callCount, 2);

  // 3. Now trigger the rejection of Call 1
  slowReject();
  await assert.rejects(promise1, /slow_call_failure/);

  // 4. Call 3 is executed without refresh.
  // Because promise1 was replaced by promise2 before rejecting,
  // promise1 must NOT have evicted promise2 from the cache!
  // Therefore Call 3 must return the cached promise2 without calling Firestore again!
  const result3 = await reader.execute('read_app_records', { dataset: 'ponds', documentId: 'pond-replace' });
  assert.equal(result3.status, 'ok');
  assert.equal(result3.data.pondName, 'Pond Fresh');
  assert.equal(callCount, 2, 'Call 3 should hit cache and not invoke DB because newer refresh promise was not evicted');
});

test('refresh parameter validation rejects non-boolean values', async () => {
  const reader = fixture('technician');
  await assert.rejects(
    reader.execute('read_app_records', { dataset: 'ponds', documentId: 'p1', refresh: 'yes' }),
    /Invalid refresh/
  );
  await assert.rejects(
    reader.execute('read_app_records', { dataset: 'ponds', documentId: 'p1', refresh: 1 }),
    /Invalid refresh/
  );
  await assert.rejects(
    reader.execute('read_pond_timeline', { pondId: 'p1', refresh: 'true' }),
    /Invalid refresh/
  );
});

test('decision tools bypass readerCache and execute freshly', async () => {
  const farmData = {
    pondName: 'Pond Decision Cache Test',
    cycleStatus: 'active',
    pondCycleId: 'cycle-dec-1',
    initialPopulation: 100000,
    initialWeight: 0.5,
    samplings: [
      { id: 's1', date: '2026-09-01', pondCycleId: 'cycle-dec-1', mbw: 3.0, feedData: { totalDailyFeed: 50 } },
    ],
  };

  const paths = [];
  const makeRef = path => ({
    collection: name => makeRef(`${path}/${name}`), doc: id => makeRef(`${path}/${id}`),
    where: (field, op, value) => { paths.push({ field, op, value }); return makeRef(path); },
    orderBy: () => makeRef(path), startAfter: cursor => { paths.push({ cursor }); return makeRef(path); },
    limit: () => makeRef(path + '/list'),
    get: async () => {
      paths.push(path);
      const doc = id => ({ id, exists: true, data: () => path === 'companies/company' ? { ownerId: 'owner', teamMembers: ['member'], timeZone: 'UTC' }
        : path.startsWith('users/') ? { role: 'technician', companyId: 'company' } : farmData });
      return path.endsWith('/list') ? { docs: [doc('record-0')] } : doc('record');
    },
  });

  const reader = createOrsonAppDataReader({
    db: { collection: name => makeRef(name) },
    company: { ownerId: 'owner', teamMembers: ['member'], timeZone: 'UTC' },
    user: { role: 'technician', companyId: 'company' },
    uid: 'member',
    companyId: 'company',
  });

  const res1 = await reader.execute('summarize_period_feed_and_cost', {
    pondId: 'pond-1',
    startDate: '2026-09-01',
    endDate: '2026-09-02',
  });
  assert.equal(res1.status, 'partial');

  const pathCount1 = paths.length;
  const res2 = await reader.execute('summarize_period_feed_and_cost', {
    pondId: 'pond-1',
    startDate: '2026-09-01',
    endDate: '2026-09-02',
  });
  assert.equal(res2.status, 'partial');
  assert.ok(paths.length > pathCount1, 'Decision tool must not be cached; it must make fresh reads');
});
