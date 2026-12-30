const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const { createRequire } = require('node:module');
const path = require('node:path');

// Render the real component with disposable identities and controllable snapshots/requests.
const setup = (kind = 'web', farm = {}, upload) => {
  let authState;
  let current;
  let instance;
  let view;
  let hookLoading = false;
  const requests = [];
  const snapshots = [];
  const announcements = [];
  let now = 0;
  const timers = new Map();
  const storage = new Map();
  const memoizedComponents = new Set();
  const auth = { currentUser: null };
  class OrsonSessionChangedError extends Error {}
  class OrsonIncompleteResponseError extends Error {
    constructor(partialText, finishReason) { super('Orson response was incomplete.'); this.partialText = partialText; this.finishReason = finishReason; }
  }
  const react = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
    memo: component => {
      memoizedComponents.add(component);
      return component;
    },
    useState: initial => {
      const owner = current, index = owner.cursor++;
      if (!(index in owner.hooks)) owner.hooks[index] = typeof initial === 'function' ? initial() : initial;
      return [owner.hooks[index], next => { owner.hooks[index] = typeof next === 'function' ? next(owner.hooks[index]) : next; }];
    },
    useCallback: (callback, deps) => {
      const owner = current, index = owner.cursor++, previous = owner.hooks[index];
      if (!previous || deps.some((value, i) => !Object.is(value, previous.deps[i]))) {
        owner.hooks[index] = { deps, callback };
      }
      return owner.hooks[index].callback;
    },
    useMemo: factory => factory(),
    useRef: initial => { const owner = current, index = owner.cursor++; return owner.hooks[index] ||= { current: initial }; },
    useEffect: (effect, deps) => {
      const owner = current, index = owner.cursor++, previous = owner.hooks[index];
      if (!previous || deps.some((value, i) => !Object.is(value, previous.deps[i]))) {
        owner.pending.push(() => { previous?.cleanup?.(); owner.hooks[index] = { deps, cleanup: effect() }; });
      }
    },
  };
  const filename = path.resolve(__dirname, kind === 'mobile' ? '../app/AIChat.tsx' : '../web/src/app/dashboard/ai/page.tsx');
  const localRequire = createRequire(filename);
  const source = process.env.SHRIMPLY_QA_BASELINE
    ? require('node:child_process').execFileSync('git', ['show', 'HEAD:web/src/app/dashboard/ai/page.tsx'], { encoding: 'utf8' })
    : fs.readFileSync(filename, 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX,
    esModuleInterop: true,
    target: ts.ScriptTarget.ES2020,
  } }).outputText;
  // Exercise the real mobile composer and busy flag in attachment tests.
  let Input;
  const loadMobile = file => {
    const resolve = createRequire(file);
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    const exports = {};
    const imports = name => {
      if (name === '../../config/firebase') return { auth, storage: {} };
      if (name.startsWith('.')) return resolve(name);
      return upload.modules[name] ?? mockedRequire(name);
    };
    new Function('require', 'exports', 'fetch', code)(imports, exports, upload.fetch);
    return exports;
  };
  const mockedRequire = name => {
    if (upload && name === './components/OrsonAgentInput') {
      Input = loadMobile(localRequire.resolve(name + '.tsx')).default;
      return { __esModule: true, default: Input };
    }
    if (upload && name.endsWith('/orson/useAgentOperations')) return loadMobile(localRequire.resolve(name));
    if (name === 'react') return react;
    if (name.endsWith('/orson/useOrsonWait')) {
      const code = ts.transpileModule(fs.readFileSync(localRequire.resolve(name), 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
      }).outputText;
      const exports = {};
      new Function('require', 'exports', 'setTimeout', 'clearTimeout', code)(mockedRequire, exports, window.setTimeout, window.clearTimeout);
      return exports;
    }
    if (name === 'react/jsx-runtime') {
      const jsx = (type, { children, ...props }, key) => react.createElement(type, { ...props, key }, ...[children].flat());
      return { jsx, jsxs: jsx, Fragment: 'Fragment' };
    }
    if (name.endsWith('/alerts/appAlert')) return { AppAlert: { alert: (_, __, actions) => actions?.find(action => action.text === 'Clear')?.onPress() } };
    if (name === 'react-native') return new Proxy({
      StyleSheet: { create: value => value }, Platform: { OS: 'ios' },
      AccessibilityInfo: { announceForAccessibilityWithOptions: (label, options) => announcements.push({label,options}) },
      Keyboard: { dismiss() {} },
      BackHandler: { addEventListener: () => ({ remove() {} }) },
      Alert: { alert: (_, __, actions) => actions.find(action => action.text === 'Clear')?.onPress() },
    }, { get: (object, key) => object[key] || String(key) });
    if (name === '@expo/vector-icons/Ionicons') return { __esModule: true, default: 'Icon' };
    if (name === 'expo-router') return { useRouter: () => ({ back() {} }), useLocalSearchParams: () => ({}) };
    if (name === 'react-native-safe-area-context') return { SafeAreaView: 'SafeAreaView', useSafeAreaInsets: () => ({ bottom: 0 }) };
    if (name === '@react-native-async-storage/async-storage') return { __esModule: true, default: {
      getItem: async key => storage.get(key) ?? null,
      setItem: async (key, value) => storage.set(key, value),
      removeItem: async key => storage.delete(key),
    } };
    if (name === '@react-native-community/netinfo') return { __esModule: true, default: {} };
    if (name === './store/pondStore') return { isPondCycleActive: () => true, isFarmCycleOpen: cycle => cycle.status === 'active', usePondStore: select => select({
      currentCompanyId: authState.company?.id, farmCacheUserId: authState.user?.uid,
      ponds: [{ id: 'pond-1', pondName: 'A1' }], cycles: [], ...farm,
    }) };
    if (name === '../shared/permissions') return { hasFarmPermission: () => true };
    if (name === '../config/firebase') return { __esModule: true, default: {}, auth };
    if (name === '../context/AuthContext') return { useAuth: () => authState };
    if (name === '../context/LanguageContext') return { useLanguage: () => ({ currentLanguage: 'en' }) };
    if (name === './components/FarmPageHeader') return { FarmHeaderButton: 'HeaderButton' };
    if (['./components/FarmEdgeGradient', './components/FarmModal', './components/FarmModalBackdrop'].includes(name)) return {
      __esModule: true, default: 'FarmComponent', FARM_HEADER_OVERLAP: 36, farmEdgeStyles: {},
    };
    if (name === './components/OrsonAgentCards' || name === './components/OrsonAgentInput' || name === './components/OrsonInlineCharts' || name === './components/OrsonMorningRoundsModal' || name === './components/OrsonMorningWaterCard') return { __esModule: true, default: 'AgentTools' };
    if (name === 'expo-crypto') return { randomUUID: () => 'test-uuid' };
    if (name === 'firebase/storage') return { ref: (_, p) => ({ p }), uploadBytes: async () => {}, deleteObject: async () => {} };
    if (name.startsWith('@/components/orson/')) return { __esModule: true, default: name };
    if (name.endsWith('/orson/useAgentOperations')) return { useAgentOperations: () => ({ busy: false, operations: [], activity: null, elapsed: 0, onActivity() {}, receive() {}, clearActivity() {} }) };
    if (name === 'lucide-react') return new Proxy({}, { get: (_, key) => String(key) });
    if (name === '@/contexts/AuthContext') return { useAuth: () => authState };
    if (name === '@/contexts/LanguageContext') return { useLanguage: () => ({ currentLanguage: 'en' }) };
    if (name === '@/hooks/useDashboardCopy') return { useDashboardCopy: () => value => value };
    if (name === '@/hooks/useDashboardData') return { useCompanyCycles: () => ({ data: [], loading: false, error: null }) };
    if (name === 'next/link') return { __esModule: true, default: 'a' };
    if (name === 'next/dynamic') return { __esModule: true, default: (loader) => {
      const match = String(loader).match(/(?:import|require)\(['"]([^'"]+)['"]\)/);
      return match ? match[1] : 'DynamicComponent';
    } };
    if (name === '@/lib/appDialogs') return { confirmAppAction: async () => true, showAppAlert() {} };
    if (name === '@/lib/firebase') return { auth, db: {} };
    if (name === '@/lib/regionalCallable') return { callRegionalCallable: async () => ({ data: {} }) };
    if (name === 'firebase/auth') return { onAuthStateChanged: (_, callback) => { callback(auth.currentUser); return () => {}; } };
    if (name === 'firebase/firestore') return {
      collection: (_, ...parts) => parts, doc: (_, ...parts) => parts,
      onSnapshot: (ref, callback, error) => { snapshots.push({ ref, callback, error }); return () => {}; },
    };
    if (name === '@/hooks/useGemini' || name === './hooks/useGemini') return { useGemini: () => ({
      loading: hookLoading, clearChat() { hookLoading = false; }, stopGeneration() { hookLoading = false; }, error: null,
      sendMessage: (question, ponds, options) => {
        hookLoading = true;
        return new Promise((resolve, reject) => requests.push({ question, ponds, options,
          resolve: (value, meta) => {
            hookLoading = false;
            if (meta && typeof meta.suggestedPrompt === 'string') {
              options?.onSuggestedPrompt?.(meta.suggestedPrompt);
            }
            resolve(value);
          },
          reject: error => { hookLoading = false; reject(error); },
        }));
      },
    }) };
    if (name.endsWith('/orson/session')) return { ...localRequire(name), OrsonSessionChangedError };
    if (name.endsWith('/orson/responseCompletion')) return { OrsonIncompleteResponseError };
    if (name === '@/hooks/useFarmPermissions') return { useFarmPermissions: () => () => !farm.denyOrson };
    return localRequire(name);
  };
  const loaded = { exports: {} };
  const window = {
    setTimeout: (callback, delay = 0) => { timers.set(callback, { due: now + delay, delay }); return callback; },
    clearTimeout: callback => timers.delete(callback),
    confirm: () => true,
  };
  const document = { addEventListener() {}, removeEventListener() {} };
  const sessionStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
  new Function('require', 'module', 'exports', 'window', 'document', 'sessionStorage', 'setInterval', 'clearInterval', 'setTimeout', compiled)(
    mockedRequire, loaded, loaded.exports, window, document, sessionStorage, () => 1, () => {}, window.setTimeout);
  const makeInstance = () => ({ hooks: [], pending: [], cursor: 0 });
  const root = makeInstance();
  const input = makeInstance();
  const cleanup = owner => owner?.hooks.forEach(hook => hook?.cleanup?.());
  const renderWith = (owner, Component, props) => {
    current = owner; owner.cursor = 0;
    const element = Component(props);
    owner.pending.splice(0).forEach(run => run());
    return element;
  };
  const render = () => {
    const child = renderWith(root, loaded.exports.default, {});
    if (child && typeof child.type === 'function') {
      if (!instance || instance.key !== child.props.key) { cleanup(instance); instance = { ...makeInstance(), key: child.props.key }; }
      view = renderWith(instance, child.type, child.props);
    } else { cleanup(instance); instance = null; view = child; }
    return view;
  };
  const children = node => {
    if (Input && node.type === Input) return [renderWith(input, Input, node.props)];
    const rendered = memoizedComponents.has(node.type) ? node.type(node.props) : node.props?.children;
    const result = node.props?.visible && Array.isArray(rendered) && typeof rendered[0] === 'function' ? rendered[0]() : rendered;
    return [result].flat(Infinity).filter(child => child !== undefined);
  };
  const elements = (node = view) => !node || typeof node !== 'object' ? [] : [node, ...children(node).flatMap(elements)];
  const text = (node = view) => typeof node === 'string' ? node : !node || typeof node !== 'object' ? '' : children(node).map(text).join(' ');
  const pondListeners = () => snapshots.filter(entry => entry.ref.at(-1) === 'ponds');
  const receivePonds = () => {
    const id = `${authState.company?.id}-pond`;
    pondListeners().forEach(entry => entry.callback({ docs: [{ id, data: () => ({ pondName: id }) }] }));
    render();
  };
  const failPonds = () => { pondListeners().forEach(entry => entry.error?.(new Error('Pond records unavailable'))); render(); };
  const signIn = (uid, companyId, { pondsPending = false } = {}) => {
    hookLoading = false;
    auth.currentUser = uid ? { uid } : null;
    authState = { user: uid ? { uid, companyId } : null, company: companyId ? { id: companyId } : null, loading: false, companyLoading: false };
    render();
    if (!pondsPending) receivePonds();
  };
  const send = async message => {
    if (kind === 'mobile') await settle();
    if (kind === 'mobile') elements().find(node => node.type === 'TextInput').props.onChangeText(message);
    else elements().find(node => node.type === 'textarea').props.onChange({ target: { value: message } });
    render();
    if (kind === 'mobile') elements().find(node => node.props.accessibilityLabel === 'Send message').props.onPress();
    else elements().find(node => node.type === 'form').props.onSubmit({ preventDefault() {} });
    render();
    await Promise.resolve();
  };
  const settle = async () => { await new Promise(setImmediate); render(); };
  const advance = ms => {
    now += ms;
    for (const [callback, timer] of [...timers]) if (timer.due <= now && timers.delete(callback)) callback();
    render();
  };
  return {
    unmount: () => { cleanup(input); cleanup(instance); cleanup(root); },
    storage, signIn, render, send, requests, text, elements, settle, OrsonIncompleteResponseError, advance, announcements, receivePonds, failPonds,
    waitTimers: () => [...timers.values()].filter(timer => timer.delay === 5000).length,
    reload: () => { cleanup(instance); instance = null; signIn(authState.user.uid, authState.company.id); },
    flush: () => { [...timers.keys()].forEach(callback => callback()); timers.clear(); },
  };
};


