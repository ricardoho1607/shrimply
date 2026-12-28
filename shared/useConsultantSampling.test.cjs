const assert = require('node:assert/strict');
const test = require('node:test');
const { loadModule } = require('../scripts/test-module.cjs');

function sampling() {
  const state = [];
  let index;
  const react = {
    useState(initial) {
      const i = index++;
      state[i] ??= initial;
      return [state[i], next => {
        state[i] = typeof next === 'function' ? next(state[i]) : next;
      }];
    },
  };
  const { useConsultantSampling } = loadModule('shared/useConsultantSampling.ts', { react });
  return (model, farm) => {
    index = 0;
    return useConsultantSampling(model, farm, 'en');
  };
}

const pond = (id, name, blockName) => ({ id, name, blockName, active: true, farmDate: '2026-01-15' });
const ponds = Object.freeze([
  pond('a', 'Pond 10', 'Block 2'), pond('b', 'Pond 02', 'Block 2'),
  pond('c', '池塘 10', 'Block 10'), pond('d', '池塘 3', 'Block 10'),
  pond('e', 'Pond 2', 'Block 2'), pond('f', 'Å 7'), pond('g', 'บ่อ 1', ''),
]);
const expected = [...ponds].sort((a, b) =>
  (a.blockName || '').localeCompare(b.blockName || '') ||
  a.name.localeCompare(b.name, undefined, { numeric: true }));

test('sampling keeps block order and numeric ties with one lazy collator per render', t => {
  const render = sampling();
  const original = Intl.Collator;
  const spy = t.mock.method(Intl, 'Collator', function (...args) {
    return new original(...args);
  });
  render({}, { permissions: {}, ponds: [ponds[0], ponds[2]] });
  assert.equal(spy.mock.callCount(), 0);
  for (let i = 1; i <= 2; i++) {
    assert.deepEqual(render({}, { permissions: {}, ponds }).ponds, expected);
    assert.equal(spy.mock.callCount(), i);
  }
});

test('sampling preserves mixed language ordering without Intl.Collator', t => {
  const render = sampling();
  t.mock.property(Intl, 'Collator', undefined);
  assert.deepEqual(render({}, { permissions: {}, ponds }).ponds, expected);
});

test('workspace refresh exports only still active selections in the new order', async () => {
  const render = sampling();
  const client = { companyId: 'farm', permissions: { exportReports: true }, ponds };
  const exported = [];
  const model = {
    workspace: { clients: [client] },
    clearError() {},
    async exportSampling(company, ids) { exported.push([company, ...ids]); },
  };
  render(model).openFor(client);
  render(model).toggle('b');
  model.workspace.clients = [{ ...client, ponds: [
    pond('a', 'Pond 1'), { ...ponds[2], active: false }, pond('e', 'Pond 12'),
    pond('new', 'Pond 3'), pond('b', 'Pond 4'), pond('d', 'Pond 5'),
  ] }];
  const refreshed = render(model);
  assert.equal(refreshed.count, 3);
  assert.equal(refreshed.all, false);
  await refreshed.submit();
  assert.deepEqual(exported, [['farm', 'a', 'd', 'e']]);
});
