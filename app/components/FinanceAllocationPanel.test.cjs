const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const ts = require('typescript');
require('../../scripts/register-typescript.cjs');
const { getFinanceAllocationCopy } = require('../../shared/financeAllocationCopy.ts');
const { buildProductionAllocation } = require('../../shared/financeExpenseAllocation.ts');
const copy = getFinanceAllocationCopy('en');

function mount(props) {
  const state = [];
  let cursor;
  const mocks = {
    react: { useState(initial) {
      const index = cursor++;
      state[index] ??= initial;
      return [state[index], value => { state[index] = value; }];
    } },
    'react-native': {
      View: 'View', Modal: 'Modal', ScrollView: 'ScrollView', Text: 'Text', TextInput: 'Input',
      TouchableOpacity: 'Button', KeyboardAvoidingView: 'Keyboard', Platform: { OS: 'ios' },
      StyleSheet: { create: styles => styles },
    },
    'react-native-safe-area-context': { SafeAreaView: 'SafeArea' },
    '../../constants/Colors': { farmSurfaceColors: {} },
  };
  const code = ts.transpileModule(fs.readFileSync(__dirname + '/FinanceAllocationPanel.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const api = {};
  new Function('require', 'exports', code)(name => mocks[name] ?? require(name), api);
  return (dismissing = false) => {
    cursor = 0;
    const nodes = [];
    function visit(element) {
      if (Array.isArray(element)) return element.forEach(visit);
      if (!element?.props) return;
      const { type, props } = element;
      if (typeof type === 'function') return visit(type(props));
      nodes.push({ type, ...props });
      if (type !== 'Modal' || props.visible || dismissing) visit(props.children);
    }
    visit(api.default(props));
    return nodes;
  };
}

test('closed allocation forms never read selector rows while amounts change', () => {
  for (const method of ['pl_quantity', 'active_pond_area']) {
    const pond = { id: 'p', pondName: 'A', cycleId: 'c', initialPopulation: 100, pondArea: 20 };
    const props = { method, copy, selectedIds: ['p'], quantities: {},
      ponds: [{ ...pond, get pondName() { assert.fail('closed selector read a pond'); } }] };
    const render = mount(props);
    for (const amount of [1, 12, 123]) {
      props.preview = buildProductionAllocation(amount, method, [pond], {}, 2);
      assert.equal(render().find(node => node.type === 'Modal').visible, false);
    }
  }
});

test('pond search, selection, dismissal and reopening use current props', () => {
  const props = {
    method: 'pl_quantity', copy, preview: { error: 'invalidAmount' }, quantities: {}, selectedIds: ['a'],
    ponds: ['a', 'b'].map(id => ({ id, pondName: id, cycleId: 'C1', blockName: 'North', initialPopulation: 50 })),
    onSelection(ids) { props.selectedIds = ids; },
    onQuantity(id, value) { props.quantities[id] = value; },
  };
  const render = mount(props);
  const button = text => render().find(n => n.accessibilityRole === 'button' && n.children.props.children === text);
  const label = text => render().find(n => n.accessibilityLabel === text);
  const open = () => render().find(n => n.type === 'Button').onPress();
  open();
  assert.equal(label('a, C1').accessibilityState.checked, true);
  assert.equal(label('a PL quantity').value, '50');
  label('a PL quantity').onChangeText('90');
  assert.equal(label('a PL quantity').value, '90');
  label(copy.search).onChangeText('B');
  assert.equal(label('a, C1'), undefined);
  button(copy.selectBlock).onPress();
  assert.deepEqual(props.selectedIds, ['a', 'b']);
  button(copy.clearBlock).onPress();
  assert.deepEqual(props.selectedIds, ['a']);
  label('b, C1').onPress();
  assert.deepEqual(props.selectedIds, ['a', 'b']);
  button(copy.done).onPress();
  assert.equal(label('b, C1'), undefined);
  assert.ok(render(true).some(n => n.accessibilityLabel === 'b, C1'));
  props.ponds = [{ id: 'z', pondName: 'West', cycleId: 'C2' }];
  props.selectedIds = ['z'];
  props.quantities = { z: 72 };
  open();
  assert.equal(label(copy.search).value, '');
  assert.equal(label('West PL quantity').value, '72');
  assert.equal(label('b, C1'), undefined);
  label(copy.close).onPress();
  assert.equal(label(copy.search), undefined);
  open();
  const modal = render().find(n => n.type === 'Modal');
  assert.equal(modal.animationType, 'slide');
  modal.onRequestClose();
  assert.equal(label(copy.search), undefined);
});