test('web: initial basic definitions can send while saved ponds are loading, but ordinary farm questions cannot', async () => {
  const ui = setup('web');
  ui.signIn('u1', 'farm', { pondsPending: true });
  for (const question of [
    'How is Pond A1?', 'What was FCR yesterday?', 'What about FCR?', 'How much lime should I use?',
    'Why did mortality increase?', 'What is FCR for Pond A1?', 'Record feed for Pond A1', 'what is that?',
  ]) {
    await ui.send(question);
    assert.equal(ui.requests.length, 0, question);
    assert.equal(ui.elements().find(node => node.props.className === 'orson-send').props.disabled, true, question);
  }
  await ui.send('What is FCR in shrimp farming?');
  assert.equal(ui.requests.length, 1);
  assert.deepEqual(ui.requests[0].ponds, []);
  assert.equal(ui.requests[0].options.initialGeneralTurn, true);
  assert.equal(ui.requests[0].options.companyId, 'farm');
  ui.requests[0].resolve('Feed conversion ratio.');
  await ui.settle();
  await ui.send('Apa itu ADG?');
  assert.equal(ui.requests.length, 1, 'later turns still wait for the farm scope');
  ui.receivePonds();
  await ui.send('What is FCR for Pond A1?');
  assert.deepEqual(ui.requests[1].ponds, [{ id: 'farm-pond', pondName: 'farm-pond' }]);
  assert.equal(ui.requests[1].options.initialGeneralTurn, false);
  ui.requests[1].resolve('Scoped reply.');
  await ui.settle();
});

