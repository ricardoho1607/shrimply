const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

// Execute the real page's initial render. Child screens are returned as JSX
// elements, so no browser, network, or production farm data is involved.
function render(role, businessSize, canManage = false, farm = {}) {
  const reads = {};
  const pond = { id: 'p1', samplings: [{ date: '2026-10-01', mbw: 10 }], initialPopulation: 100000 };
  const jsx = (type, props) => ({ type, props });
  const data = { ponds: [pond], cycles: [], blocks: [], ...farm };
  const hook = name => (sort, enabled = true) => {
    reads[name] = enabled;
    return { data: enabled ? data[name] : [], loading: false };
  };
  const state = [];
  let stateIndex = 0;
  const useState = initial => {
    const index = stateIndex++;
    return [state[index] ?? initial, value => { state[index] = value; }];
  };
  const enterprise = function EnterpriseScreen() {};
  const modules = {
    react: { useState, useMemo: fn => fn(), memo: fn => fn },
    'react/jsx-runtime': { jsx, jsxs: jsx },
    'lucide-react': {}, 'next/link': function Link() {}, 'firebase/firestore': {},
    '@/lib/appDialogs': {}, '@/lib/firebase': { db: {} },
    '@/hooks/useFarmPermissions': { useFarmPermissions: () => () => canManage },
    '@/contexts/LanguageContext': { useLanguage: () => ({ t: { shrimp: { biomass: 'Biomass', survivalRate: 'Survival', population: 'Population' } } }) },
    '@/hooks/useDashboardCopy': { useDashboardCopy: () => text => text },
    '@/contexts/CurrencyContext': { useCurrency: () => ({ formatCurrency: String }) },
    '@/contexts/AuthContext': { useAuth: () => ({ user: { uid: 'user', role }, company: { businessSize }, loading: false, companyLoading: false }) },
    '@/hooks/useWebPondOverview': { useWebPondOverview: enabled => hook('ponds')(null, enabled) },
    '@/lib/webPondOverview': {},
    '../../../../shared/enterpriseHealthCopy': { localizeAlert: warning => warning },
    '@/hooks/useDashboardData': { useCompanyCycles: hook('cycles'), useCompanyBlocks: hook('blocks') },
    '@/lib/pondLifecycle': require('../../lib/pondLifecycle.ts'),
    './water/WaterQualityModel': {},
    '../../../../shared/webPondOverview': { calculateWebPondMetrics: () => { throw Error('Unused overview calculation executed'); } },
    '../../../../shared/pondCalculations': { isBaselineSampling: sampling => Boolean(sampling.isBaselineEstimate) || sampling.source === 'midcycle_onboarding', calculatePondMetricsWithHarvest: () => { throw Error('Unused overview calculation executed'); } },
    '@/hooks/useFarmDateKey': { useFarmDateKey: () => '2026-10-28' },
    '../../../../shared/farmDate': { FARM_OPERATIONAL_DAY_ROLLOVER_HOUR: 3 },
    'next/dynamic': () => enterprise,
    '@/components/PondSummaryCard': function PondSummaryCard() {},
    './DashboardOnboardingCard': function Onboarding() {}, './DashboardHome.module.css': {},
    '../../../../shared/enterpriseBlocks': { filterEnterpriseRecordsForUser: ponds => ponds, isEnterpriseOwner: (size, userRole) => size === 'enterprise' && userRole === 'owner' },
  };
  const mod = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, 'page.tsx'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  new Function('require', 'exports', 'module', code)(name => {
    if (!Object.hasOwn(modules, name)) throw Error(`Unexpected dashboard dependency ${name}`);
    return modules[name];
  }, mod.exports, mod);
  const renderPage = () => {
    stateIndex = 0;
    return mod.exports.default();
  };
  return { view: renderPage(), renderPage, reads, enterprise, pond };
}

test('buyer dashboard does not request farm streams or calculate hidden farm overview metrics', () => {
  const result = render('buyer', 'small');
  assert.equal(result.view.type.name, 'BuyerDashboard');
  assert.deepEqual(result.reads, { ponds: false, cycles: false, blocks: false });
});

test('enterprise owner and manager views retain ponds but leave overview streams and calculations to their own screen', () => {
  for (const [role, canManage] of [['owner', false], ['staff', true]]) {
    const result = render(role, 'enterprise', canManage);
    assert.equal(result.view.type, result.enterprise);
    assert.deepEqual(result.view.props.ponds, [result.pond]);
    assert.deepEqual(result.reads, { ponds: true, cycles: false, blocks: false });
  }
});

function descendants(node) {
  if (Array.isArray(node)) return node.flatMap(descendants);
  return node?.props ? [node, ...descendants(node.props.children)] : [];
}

