const assert = require('node:assert/strict');
const test = require('node:test');
const { compile, page } = require('../../../../scripts/pond-search-benchmark.cjs');
const calculations = require('../../../../../shared/pondCalculations.ts');
const load = compile();

function setup() {
  const state = {
    company: { timeZone: 'UTC', businessSize: 'enterprise' },
    user: { uid: 'tech', role: 'technician' },
    blocks: [{ id: 'A', assignedTechnicianId: 'tech' }],
    ponds: ['North', 'South', 'Closed', 'Restricted'].map((pondName, i) => ({
      id: String(i), pondName, blockId: i === 3 ? 'B' : 'A', cycleStatus: i === 2 ? 'ended' : 'active',
      docStart: i === 1 ? 'invalid' : '2026-01-01', initialPopulation: 50000,
      samplings: i ? [] : [{ date: '2026-01-04', mbw: 7, isBaselineEstimate: true },
        { date: '2026-01-03', mbw: 5 }, { date: '2026-01-05', mortality: 2 }],
    })),
    physical: [{ id: 'idle', blockId: 'A', pondName: 'Spare' }],
  };
  const metrics = [], growth = [];
  const render = page(load, state, {
    ...calculations,
    calculatePondMetricsWithHarvest(pond, ...args) {
      metrics.push(pond.id);
      return calculations.calculatePondMetricsWithHarvest(pond, ...args);
    },
    getLatestGrowthSampling(pond) {
      growth.push(pond.samplings);
      return calculations.getLatestGrowthSampling(pond);
    },
  });
  return { state, metrics, growth, show: changes => {
    Object.assign(state, changes);
    return JSON.stringify(render());
  } };
}

test('partial numbers show linked pond names with a 50 ms search delay', () => {
  const { state } = setup();
  state.ponds = [1, 12, 21, 2].map(n => ({ ...state.ponds[0], id: String(n), pondName: 'Pond ' + n }));
  state.useDebouncedValue = (_, delay) => {
    assert.equal(delay, 50);
    return state.term;
  };
  const render = page(load, state);
  function linksFor(term) {
    state.term = term;
    const links = {};
    JSON.stringify(render(), (key, value) => {
      if (key === 'props' && value.href && typeof value.children === 'string') links[value.children] = value.href;
      return value;
    });
    return links;
  }
  for (state.view of ['grid', 'list']) {
    assert.deepEqual(linksFor('1'), {
      'Pond 1': '/dashboard/ponds/detail?id=1',
      'Pond 12': '/dashboard/ponds/detail?id=12',
      'Pond 21': '/dashboard/ponds/detail?id=21',
    });
    assert.deepEqual(linksFor('12'), { 'Pond 12': '/dashboard/ponds/detail?id=12' });
  }
});

test('only visible ponds incur work, once across list, grid and repeat searches', () => {
  const { state, metrics, growth, show } = setup();
  show({ term: ' north ', view: 'list' });
  assert.deepEqual(metrics, ['0']);
  assert.equal(growth.length, 0);
  const north = show({ view: 'grid' });
  assert.ok(north.includes('Last sampled: ' + new Date('2026-01-03').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })));
  assert.ok(north.includes(new Date('2026-01-01').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: '2-digit' })));
  const all = show({ term: '' });
  assert.match(all, /Invalid Date/);
  assert.match(all, /Last sampled: Never/);
  assert.doesNotMatch(all, /Restricted|Closed/);
  assert.equal(show({ term: ' north ' }), north);
  assert.equal(show({ term: '' }), all);
  assert.deepEqual(metrics, ['0', '1']);
  assert.deepEqual(growth, state.ponds.slice(0, 2).map(p => p.samplings));
  assert.match(show({ filter: 'inactive' }), /Spare/);
  assert.equal(metrics.length, 2);
  assert.match(show({ filter: 'ended' }), /Closed/);
  assert.deepEqual(metrics, ['0', '1', '2']);
  assert.equal(growth.length, 3);
});

test('same-ID replacements, access changes and reconnect discard previous results', () => {
  const { state, metrics, show } = setup();
  const before = show({ term: 'north' });
  const updated = { ...state.ponds[0], initialPopulation: 90000, samplings: [] };
  const after = show({ ponds: [updated] });
  assert.notEqual(before, after);
  assert.match(after, /Last sampled: Never/);
  assert.doesNotMatch(show({ blocks: [] }), /North/);
  assert.equal(show({ blocks: [{ id: 'A', assignedTechnicianId: 'tech' }] }), after);
  show({ loading: true, ponds: [] });
  assert.equal(show({ loading: false, ponds: [updated] }), after);
  assert.deepEqual(metrics, ['0', '0', '0', '0']);
});

test('DOC follows the farm clock even before the date hook refreshes at 3am', t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-01-05T02:59:59Z') });
  const { metrics, show } = setup();
  assert.match(show({ term: 'north', day: '2026-01-04' }), /DOC 3"/);
  t.mock.timers.tick(1000);
  assert.match(show({ term: 'nort' }), /DOC 4"/);
  assert.match(show({ day: '2026-01-05' }), /DOC 4"/);
  assert.match(show({ company: { timeZone: 'America/New_York', businessSize: 'enterprise' } }), /DOC 3"/);
  assert.deepEqual(metrics, ['0', '0', '0', '0']);
});