test('web: general-turn fast path does not bypass an explicit pond error or missing permission', async () => {
  const error = setup('web');
  error.signIn('u1', 'farm', { pondsPending: true });
  error.failPonds();
  await error.send('What is FCR?');
  assert.equal(error.requests.length, 0);
  assert.ok(error.text().includes('Pond records could not be loaded.'));

  const denied = setup('web', { denyOrson: true });
  denied.signIn('u1', 'farm', { pondsPending: true });
  assert.ok(denied.text().includes('You do not have permission to use Orson AI.'));
  assert.equal(denied.elements().some(node => node.type === 'form'), false);
  assert.equal(denied.requests.length, 0);
});

test('mobile: only the first unscoped conversation is eligible for the general-question speed path', async () => {
  const ui = setup('mobile');
  ui.signIn('u1', 'farm');
  await ui.send('Apa itu FCR?');
  assert.equal(ui.requests.length, 1);
  assert.equal(ui.requests[0].options.initialGeneralTurn, true);
  ui.requests[0].resolve('Rasio konversi pakan.');
  await ui.settle();
  await ui.send('What is ADG?');
  assert.equal(ui.requests.length, 2);
  assert.equal(ui.requests[1].options.initialGeneralTurn, false);
  ui.requests[1].resolve('Average daily gain.');
  await ui.settle();
});

test('legacy unscoped chat is never displayed or sent by a new account', async () => {
  const ui = setup();
  ui.storage.set('orson_messages', JSON.stringify([{ id: 'private', type: 'ai', message: 'A private measurements', timestamp: '2026-09-01' }]));
  ui.signIn('B', 'company-B');
  assert.ok(!ui.text().includes('A private measurements'));
  await ui.send('General feeding question');
  assert.ok(!JSON.stringify(ui.requests[0].options).includes('A private measurements'));
});

test('account/company changes cancel delayed saves and ignore in-flight replies', async () => {
  for (const sameUser of [false, true]) {
    const ui = setup();
    ui.signIn('A', 'company-A');
    await ui.send('A private measurements');
    const old = ui.requests[0];
    if (!sameUser) ui.signIn(null, null);
    ui.signIn(sameUser ? 'A' : 'B', 'company-B');
    old.options.onPartialResponse('A delayed private reply');
    old.resolve('A final private reply');
    await Promise.resolve();
    ui.render(); ui.flush();
    assert.ok(!ui.text().includes('private'));
    await ui.send('B question');
    const sent = ui.requests.at(-1);
    assert.equal(sent.options.companyId, 'company-B');
    assert.ok(!JSON.stringify(sent).includes('private'));
    assert.ok([...ui.storage].filter(([key]) => key.includes('company-B')).every(([, value]) => !value.includes('private')));
  }
});

