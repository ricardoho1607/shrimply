const assert = require('node:assert/strict');
const { test, after } = require('node:test');
const fs = require('node:fs');
const ts = require('typescript');
require('../../../scripts/register-typescript.cjs');
const treatment = require('../../../shared/treatmentMix.ts');
const finance = require('../../../shared/financeIntegrity.ts');
const financeSync = require('../../../shared/financeSync.ts');
const dates = require('../../../shared/farmDate.ts');
const { initializeApp, deleteApp } = require('firebase/app');
const firestore = require('firebase/firestore');
const app = initializeApp({ projectId: 'demo-treatment-save' }, 'treatment-save-test');
const db = firestore.getFirestore(app);
after(() => deleteApp(app));
function harness() {
  const documents = new Map([['companies/company/additives/ingredient', { additiveName: 'Mineral', unit: 'kg', totalStock: 100, totalCost: 1000, stockInHistory: [{ id: 'purchase', quantity: 100, price: 10, date: '2026-09-01' }], usageHistory: [] }]]);
  let writes = 0;
  const runTransaction = async (_db, work) => {
    const batch = firestore.writeBatch(db); const pending = []; let writing = false;
    await work({
      get: async ref => { assert.equal(writing, false); const data = documents.get(ref.path); return { exists: () => !!data, data: () => data }; },
      set: (ref, data) => { writing = true; batch.set(ref, data); pending.push({ ref, data }); },
      update: (ref, data) => { writing = true; batch.update(ref, data); pending.push({ ref, data }); },
    });
    for (const { ref, data } of pending) {
      const previous = documents.get(ref.path) || {};
      const applied = Object.fromEntries(Object.entries(data).map(([key, value]) => [key, value?._methodName === 'arrayUnion' ? [...(previous[key] || []), ...value._elements] : value]));
      documents.set(ref.path, { ...previous, ...applied }); writes++;
    }
  };
  const compiled = ts.transpileModule(fs.readFileSync(__dirname + '/treatmentMixInventory.ts', 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exports = {};
  new Function('require', 'exports', compiled)(name => ({ 'firebase/firestore': { ...firestore, runTransaction }, '../../../shared/farmDate': dates, '../../../shared/treatmentMix': treatment, './firebase': { db } })[name], exports);
  const input = { name: 'Mix', yieldLiters: 100, components: [{ additiveId: 'ingredient', additiveName: 'Mineral', quantity: 10, unit: 'kg' }], operationId: 'stable-mix' };
  const { createMix, makeMixBatch, updateMixRecipe } = exports;
  return {
    ...exports, input, documents,
    createTreatmentMix: (company, { name, operationId, ...recipe }) => createMix(company, 'treatmentMix', { name, recipe, operationId }),
    makeTreatmentMixBatch: (company, id, timeZone, operationId, expected) => makeMixBatch(company, id, 'treatmentMix', timeZone, operationId, expected),
    updateTreatmentMixIngredients: (company, id, recipe, components) => {
      const name = documents.get(`companies/${company}/additives/${id}`).additiveName;
      return updateMixRecipe(company, id, 'treatmentMix', { name, recipe }, { name, recipe: { ...recipe, components } });
    },
    get writes() { return writes; },
  };
}

test('first mix retry does not deduct ingredients or create stock twice', async () => {
  const h = harness(); const id = await h.createTreatmentMix('company', h.input);
  await h.createTreatmentMix('company', h.input);
  assert.equal(id, 'stable-mix'); assert.equal(h.writes, 2);
  assert.equal(h.documents.get('companies/company/additives/ingredient').totalStock, 90);
});

test('batch retry adds one batch and deducts ingredients once', async () => {
  const h = harness(); await h.createTreatmentMix('company', h.input);
  await h.makeTreatmentMixBatch('company', 'stable-mix', undefined, 'batch-operation');
  await h.makeTreatmentMixBatch('company', 'stable-mix', undefined, 'batch-operation');
  assert.equal(h.writes, 4); assert.equal(h.documents.get('companies/company/additives/ingredient').totalStock, 80);
  assert.equal(h.documents.get('companies/company/additives/stable-mix').totalStock, 200);
});

test('treatment retry deducts mix once', async () => {
  const h = harness(); await h.createTreatmentMix('company', h.input);
  const pond = { id: 'c6', name: 'C6', areaM2: 1000 };
  await h.useTreatmentMix('company', 'stable-mix', pond, 1, undefined, '', 'treatment-operation');
  await h.useTreatmentMix('company', 'stable-mix', pond, 1, undefined, '', 'treatment-operation');
  assert.equal(h.writes, 3);
  assert.equal(h.documents.get('companies/company/additives/stable-mix').usageHistory.length, 1);
});

test('duplicate recipe ingredients reject before stock writes', async () => {
  const h = harness(); h.input.components.push({ ...h.input.components[0] });
  await assert.rejects(h.createTreatmentMix('company', h.input), /only be included once/); assert.equal(h.writes, 0);
});

test('ingredient edits preserve existing batches and stock, and the next batch uses the new recipe', async () => {
  const h = harness();
  const id = await h.createTreatmentMix('company', { ...h.input, notes: 'Original recipe notes' });
  const mixPath = `companies/company/additives/${id}`;
  const ingredientPath = 'companies/company/additives/ingredient';
  const replacementPath = 'companies/company/additives/replacement';
  const firstBatch = h.documents.get(mixPath);
  const originalIngredient = h.documents.get(ingredientPath);
  const replacement = {
    additiveName: 'Replacement', unit: 'L', totalStock: 5, totalCost: 25,
    stockInHistory: [{ id: 'purchase', quantity: 5, price: 5, date: '2026-09-01' }], usageHistory: [],
  };
  h.documents.set(replacementPath, replacement);
  const components = [{ additiveId: 'replacement', additiveName: 'Replacement', quantity: 6, unit: 'L' }];
  await h.updateTreatmentMixIngredients('company', id, firstBatch.treatmentMixRecipe, components);

  const saved = h.documents.get(mixPath);
  assert.equal(h.writes, 3);
  assert.deepEqual(saved, {
    ...firstBatch, lastUpdated: saved.lastUpdated,
    treatmentMixRecipe: { ...firstBatch.treatmentMixRecipe, components },
  });
  assert.deepEqual(h.documents.get(ingredientPath), originalIngredient);
  assert.deepEqual(h.documents.get(replacementPath), replacement);
  await assert.rejects(h.makeTreatmentMixBatch('company', id, undefined, 'stale-batch', firstBatch.treatmentMixRecipe), /recipe changed/);
  await assert.rejects(h.makeTreatmentMixBatch('company', id, undefined, 'new-batch', saved.treatmentMixRecipe), /Insufficient stock/);
  assert.equal(h.writes, 3);

  h.documents.set(replacementPath, { ...replacement, totalStock: 10, totalCost: 50, stockInHistory: [{ quantity: 10, price: 5 }] });
  await h.makeTreatmentMixBatch('company', id, undefined, 'new-batch', saved.treatmentMixRecipe);
  assert.deepEqual(h.documents.get(ingredientPath), originalIngredient);
  assert.equal(h.documents.get(replacementPath).totalStock, 4);
  const updatedMix = h.documents.get(mixPath);
  assert.deepEqual(updatedMix.stockInHistory[0], firstBatch.stockInHistory[0]);
  assert.deepEqual(updatedMix.stockInHistory[1].components, [{ ...components[0], unitPrice: 5, totalCost: 30 }]);
});

test('a stale edit or a changed ingredient unit cannot overwrite the recipe', async () => {
  const h = harness();
  const id = await h.createTreatmentMix('company', h.input);
  const mixPath = `companies/company/additives/${id}`;
  const before = h.documents.get(mixPath).treatmentMixRecipe;
  const firstEdit = [{ ...h.input.components[0], quantity: 12 }];
  await h.updateTreatmentMixIngredients('company', id, before, firstEdit);
  await assert.rejects(h.updateTreatmentMixIngredients('company', id, before, h.input.components), /recipe changed/);
  const after = h.documents.get(mixPath).treatmentMixRecipe;
  await assert.rejects(h.updateTreatmentMixIngredients('company', id, after, [{ ...firstEdit[0], unit: 'L' }]), /unit changed/);
  assert.deepEqual(h.documents.get(mixPath).treatmentMixRecipe.components, firstEdit);
  assert.equal(h.writes, 3);
});

test('a pond-free treatment mix can be renamed and removed after its stock is used', async () => {
  const h = harness();
  const id = await h.createTreatmentMix('company', h.input);
  const path = `companies/company/additives/${id}`;
  const original = h.documents.get(path);
  const expected = { name: original.additiveName, recipe: original.treatmentMixRecipe };
  const revised = { name: 'Ionisation', recipe: { ...expected.recipe, yieldLiters: 125, notes: 'New recipe' } };
  await h.updateMixRecipe('company', id, 'treatmentMix', expected, revised);
  await assert.rejects(h.updateMixRecipe('company', id, 'treatmentMix', expected, revised), /recipe changed/);
  const edited = h.documents.get(path);
  assert.equal(edited.additiveName, 'Ionisation');
  assert.equal(edited.treatmentMixRecipe.yieldLiters, 125);
  assert.deepEqual(edited.stockInHistory, original.stockInHistory);
  assert.equal(edited.totalStock, 100);
  await assert.rejects(h.archiveTreatmentMix('company', id), /remaining stock/);
  await h.useTreatmentMix('company', id, { id: 'p1', name: 'Pond 1', areaM2: 1000 }, 100);
  const consumed = h.documents.get(path);
  await h.archiveTreatmentMix('company', id);
  await h.archiveTreatmentMix('company', id);
  const archived = h.documents.get(path);
  assert.equal(archived.archived, true);
  assert.deepEqual(archived.stockInHistory, consumed.stockInHistory);
  assert.deepEqual(archived.usageHistory, consumed.usageHistory);
  await assert.rejects(h.makeTreatmentMixBatch('company', id), /Mix not found/);
  assert.equal(h.writes, 5);
});

test('prepare feed and additive ingredients as kg of feed inventory and transfer their value once', async () => {
  const h = harness();
  const feedPath = 'companies/company/feeds/ingredient';
  const additivePath = 'companies/company/additives/ingredient';
  // Same item ID in each collection. The feed has been used at its average inventory cost.
  h.documents.set(feedPath, {
    feedName: 'Grower', unit: 'kg', totalStock: 25, totalCost: 500,
    stockInHistory: [{ quantity: 20, price: 10 }, { quantity: 10, price: 40 }],
    usageHistory: [{ quantity: 5, totalCost: 100 }],
  });
  const recipe = { yieldKg: 11, components: [
    { ...h.input.components[0], quantity: 1 },
    { collection: 'feeds', additiveId: 'ingredient', additiveName: 'Grower', quantity: 10, unit: 'kg' },
  ] };
  const input = { name: 'Grower mix', recipe, operationId: 'prepared-feed' };
  const path = 'companies/company/feeds/prepared-feed';
  await h.createMix('company', 'feedMix', input);
  await h.createMix('company', 'feedMix', input);
  const feed = h.documents.get(path);
  assert.equal(feed.feedName, 'Grower mix');
  assert.equal(feed.inventoryKind, 'feedMix');
  assert.equal(feed.unit, 'kg');
  assert.equal(feed.totalStock, 11);
  assert.equal(feed.totalCost, 210);
  assert.equal(feed.stockInHistory[0].quantity, 11);
  assert.equal(feed.stockInHistory[0].unit, 'kg');
  assert.equal(h.documents.get(feedPath).totalStock, 15);
  assert.equal(h.documents.get(feedPath).totalCost, 300);
  assert.equal(h.documents.get(additivePath).totalStock, 99);
  assert.ok(finance.isInventoryTransfer(h.documents.get(feedPath).usageHistory.at(-1)));
  assert.deepEqual(financeSync.buildInventoryLedgerEntries(feed.id, feed, 'feed'), []);

  await h.makeMixBatch('company', feed.id, 'feedMix', undefined, 'second', feed.feedMixRecipe);
  assert.equal(h.documents.get(path).totalStock, 22);
  assert.equal(h.documents.get(path).totalCost, 420);
  assert.equal(h.documents.get(feedPath).totalStock, 5);
  await assert.rejects(h.makeMixBatch('company', feed.id, 'feedMix', undefined, 'short'), /Insufficient stock/);
  assert.equal(h.writes, 6);
});

test('feed batches reject an invalid weight or a prepared mix as an ingredient', async () => {
  const h = harness();
  const input = { name: 'Feed Mix', recipe: { yieldKg: 0, components: h.input.components }, operationId: 'mix' };
  await assert.rejects(h.createMix('company', 'feedMix', input), /Final mix weight/);
  input.recipe.yieldKg = 10;
  await h.createMix('company', 'feedMix', input);
  const ingredient = { collection: 'feeds', additiveId: 'mix', additiveName: 'Feed Mix', quantity: 5, unit: 'kg' };
  await assert.rejects(h.createMix('company', 'feedMix', {
    name: 'Nested mix', recipe: { yieldKg: 5, components: [ingredient] }, operationId: 'nested',
  }), /Prepared mixes cannot be recipe ingredients/);
  assert.equal(h.writes, 2);
});
