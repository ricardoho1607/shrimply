const assert = require('node:assert/strict');
const test = require('node:test');
const { loadModule } = require('../scripts/test-module.cjs');
const pipeline = require('./pipeline.ts');
const { isInitialOrsonMetricDefinition } = require('./promptBuilder.ts');
const { OrsonSessionChangedError } = require('./session.ts');

const FARM = 'test-farm';
const owner = { uid: 'test-owner', companyId: FARM };
const fixtureTime = Date.UTC(2026, 9, 28, 5);
class Clock extends Date {
  constructor(...args) { super(...(args.length ? args : [fixtureTime])); }
}
const makePonds = () => Array.from({ length: 2 }, (_, index) => ({
  id: 'pond-' + (index + 1),
  pondName: 'Pond ' + (index + 1),
  cycleStatus: 'active',
  pondArea: 2500,
  initialPopulation: 100000,
  initialWeight: 0.01,
  docStart: '2026-10-01',
  samplings: [
    { id: 's1', date: '2026-10-10', mbw: 7.1, doMorning: 5.5 },
    { id: 's2', date: '2026-10-15', mbw: 8.2, doMorning: 4.5 },
    { id: 's3', date: '2026-10-27', mbw: 9.1, doMorning: 5.8 },
  ],
}));

function harness(kind) {
  const request = [];
  const analyses = [];
  const calibrationReads = [];
  const auth = { currentUser: owner };
  const react = { useState: value => [value, () => {}], useEffect() {}, useRef: value => ({ current: value }) };
  const asyncStorage = { getItem: async () => null, setItem: async () => {} };
  const app = {};
  const firebase = { app, db: {}, __esModule: true, default: app };
  const prefix = kind === 'web' ? '../../../orson' : '../../orson';
  const overrides = {
    react,
    'firebase/auth': { getAuth: () => auth },
    'firebase/firestore': {
      doc: (_db, ...parts) => parts,
      getDoc: async ref => { calibrationReads.push(ref); return { exists: () => false }; },
    },
    'firebase/functions': {
      getFunctions: () => ({}),
      httpsCallable: (_apps, name) => Object.assign(() => { throw new Error('Unexpected transport: ' + name); }, { stream() {} }),
    },
    [kind === 'web' ? '@/contexts/AuthContext' : '../../context/AuthContext']: {
      useAuth: () => ({ user: owner, company: { id: FARM } }),
    },
    [kind === 'web' ? '@/lib/firebase' : '@/config/firebase']: firebase,
    [prefix + '/pipeline']: {
      buildOrsonAnalysis: (ponds, ...args) => {
        const result = pipeline.buildOrsonAnalysis(ponds, ...args);
        analyses.push({ count: ponds.length, result });
        return result;
      },
    },
    [prefix + '/calibrationCache']: { loadCachedOrsonCalibration: (_company, read) => read() },
    [prefix + '/callableStream']: {
      consumeOrsonCallableStream: async ({ request: payload, onPartialResponse }) => {
        request.push(JSON.parse(JSON.stringify(payload)));
        onPartialResponse('Safe test reply.');
        return { text: 'Safe test reply.', finishReason: 'STOP', safeToCache: false };
      },
    },
    ...(kind === 'web' ? {
      '@/lib/orsonAiUsage': { isOrsonDailyLimitError: () => false },
      '@/lib/asyncUtils': { withTimeout: operation => operation },
    } : { '@react-native-async-storage/async-storage': { __esModule: true, default: asyncStorage } }),
  };
  const file = kind === 'web' ? 'web/src/hooks/useGemini.ts' : 'app/hooks/useGemini.ts';
  const { useGemini } = loadModule(file, overrides, {
    Date: Clock,
    window: {},
    localStorage: { getItem: () => null, setItem() {} },
    console: { info() {}, warn() {}, error() {} },
  });
  const hook = useGemini();
  return { auth, request, analyses, calibrationReads, send: (question, ponds, options) =>
    hook.sendMessage(question, ponds, { companyId: FARM, timeZone: 'Asia/Jakarta', onOperation() {}, ...options }) };
}

