import {
  Timestamp,
  arrayUnion,
  collection,
  doc,
  runTransaction,
  serverTimestamp,
  type Transaction,
} from 'firebase/firestore';
import { getFarmDateKey } from '../../../shared/farmDate';
import { bindFeedSupplementInventory } from '../../../shared/feedSupplementOperations';
import {
  ASSUMED_POND_DEPTH_METERS,
  calculateFifoConsumption,
  calculateTreatmentDoseLiters,
  isFeedSupplementMix,
  roundInventoryCost,
  roundInventoryQuantity,
} from '../../../shared/treatmentMix';
import { db } from './firebase';

export { latestActiveFeedMixBatch } from '../../../shared/feedSupplementOperations';

export const { reverseFeedMixBatch, applyFeedSupplementMix, archiveFeedMix } = bindFeedSupplementInventory(db, {
  arrayUnion, collection, doc, runTransaction, serverTimestamp, Timestamp,
});

export interface TreatmentMixComponent {
  additiveId: string;
  additiveName: string;
  quantity: number;
  unit: string;
  collection?: 'feeds';
}

export interface TreatmentMixRecipe {
  yieldLiters: number;
  components: TreatmentMixComponent[];
  notes?: string;
}

export type MixRecipe = TreatmentMixRecipe | {
  yieldKg: number;
  components: TreatmentMixComponent[];
  notes?: string;
};

export type MixKind = 'treatmentMix' | 'feedMix';

const mixCollection = (kind: MixKind) => kind === 'feedMix' ? 'feeds' : 'additives';
export const mixYield = (recipe?: MixRecipe) => recipe ? ('yieldKg' in recipe ? recipe.yieldKg : recipe.yieldLiters) : 0;
export const ingredientKey = (component: { collection?: 'feeds'; additiveId: string }) =>
  `${component.collection ?? 'additives'}:${component.additiveId}`;

export interface TreatmentMixInventoryItem {
  id: string;
  companyId: string;
  itemName: string;
  additiveName?: string;
  category: string;
  feedName?: string;
  archived?: boolean;
  inventoryKind?: 'additive' | MixKind;
  feedMixRecipe?: Extract<MixRecipe, { yieldKg: number }>;
  treatmentMixRecipe?: TreatmentMixRecipe;
  unit?: string;
  stockInHistory: Array<{ id?: string; source?: string; voided?: boolean; quantity: number; price: number; totalCost?: number; [key: string]: unknown }>;
  usageHistory: Array<{ source?: string; pondName?: string; feedSupplementApplication?: boolean; quantity: number; [key: string]: unknown }>;
  totalStock: number;
  totalCost: number;
  [key: string]: unknown;
}

export const mixRecipe = (item?: TreatmentMixInventoryItem) => item?.feedMixRecipe ?? item?.treatmentMixRecipe;

type ProduceInput = {
  kind: MixKind;
  companyId: string;
  treatmentMixId: string;
  treatmentMixName?: string;
  recipe?: MixRecipe;
  expectedRecipe?: MixRecipe;
  createNew: boolean;
  operationId?: string;
  timeZone?: string;
};

const sameRecipe = (left: MixRecipe, right: MixRecipe) =>
  ('yieldKg' in left) === ('yieldKg' in right)
  && mixYield(left) === mixYield(right)
  && left.notes === right.notes
  && left.components.length === right.components.length
  && left.components.every((component, index) => {
    const other = right.components[index];
    return ingredientKey(component) === ingredientKey(other)
      && component.quantity === other.quantity
      && component.unit === other.unit;
  });

const recipeChangedMessage = 'The recipe changed. Close this dialog and reopen it to review the latest ingredients.';

const inventoryName = (item: TreatmentMixInventoryItem) => item.feedName || item.additiveName || item.itemName;

const validateRecipe = (kind: MixKind, recipe: MixRecipe) => {
  const quantity = roundInventoryQuantity(mixYield(recipe));
  if (!Number.isFinite(quantity) || quantity <= 0 || (kind === 'feedMix') !== ('yieldKg' in recipe)) {
    throw new Error(kind === 'feedMix' ? 'Final mix weight must be greater than zero' : 'Final mix volume must be greater than zero');
  }
  const components = recipe.components;
  if (!components.length || components.some(component => !Number.isFinite(component.quantity) || roundInventoryQuantity(component.quantity) <= 0)) {
    throw new Error('Select at least one ingredient and enter a positive quantity for each.');
  }
  if (new Set(components.map(ingredientKey)).size !== components.length) {
    throw new Error('Each ingredient can only be included once');
  }
  if (kind === 'treatmentMix' && components.some(component => component.collection)) {
    throw new Error('Treatment mixes use additive ingredients only.');
  }
  return quantity;
};