test('a successful delayed final chunk never shows an interruption state', async () => {
  const ui = setup();
  ui.signIn('A', 'company-A');
  await ui.send('What does nitrite mean?');
  const request = ui.requests[0];
  request.options.onPartialResponse('Orson is still completing this answer');
  ui.render();
  assert.ok(ui.text().includes('Orson is still completing this answer'));
  assert.ok(!ui.text().includes('Response interrupted.'));
  assert.equal(ui.elements().filter(node => node.type === 'button' && node.props.children.includes('Retry')).length, 0);
  request.resolve('Orson completed the answer.');
  await Promise.resolve();
  ui.render();
  assert.ok(ui.text().includes('Orson completed the answer.'));
  assert.ok(!ui.text().includes('Response interrupted.'));
});

test('farm cards stay beside their reply and a reset removes saved cards from the chat', async () => {
  const ui = setup();
  ui.signIn('A', 'company-A');
  await ui.send('Correct the saved feed price');
  const request = ui.requests[0];
  request.options.onOperation({ id: 'op-1', state: 'completed' });
  request.options.onPartialResponse('Correction ready');
  request.resolve('Review the correction');
  await Promise.resolve();
  ui.render(); ui.flush(); ui.reload();
  const cards = () => ui.elements().filter(node => node.type === '@/components/orson/AgentCards');
  assert.deepEqual(cards()[0].props.operationIds, ['op-1']);
  assert.deepEqual(cards().at(-1).props.operationIds, []);
  await ui.send('What is the current stock?');
  ui.requests[1].resolve('The stock is available.');
  await Promise.resolve();
  ui.render();
  const nodes = ui.elements();
  assert.ok(nodes.indexOf(cards()[0]) < nodes.findIndex(node => node.type === 'div' && node.props.className?.includes('is-user') && ui.text(node).includes('current stock')));
  const reset = nodes.find(node => node.type === 'button' && ui.text(node).includes('Reset'));
  await reset.props.onClick();
  ui.render();
  assert.deepEqual(cards()[0].props.operationIds, []);
});


test('refresh restores only scoped history and retry replaces an incomplete bubble', async () => {
  const ui = setup();
  ui.signIn('A', 'company-A');
  await ui.send('How should I feed?');
  const request = ui.requests[0];
  request.options.onPartialResponse('Incomplete answer');
  request.reject(new ui.OrsonIncompleteResponseError('Incomplete answer', 'MAX_TOKENS'));
  await Promise.resolve();
  ui.render(); ui.flush(); ui.reload();
  assert.ok(ui.text().includes('Incomplete answer'));
  assert.ok(ui.text().includes('Response interrupted.'));
  const retry = ui.elements().find(node => node.type === 'button' && node.props.children.includes('Retry'));
  const retryPromise = retry.props.onClick();
  const next = ui.requests.at(-1);
  assert.ok(!JSON.stringify(next.options.conversationHistory).includes('Incomplete answer'));
  next.resolve('Complete answer.');
  await retryPromise;
  ui.render();
  assert.ok(!ui.text().includes('Incomplete answer'));
  assert.equal(ui.text().split('Complete answer.').length - 1, 1);
  assert.ok(!ui.text().includes('Response interrupted.'));
});

test('web: restoring a pending reply cannot promote an unfinished trend or send it as history', async () => {
  const ui = setup();
  ui.signIn('A','company-A');
  await ui.send('Compare feed');
  const partial = 'Daily Feed: 32 → 38 kg/day';
  ui.requests[0].options.onPartialResponse(partial);
  ui.render(); ui.advance(250);
  assert.ok(!ui.text().includes('Response interrupted.'));
  ui.reload();
  assert.ok(ui.text().includes(partial));
  assert.ok(ui.text().includes('Response interrupted.'));
  assert.ok(!ui.elements().some(node => node.props.className === 'orson-trend'));
  await ui.send('What next?');
  assert.ok(!JSON.stringify(ui.requests[1].options.conversationHistory).includes(partial));
  ui.requests[1].resolve('New answer.');
  await ui.settle();
});

const savedPreview = { title: 'Saved-record preview', text: 'PRIVATE PREVIEW: Pond A morning DO 3.2 mg/L on 2026-09-02' };

for(const kind of ['web','mobile']) test(`${kind}: an Orson table renders cells without raw table syntax`,async()=>{
  const ui=setup(kind);ui.signIn('A','company-A');
  await ui.send('Show a pond comparison table');
  ui.requests[0].resolve('Saved readings:\n\n| Pond | Oxygen |\n| --- | --- |\n| A1 | 3.1 mg/L (2026-10-13, old) |\n| A2 | Unknown |\n\nRecheck old readings.');
  await Promise.resolve();ui.render();
  assert.ok(ui.text().includes('3.1 mg/L (2026-10-13, old)'));
  assert.ok(ui.text().includes('Recheck old readings.'));
  assert.ok(!ui.text().includes('| --- |'));
  assert.ok(ui.elements().some(node=>kind==='web'?node.type==='table':node.props.accessibilityLabel==='Pond readings table. Swipe sideways for more columns.'));
});

test('saved-record preview appears with activity, then only the answer is saved and sent', async () => {
  const ui = setup(); ui.signIn('A', 'company-A');
  await ui.send('Why is oxygen low?');
  const request = ui.requests[0];
  request.options.onPreview(savedPreview); ui.render(); ui.flush();
  assert.ok(ui.text().includes(savedPreview.text));
  assert.ok(ui.text().includes('Orson is working on it…'));
  assert.ok([...ui.storage.values()].every(value => !value.includes('PRIVATE PREVIEW')));
  request.options.onPartialResponse(' \n '); ui.render();
  assert.ok(ui.text().includes(savedPreview.text), 'empty text must not hide the preview');
  request.options.onPartialResponse('The checked answer'); ui.render();
  assert.ok(!ui.text().includes(savedPreview.text));
  request.options.onPreview(savedPreview); ui.render();
  assert.ok(!ui.text().includes(savedPreview.text), 'late preview must not replace answer text');
  request.resolve('The complete checked answer'); await Promise.resolve(); ui.render(); ui.flush();
  request.options.onPreview(savedPreview); ui.render();
  assert.ok(!ui.text().includes(savedPreview.text));
  assert.ok([...ui.storage.values()].every(value => !value.includes('PRIVATE PREVIEW')));
  await ui.send('Next question');
  assert.ok(!JSON.stringify(ui.requests.at(-1).options.conversationHistory).includes('PRIVATE PREVIEW'));
  ui.requests.at(-1).resolve('Next answer'); await Promise.resolve();
});