test('the fast-path grammar excludes names, ambiguous history, dates, farm data, dosing, and unsupported languages', () => {
  for (const query of ['What is FCR?', 'What is FCR in shrimp farming?', 'Apa itu FCR?', 'Jelaskan ADG dalam budidaya udang vaname?']) {
    assert.equal(isInitialOrsonMetricDefinition(query), true, query);
  }
  for (const query of ['What is FCR for Pond 1?', 'What is FCR yesterday?', 'What about FCR?', 'What is FCR? Use my records.',
    'What is my FCR?', 'FCR?', 'What is FCR in Pond 1?', 'Why did FCR change?', 'How much lime should I add?',
    'Apa itu pH?', 'Apa itu amonia?', 'อะไรคือ FCR', 'FCR là gì?', '什么是 FCR？', 'What is FCR?\nLook at this pond']) {
    assert.equal(isInitialOrsonMetricDefinition(query), false, query);
  }
  for (const pond of [{ id: 'FCR' }, { pondName: 'FCR' }, { name: 'FCR' }]) {
    assert.equal(isInitialOrsonMetricDefinition('What is FCR?', [pond]), false);
  }
});

for (const kind of ['web', 'mobile']) {
  test(kind + ': pure initial definitions skip calibration and pond analytics without changing model input, cache key, or answer', async () => {
    for (const question of ['What is FCR in shrimp farming?', 'Apa itu FCR?', 'What is ADG?']) {
      const normal = harness(kind);
      const fast = harness(kind);
      const ponds = makePonds();
      const ordinaryAnswer = await normal.send(question, ponds, { initialGeneralTurn: false });
      const fastAnswer = await fast.send(question, ponds, { initialGeneralTurn: true });
      assert.equal(fastAnswer, ordinaryAnswer);
      assert.equal(normal.calibrationReads.length, 1);
      assert.equal(fast.calibrationReads.length, 0);
      assert.equal(normal.analyses[0].count, 2);
      assert.equal(fast.analyses[0].count, 0);
      assert.equal(normal.analyses[0].result.promptPackage.cacheKey, fast.analyses[0].result.promptPackage.cacheKey);
      assert.deepEqual(fast.request, normal.request);
      assert.equal(fast.request[0].mode, 'standard');
      assert.equal(fast.request[0].questionRoute, 'aquaculture_knowledge');
      assert.equal(fast.request[0].companyId, FARM);
      assert.equal(fast.request[0].agentVersion, 1);
      assert.equal(fast.request[0].aiFunction, 'chat');
      assert.equal(Object.hasOwn(fast.request[0], 'systemInstruction'), false);
    }
  });

  test(kind + ': history, scope, or a known pond match keep the full request path despite the eligibility flag', async () => {
    for (const [question, ponds, options] of [
      ['What is FCR?', makePonds(), { conversationHistory: [{ role: 'user', text: 'How is Pond 1?' }] }],
      ['What is FCR?', makePonds(), { scopeInstruction: 'Use Pond 1 in selected Cycle 1.' }],
      ['What is FCR?', makePonds(), { aiFunction: 'projection' }],
      ['What is FCR?', [{ ...makePonds()[0], pondName: 'FCR' }], {}],
      ['How is Pond 1 today?', makePonds(), {}],
    ]) {
      const h = harness(kind);
      await h.send(question, ponds, { initialGeneralTurn: true, ...options });
      assert.equal(h.calibrationReads.length, 1, question);
      assert.equal(h.analyses[0].count, ponds.length, question);
    }
  });

  test(kind + ': Advanced still sends its legacy field, and a stale authentication scope cannot send', async () => {
    const h = harness(kind);
    await h.send('Why is FCR high in Pond 1?', makePonds(), { initialGeneralTurn: true });
    assert.equal(h.request[0].mode, 'pond_diagnostic');
    assert.equal(typeof h.request[0].systemInstruction, 'string');
    const stale = harness(kind);
    stale.auth.currentUser = { uid: 'replacement' };
    await assert.rejects(stale.send('What is FCR?', [], { initialGeneralTurn: true }), OrsonSessionChangedError);
    assert.equal(stale.request.length, 0);
    assert.equal(stale.calibrationReads.length, 0);
  });
}
