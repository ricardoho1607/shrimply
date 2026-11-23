const assert = require('node:assert/strict');
const test = require('node:test');
require('../scripts/register-typescript.cjs');
const { getPondDailyLogs } = require('./pondDailyLogs.ts');

const today = '2026-11-23';

test('pond log indicators ignore other dates, estimates, and unlogged feed', () => {
  assert.deepEqual(getPondDailyLogs([
    { date: '2026-11-22', feed: 10, phMorning: '7.9' },
    { date: today, isBaselineEstimate: true, feed: 12, salinity: '18' },
    { date: today, feedEntryStatus: 'not_recorded', feed: 0, doEvening: '  ' },
  ], today), { feed: 'missing', waterQuality: false });
});

test('pond log indicators combine separate records from today', () => {
  assert.deepEqual(getPondDailyLogs([
    { date: today, feedData: { totalDailyFeed: '18' } },
    { date: today, temperatureEvening: '29.5' },
  ], today), { feed: 'recorded', waterQuality: true });
  assert.deepEqual(getPondDailyLogs([
    { date: today, feed: 6, surfaceScum: false },
  ], today), { feed: 'recorded', waterQuality: true });
});

test('pond feed indicator shows the latest explicit fasting or feeding entry', () => {
  const fed = { date: today, feedEntryStatus: 'recorded' };
  const fasted = { date: today, feedEntryStatus: 'fasted', feed: 0 };

  assert.equal(getPondDailyLogs([fed, fasted], today).feed, 'fasted');
  assert.equal(getPondDailyLogs([fasted, fed], today).feed, 'recorded');
});