test('failed requests clear previews and retry never treats them as an answer', async () => {
  const ui = setup(); ui.signIn('A', 'company-A');
  await ui.send('Why is oxygen low?');
  const request = ui.requests[0];
  request.options.onPreview(savedPreview); ui.render();
  request.reject(new ui.OrsonIncompleteResponseError('', 'TIMEOUT'));
  await Promise.resolve(); ui.render(); ui.flush();
  assert.ok(!ui.text().includes(savedPreview.text));
  assert.ok(ui.text().includes('Response interrupted.'));
  request.options.onPreview(savedPreview); ui.render();
  assert.ok(!ui.text().includes(savedPreview.text));
  const retry = ui.elements().find(node => node.type === 'button' && node.props.children.includes('Retry'));
  const retryPromise = retry.props.onClick();
  const next = ui.requests.at(-1);
  assert.ok(!JSON.stringify(next.options.conversationHistory).includes('PRIVATE PREVIEW'));
  next.resolve('Recovered answer'); await retryPromise; ui.render();
  assert.ok(ui.text().includes('Recovered answer'));
});

test('reset, unmount and account/company changes reject delayed previews', async () => {
  for (const transition of ['reset', 'reload', 'account', 'company']) {
    const ui = setup(); ui.signIn('A', 'company-A');
    await ui.send('Why is oxygen low?');
    const request = ui.requests[0]; request.options.onPreview(savedPreview); ui.render();
    if (transition === 'reset') ui.elements().find(node => node.type === 'button' && ui.text(node).includes('Reset')).props.onClick();
    if (transition === 'reload') ui.reload();
    if (transition === 'account') ui.signIn('B', 'company-B');
    if (transition === 'company') ui.signIn('A', 'company-B');
    request.options.onPreview(savedPreview); request.resolve('Delayed old answer');
    await Promise.resolve(); ui.render(); ui.flush();
    assert.ok(!ui.text().includes(savedPreview.text), transition);
    assert.ok(!ui.text().includes('Delayed old answer'), transition);
    assert.ok([...ui.storage.values()].every(value => !value.includes('PRIVATE PREVIEW')), transition);
  }
});

test('real mobile screen replaces preview on text and rejects callbacks after reset or account change', async () => {
  const ui = setup('mobile'); ui.signIn('A', 'company-A');
  await ui.send('Why is oxygen low in A1?');
  const first = ui.requests[0]; first.options.onPreview(savedPreview); ui.render();
  assert.ok(ui.text().includes(savedPreview.text));
  assert.ok(ui.text().includes('Orson is working on it…'));
  first.options.onPartialResponse(' '); ui.render();
  assert.ok(ui.text().includes(savedPreview.text));
  first.options.onPartialResponse('The answer starts here'); ui.render();
  assert.ok(!ui.text().includes(savedPreview.text));
  first.options.onPreview(savedPreview); ui.render();
  assert.ok(!ui.text().includes(savedPreview.text));
  first.resolve('Complete answer'); await Promise.resolve(); ui.render();
  first.options.onPreview(savedPreview); ui.render();
  assert.ok(!ui.text().includes(savedPreview.text));
  await ui.send('Second question');
  const second = ui.requests[1];
  assert.ok(!JSON.stringify(second.options.conversationHistory).includes('PRIVATE PREVIEW'));
  second.options.onPreview(savedPreview); ui.render();
  ui.elements().find(node => node.props.accessibilityLabel === 'Chat options').props.onPress(); ui.render();
  ui.elements().find(node => node.props.accessibilityLabel === 'Reset conversation').props.onPress(); ui.render();
  second.options.onPreview(savedPreview); second.resolve('Old answer after reset'); await Promise.resolve(); ui.render();
  assert.ok(!ui.text().includes(savedPreview.text));
  assert.ok(!ui.text().includes('Old answer after reset'));
  await ui.send('Third question'); const third = ui.requests[2];
  third.options.onPreview(savedPreview); ui.render();
  ui.signIn('A', 'company-B'); third.options.onPreview(savedPreview); third.resolve('Old company reply');
  await Promise.resolve(); ui.render();
  assert.ok(!ui.text().includes(savedPreview.text));
  assert.ok(!ui.text().includes('Old company reply'));
});

test('mobile restores the chat on reopen and removes it after the user confirms reset', async () => {
  const ui = setup('mobile');
  ui.signIn('A', 'company-A');
  await ui.send('My first question');
  ui.requests[0].resolve('My first answer');
  await Promise.resolve();
  ui.reload();
  await ui.settle();
  assert.ok(ui.text().includes('My first question'));
  assert.ok(ui.text().includes('My first answer'));
  ui.signIn('A', 'company-B');
  await ui.settle();
  assert.ok(!ui.text().includes('My first'));
  ui.signIn('A', 'company-A');
  await ui.send('Follow-up question');
  assert.deepEqual(ui.requests[1].options.conversationHistory, [
    { role: 'user', text: 'My first question' }, { role: 'model', text: 'My first answer' },
  ]);
  ui.requests[1].resolve('Follow-up answer');
  await Promise.resolve();
  ui.render();
  ui.elements().find(node => node.props.accessibilityLabel === 'Chat options').props.onPress();
  ui.render();
  ui.elements().find(node => node.props.accessibilityLabel === 'Reset conversation').props.onPress();
  ui.reload();
  await ui.settle();
  assert.ok(!ui.text().includes('My first'));
  assert.ok(!ui.text().includes('Follow-up'));
});

test('mobile reopens an in-flight turn with a retry and ignores the old request', async () => {
  const ui = setup('mobile');
  ui.signIn('A', 'company-A');
  await ui.send('Show recent readings');
  ui.requests[0].options.onPartialResponse('A partial reading');
  ui.reload();
  ui.requests[0].resolve('A delayed answer');
  await ui.settle();
  assert.ok(ui.text().includes('Show recent readings'));
  assert.ok(ui.text().includes('A partial reading'));
  assert.ok(!ui.text().includes('A delayed answer'));
  const retry = ui.elements().find(node => node.props.onPress && ui.text(node).includes('Response interrupted. Retry'));
  assert.ok(retry);
  retry.props.onPress();
  ui.requests[1].resolve('Recovered readings');
  await ui.settle();
  assert.ok(ui.text().includes('Recovered readings'));
  assert.equal(ui.text().split('Show recent readings').length - 1, 1);
});

