const assert = require('node:assert/strict');
const test = require('node:test');
require('../scripts/register-typescript.cjs');
const date = require('./farmDate.ts');

test('reused formatters keep farm days correct across timezone changes, DST and rollover', () => {
  const cases = [
    ['2026-10-03T15:59:59Z', 'Australia/Melbourne'],
    ['2026-10-03T16:00:00Z', 'Australia/Melbourne'],
    ['2026-04-04T15:59:59Z', 'Australia/Melbourne'],
    ['2026-04-04T16:00:00Z', 'Australia/Melbourne'],
    ['2026-10-28T19:59:59Z', 'Asia/Jakarta'],
    ['2026-10-28T20:00:00Z', 'Asia/Jakarta'],
    ['2026-10-28T02:00:00Z', 'America/Los_Angeles'],
  ];
  // Independent uncached reference; run twice in different orders to exercise reuse.
  for (const [instant, zone] of [...cases, ...cases.toReversed()]) {
    const value = new Date(instant);
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(value).map(p=>[p.type,p.value]));
    const calendar = `${parts.year}-${parts.month}-${parts.day}`;
    const operational = Number(parts.hour) < 3 ? new Date(Date.parse(calendar+'T00:00:00Z')-86400000).toISOString().slice(0,10) : calendar;
    assert.equal(date.getFarmDateKey(value, zone), calendar);
    assert.equal(date.getFarmOperationalDateKey(value, zone), operational);
  }
  assert.equal(date.resolveFarmTimeZone('bad/timezone', 'Asia/Jakarta'), 'Asia/Jakarta');
  assert.equal(date.resolveFarmTimeZone(' Asia/Jakarta '), 'Asia/Jakarta');
  assert.equal(date.resolveFarmTimeZone('bad/timezone', 'also/bad'), 'UTC');
});

test('invalid date keys stay invalid and timestamps still use their farm timezone', () => {
  assert.equal(date.normalizeFarmDateKey('2026-02-30','Asia/Jakarta'), null);
  assert.equal(date.normalizeFarmDateKey('2026-10-28','Asia/Jakarta'), '2026-10-28');
  assert.equal(date.normalizeFarmDateKey({seconds:Date.parse('2026-10-28T20:00:00Z')/1000}, 'Asia/Jakarta'), '2026-10-29');
  for (let i=0;i<100;i++) assert.equal(date.isValidTimeZone(`invalid/${i}`), false);
  assert.equal(date.getFarmDateKey(new Date('2026-10-28T20:00:00Z'), 'Asia/Jakarta'), '2026-10-29');
});

test('hot date paths do not reconstruct formatters for every record', () => {
  const original = Intl.DateTimeFormat;
  let constructions = 0;
  Intl.DateTimeFormat = new Proxy(original, {construct(target,args) {constructions++; return Reflect.construct(target,args);}});
  try {
    const value = new Date('2026-10-28T20:00:00Z');
    for (let i=0;i<200;i++) date.getFarmOperationalDateKey(value, 'Asia/Makassar');
    assert.ok(constructions <= 3, `${constructions} Intl formatters constructed for one timezone`);
  } finally { Intl.DateTimeFormat = original; }
});

test('normalizeFarmDateKey matches calendar and Date fallback parity across leap years, month lengths, invalid inputs, and timezones', () => {
  const referenceNormalize = (value, timeZone) => {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        const parsed = new Date(`${trimmed}T00:00:00Z`);
        return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === trimmed ? trimmed : null;
      }
    }
    try {
      let parsed;
      if (value instanceof Date) parsed = value;
      else if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') parsed = value.toDate();
      else if (typeof value === 'object' && 'seconds' in value && typeof value.seconds === 'number') parsed = new Date(value.seconds * 1000);
      else if (typeof value === 'string' || typeof value === 'number') parsed = new Date(value);
      else return null;
      if (!(parsed instanceof Date) || !Number.isFinite(parsed.getTime())) return null;
      const tz = date.resolveFarmTimeZone(timeZone);
      const parts = Object.fromEntries(
        new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' })
          .formatToParts(parsed)
          .map((p) => [p.type, p.value]),
      );
      return `${parts.year}-${parts.month}-${parts.day}`;
    } catch {
      return null;
    }
  };

  const leapAndEdgeStrings = [
    // Leap-year rules: divisible by 4, not 100 unless 400
    '0000-02-28', '0000-02-29', '0000-02-30',
    '1900-02-28', '1900-02-29', '1900-02-30',
    '2000-02-28', '2000-02-29', '2000-02-30',
    '2024-02-28', '2024-02-29', '2024-02-30',
    '2026-02-28', '2026-02-29', '2026-02-30',
    '2100-02-28', '2100-02-29',
    '2400-02-28', '2400-02-29',
    // Boundary years & month lengths
    '0001-01-01', '0099-12-31', '0100-01-01', '0999-12-31', '1000-01-01', '9999-12-31',
    '2026-00-10', '2026-13-01', '2026-01-00', '2026-01-31', '2026-01-32',
    '2026-03-31', '2026-03-32', '2026-04-30', '2026-04-31',
    '2026-05-31', '2026-06-30', '2026-06-31', '2026-07-31',
    '2026-08-31', '2026-09-30', '2026-09-31', '2026-10-31',
    '2026-11-30', '2026-11-31', '2026-12-31', '2026-12-32',
    // Whitespace, malformed, ISO timestamps
    ' 2026-08-15 ', '\t2024-02-29\n', ' 2026-02-30 ', '', '   ',
    'not-a-date', 'abcd-ef-gh', '2026-2-5', '2026/02/05',
    '2026-10-28T20:00:00Z', '2026-10-03T15:59:59Z', '2026-10-03T16:00:00Z',
    '2026-04-04T15:59:59Z', '2026-04-04T16:00:00Z',
  ];

  const nonStringValues = [
    null, undefined, {}, [], Number.NaN,
    new Date('2026-10-28T20:00:00Z'),
    new Date('invalid'),
    { toDate: () => new Date('2026-10-28T20:00:00Z') },
    { toDate: () => { throw new Error('boom'); } },
    { seconds: Date.parse('2026-10-28T20:00:00Z') / 1000 },
    Date.parse('2026-10-28T20:00:00Z'),
  ];

  const zones = ['UTC', 'Asia/Jakarta', 'Australia/Melbourne', 'America/Los_Angeles', 'Pacific/Honolulu', 'Pacific/Kiritimati'];
  for (const tz of zones) {
    for (const input of [...leapAndEdgeStrings, ...nonStringValues]) {
      assert.equal(
        date.normalizeFarmDateKey(input, tz),
        referenceNormalize(input, tz),
        `normalizeFarmDateKey mismatch for ${JSON.stringify(input)} in ${tz}`,
      );
    }
  }
});

