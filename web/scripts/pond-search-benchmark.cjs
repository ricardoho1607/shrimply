// NODE_ENV=production node [--jitless] web/scripts/pond-search-benchmark.cjs <base-ref>
// Measures page filtering, calculations and JSX creation, excluding effects, debounce and DOM.
require('../../scripts/register-typescript.cjs');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const calculations = require('../../shared/pondCalculations.ts');
const dates = require('../../shared/farmDate.ts');

const root = path.resolve(__dirname, '../..');
const file = 'web/src/app/dashboard/ponds/page.tsx';
function compile(ref) {
  const source = ref
    ? execFileSync('git', ['show', `${ref}:${file}`], { cwd: root, encoding: 'utf8' })
    : fs.readFileSync(path.join(root, file), 'utf8');
  const { outputText } = ts.transpileModule(source, { fileName: file, compilerOptions: {
    jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
  } });
  return new Function('require', 'exports', outputText + '\nreturn exports.default;');
}

// Keep useMemo dependencies between renders and supply settled search/filter state.
function page(load, state, metrics = calculations) {
  const cells = [], empty = [];
  let cursor;
  const hooks = {
    useMemo(fn, deps) {
      const i = cursor++;
      if (!cells[i] || deps.some((dep, j) => !Object.is(dep, cells[i].deps[j]))) {
        cells[i] = { deps, value: fn() };
      }
      return cells[i].value;
    },
    useState(initial) {
      if (initial === 'active') return [state.filter || 'active'];
      if (initial === 'grid') return [state.view || 'grid'];
      return [initial];
    },
    useEffect() {}, useRef: () => ({}), useCallback: fn => fn,
  };
  const modules = {
    react: hooks, 'react/jsx-runtime': require('react/jsx-runtime'),
    '../../../../../shared/pondCalculations': metrics,
    '../../../../../shared/farmDate': dates,
    '../../../../../shared/enterpriseBlocks': require('../../shared/enterpriseBlocks.ts'),
    '../../../../../shared/useSaveOperation': { useSaveOperation: () => ({}) },
    'next/navigation': { useRouter: () => ({}) },
    '@/hooks/useDashboardCopy': { useDashboardCopy: () => value => value },
    '@/hooks/useFarmPermissions': { useFarmPermissions: () => () => true },
    '@/hooks/useCompanyTechnicians': { useCompanyTechnicians: () => ({}) },
    '@/hooks/useFarmDateKey': { useFarmDateKey: (zone, hour) =>
      (hour && state.day) || dates.getFarmDateKeyAtRollover(new Date(), zone, hour) },
    '@/contexts/AuthContext': { useAuth: () => ({ company: state.company }) },
    '@/contexts/LanguageContext': { useLanguage: () => ({ t: {
      ponds: {}, startPondCycle: { readyForNextCycle: 'Ready' }, common: {},
      farmCycle: { finalHarvestRequiredMessage: '' },
    } }) },
    '@/hooks/useDashboardData': {
      useCompanyPonds: () => ({ data: state.ponds, user: state.user, loading: state.loading }),
      useCompanyBlocks: () => ({ data: state.blocks || empty }),
      useCompanyPhysicalPonds: () => ({ data: state.physical || empty }),
      useCompanyCycles: () => ({ data: state.cycles || empty }),
      useDebouncedValue: state.useDebouncedValue ?? (() => state.term || ''),
    },
  };
  const render = load(name => modules[name] || {}, {});
  return () => { cursor = 0; return render(); };
}

module.exports = { compile, page };

if (require.main === module) {
  assert.equal(process.env.NODE_ENV, 'production');
  assert.ok(process.argv[2], 'Specify the unmodified page ref');
  const versions = [compile(process.argv[2]), compile()];
  const date = days => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  for (const n of [10, 50, 200, 500]) {
    const ponds = Array.from({ length: n }, (_, i) => ({
      id: String(i), pondName: 'Pond ' + (i + 1), pondArea: 2500, density: 40,
      docStart: date(90 + i % 30), initialPopulation: 100000 + i * 1000, initialWeight: 0.01,
      samplings: Array.from({ length: i % 15 ? 90 - i % 18 : 0 }, (_, d) => ({
        date: date(89 - d), mbw: d % 7 ? undefined : 0.2 + d * 0.2, mortality: d % 7 ? 0 : 10,
        feedData: { totalDailyFeed: String(1 + d * 0.3), feedingResponse: 'normal' },
      })),
    }));
    const state = { ponds, company: { timeZone: 'Asia/Jakarta' } };
    const renders = versions.map(load => page(load, state));
    const times = [[], []];
    for (let pass = -1; pass < 7; pass++) {
      for (state.term of ['', 'pond 1']) {
        const out = [];
        for (const j of pass % 2 ? [0, 1] : [1, 0]) {
          const start = performance.now();
          out[j] = renders[j]();
          const ms = performance.now() - start;
          if (pass >= 0 && !state.term) times[j].push(ms);
        }
        assert.ok(JSON.stringify(out[0]) === JSON.stringify(out[1]), 'Page JSX changed');
      }
    }
    state.term = '';
    state.ponds = [
      { ...ponds[0], initialPopulation: 70000, docStart: 'invalid' },
      { ...ponds[1], cycleStatus: 'ended', samplings: [{ date: 'invalid', mbw: 2 }] },
    ];
    state.physical = [{ id: 'spare', pondName: 'Spare' }];
    for (state.view of ['list', 'grid']) {
      for (state.filter of ['active', 'inactive', 'ended']) {
        assert.ok(JSON.stringify(renders[0]()) === JSON.stringify(renders[1]()), 'Updated page JSX changed');
      }
    }
    console.log(n, 'ponds, median clear ms (base, current)', times.map(t => t.sort((a, b) => a - b)[3].toFixed(3)));
  }
}