test('mobile starters draft a question and retry keeps the original cycle', async () => {
  const ui = setup('mobile', {
    cycles: [{ id: 'one', cycleName: 'Cycle 1', status: 'active' }, { id: 'two', cycleName: 'Cycle 2', status: 'active' }],
    ponds: [{ id: 'pond-1', pondName: 'A1', cycleId: 'one' }, { id: 'pond-2', pondName: 'B1', cycleId: 'two' }],
  });
  const button = label => ui.elements().find(node => node.props.accessibilityLabel === label);
  const cycleOption = label => ui.elements().find(node => node.props.accessibilityRole === 'radio' && ui.text(node).includes(label));
  ui.signIn('A', 'company-A');
  await ui.settle();
  assert.ok(ui.text().includes('What would you like to check?'));
  ui.elements().find(node => node.props.onPress && ui.text(node).includes('Feed trends')).props.onPress(); ui.render();
  assert.match(ui.elements().find(node => node.type === 'TextInput').props.value, /feed totals over the last 7 days/);
  assert.equal(ui.requests.length, 0);
  button('Context · All').props.onPress(); ui.render();
  cycleOption('Cycle 1').props.onPress(); ui.render();
  button('Send message').props.onPress(); ui.render();
  assert.equal(ui.text().includes('What would you like to check?'), false);
  assert.deepEqual(ui.requests[0].ponds.map(pond => pond.id), ['pond-1']);
  assert.match(ui.requests[0].options.scopeInstruction, /Cycle 1.*A1/);
  ui.requests[0].reject(new ui.OrsonIncompleteResponseError('', 'TIMEOUT'));
  await Promise.resolve(); ui.render();
  button('Context · Cycle 1').props.onPress(); ui.render();
  cycleOption('Cycle 2').props.onPress(); ui.render();
  ui.elements().find(node => node.props.onPress && ui.text(node).includes('Response interrupted. Retry')).props.onPress();
  assert.deepEqual(ui.requests[1].ponds.map(pond => pond.id), ['pond-1']);
  ui.requests[1].resolve('Recovered reply');
  await Promise.resolve(); ui.render();
  await ui.send('Check this cycle');
  assert.deepEqual(ui.requests[2].ponds.map(pond => pond.id), ['pond-2']);
  assert.deepEqual(ui.requests[2].options.conversationHistory, []);
  ui.requests[2].resolve('Second cycle reply');
  await Promise.resolve(); ui.render();
});

for (const kind of ['web', 'mobile']) {
  const trendLabels = ui => ui.elements().map(node => node.props['aria-label'] || node.props.accessibilityLabel)
    .filter(label => /^(Daily Feed|Morning DO|pH):/.test(label));

  test(kind + ': only completed Orson replies display trend graphics, including after re-opening', async () => {
    const ui = setup(kind);
    ui.signIn('A', 'company-A');
    const question = 'Daily Feed: 32 kg/day → 38 kg/day (+18.8%)';
    const answer = 'A1 today:\n- **Daily Feed:** 32 kg/day → 38 kg/day (+18.8%)\n- **Morning DO:** 5.8 mg/L → 5.2 mg/L (-10.3%)\n- pH: 7.5 → 7.5\n\nRecheck oxygen first.';
    await ui.send(question);
    const request = ui.requests[0];
    request.options.onPartialResponse(answer);
    ui.render();
    assert.deepEqual(trendLabels(ui), []);
    assert.ok(ui.text().includes('Recheck oxygen first.'));
    assert.ok(!ui.text().includes('Response interrupted.'));
    request.resolve(answer);
    await ui.settle();
    const labels = trendLabels(ui);
    assert.equal(labels.length, 3);
    if (kind === 'mobile') {
      const panel = ui.elements().find(node => node.props.style?.backgroundColor === '#e8f2f9' && ui.text(node).includes('Daily Feed'));
      assert.ok(panel, 'the trend panel uses Shrimply light blue');
    }
    assert.match(labels[0], /^Daily Feed:.*32 kg\/day.*38 kg\/day.*\+18.8%/);
    assert.match(labels[1], /^Morning DO:.*5.8 mg\/L.*5.2 mg\/L.*-10.3%/);
    assert.match(labels[2], /^pH:.*unchanged/);
    for (const symbol of ['↑','↓','=']) assert.ok(ui.text().includes(symbol));
    assert.ok(ui.text().includes('Recheck oxygen first.'));
    assert.equal(ui.text().split(question).length - 1, 1, 'only the user text remains verbatim');
    ui.flush(); ui.reload(); await ui.settle();
    assert.deepEqual(trendLabels(ui), labels);
    await ui.send('What next?');
    assert.equal(ui.requests.length, 2);
    assert.deepEqual(ui.requests[1].options.conversationHistory, [{role:'user',text:question},{role:'model',text:answer}]);
    ui.requests[1].resolve('Continue monitoring.');
    await ui.settle();
  });

  test(kind + ': interrupted comparisons remain readable without becoming cards', async () => {
    const ui = setup(kind);
    ui.signIn('A','company-A');
    await ui.send('Compare feed');
    const partial = 'Daily Feed: 32 → 38 kg/day';
    ui.requests[0].options.onPartialResponse(partial);
    ui.render();
    ui.requests[0].reject(new ui.OrsonIncompleteResponseError(partial, 'MAX_TOKENS'));
    await ui.settle(); ui.flush(); ui.reload(); await ui.settle();
    assert.deepEqual(trendLabels(ui), []);
    assert.ok(ui.text().includes(partial));
  });
}

