'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { nextPondInbox, changedPondInputs } = require('./pondInbox');
const { getEnterprisePondStatus } = require('./shared/orsonDomain/enterpriseBlocks');

const company = { businessSize: 'medium', farmType: 'vannamei', timeZone: 'Asia/Jakarta' };
const now = new Date('2026-08-19T12:00:00Z');
const date = '2026-08-19';
const pond = { id: 'p1', pondName: 'Utara', initialPopulation: 100000, docStart: '2026-08-01', pondCycleId: 'c1' };
const sample = values => ({ ...pond, samplings: [{ id: 'measurement', date, ...values }] });
let rev = 0;
const evaluate = (row, previous, overrides = {}) => nextPondInbox({
  pond: sample(row), company, previous, now, version: String(++rev), ...overrides,
});
const keys = state => Object.keys(state?.items || {});
const warnings = state => Object.values(state?.items || {}).filter(item => item.active).map(item => item.warning);

test('the enterprise engine is the source, missing, future, stale and other-cycle data never page', () => {
  const row = { doMorning: 3.9, phMorning: 9.3 };
  assert.deepEqual(warnings(evaluate(row)), JSON.parse(JSON.stringify(getEnterprisePondStatus(sample(row), company.timeZone, now).warnings)));
  for (const other of [
    {}, { date: '2026-08-18', doMorning: 0 }, { date: '2026-08-20', doMorning: 2 },
    { pondCycleId: 'old', doMorning: 2 },
    { doMorning: 2, observedAtByField: { doMorning: '2026-08-17T09:00Z' } },
  ]) assert.equal(evaluate(other), null);
  assert.equal(warnings(evaluate({ doMorning: 0 }))[0].severity, 'critical');
});

test('each ongoing issue has one identity, including receipts; escalation and confirmed recurrence are new', () => {
  const first = evaluate({ doMorning: 4 });
  const [id] = keys(first);
  first.receipts.a = { [id]: 'read' };
  assert.deepEqual(evaluate({ doMorning: 4 }, first), first);
  const changed = evaluate({ doMorning: 4.2, phMorning: 9.3 }, first);
  assert.ok(keys(changed).includes(id));
  assert.equal(keys(changed).length, 2);
  assert.equal(changed.receipts.a[id], 'read');
  const critical = evaluate({ doMorning: 3, phMorning: 7.7 }, changed);
  assert.equal(keys(critical).length, 1);
  assert.ok(!keys(critical).includes(id));
  assert.deepEqual(critical.receipts, {});
  assert.equal(warnings(critical)[0].severity, 'critical');
  const unknown = evaluate({ phMorning: 8 }, critical);
  assert.deepEqual(warnings(unknown), []);
  const stale = evaluate({ doMorning: 6, date: '2026-08-12' }, unknown);
  assert.deepEqual(keys(evaluate({ doMorning: 2.9 }, stale)), keys(critical));
  const clear = evaluate({ doMorning: 5.4 }, stale);
  assert.equal(clear, null);
  assert.notDeepEqual(keys(evaluate({ doMorning: 3 }, clear)), keys(critical));
});

test('one alert for a combined oxygen and heat event; escalation is not a second card', () => {
  const first = evaluate({ doMorning: 3.8 });
  const heat = evaluate({ doMorning: 3.8, temperature: 34 }, first);
  assert.deepEqual(warnings(heat).map(w => w.code), ['low_do_high_temperature']);
  assert.notDeepEqual(keys(heat), keys(first));
  assert.deepEqual(keys(evaluate({ doMorning: 3.8, temperature: 33 }, heat)), keys(heat));
});

test('archive, cycle, company and metadata boundaries', () => {
  const source = sample({ doMorning: 3 });
  const initial = evaluate({}, null, { pond: source });
  for (const patch of [{ cycleStatus: 'ended' }, { archived: true }, { archivedAt: now }, { deletedAt: now }]) {
    assert.equal(evaluate({}, initial, { pond: { ...source, ...patch } }), null);
  }
  for (const farm of [null, { ...company, businessSize: 'enterprise' }, { ...company, farmType: 'buyer' }]) {
    assert.equal(evaluate({}, initial, { pond: source, company: farm }), null);
  }
  assert.equal(evaluate({}, initial, { pond: null }), null);
  assert.notDeepEqual(keys(evaluate({}, initial, { pond: { ...source, pondCycleId: 'next' } })), keys(initial));
  assert.equal(changedPondInputs(source, { ...source, updatedAt: now }), false);
  assert.equal(changedPondInputs(source, sample({ doMorning: 4 })), true);
  assert.equal(changedPondInputs(source, null), true);
});

test('a different reading, a stale value or a date change cannot resolve a warning', () => {
  const initial = evaluate({ phMorning: 8.8 });
  const nextDay = new Date('2026-08-20T12:00:00Z');
  const gone = evaluate({ doMorning: 5.9, date: '2026-08-20' }, initial, { now: nextDay });
  assert.deepEqual(warnings(gone), []);
  assert.deepEqual(keys(gone), keys(initial));
  const again = evaluate({ phMorning: 8.7, date: '2026-08-20' }, gone, { now: nextDay });
  assert.deepEqual(keys(again), keys(initial));
  const later = evaluate({ phMorning: 7.9, date: '2026-08-20' }, again, { now: nextDay });
  assert.equal(later, null);
  const recurrence = evaluate({ phMorning: 8.8, date: '2026-08-20' }, later, { now: nextDay });
  assert.notDeepEqual(keys(recurrence), keys(initial));
});

test('mortality uses current farm-day evidence and zero must be explicit to reset', () => {
  const mortality = record => ({ pond: { ...pond, mortalityRecords: [{ date, ...record }] } });
  const first = evaluate({}, null, mortality({ count: 1050, observationType: 'estimated_total' }));
  assert.equal(warnings(first)[0].severity, 'critical');
  const unknown = evaluate({}, first);
  assert.deepEqual(keys(unknown), keys(first));
  assert.equal(evaluate({}, unknown, mortality({ count: 0, observationType: 'none_observed' })), null);
  assert.equal(evaluate({}, null, mortality({ count: 1050, observationType: 'estimated_total', date: '2026-08-11' })), null);
});

test('a temperature event is not reset merely because the cube now combines it with oxygen', () => {
  const hot = evaluate({ doMorning: 5.6, temperature: 34 });
  const both = evaluate({ doMorning: 3.3, temperature: 34 }, hot);
  assert.deepEqual(warnings(both).map(item => item.code), ['low_do_high_temperature']);
  const onlyHot = evaluate({ doMorning: 5.5, temperature: 34 }, both);
  assert.deepEqual(keys(onlyHot), keys(hot));
});
