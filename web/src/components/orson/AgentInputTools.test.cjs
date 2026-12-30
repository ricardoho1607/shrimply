const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { setImmediate: flush } = require('node:timers/promises');
const test = require('node:test');
const ts = require('typescript');

const source = readFileSync(join(__dirname, 'AgentInputTools.tsx'), 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: {
  module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX,
} });

// Keep hook values across renders and control the two independent Firebase promises.
function setup() {
  const hooks = [], uploads = [], received = [];
  let index, unmount, busy = false, clears = 0;
  const agent = {
    setInputBusy(value) { busy = value; },
    clearActivity() { clears++; },
    receive(operation) { received.push(operation); },
  };
  const mocks = {
    react: {
      useState(value) {
        const i = index++;
        if (!(i in hooks)) hooks[i] = value;
        return [hooks[i], next => { hooks[i] = next; }];
      },
      useRef(value) { return hooks[index++] ||= { current: value }; },
      useEffect(effect) { unmount ||= effect(); },
    },
    '@/hooks/useDashboardCopy': { useDashboardCopy: () => text => text },
    '@/lib/userError': { getUserErrorMessage: error => error.message },
    '@/lib/firebase': { auth: { currentUser: { uid: 'user' } } },
    '@/lib/firebaseStorage': { storage: {} },
    'firebase/storage': {
      ref: (_, path) => ({ path }),
      uploadBytes: async (ref, file) => uploads.push({
        ref, file, result: Promise.withResolvers(), cleanup: Promise.withResolvers(), deletes: 0,
      }),
      deleteObject(ref) {
        const upload = uploads.find(item => item.ref === ref);
        upload.deletes++;
        return upload.cleanup.promise;
      },
    },
    'firebase/functions': { getFunctions: () => ({}), httpsCallable: () => ({ stream() {} }) },
    '../../../../orson/callableStream': {
      consumeOrsonCallableStream({ request, signal }) {
        const upload = uploads.at(-1);
        upload.signal = signal;
        upload.request = request;
        return upload.result.promise;
      },
    },
    'lucide-react': { Plus: 'svg', Mic: 'svg', Square: 'svg' },
    '../../../../shared/orsonAgentPresentation': {},
  };
  const component = {};
  new Function('exports', 'require', 'navigator', outputText)(
    component, name => mocks[name] ?? require(name), { onLine: true },
  );
  const input = { value: '' };
  function render() {
    index = 0;
    const children = component.default({ companyId: 'farm', uid: 'user', agent, disabled: busy }).props.children;
    const find = type => children.find(child => child?.type === type)?.props;
    find('input').ref.current = input;
    return {
      busy, clears, addDisabled: find('button').disabled,
      choose: find('input').onChange,
      extract: find('div')?.children[1].props,
      alert: children.find(child => child?.props?.role === 'alert')?.props.children,
    };
  }
  function choose(file) {
    render().choose({ target: Object.assign(input, { files: [file], value: file.name }) });
    assert.equal(input.value, '');
  }
  async function start(file) {
    choose(file);
    assert.equal(render().extract.disabled, false);
    render().extract.onClick();
    await flush();
    assert.ok(render().busy && render().addDisabled);
    const upload = uploads.at(-1);
    assert.equal(upload.file, file);
    assert.equal(upload.ref.path, 'companies/farm/orsonTemp/user/' + upload.request.uploadId);
    return upload;
  }
  return { render, start, choose, input, received, unmount: () => unmount() };
}

const file = { name: 'pond.csv', size: 10 * 1024 * 1024 };