for (const kind of ['web','mobile']) {
  const initial = 'Orson is working on it…';
  const later = 'Still working…';
  const status = ui => ui.elements().filter(node => kind === 'web'
    ? node.props.role === 'status' && node.props['aria-live'] === 'polite'
    : node.props.accessibilityLiveRegion === 'polite');

  test(kind + ': show one patient, accessible status until the first real answer chunk', async () => {
    const ui = setup(kind);
    ui.signIn('A','company-A');
    await ui.send('How is A1?');
    const request = ui.requests[0];
    assert.equal(status(ui).length, 1);
    assert.equal(ui.text(status(ui)[0]).trim(), initial);
    const statusesAreTextOnly = () => {
      const current = status(ui)[0];
      const parent = ui.elements().find(node => node.props.children?.includes(current));
      assert.ok(parent);
      assert.ok(!ui.elements(parent).some(node => node.type === 'Sparkles' || node.props.name === 'sparkles-outline'));
      if (kind === 'mobile') {
        assert.equal(parent.props.style.backgroundColor, undefined);
        assert.equal(parent.props.style.borderRadius, undefined);
      }
    };
    statusesAreTextOnly();
    request.options.onPreview({ title:'Preview', recordsText:'DO 5 mg/L', text:'DO 5 mg/L\nOrson is still checking details for your answer.' });
    request.options.onPartialResponse(' \n');
    ui.render();
    ui.advance(4999);
    assert.equal(status(ui).length, 1);
    assert.ok(ui.text().includes(initial));
    assert.ok(ui.text().includes('DO 5 mg/L'));
    assert.ok(!ui.text().includes('still checking details'));
    ui.advance(1);
    assert.equal(status(ui).length, 1);
    assert.ok(!ui.text().includes(initial));
    assert.ok(ui.text().includes(later));
    statusesAreTextOnly();
    if (kind === 'mobile') assert.deepEqual(ui.announcements, [initial, later].map(label => ({label, options: {queue:true}})));
    request.options.onPartialResponse('First words');
    ui.render();
    assert.equal(status(ui).length, 0);
    assert.ok(ui.text().includes('First words'));
    if (kind === 'web') {
      const row = ui.elements().find(node => node.props.className?.includes('is-ai') && ui.text(node).includes('First words'));
      assert.ok(ui.elements(row).some(node => node.props.className === 'orson-reply'));
      assert.ok(!ui.elements(row).some(node => node.props.className === 'orson-bubble'));
      assert.ok(ui.elements(row).some(node => node.props.className === 'orson-author' && ui.text(node) === 'Orson'));
      assert.ok(ui.elements().some(node => node.props.className === 'orson-bubble' && ui.text(node) === 'How is A1?'));
    } else {
      assert.ok(ui.elements().some(node => node.type === 'View' && node.props.style?.borderRadius === 16 && ui.text(node) === 'How is A1?'));
      const reply = ui.elements().find(node => node.type === 'View' && node.props.style?.alignSelf === 'stretch' && ui.text(node) === 'First words');
      assert.ok(reply);
      for (const key of ['backgroundColor', 'borderWidth', 'borderRadius']) assert.equal(reply.props.style[key], undefined);
    }
    request.resolve('Final answer');
    await ui.settle(); ui.flush();
    assert.ok(![...ui.storage.values()].some(value => value.includes(initial) || value.includes(later)));
    await ui.send('New turn');
    assert.ok(ui.text().includes(initial));
    assert.ok(!ui.text().includes(later));
    assert.ok(!JSON.stringify(ui.requests[1]).includes(initial));
    ui.requests[1].options.onPartialResponse('Quick reply');
    ui.render();
    assert.equal(ui.waitTimers(), 0);
    ui.advance(5500);
    assert.ok(!ui.text().includes(later));
    ui.requests[1].resolve('Quick reply');
    await ui.settle();
  });

  test(kind + ': no delayed status after early completion, failure, reset or account switch', async () => {
    for (const exit of ['complete', 'failure', 'reset', 'account', 'unmount']) {
      const ui = setup(kind);
      ui.signIn('A','company-A');
      await ui.send('How is the pond?');
      assert.equal(ui.waitTimers(), 1, exit);
      if (exit === 'complete') ui.requests[0].resolve('Fine.');
      else if (exit === 'failure') ui.requests[0].reject(new ui.OrsonIncompleteResponseError('Partial answer', 'TIMEOUT'));
      else if (exit === 'account') ui.signIn('B','company-B');
      else if (exit === 'unmount') ui.signIn(null, null);
      else if (kind === 'web') await ui.elements().find(node => node.type === 'button' && ui.text(node).includes('Reset')).props.onClick();
      else {
        ui.elements().find(node => node.props.accessibilityLabel === 'Chat options').props.onPress();
        ui.render();
        ui.elements().find(node => node.props.accessibilityLabel === 'Reset conversation').props.onPress();
      }
      await ui.settle();
      assert.equal(ui.waitTimers(), 0, exit);
      ui.advance(5500);
      assert.ok(!ui.text().includes(initial) && !ui.text().includes(later), exit);
      if (exit === 'failure') assert.ok(ui.text().includes('Partial answer'));
    }
  });
}

async function mobileUpload(size = 128) {
  const uploads = [], extractions = [], deletes = [];
  let id = 0;
  const ui = setup('mobile', {}, {
    fetch: async () => ({ blob: async () => ({ size }) }),
    modules: {
      'expo-document-picker': { getDocumentAsync: async () => size === 0
        ? { canceled: true } : { canceled: false, assets: [{ uri: 'local', name: 'feed.csv' }] } },
      'expo-image-picker': {}, expo: {},
      'expo-crypto': { randomUUID: () => String(++id) },
      '@react-native-community/netinfo': { __esModule: true, default: { fetch: async () => ({ isConnected: true }) } },
      'firebase/storage': {
        ref: (_, key) => ({ key }),
        uploadBytes: async file => { uploads.push(file); },
        deleteObject: file => {
          const pending = Promise.withResolvers();
          deletes.push({ file, ...pending });
          return pending.promise;
        },
      },
      'firebase/functions': {
        getFunctions: () => ({}),
        httpsCallable: () => ({ stream: async (request, { signal }) => {
          const pending = Promise.withResolvers();
          extractions.push({ request, signal, ...pending });
          const step = { type: 'status_step', requestId: request.uploadId, sequence: 1, step: 'ocr_extract', state: 'running' };
          return { stream: [step], data: pending.promise };
        } }),
      },
    },
  });
  ui.signIn('u1', 'farm');
  await ui.settle();
  const button = () => ui.elements().find(node => node.props.accessibilityLabel === 'Add files').props;
  const attach = async () => { assert.equal(button().disabled, false); button().onPress(); await ui.settle(); };
  const checkBusy = busy => {
    assert.equal(ui.elements().find(node => node.type === 'TextInput').props.editable, !busy);
    assert.equal(button().disabled, busy);
  };
  await attach();
  return { ...ui, uploads, extractions, deletes, attach, checkBusy };
}