const recipeFields = (recipe: MixRecipe, quantity: number, components: TreatmentMixComponent[]) => {
  const details = { components, ...(recipe.notes?.trim() ? { notes: recipe.notes.trim() } : {}) };
  return 'yieldKg' in recipe
    ? { feedMixRecipe: { yieldKg: quantity, ...details } }
    : { treatmentMixRecipe: { yieldLiters: quantity, ...details } };
};

const readIngredients = (tx: Transaction, companyId: string, recipe: MixRecipe) =>
  Promise.all(recipe.components.map(async component => {
    const ref = doc(db, 'companies', companyId, component.collection ?? 'additives', component.additiveId);
    const snapshot = await tx.get(ref);
    const item = snapshot.data() as TreatmentMixInventoryItem | undefined;
    if (!item || item.archived) throw new Error(`${component.additiveName} is no longer available`);
    if (item.inventoryKind === 'treatmentMix' || item.inventoryKind === 'feedMix') {
      throw new Error('Prepared mixes cannot be recipe ingredients.');
    }
    const unit = item.unit || 'kg';
    if (unit !== component.unit) throw new Error(`${inventoryName(item)} unit changed from ${component.unit} to ${unit}`);
    return { ref, item, component: { ...component, additiveName: inventoryName(item) } };
  }));

export const updateMixRecipe = async (
  companyId: string,
  mixId: string,
  kind: MixKind,
  expected: { name: string; recipe: MixRecipe },
  input: { name: string; recipe: MixRecipe },
) => {
  const name = input.name.trim();
  if (!name) throw new Error('Mix name is required');
  const quantity = validateRecipe(kind, input.recipe);
  const mixRef = doc(db, 'companies', companyId, mixCollection(kind), mixId);
  await runTransaction(db, async tx => {
    const mix = (await tx.get(mixRef)).data() as TreatmentMixInventoryItem | undefined;
    if (mix?.inventoryKind !== kind || mix.archived) throw new Error('Mix not found');
    const currentRecipe = mixRecipe(mix);
    if (!currentRecipe || !sameRecipe(currentRecipe, expected.recipe) || inventoryName(mix) !== expected.name) {
      throw new Error(recipeChangedMessage);
    }
    if (kind === 'feedMix' && 'yieldKg' in input.recipe && mix.totalStock > 0
        && isFeedSupplementMix(mix) !== isFeedSupplementMix({ inventoryKind: kind, feedMixRecipe: input.recipe })) {
      throw new Error('Use or undo the current batches before changing how this mix is logged.');
    }
    const ingredients = await readIngredients(tx, companyId, input.recipe);
    tx.update(mixRef, {
      [kind === 'feedMix' ? 'feedName' : 'additiveName']: name,
      ...recipeFields(input.recipe, quantity, ingredients.map(({ component }) => component)),
      lastUpdated: serverTimestamp(),
    });
  });
};

export const archiveTreatmentMix = (companyId: string, mixId: string) => {
  const ref = doc(db, 'companies', companyId, 'additives', mixId);
  return runTransaction(db, async tx => {
    const mix = (await tx.get(ref)).data() as TreatmentMixInventoryItem | undefined;
    if (mix?.inventoryKind !== 'treatmentMix') throw new Error('Mix not found');
    if (mix.archived) return;
    if (mix.totalStock !== 0) throw new Error('Use the remaining stock before deleting this mix.');
    tx.update(ref, { archived: true, lastUpdated: serverTimestamp() });
  });
};

const costFeedIngredient = (item: TreatmentMixInventoryItem, quantity: number) => {
  if (!Number.isFinite(item.totalCost) || item.totalCost < 0 || !(item.totalStock > 0)) {
    throw new Error(`${inventoryName(item)} has invalid inventory cost`);
  }
  const unitPrice = item.totalCost / item.totalStock;
  const totalCost = roundInventoryCost(Math.min(item.totalCost, unitPrice * quantity));
  return {
    unitPrice: roundInventoryCost(unitPrice),
    totalCost,
    remainingCost: roundInventoryCost(item.totalCost - totalCost),
  };
};

