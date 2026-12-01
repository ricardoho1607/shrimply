const assert = require('node:assert/strict');
const test = require('node:test');
const { loadModule } = require('../../../scripts/test-module.cjs');

function mountChecker() {
  let cleanup, notifySummary, rejectRefresh;
  const listeners = [];
  const refresh = new Promise((_, reject) => { rejectRefresh = reject; });
  const firestore = {
    doc: () => 'summary',
    collection: (_, ...path) => path.at(-1),
    query: source => source,
    where: () => ({}),
    onSnapshot(source, ...args) {
      if (source === 'summary') notifySummary = args[1];
      listeners.push(source);
      return () => listeners.splice(listeners.indexOf(source), 1);
    },
  };
  const { useNotificationChecker } = loadModule('web/src/hooks/useNotificationChecker.ts', {
    react: { useEffect(effect) { cleanup = effect(); } },
    'firebase/firestore': firestore,
    'firebase/functions': { getFunctions: () => ({}), httpsCallable: () => () => refresh },
    '@/lib/firebase': {},
    '@/lib/notificationService': {},
    '../../../shared/operationalSummary': { isOperationalSummaryFresh: data => data.fresh },
  }, { setInterval, clearInterval });
  useNotificationChecker('farm', 'owner');
  function snapshot(fresh) {
    notifySummary({ exists: () => fresh, data: () => ({ fresh }), metadata: { fromCache: false } });
  }
  snapshot(false);
  return { cleanup, snapshot, listeners, fail: async () => { rejectRefresh(new Error('offline')); await Promise.resolve(); } };
}

test('late refresh failure leaves no listeners after the dashboard closes', async () => {
  const checker = mountChecker();
  checker.cleanup();
  await checker.fail();
  assert.deepEqual(checker.listeners, []);
});

test('a fresh summary wins when an older refresh fails', async t => {
  const checker = mountChecker();
  t.after(checker.cleanup);
  checker.snapshot(true);
  await checker.fail();
  assert.deepEqual(checker.listeners, ['summary']);
});

test('a failed refresh still starts the fallback while the summary is missing', async t => {
  const checker = mountChecker();
  t.after(checker.cleanup);
  await checker.fail();
  assert.deepEqual(checker.listeners, ['summary', 'feeds', 'additives', 'assets']);
  checker.snapshot(true);
  assert.deepEqual(checker.listeners, ['summary']);
});