test('mobile: an earlier delete cannot block or unlock another upload', async () => {
  const ui = await mobileUpload();
  ui.checkBusy(true);
  ui.extractions[0].resolve({ operation: { id: 'draft', state: 'draft' } });
  await ui.settle();
  assert.equal(ui.deletes[0].file, ui.uploads[0]);
  ui.checkBusy(false);
  assert.deepEqual(JSON.parse(ui.storage.get('orson-agent:u1:farm')), ['draft']);
  await ui.attach();
  ui.checkBusy(true);
  ui.deletes[0].reject(new Error('already deleted'));
  await ui.settle();
  ui.checkBusy(true);
  assert.match(ui.text(), /Reading your document/);
  assert.doesNotMatch(ui.text(), /already deleted/);
  ui.extractions[1].reject(new Error('Extraction failed'));
  await ui.settle();
  ui.checkBusy(false);
  assert.match(ui.text(), /Extraction failed/);
  assert.deepEqual(ui.uploads.map(file => file.key), ['companies/farm/orsonTemp/u1/1', 'companies/farm/orsonTemp/u1/2']);
  assert.equal(ui.deletes[1].file, ui.uploads[1]);
  await ui.send('How is Pond A1?');
  assert.equal(ui.requests.length, 1);
  ui.requests[0].resolve('Answer');
  await ui.settle();
});

test('mobile: canceled picker, unmount and file size limits preserve cleanup', async () => {
  const canceled = await mobileUpload(0);
  canceled.checkBusy(false);
  assert.equal(canceled.deletes.length, 0);
  const limit = 10 * 1024 * 1024;
  const large = await mobileUpload(limit);
  large.unmount();
  assert.equal(large.extractions[0].signal.aborted, true);
  large.extractions[0].resolve({ operation: { id: 'late' } });
  await new Promise(setImmediate);
  assert.equal(large.storage.has('orson-agent:u1:farm'), false);
  assert.equal(large.deletes[0].file, large.uploads[0]);
  const oversized = await mobileUpload(limit + 1);
  oversized.checkBusy(false);
  assert.match(oversized.text(), /up to 10 MB/);
  assert.equal(oversized.uploads.length, 0);
  assert.equal(oversized.deletes.length, 1);
});

for (const kind of ['web', 'mobile']) {
  test(kind + ': phase 1 pond scoping, stop button, follow-up chips, and share actions work end to end', async () => {
    const ui = setup(kind, {
      ponds: [
        { id: 'pond-1', pondName: 'SIM-A1' },
        { id: 'pond-2', pondName: 'SIM-B1' },
      ],
    });
    ui.signIn('u1', 'farm');
    await ui.settle();

    if (kind === 'mobile') {
      ui.elements().find(node => node.props.accessibilityLabel === 'Context · All').props.onPress();
      ui.render();
      ui.elements().find(node => node.props.accessibilityRole === 'radio' && node.props.accessibilityLabel === 'SIM-B1').props.onPress();
      ui.render();
    } else {
      ui.elements().find(node => node.type === 'button' && node.props['aria-label'] === 'farm-pond').props.onClick();
      ui.render();
    }

    await ui.send('Check morning DO');
    assert.equal(ui.requests.length, 1);
    assert.match(ui.requests[0].options.scopeInstruction, /Use the selected pond/);

    // Stop button replaces Send while loading and cancels without wiping history
    const stopBtn = ui.elements().find(node =>
      (node.props['aria-label'] || node.props.accessibilityLabel) === 'Stop response',
    );
    assert.ok(stopBtn, 'Stop button must appear while generating');
    if (kind === 'web') stopBtn.props.onClick();
    else stopBtn.props.onPress();
    ui.render();
    assert.ok(ui.text().includes('Check morning DO'));

    // Next turn with NO AI suggestion keeps the composer clean and empty (no static spam)
    await ui.send('Morning DO was 3.9 mg/L after heavy rain');
    ui.requests[1].resolve('Morning DO at 3.9 mg/L is low. Run all aerators and recheck in 2 hours.');
    await ui.settle();
    assert.ok(!ui.text().includes('WhatsApp'));
    assert.ok(!ui.text().includes('Compare DO, pH, and temperature trends'));

    // Next turn WITH an AI-generated suggestion shows ghost prompt (Tab on web, Space on mobile)
    await ui.send('Should I hold the midday feed too?');
    ui.requests[2].resolve(
      'Yes, cut midday feed by 30% until DO rises above 4.5 mg/L.',
      { suggestedPrompt: 'Compare afternoon DO with yesterday?' },
    );
    await ui.settle();
    if (kind === 'web') {
      assert.ok(ui.text().includes('Compare afternoon DO with yesterday?'));
      const textarea = ui.elements().find(node => node.type === 'textarea');
      let prevented = false;
      textarea.props.onKeyDown({
        key: 'Tab',
        shiftKey: false,
        nativeEvent: { isComposing: false },
        preventDefault: () => { prevented = true; },
      });
      ui.render();
      assert.equal(prevented, true);
      const updatedTextarea = ui.elements().find(node => node.type === 'textarea');
      assert.equal(updatedTextarea.props.value, 'Compare afternoon DO with yesterday?');
    } else {
      ui.render();
      const textInput = ui.elements().find(node => node.type === 'TextInput');
      assert.match(textInput.props.placeholder, /Compare afternoon DO with yesterday\?/);
      textInput.props.onChangeText(' ');
      ui.render();
      const updatedInput = ui.elements().find(node => node.type === 'TextInput');
      assert.equal(updatedInput.props.value, 'Compare afternoon DO with yesterday?');
    }
  });
}
