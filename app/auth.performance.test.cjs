const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, 'auth.tsx'), 'utf8'), {
  fileName: 'auth.tsx',
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.ReactJSX,
    esModuleInterop: true,
  },
}).outputText;

function renderAuth({ isLogin, email = '', password = '', platform = 'android' }) {
  const values = [isLogin, email, password];
  let index = 0;
  const calls = [];
  const listeners = new Map();
  const react = {
    useState(value) {
      const initial = index < values.length ? values[index] : value;
      index += 1;
      return [typeof initial === 'function' ? initial() : initial, () => {}];
    },
    useCallback: callback => callback,
    useEffect: effect => effect(),
  };
  const native = {
    Platform: { OS: platform },
    StyleSheet: { create: styles => styles },
    Keyboard: { addListener: (event, callback) => listeners.set(event, callback) },
    Easing: { bezier: () => {} },
    Animated: {
      Image: 'Animated.Image',
      View: 'Animated.View',
      Value: class {
        constructor(value) { this.value = value; }
        interpolate({ outputRange }) { return () => outputRange[this.value]; }
      },
      timing: (value, { toValue }) => ({ start: () => { value.value = toValue; } }),
    },
  };
  for (const name of ['ActivityIndicator', 'Image', 'KeyboardAvoidingView', 'ScrollView', 'Text', 'TextInput', 'TouchableOpacity', 'View']) {
    native[name] = name;
  }
  const jsx = (type, props) => ({ type, props });
  const mod = { exports: {} };
  function requireMock(name) {
    if (name === 'react') return react;
    if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx };
    if (name === 'react-native') return native;
    if (name === 'expo-font') assert.fail('The auth form should render without loading a decorative font');
    if (name === 'expo-router') return { useLocalSearchParams: () => ({}) };
    if (name === 'react-native-safe-area-context') return { SafeAreaView: 'SafeAreaView' };
    if (name === 'expo-web-browser') return { maybeCompleteAuthSession() {} };
    if (name === '../context/AuthContext') {
      return { useAuth: () => ({
        loading: false,
        signIn: async (...args) => calls.push({ method: 'signIn', args }),
        signUp: async (...args) => calls.push({ method: 'signUp', args }),
      }) };
    }
    if (name === '../constants/Colors') return { farmSurfaceColors: {} };
    if (name === './components/FarmPageHeader') return { farmPageStyles: {} };
    if (name.endsWith('.png')) return 1;
    return {};
  }

  new Function('module', 'exports', 'require', code)(mod, mod.exports, requireMock);
  return { tree: mod.exports.default(), calls, listeners };
}

for (const [platform, event] of [['ios', 'Will'], ['android', 'Did']]) {
  test(`${platform} keyboard lifts the form and restores the logo when dismissed`, () => {
    const { tree, listeners } = renderAuth({ isLogin: true, platform });
    const [logoSpace] = nodes(tree, 'Animated.View');
    const [logo] = nodes(tree, 'Animated.Image');
    const { height } = logoSpace.style[1];
    const { opacity, transform: [{ translateY }] } = logo.style[1];
    assert.ok(height() > 0);
    assert.equal(opacity(), 1);

    listeners.get(`keyboard${event}Show`)();
    assert.equal(height(), 0);
    assert.equal(opacity(), 0);
    assert.ok(translateY() > 0);

    listeners.get(`keyboard${event}Hide`)();
    assert.ok(height() > 0);
    assert.equal(opacity(), 1);
    assert.equal(translateY(), 0);
  });
}

function nodes(tree, type) {
  if (!tree || typeof tree !== 'object') return [];
  const children = [tree.props?.children].flat(Infinity).flatMap(child => nodes(child, type));
  return tree.type === type ? [tree.props, ...children] : children;
}

for (const [isLogin, button, method, autoComplete] of [
  [true, 'Sign in', 'signIn', 'current-password'],
  [false, 'Create account', 'signUp', 'new-password'],
]) {
  test(`${button} renders immediately and calls the correct auth action`, async () => {
    const blank = renderAuth({ isLogin }).tree;
    const blankButton = nodes(blank, 'TouchableOpacity').find(props => props.accessibilityLabel === button);
    assert.equal(blankButton.disabled, true);

    const { tree, calls } = renderAuth({ isLogin, email: ' demo@example.test ', password: 'demo-password' });
    const [email, password] = nodes(tree, 'TextInput');
    assert.equal(email.keyboardType, 'email-address');
    assert.equal(email.editable, true);
    assert.equal(password.editable, true);
    assert.equal(password.secureTextEntry, true);
    assert.equal(password.autoComplete, autoComplete);
    assert.equal(nodes(tree, 'ScrollView').length, 1);

    const submit = nodes(tree, 'TouchableOpacity').find(props => props.accessibilityLabel === button);
    assert.equal(submit.disabled, false);
    await submit.onPress();
    assert.deepEqual(calls, [{ method, args: ['demo@example.test', 'demo-password', undefined, true] }]);
  });
}
