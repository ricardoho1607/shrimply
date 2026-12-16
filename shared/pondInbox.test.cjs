const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
require('../scripts/register-typescript.cjs');
const { pondInboxScope, pondAlerts, mergePondInbox } = require('./pondInbox.ts');
const { nextPondInbox } = require('../functions/pondInbox');

const user = { uid: 'tech', companyId: 'farm', role: 'technician' };
const company = { id: 'farm', ownerId: 'owner', teamMembers: ['owner', 'tech'], businessSize: 'medium',
  farmType: 'shrimp', timeZone: 'UTC' };
const now = new Date('2026-08-19T07:00:00Z');
const pond = { id: 'P & 1', pondName: 'Utara', initialPopulation: 100000, pondCycleId: 'cycle',
  docStart: '2026-08-01', samplings: [{ date: '2026-08-19', doMorning: 2.9 }] };
const state = nextPondInbox({ company, pond, now, version: 'v1' });
const snapshot = { metadata: { fromCache: false }, docs: [{ id: pond.id, data: () => state }] };
const alerts = pondAlerts(snapshot, user.uid, 'id', now);
const [alert] = alerts;

test('the inbox fails closed before subscribing, including company, role and permission switches', () => {
  assert.ok(pondInboxScope(user, company));
  for (const change of [{ uid: 'outsider' }, { companyId: 'other' }, { role: 'buyer', permissionOverrides: { viewFarm: true } },
    { role: undefined }, { founderAccessSuspended: true }, { permissionOverrides: { viewFarm: false } }]) {
    assert.equal(pondInboxScope({ ...user, ...change }, company), null);
  }
  assert.equal(pondInboxScope(user, { ...company, businessSize: 'enterprise' }), null);
  assert.equal(pondInboxScope(user, { ...company, farmType: 'buyer' }), null);
  assert.deepEqual(pondAlerts({ ...snapshot, metadata: { fromCache: true } }, user.uid, 'en', now), []);
  assert.deepEqual(pondAlerts(snapshot, user.uid, 'en', new Date('2026-08-20T07:00Z')), []);
});

test('translated severity, affected pond, actual reading, next check and account-specific dismissal', () => {
  assert.equal(alert.title, 'Kritis · Utara');
  assert.match(alert.message, /Oksigen rendah.*2.9 mg\/L.*aerasi/);
  assert.equal(alert.priority, 'high');
  for (const language of ['en', 'id', 'th', 'vi', 'zh']) {
    const [translated] = pondAlerts(snapshot, user.uid, language, now);
    assert.match(translated.title, /Utara/);
    assert.match(translated.message, /2.9 mg\/L/);
  }
  const dismissed = { ...state, receipts: { tech: { [alert.itemId]: 'dismissed' } } };
  const seen = { ...snapshot, docs: [{ id: pond.id, data: () => dismissed }] };
  assert.equal(pondAlerts(seen, 'owner', 'id', now)[0].read, false);
  assert.equal(pondAlerts(seen, 'tech', 'id', now)[0].dismissed, true);
});

test('a downgrade displays a warning, never a past critical level', () => {
  const mild = nextPondInbox({ company, pond: { ...pond, samplings: [{ date: '2026-08-19', doMorning: 4.3 }] },
    previous: state, now, version: 'v2' });
  const [warning] = pondAlerts({ ...snapshot, docs: [{ id: pond.id, data: () => mild }] }, 'tech', 'id', now);
  assert.equal(warning.id, alert.id);
  assert.equal(warning.title, 'Peringatan · Utara');
  assert.equal(warning.priority, 'medium');
  assert.match(warning.message, /4.3 mg/);
});

test('only the exact overlapping active consultant record is collapsed; history and other notifications survive', () => {
  const active = { id: 'duplicate', type: 'orson_risk', message: 'Original', timestamp: 20,
    data: { riskId: 'low_do', pondId: pond.id, cycleId: 'cycle', sourceDate: '2026-08-19', status: 'active' } };
  const other = { ...active, id: 'other', data: { ...active.data, pondId: 'B' } };
  const older = { ...active, id: 'older', data: { ...active.data, status: 'historical', sourceDate: '2026-08-17' } };
  const ordinary = { id: 'legacy', type: 'system', timestamp: now.getTime() + 1, message: 'System' };
  const records = [active, ordinary, older, other];
  assert.deepEqual(mergePondInbox(records, alerts), [ordinary, alert, older, other]);
  assert.deepEqual(mergePondInbox(records, [{ ...alert, dismissed: true }]), [ordinary, older, other]);
  assert.deepEqual(mergePondInbox(records, []), records);
  assert.deepEqual(mergePondInbox([active], [{ ...alert, cycleId: 'other' }]).map(item => item.id), [alert.id, active.id]);
});