const produceBatch = async ({ kind, companyId, treatmentMixId, treatmentMixName, recipe: requestedRecipe, expectedRecipe, createNew, timeZone, operationId }: ProduceInput) => {
  const mixRef = doc(db, 'companies', companyId, mixCollection(kind), treatmentMixId);
  const batchId = operationId || doc(collection(db, 'companies', companyId, mixCollection(kind))).id;
  const unit = kind === 'feedMix' ? 'kg' : 'L';

  await runTransaction(db, async (tx) => {
    const mixSnapshot = await tx.get(mixRef);
    if (mixSnapshot.exists() && (mixSnapshot.data().stockInHistory || []).some((entry: { id?: string }) => entry.id === batchId)) return;
    if (createNew && mixSnapshot.exists()) throw new Error('Treatment mix already exists');
    if (!createNew && !mixSnapshot.exists()) throw new Error('Treatment mix not found');
    const existingMix = mixSnapshot.exists() ? mixSnapshot.data() as TreatmentMixInventoryItem : null;
    if (existingMix && (existingMix.inventoryKind !== kind || existingMix.archived)) throw new Error('Mix not found');

    const name = (treatmentMixName || (existingMix && inventoryName(existingMix)) || '').trim();
    const recipe = requestedRecipe || mixRecipe(existingMix ?? undefined);
    if (!name || !recipe) throw new Error('Mix name and recipe are required');
    if (expectedRecipe && !sameRecipe(recipe, expectedRecipe)) throw new Error(recipeChangedMessage);
    const quantity = validateRecipe(kind, recipe);

    const deductions = await readIngredients(tx, companyId, recipe);
    const shortages = deductions.filter(({ item, component }) => (item.totalStock || 0) + 0.0005 < component.quantity);
    if (shortages.length) {
      const details = shortages.map(({ item, component }) =>
        `${component.additiveName}: need ${component.quantity} ${component.unit}, available ${item.totalStock || 0} ${component.unit}`);
      throw new Error(`Insufficient stock:\n${details.join('\n')}`);
    }

    const now = Timestamp.now();
    const date = getFarmDateKey(now.toDate(), timeZone);
    let batchCost = 0;
    const batchComponents: Array<TreatmentMixComponent & { unitPrice: number; totalCost: number }> = [];
    for (const { item, component, ref } of deductions) {
      // Feed logging uses the current inventory value per kg, including feed returns.
      const cost = component.collection === 'feeds'
        ? costFeedIngredient(item, component.quantity)
        : calculateFifoConsumption(item.stockInHistory || [], item.usageHistory || [], component.quantity);
      batchCost += cost.totalCost;
      batchComponents.push({ ...component, unitPrice: cost.unitPrice, totalCost: cost.totalCost });
      tx.update(ref, {
        usageHistory: arrayUnion({
          id: `${batchId}-${kind === 'feedMix' ? ingredientKey(component) : component.additiveId}`,
          date,
          quantity: component.quantity,
          unitPrice: cost.unitPrice,
          totalCost: cost.totalCost,
          source: 'treatmentMixProduction',
          treatmentMixId,
          treatmentMixName: name,
          batchId,
          createdAt: now,
        }),
        totalStock: roundInventoryQuantity((item.totalStock || 0) - component.quantity),
        totalCost: cost.remainingCost,
        lastUpdated: serverTimestamp(),
      });
    }

    batchCost = roundInventoryCost(batchCost);
    const stock = {
      id: batchId,
      date,
      quantity,
      price: roundInventoryCost(batchCost / quantity),
      totalCost: batchCost,
      unit,
      source: 'treatmentMixProduction',
      treatmentMixId,
      treatmentMixName: name,
      components: batchComponents,
      ...(recipe.notes ? { notes: recipe.notes } : {}),
      createdAt: now,
    };
    if (createNew) {
      tx.set(mixRef, {
        id: treatmentMixId,
        companyId,
        ...(kind === 'feedMix' ? { feedName: name, feedType: 'Other' } : { additiveName: name, category: 'Other' }),
        inventoryKind: kind,
        ...recipeFields(recipe, quantity, deductions.map(({ component }) => component)),
        unit,
        reorderLevel: 0,
        stockInHistory: [stock],
        usageHistory: [],
        totalStock: stock.quantity,
        totalCost: batchCost,
        lastUpdated: serverTimestamp(),
        createdAt: serverTimestamp(),
      });
    } else {
      tx.update(mixRef, {
        stockInHistory: arrayUnion(stock),
        totalStock: roundInventoryQuantity((existingMix?.totalStock || 0) + stock.quantity),
        totalCost: roundInventoryCost((existingMix?.totalCost || 0) + batchCost),
        lastUpdated: serverTimestamp(),
      });
    }
  });
};

