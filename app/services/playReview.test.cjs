const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const ts = require('typescript');

const source = fs.readFileSync(require.resolve('./playReview.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText;

function fixture(platform = 'android') {
  const native = { AppState: { currentState: 'active' }, Platform: { OS: platform } };
  let stored = null;
  let requests = 0;
  const storage = {
    getItem: async () => stored,
    setItem: async (_key, value) => { stored = value; },
  };
  const module = { exports: {} };
  const load = new Function('require', 'module', 'exports', compiled);
  load((name) => ({
    'react-native': native,
    '@react-native-async-storage/async-storage': storage,
    'expo-store-review': {
      isAvailableAsync: async () => true,
      requestReview: async () => { requests++; },
    },
  })[name], module, module.exports);
  return {
    recordDay: module.exports.recordFeedDayForPlayReview,
    requests: () => requests,
    stored: () => stored,
    setAppState(state) { native.AppState.currentState = state; },
  };
}

test('only three distinct feed days can request a Play review, and later saves do not repeat it', async () => {
  const app = fixture();
  const ready = () => true;
  await app.recordDay('2026-11-10', ready);
  await app.recordDay('2026-11-10', ready);
  await app.recordDay('2026-11-11', ready);
  assert.equal(app.requests(), 0);
  await Promise.all([app.recordDay('2026-11-12', ready), app.recordDay('2026-11-12', ready)]);
  await app.recordDay('2026-11-13', ready);
  assert.equal(app.requests(), 1);
});

test('a backgrounded app or an interrupted feed screen leaves the prompt for a later save', async () => {
  const app = fixture();
  const ready = () => true;
  await app.recordDay('2026-11-10', ready);
  await app.recordDay('2026-11-11', ready);
  app.setAppState('background');
  await app.recordDay('2026-11-12', ready);
  app.setAppState('active');
  await app.recordDay('2026-11-13', () => false);
  assert.equal(app.requests(), 0);
  await app.recordDay('2026-11-14', ready);
  assert.equal(app.requests(), 1);
});

test('feed logging on iOS leaves Play review tracking untouched', async () => {
  const app = fixture('ios');
  await app.recordDay('2026-11-12', () => true);
  assert.equal(app.stored(), null);
  assert.equal(app.requests(), 0);
});