// Execute the actual JSX handlers with a demo inbox, substituting only framework
// primitives, routing and persistence. No native simulator or live farm required.
function render(filename) {
  const calls = [], writes = [];
  const t = { notifications: {}, actions: {}, harvest: {}, enterprise: { openPondDetails: 'Open pond' } };
  const fragment = (type, props) => ({ type, props });
  const mocks = {
    react: {
      useState: value => [value, () => {}], useCallback: fn => fn, useEffect() {}, useMemo: fn => fn(),
      useRef: current => ({ current }), useTransition: () => [false, fn => fn()],
    },
    'react/jsx-runtime': { jsx: fragment, jsxs: fragment, Fragment: 'fragment' },
    'react-native': { StyleSheet: { create: values => values }, FlatList: 'FlatList' },
    'next/link': { __esModule: true, default: 'Link' },
    '@/hooks/useDashboardData': { useCompanyNotifications: () => ({ data: [], companyId: 'farm', loading: false }) },
    '@/hooks/useDashboardCopy': { useDashboardCopy: () => value => value },
    '../constants/Colors': { farmSurfaceColors: {} },
    './components/FarmEdgeGradient': { farmEdgeStyles: {} },
    './components/FarmPageHeader': { farmPageStyles: {} },
  };
  const deps = name => {
    if (name.endsWith('shared/pondInbox')) return require('./pondInbox.ts');
    if (name.endsWith('shared/orsonNotification')) return require('./orsonNotification.ts');
    if (name.endsWith('usePondAlerts')) return { usePondAlerts: () => ({
      alerts, byId: new Map([[alert.id, alert]]), save: async (...args) => writes.push(args),
    }) };
    if (name.endsWith('AuthContext')) return { useAuth: () => ({ user: null, company: null }) };
    if (name.endsWith('LanguageContext')) return { useLanguage: () => ({ t }) };
    if (name === 'next/navigation' || name === 'expo-router') return { useRouter: () => ({ push: route => calls.push(route) }) };
    return mocks[name] || { default: {} };
  };
  const source = fs.readFileSync(path.resolve(__dirname, '..', filename), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX,
  } });
  const mod = {};
  new Function('require', 'exports', outputText)(deps, mod);
  const tree = [];
  function walk(node) {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node?.props) return;
    tree.push(node);
    walk(node.props.children);
  }
  walk(mod.default());
  return { tree, calls, writes };
}

test('mobile: tapping an alert marks just that issue read and opens its pond', () => {
  const { tree, calls, writes } = render('app/notifications.tsx');
  const list = tree.find(element => element.type === 'FlatList').props;
  assert.equal(list.data.length, 1);
  const item = list.renderItem({ item: list.data[0] });
  assert.match(item.props.accessibilityLabel, /Kritis.*Utara.*2.9/);
  item.props.onPress();
  assert.deepEqual(writes, [['read', alert.id]]);
  assert.deepEqual(calls, [{ pathname: '/ponddetails', params: { pondId: 'P & 1' } }]);
});

test('web: card and keyboard link target the encoded pond id, delete is private', () => {
  const { tree, calls, writes } = render('web/src/app/dashboard/notifications/page.tsx');
  const card = tree.find(element => element.props['data-unread']);
  const link = tree.find(element => element.type === 'Link');
  card.props.onClick();
  assert.equal(link.props.href, '/dashboard/ponds/detail?id=P%20%26%201');
  assert.deepEqual(calls, [link.props.href]);
  tree.find(element => element.props['aria-label'] === 'Delete').props.onClick({ stopPropagation() {} });
  assert.deepEqual(writes, [['read', alert.id], ['dismissed', alert.id]]);
});

test('the live hook updates the unread badge, saves for one user and clears immediately on loss of permission', async () => {
  const slots = [], saved = [];
  let index, deliver, fail;
  const hooks = {
    useMemo(fn, deps) {
      const i = index++;
      if (!slots[i] || deps.some((v, j) => v !== slots[i].deps[j])) slots[i] = { deps, value: fn() };
      return slots[i].value;
    },
    useState(initial) {
      const i = index++;
      slots[i] ??= { value: initial };
      return [slots[i].value, value => { slots[i].value = value; }];
    },
    useEffect(fn, deps) {
      const i = index++;
      if (slots[i] && deps.every((value, j) => value === slots[i].deps[j])) return;
      slots[i]?.cleanup?.();
      slots[i] = { deps, cleanup: fn() };
    },
  };
  const { outputText } = ts.transpileModule(fs.readFileSync(path.join(__dirname, 'usePondInbox.ts'), 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  const mod = {};
  class Clock extends Date { constructor() { super(now); } }
  new Function('require', 'exports', 'Date', 'setInterval', 'clearInterval', outputText)(
    name => name === 'react' ? hooks : require('./pondInbox.ts'), mod, Clock, () => 1, () => {});
  const store = {
    listen: (_, next, error) => { deliver = next; fail = error; return () => {}; },
    save: async (...args) => saved.push(args),
  };
  const read = (viewer = user) => { index = 0; return mod.usePondInbox(store, viewer, company, 'id'); };
  assert.equal(read().unreadCount, 0);
  deliver(snapshot);
  assert.equal(read().unreadCount, 1);
  await read().save('read');
  assert.deepEqual(saved, [['farm', user.uid, pond.id, alert.itemId, 'read']]);
  deliver({ ...snapshot, docs: [{ id: pond.id, data: () => ({ ...state, receipts: { tech: { [alert.itemId]: 'read' } } }) }] });
  assert.equal(read().unreadCount, 0);
  assert.equal(read().byId.size, 1);
  const late = deliver;
  const denied = { ...user, permissionOverrides: { viewFarm: false } };
  assert.equal(read(denied).byId.size, 0);
  late(snapshot);
  assert.equal(read().byId.size, 0);
  deliver(snapshot);
  fail();
  assert.equal(read().byId.size, 0);
});