test('Home shows active ponds across cycles and keeps farm totals when a cycle is selected', () => {
  const pond = (id, cycleId, cycleStatus = 'active') => ({
    id, cycleId, cycleStatus, samplings: [],
    webOverview: {
      metrics: { biomass: 10, population: 100, sr: 90, ph: 7.5 },
      previous: { currentBiomass: 10, currentPopulation: 100, adjustedSR: 90 },
    },
  });
  const { view, renderPage } = render('owner', 'small', false, {
    cycles: [
      { id: 'first', status: 'active', cycleName: 'First cycle' },
      { id: 'second', status: 'active', cycleName: 'Second cycle' },
      { id: 'closed', status: 'closed', cycleName: 'Closed cycle' },
    ],
    ponds: [
      pond('p1', 'first'), pond('p2', 'second'), pond('legacy'),
      pond('ended', 'first', 'ended'), pond('closed', 'closed'),
    ],
  });
  const cardIds = tree => descendants(tree).filter(node => node.type?.name === 'PondCard').map(node => node.props.pond.id);
  const totals = tree => descendants(tree)
    .filter(node => node.props.className === 'dashboard-summary-value')
    .map(node => node.props.children);
  assert.deepEqual(cardIds(view), ['p1', 'p2', 'legacy']);
  assert.equal(totals(view).at(-1), '3');
  const cycleSelect = descendants(view).find(node => node.type === 'select' && node.props['aria-label'] === 'Cycle');
  assert.deepEqual(descendants(cycleSelect).filter(node => node.type === 'option').map(node => node.props.value), ['', 'first', 'second']);

  cycleSelect.props.onChange({ target: { value: 'second' } });
  const filtered = renderPage();
  assert.deepEqual(cardIds(filtered), ['p2']);
  assert.deepEqual(totals(filtered), totals(view));
});

test('Daily Feed averages only today’s recorded amounts and counts fasting as zero', () => {
  const pond = (id, samplings) => ({
    id, samplings,
    webOverview: {
      metrics: { biomass: 10, population: 100, sr: 90, dailyFeed: 99 },
      previous: { currentBiomass: 10, currentPopulation: 100, adjustedSR: 90 },
    },
  });
  const value = ponds => {
    const { view } = render('owner', 'small', false, { ponds });
    const item = descendants(view).find(node => node.props.className === 'dashboard-health-item' && descendants(node).some(child => child.props.children === 'Daily Feed'));
    return descendants(item).find(node => node.type === 'strong').props.children;
  };
  assert.equal(value([pond('old', [{ date: '2026-10-27', feed: 99 }])]), 'N/A');
  assert.equal(value([
    pond('recorded', [{ date: '2026-10-28', feedData: { totalDailyFeed: '20' } }]),
    pond('fasted', [{ date: '2026-10-28', feedEntryStatus: 'fasted' }]),
    pond('missing', []),
    pond('baseline', [{ date: '2026-10-28', feed: 80, isBaselineEstimate: true }]),
  ]), '10kg');
});

test('Farm Health averages today’s water readings per pond and excludes missing and baseline records', () => {
  const pond = (id, samplings) => ({
    id, samplings,
    webOverview: {
      metrics: { biomass: 10, population: 100, sr: 90, ph: 9, transparency: 99, dissolvedOxygen: 8 },
      previous: { currentBiomass: 10, currentPopulation: 100, adjustedSR: 90 },
    },
  });
  const values = ponds => {
    const { view } = render('owner', 'small', false, { ponds });
    const items = descendants(view).filter(node => node.props.className === 'dashboard-health-item');
    assert.equal(descendants(items[2]).find(node => node.type === 'span').props.children, 'DO');
    return items.map(item =>
      descendants(item).find(node => node.type === 'strong').props.children,
    );
  };
  assert.deepEqual(values([pond('old', [{ date: '2026-10-27', phMorning: '9', doMorning: '7', transparency: '50' }])]), ['N/A', 'N/A', 'N/A', 'N/A']);
  assert.deepEqual(values([
    pond('a', [{ date: '2026-10-28', phMorning: '7', phEvening: '9', doMorning: '0', doEvening: '4', transparencyMorning: '20', transparencyEvening: '40' }]),
    pond('b', [{ date: '2026-10-28', phMorning: '6', doMorning: '6', transparency: '50' }]),
    pond('missing', []),
    pond('baseline', [{ date: '2026-10-28', phMorning: '12', doMorning: '12', transparency: '100', isBaselineEstimate: true }]),
  ]), ['7.0', '40cm', '4.0mg/L', 'N/A']);
});