export const createMix = async (
  companyId: string,
  kind: MixKind,
  input: { name: string; recipe: MixRecipe; timeZone?: string; operationId?: string },
) => {
  const path = ['companies', companyId, mixCollection(kind)] as const;
  const ref = input.operationId ? doc(db, ...path, input.operationId) : doc(collection(db, ...path));
  await produceBatch({
    kind,
    companyId,
    treatmentMixId: ref.id,
    treatmentMixName: input.name,
    recipe: input.recipe,
    createNew: true,
    timeZone: input.timeZone,
    operationId: input.operationId,
  });
  return ref.id;
};

export const makeMixBatch = (
  companyId: string, mixId: string, kind: MixKind, timeZone?: string, operationId?: string, expectedRecipe?: MixRecipe,
) => produceBatch({ kind, companyId, treatmentMixId: mixId, createNew: false, timeZone, operationId, expectedRecipe });

export const useTreatmentMix = async (
  companyId: string,
  treatmentMixId: string,
  pond: { id: string; name: string; areaM2: number; cycleId?: string; cycleName?: string; pondCycleId?: string },
  ppm: number,
  timeZone?: string,
  notes?: string,
  operationId?: string,
) => {
  const usageId = operationId || doc(collection(db, 'companies', companyId, 'treatmentMixUsage')).id;
  const dose = calculateTreatmentDoseLiters(pond.areaM2, ppm, ASSUMED_POND_DEPTH_METERS);
  const mixRef = doc(db, 'companies', companyId, 'additives', treatmentMixId);
  await runTransaction(db, async (tx) => {
    const snapshot = await tx.get(mixRef);
    if (!snapshot.exists()) throw new Error('Treatment mix not found');
    const mix = snapshot.data() as TreatmentMixInventoryItem;
    if ((mix.usageHistory || []).some(entry => entry.id === usageId)) return;
    if (mix.inventoryKind !== 'treatmentMix' || mix.archived) throw new Error('Selected item is not a treatment mix');
    if ((mix.totalStock || 0) + 0.0005 < dose.requiredMixLiters) {
      throw new Error(`Insufficient ${mix.additiveName}: need ${dose.requiredMixLiters} L, available ${mix.totalStock || 0} L`);
    }
    const cost = calculateFifoConsumption(mix.stockInHistory || [], mix.usageHistory || [], dose.requiredMixLiters);
    tx.update(mixRef, {
      usageHistory: arrayUnion({
        id: usageId,
        date: getFarmDateKey(new Date(), timeZone),
        quantity: dose.requiredMixLiters,
        unitPrice: cost.unitPrice,
        totalCost: cost.totalCost,
        source: 'treatmentMixApplication',
        treatmentMixId,
        treatmentMixName: mix.additiveName,
        pondId: pond.id,
        pondName: pond.name,
        pondAreaM2: pond.areaM2,
        ppm,
        assumedDepthM: ASSUMED_POND_DEPTH_METERS,
        pondVolumeLiters: dose.pondVolumeLiters,
        ...(pond.cycleId ? { cycleId: pond.cycleId } : {}),
        ...(pond.cycleName ? { cycleName: pond.cycleName } : {}),
        ...(pond.pondCycleId ? { pondCycleId: pond.pondCycleId } : {}),
        ...(notes?.trim() ? { notes: notes.trim() } : {}),
        createdAt: Timestamp.now(),
      }),
      totalStock: roundInventoryQuantity((mix.totalStock || 0) - dose.requiredMixLiters),
      totalCost: cost.remainingCost,
      lastUpdated: serverTimestamp(),
    });
  });
  return dose;
};
