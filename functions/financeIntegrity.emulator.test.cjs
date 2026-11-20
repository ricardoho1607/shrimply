const fs = require('node:fs');
const path = require('node:path');
const { test, before, after, beforeEach } = require('node:test');
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const { doc, setDoc, updateDoc, deleteDoc, writeBatch, runTransaction } = require('firebase/firestore');
let env;
before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-shrimply-finance-integrity', firestore: { rules: fs.readFileSync(path.join(__dirname, '../firestore.rules'), 'utf8') } }); });
after(async () => env?.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/owner'), { companyId: 'farm', role: 'owner' });
    await setDoc(doc(db, 'companies/farm'), { ownerId: 'owner', teamMembers: ['owner', 'operator'], businessSize: 'enterprise' });
    await setDoc(doc(db, 'users/operator'), { companyId: 'farm', role: 'manager', permissionOverrides: { manageFeedInventory: true, manageHarvests: true, manageFinance: false, viewFinance: false, viewFarm: true } });
  });
});
const dbFor = uid => env.authenticatedContext(uid).firestore();
const purchase = { companyId: 'farm', sourceKind: 'inventory', sourceId: 'feed', sourceCollection: 'feeds', sourceLineId: 'stock', sourceStockIndex: 0, reference: 'INVENTORY-feed-feed-stock', date: '2026-09-09', amount: 100 };
const expenseId = 'sync_INVENTORY-feed-feed-stock';
test('operator can atomically save inventory and source-matched expense without finance read access', async () => {
  const db = dbFor('operator'); const batch = writeBatch(db);
  batch.set(doc(db, 'companies/farm/feeds/feed'), { companyId: 'farm', stockInHistory: [{ id: 'stock', quantity: 10, price: 10 }], usageHistory: [], financeEntries: { [expenseId]: { reference: purchase.reference, date: purchase.date, amount: 100, voided: false } } });
  batch.set(doc(db, 'companies/farm/expenses', expenseId), purchase);
  await assertSucceeds(batch.commit());
  await assertFails(updateDoc(doc(db, 'companies/farm/expenses', expenseId), { amount: 200 }));
  await assertFails(updateDoc(doc(db, 'companies/farm/feeds/feed'), { stockInHistory: [{ id: 'stock', quantity: 20, price: 10 }] }));
  await assertFails(updateDoc(doc(db, 'companies/farm/feeds/feed'), { stockInHistory: [{ id: 'stock', quantity: 10, price: 10 }, { id: 'unlinked', quantity: 10, price: 10 }] }));
  await assertFails(deleteDoc(doc(db, 'companies/farm/feeds/feed')));
  await assertFails(deleteDoc(doc(dbFor('owner'), 'companies/farm/expenses', expenseId)));
  await assertSucceeds(updateDoc(doc(dbFor('owner'), 'companies/farm/expenses', expenseId), { settlements: [{ id: 'p', amount: 40, date: '2026-09-10' }] }));
});
test('fake source references and cross-company sources fail', async () => {
  const db = dbFor('operator');
  await assertFails(setDoc(doc(db, 'companies/farm/expenses', expenseId), purchase));
  await assertFails(setDoc(doc(db, 'companies/another/expenses', expenseId), { ...purchase, companyId: 'another' }));
});
test('harvest creation and void preserve source and ledger while forbidding detached deletes', async () => {
  const db = dbFor('operator'); const ref = doc(db, 'companies/farm/harvestRecords/h1'); const ledger = doc(db, 'companies/farm/revenues/sync_HARVEST-h1');
  const entry = { id: 'sync_HARVEST-h1', reference: 'HARVEST-h1', date: '2026-09-09', amount: 50, voided: false };
  const batch = writeBatch(db);
  batch.set(ref, { id: 'h1', date: entry.date, ponds: [{ biomass: 10, price: 5 }], financeEntry: entry });
  batch.set(ledger, { ...entry, companyId: 'farm', sourceKind: 'harvest', sourceId: 'h1' });
  await assertSucceeds(batch.commit());
  await assertFails(updateDoc(ref, { ponds: [{ biomass: 100, price: 5 }] }));
  await assertFails(updateDoc(ref, { date: '2026-09-10' }));
  await assertFails(updateDoc(ref, { voided: true, financeEntry: { ...entry, voided: true } }));
  await assertFails(deleteDoc(ref)); await assertFails(deleteDoc(ledger));
  const replacementRef = doc(db, 'companies/farm/harvestRecords/h2');
  const replacementLedger = doc(db, 'companies/farm/revenues/sync_HARVEST-h2');
  const replacementEntry = { id: 'sync_HARVEST-h2', reference: 'HARVEST-h2', date: '2026-09-10', amount: 72, voided: false };
  const correction = writeBatch(db);
  correction.update(ref, { voided: true, financeEntry: { ...entry, voided: true } });
  correction.update(ledger, { voided: true });
  correction.set(replacementRef, { id: 'h2', correctedFromHarvestId: 'h1', date: replacementEntry.date, ponds: [{ biomass: 12, price: 6 }], financeEntry: replacementEntry });
  correction.set(replacementLedger, { ...replacementEntry, companyId: 'farm', sourceKind: 'harvest', sourceId: 'h2' });
  await assertSucceeds(correction.commit());
});
test('manual entries remain editable by finance managers and operators cannot alter payments', async () => {
  const db = dbFor('owner'); const ref = doc(db, 'companies/farm/expenses/manual');
  await assertSucceeds(setDoc(ref, { reference: '', amount: 10, category: 'Repairs' }));
  await assertSucceeds(updateDoc(ref, { amount: 20 }));
  await assertFails(updateDoc(doc(dbFor('operator'), 'companies/farm/expenses/manual'), { settlements: [] }));
  await assertSucceeds(deleteDoc(ref));
});