test('getFarmDateKey, differenceInFarmCalendarDays, and shiftDateKey keep exact parity across edge years and avoid formatToParts on modern dates', () => {
  const edgeYears = [1, 50, 99, 100, 999, 1000, 1900, 1969, 1970, 2000, 2024, 2026, 9999];
  const zones = ['UTC', 'Asia/Jakarta', 'Australia/Melbourne', 'America/Los_Angeles', 'Pacific/Honolulu'];

  for (const tz of zones) {
    const refFmt = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
    for (const y of edgeYears) {
      const instant = new Date(Date.UTC(2000, 1, 28, 22, 30, 0));
      instant.setUTCFullYear(y);
      const parts = Object.fromEntries(refFmt.formatToParts(instant).map((p) => [p.type, p.value]));
      assert.equal(date.getFarmDateKey(instant, tz), `${parts.year}-${parts.month}-${parts.day}`, `getFarmDateKey mismatch for year ${y} in ${tz}`);
    }
  }

  // Verify differenceInFarmCalendarDays & shiftDateKey parity across leap boundaries and edge dates
  const pairs = [
    ['2024-03-01', '2024-02-28', 2],
    ['2026-03-01', '2026-02-28', 1],
    ['2000-03-01', '2000-02-28', 2],
    ['1900-03-01', '1900-02-28', 1],
    ['2026-01-01', '2025-12-31', 1],
    ['2026-04-10', '2026-01-01', 99],
    ['2026-01-01', '2026-04-10', -99],
    ['invalid', '2026-01-01', 0],
  ];
  for (const [later, earlier, expected] of pairs) {
    assert.equal(date.differenceInFarmCalendarDays(later, earlier), expected);
    if (later !== 'invalid') {
      assert.equal(date.shiftDateKey(earlier, expected), later);
      assert.equal(date.shiftDateKey(later, -expected), earlier);
    }
  }

  // Modern dates should take the fast .format() path without invoking formatToParts
  const originalFormatToParts = Intl.DateTimeFormat.prototype.formatToParts;
  let formatToPartsCalls = 0;
  Intl.DateTimeFormat.prototype.formatToParts = function (...args) {
    formatToPartsCalls += 1;
    return originalFormatToParts.apply(this, args);
  };
  try {
    const sample = new Date('2026-10-28T20:00:00Z');
    for (let i = 0; i < 100; i += 1) {
      assert.equal(date.getFarmDateKey(sample, 'Asia/Jakarta'), '2026-10-29');
      assert.equal(date.getFarmOperationalDateKey(sample, 'Asia/Jakarta'), '2026-10-29');
      assert.equal(date.normalizeFarmDateKey('2026-10-28', 'Asia/Jakarta'), '2026-10-28');
    }
    assert.equal(formatToPartsCalls, 0, `expected 0 formatToParts calls on modern dates, got ${formatToPartsCalls}`);
  } finally {
    Intl.DateTimeFormat.prototype.formatToParts = originalFormatToParts;
  }

  // Mirror parity check with functions/shared/orsonDomain/farmDate.js
  const mirror = require('../functions/shared/orsonDomain/farmDate.js');
  assert.equal(mirror.normalizeFarmDateKey('2024-02-29', 'Asia/Jakarta'), '2024-02-29');
  assert.equal(mirror.normalizeFarmDateKey('1900-02-29', 'Asia/Jakarta'), null);
  assert.equal(mirror.getFarmOperationalDateKey(new Date('2026-10-28T19:59:59Z'), 'Asia/Jakarta'), '2026-10-28');
  assert.equal(mirror.getFarmOperationalDateKey(new Date('2026-10-28T20:00:00Z'), 'Asia/Jakarta'), '2026-10-29');
});
