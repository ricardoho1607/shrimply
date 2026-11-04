const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

// Execute the real page's initial render. Child screens are returned as JSX
// elements, so no browser, network, or production farm data is involved.
function render(role, businessSize, canManage = false) {
  const reads = {};
  const pond = { id: 'p1', samplings: [{ date: '2026-10-01', mbw: 10 }], initialPopulation: 100000 };
  const jsx = (type, props) => ({ type, props });
  const hook = name => (sort, enabled = true) => { reads[name] = enabled; return { data: enabled && name === 'ponds' ? [pond] : [], loading: false }; };
  const enterprise = function EnterpriseScreen() {};
  const modules = {
    react: { useState: value => [typeof value === 'function' ? value() : value, () => {}], useMemo: fn => fn() },
    'react/jsx-runtime': { jsx, jsxs: jsx },
    'lucide-react': {}, 'next/link': function Link() {}, 'firebase/firestore': {},
    '@/lib/appDialogs': {}, '@/lib/firebase': { db: {} },
    '@/hooks/useFarmPermissions': { useFarmPermissions: () => () => canManage },
    '@/contexts/LanguageContext': { useLanguage: () => ({ t: {} }) },
    '@/hooks/useDashboardCopy': { useDashboardCopy: () => text => text },
    '@/contexts/CurrencyContext': { useCurrency: () => ({ formatCurrency: String }) },
    '@/contexts/AuthContext': { useAuth: () => ({ user: { uid: 'user', role }, company: { businessSize }, loading: false, companyLoading: false }) },
    '@/hooks/useWebPondOverview': { useWebPondOverview: enabled => hook('ponds')(null, enabled) },
    '@/lib/webPondOverview': {},
    '@/hooks/useDashboardData': { useCompanyCycles: hook('cycles'), useCompanyBlocks: hook('blocks') },
    '@/lib/pondLifecycle': { filterActiveCyclePonds: ponds => ponds },
    '../../../../shared/webPondOverview': { calculateWebPondMetrics: () => { throw Error('Unused overview calculation executed'); } },
    '../../../../shared/pondCalculations': { calculatePondMetricsWithHarvest: () => { throw Error('Unused overview calculation executed'); } },
    '@/hooks/useFarmDateKey': { useFarmDateKey: () => '2026-10-28' },
    '../../../../shared/farmDate': { FARM_OPERATIONAL_DAY_ROLLOVER_HOUR: 3 },
    '@/components/EnterpriseCycleDashboard': enterprise,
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
  return { view: mod.exports.default(), reads, enterprise, pond };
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