test('stalled cleanup releases both locks and cannot reset a second upload of the same file', async () => {
  const ui = setup();
  ui.choose({ ...file, size: file.size + 1 });
  assert.match(ui.render().alert, /10 MB/);
  assert.equal(ui.render().extract, undefined);
  const first = await ui.start(file);
  ui.input.value = 'pending';
  first.result.resolve({ operation: 'first' });
  await flush();
  assert.deepEqual(ui.received, ['first']);
  assert.equal(first.deletes, 1);
  assert.equal(ui.render().busy, false);
  assert.equal(ui.render().addDisabled, false);
  assert.equal(ui.render().extract, undefined);
  assert.equal(ui.render().clears, 1);
  assert.equal(ui.input.value, '');

  const second = await ui.start(file);
  assert.notEqual(second.ref.path, first.ref.path);
  ui.input.value = 'second';
  first.cleanup.reject(new Error('already deleted'));
  await flush();
  assert.ok(ui.render().busy && ui.render().addDisabled);
  assert.equal(ui.render().clears, 1);
  assert.equal(ui.input.value, 'second');
  assert.equal(second.deletes, 0);
  second.result.resolve({ operation: 'second' });
  await flush();
  assert.deepEqual(ui.received, ['first', 'second']);
  assert.equal(second.deletes, 1);
  second.cleanup.resolve();
  await flush();
  assert.equal(ui.render().clears, 2);
});

test('extraction failure allows retry while cleanup is pending', async () => {
  const ui = setup();
  const upload = await ui.start(file);
  upload.result.reject(new Error('Cannot extract'));
  await flush();
  assert.equal(ui.render().alert, 'Cannot extract');
  assert.equal(ui.render().extract.disabled, false);
  assert.equal(ui.render().addDisabled, false);
  assert.equal(ui.render().clears, 1);
  assert.equal(upload.deletes, 1);
  upload.cleanup.reject(new Error('offline'));
  await flush();
  assert.equal(ui.render().alert, 'Cannot extract');
});

test('unmount aborts the stream and discards a late response while still deleting the object', async () => {
  const ui = setup();
  const upload = await ui.start(file);
  ui.unmount();
  assert.equal(upload.signal.aborted, true);
  upload.result.resolve({ operation: 'late' });
  await flush();
  assert.deepEqual(ui.received, []);
  assert.equal(upload.deletes, 1);
  upload.cleanup.resolve();
  await flush();
});

test('voice button starts speech recognition, delivers transcripts, and toggles off', () => {
  const transcripts = [];
  let started = 0;
  let stopped = 0;
  let activeInstance = null;
  class FakeSpeech {
    start() { started++; activeInstance = this; }
    stop() { stopped++; this.onend?.(); }
    abort() {}
  }
  const hooks = [];
  let index = 0;
  const mocks = {
    react: {
      useState(value) {
        const i = index++;
        if (!(i in hooks)) hooks[i] = value;
        return [hooks[i], next => { hooks[i] = next; }];
      },
      useRef(value) { return hooks[index++] ||= { current: value }; },
      useEffect() {},
    },
    '@/hooks/useDashboardCopy': { useDashboardCopy: () => text => text },
    '@/lib/userError': { getUserErrorMessage: error => error.message },
    '@/lib/firebase': { auth: { currentUser: { uid: 'user' } } },
    '@/lib/firebaseStorage': { storage: {} },
    'firebase/storage': {},
    'firebase/functions': {},
    '../../../../orson/callableStream': {},
    'lucide-react': { Plus: 'svg', Mic: 'svg', Square: 'svg' },
    '../../../../shared/orsonAgentPresentation': {},
  };
  const component = {};
  new Function('exports', 'require', 'navigator', 'window', outputText)(
    component,
    name => mocks[name] ?? require(name),
    { onLine: true, language: 'id-ID' },
    { SpeechRecognition: FakeSpeech },
  );
  const render = () => {
    index = 0;
    const children = component.default({
      companyId: 'farm',
      language: 'id',
      uid: 'user',
      agent: { setInputBusy() {}, clearActivity() {}, receive() {} },
      disabled: false,
      onTranscript: text => transcripts.push(text),
    }).props.children;
    return children.filter(child => child?.type === 'button');
  };
  const [, voiceBtn] = render();
  assert.equal(voiceBtn.props['aria-label'], 'Voice input');
  voiceBtn.props.onClick();
  assert.equal(started, 1);
  assert.equal(activeInstance.lang, 'id-ID');
  activeInstance.onresult({ results: [[{ transcript: 'Pond A1 DO 4.5' }]] });
  assert.deepEqual(transcripts, ['Pond A1 DO 4.5']);
  const [, activeVoiceBtn] = render();
  assert.equal(activeVoiceBtn.props['aria-label'], 'Stop voice input');
  activeVoiceBtn.props.onClick();
  assert.equal(stopped, 1);
});
