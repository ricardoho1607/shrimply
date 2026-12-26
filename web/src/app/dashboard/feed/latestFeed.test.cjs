const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');
require('../../../../../scripts/register-typescript.cjs');

// Render the page and grouped grid with simulated hook slots and fixed dashboard data.
// No effects, reconciliation, DOM, or network. Only the search and block controls change state.
const page = fs.readFileSync(path.join(__dirname, 'page.tsx'), 'utf8');
const grid = fs.readFileSync(path.join(__dirname, '../../../components/EnterpriseDashboard.tsx'), 'utf8');
function compile(source) {
  const js = ts.transpileModule(source, {
    fileName: 'feed.tsx',
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const load = new Function('require', 'exports', js);
  return mocks => {
    const exports = {};
    load(name => {
      if (name === 'react/jsx-runtime') return require(name);
      if (name.includes('/shared/') && !name.endsWith('/useSaveOperation')) {
        return require('../../../../../shared/' + path.basename(name) + '.ts');
      }
      if (name.endsWith('.css')) return { default: { stable: 'stable', neutral: 'neutral' } };
      return mocks;
    }, exports);
    return exports;
  };
}
const loadGrid = compile(grid);
const loadPage = compile(page);

function fixture(ponds, enterprise, loader = loadPage) {
  const blocks = [{ id: 'b', name: 'Block' }];
  const company = { businessSize: enterprise ? 'enterprise' : 'regular', timeZone: 'Asia/Jakarta' };
  const user = { uid: 'u', role: 'owner' };
  const empty = [];
  const slots = [];
  let cursor;
  const mocks = {
    useCompanyId: () => ({ company, user }), useAuth: () => ({ company }),
    useCompanyPonds: () => ({ data: ponds }), useCompanyBlocks: () => ({ data: blocks }),
    useCompanyFeeds: () => ({ data: empty }), useCompanyMembers: () => ({ data: empty }),
    useLanguage: () => ({ t: { feed: { feedingResponseNormal: 'Normal' }, enterprise: { pondCount: '{{count}}' } } }),
    useDashboardCopy: () => text => text, useSearchParams: () => new URLSearchParams(),
    useFarmDateKey: () => '2026-04-01', useFarmPermissions: () => () => true, useSaveOperation: () => ({}),
    useEffect() {}, useRef: current => ({ current }),
    useState(initial) {
      const slot = slots[cursor++] ??= { value: initial };
      return [slot.value, next => { slot.value = typeof next === 'function' ? next(slot.value) : next; }];
    },
    useMemo(fn, deps) {
      const i = cursor++;
      if (!slots[i] || deps.some((dep, j) => !Object.is(dep, slots[i].deps[j]))) slots[i] = { value: fn(), deps };
      return slots[i].value;
    },
  };
  Object.assign(mocks, loadGrid(mocks));
  const content = loader(mocks).default().type;
  let input, header;
  function render() {
    cursor = 0;
    const tree = content();
    const [toolbar, body] = tree.props.children;
    input = toolbar.props.children[0].props.children[1];
    if (!enterprise) return tree;
    const grouped = body.type(body.props);
    header = grouped.props.children[0].props.children[0];
    return [toolbar, grouped];
  }
  return {
    render,
    search(value) { input.props.onChange({ target: { value } }); return render(); },
    toggle() { header.props.onClick(); return render(); },
    replace(data) { ponds = data; return render(); },
  };
}

const record = (date, totalDailyFeed) => ({ date, feedData: { totalDailyFeed, feedingResponse: 'normal' } });
const pond = (id, samplings) => ({ id, pondName: 'Pond ' + id, blockId: 'b', samplings });

for (const enterprise of [false, true]) {
  test(`latest feed is lazy, reused on search and refreshed on replacement (enterprise=${enterprise})`, () => {
    let reads = 0;
    const tracked = (id, samples) => ({
      ...pond(id), get samplings() { reads++; return samples; },
    });
    const logs = Object.freeze([record('2026-05-02', '17.2'), record('2026-04-02', '8.1'),
      record('2026-05-02', '99.8'), { date: '2026-05-03' }]);
    const view = fixture([tracked('A', logs), tracked('B', undefined), tracked('C', [{}])], enterprise);
    let tree = view.render();
    if (enterprise) {
      assert.equal(reads, 3, 'collapsed blocks only read the daily summary');
      tree = view.toggle();
    }
    const first = JSON.stringify(tree);
    assert.match(first, /17\.2/);
    assert.doesNotMatch(first, /99\.8|8\.1/);
    assert.equal(reads, 6, 'one daily summary and one latest lookup per visible pond');
    assert.doesNotMatch(JSON.stringify(view.search('pond b')), /17\.2/);
    assert.equal(JSON.stringify(view.search('')), first);
    assert.equal(reads, 6, 'search reuses both feed and missing results');
    const edited = pond('A', [record('invalid', '34.5'), ...logs]);
    assert.match(JSON.stringify(view.replace([edited])), /34\.5/, 'preserve stable sort with invalid dates');
    assert.doesNotMatch(JSON.stringify(view.replace([])), /Pond A/);
    assert.match(JSON.stringify(view.replace([pond('A', [record('2026-05-05', '21.3')])])), /21\.3/);
  });
}

// Optional CPU benchmark. Run with NODE_ENV=production FEED_BENCH_BASE=<old SHA> node <this file>.
if (process.env.FEED_BENCH_BASE) {
  test('compare feed JSX before and after with the same visible ponds', () => {
    const rev = process.env.FEED_BENCH_BASE;
    assert.match(rev, /^[a-f0-9]{7,40}$/i);
    const before = compile(execFileSync('git', ['show', rev + ':web/src/app/dashboard/feed/page.tsx'],
      { cwd: __dirname, encoding: 'utf8' }));
    for (const [count, days, reordered] of [[10, 90], [200, 120], [200, 120, true], [500, 120]]) {
      const ponds = Array.from({ length: count }, (_, i) => {
        const logs = Array.from({ length: days }, (_, d) =>
          record(new Date(Date.UTC(2026, 3, d + 1)).toISOString().slice(0, 10), String(i + d)));
        if (reordered) for (let j = 0; j < days; j += 12) logs.push(...logs.splice(j, 1));
        return pond(String(i), logs);
      });
      for (const enterprise of [false, true]) {
        const views = [before, loadPage].map(loader => fixture(ponds, enterprise, loader));
        views.forEach(view => { view.render(); if (enterprise) view.toggle(); });
        for (const cold of [true, false]) {
          const times = [[], []];
          for (let i = 0; i < 13; i++) {
            const next = cold && ponds.map(p => ({ ...p }));
            const outputs = [];
            for (const k of i % 2 ? [1, 0] : [0, 1]) {
              const start = performance.now();
              outputs[k] = cold ? views[k].replace(next) : views[k].search(i % 2 ? 'po' : 'p');
              if (i >= 4) times[k].push(performance.now() - start);
            }
            const expected = JSON.stringify(outputs[0]);
            assert.ok(expected.includes('"Pond ' + (count - 1) + '"'));
            assert.equal(JSON.stringify(outputs[1]), expected);
          }
          const median = times.map(samples => samples.sort((a, b) => a - b)[4].toFixed(3));
          console.log(count, days, reordered ? 'reordered' : 'sorted', enterprise ? 'expanded' : 'standard',
            cold ? 'fresh snapshot' : 'search', median.join(' -> '), 'ms');
        }
      }
    }
  });
}