test('feed batches add kg stock without a purchase expense and allow normal feed usage', async () => {
  const db = dbFor('operator');
  const rawFeed = doc(db, 'companies/farm/feeds/raw');
  const mix = doc(db, 'companies/farm/feeds/mix');
  await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), rawFeed.path), {
    feedName: 'Grower', totalStock: 20, totalCost: 200, usageHistory: [],
  }));
  const stock = { id: 'batch-1', quantity: 5, price: 10, unit: 'kg', source: 'treatmentMixProduction' };
  const recipe = { yieldKg: 5, components: [{ collection: 'feeds', additiveId: 'raw', quantity: 5, unit: 'kg' }] };
  const prepared = {
    id: 'mix', companyId: 'farm', feedName: 'Grower mix', inventoryKind: 'feedMix',
    unit: 'kg', feedMixRecipe: recipe, stockInHistory: [stock], usageHistory: [], totalStock: 5, totalCost: 50,
  };
  const batch = writeBatch(db);
  batch.update(rawFeed, { totalStock: 15, totalCost: 150, usageHistory: [{
    quantity: 5, totalCost: 50, source: 'treatmentMixProduction', treatmentMixId: 'mix',
  }] });
  batch.set(mix, prepared);
  await assertSucceeds(batch.commit());
  await assertSucceeds(updateDoc(mix, {
    stockInHistory: [stock, { ...stock, id: 'batch-2' }], totalStock: 10, totalCost: 100,
  }));
  await assertSucceeds(updateDoc(mix, {
    totalStock: 8, totalCost: 80, usageHistory: [{ id: 'daily-usage', quantity: 2, totalCost: 20, pondId: 'p1' }],
  }));
  await assertFails(updateDoc(mix, { unit: 'L' }));
  await assertFails(updateDoc(mix, { stockInHistory: [stock], totalStock: 5 }));
  await assertFails(updateDoc(doc(dbFor('outsider'), mix.path), { totalStock: 9 }));
  await assertFails(setDoc(doc(db, 'companies/farm/additives/mix'), prepared));
  await assertFails(setDoc(doc(db, 'companies/farm/feeds/mix-invalid'), {
    ...prepared, id: 'mix-invalid', feedMixRecipe: { ...recipe, yieldKg: 0 },
  }));
  await assertFails(setDoc(doc(db, 'companies/farm/feeds/ordinary'), {
    ...prepared, id: 'ordinary', inventoryKind: 'treatmentMix',
  }));
});

test('treatment mixes can be edited and archived at zero stock while retaining history', async () => {
  const db = dbFor('operator');
  const mix = doc(db, 'companies/farm/additives/treatment');
  const stock = { id: 'batch-1', quantity: 5, price: 10, unit: 'L', source: 'treatmentMixProduction' };
  await assertSucceeds(setDoc(mix, {
    additiveName: 'Ionisation', inventoryKind: 'treatmentMix',
    stockInHistory: [stock], usageHistory: [], totalStock: 5, totalCost: 50,
  }));
  await assertSucceeds(updateDoc(mix, { additiveName: 'Ionisation 2' }));
  await assertFails(updateDoc(mix, { archived: true }));
  await assertSucceeds(updateDoc(mix, {
    totalStock: 0, totalCost: 0, usageHistory: [{ id: 'application', quantity: 5, totalCost: 50, pondId: 'p1' }],
  }));
  await assertSucceeds(updateDoc(mix, { archived: true }));
  await assertFails(deleteDoc(mix));
  await assertFails(updateDoc(mix, {
    archived: false, stockInHistory: [stock, { ...stock, id: 'batch-2' }], totalStock: 5, totalCost: 50,
  }));
});
