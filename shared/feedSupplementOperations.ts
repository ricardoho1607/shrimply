import type { Firestore, Timestamp } from 'firebase/firestore';
import { getFarmDateKey } from './farmDate';
import { calculateFifoConsumption, isFeedSupplementMix, roundInventoryCost, roundInventoryQuantity } from './treatmentMix';

type Ingredient = { additiveId: string; collection?: 'feeds'; unit: string; quantity: number; totalCost: number };
type Usage = {
  id?: string;
  date?: string;
  quantity: number;
  totalCost?: number;
  source?: string;
  batchId?: string;
  treatmentMixId?: string;
  reversedBatchId?: string;
  reversedQuantity?: number;
  feedSupplementApplication?: boolean;
  pondName?: string;
  createdAt?: Timestamp;
};
type MixBatch = {
  id?: string;
  source?: string;
  date?: string;
  quantity: number;
  totalCost?: number;
  price?: number;
  components?: Ingredient[];
  voided?: boolean;
  createdAt?: Timestamp;
};
type FeedMix = {
  id?: string;
  companyId?: string;
  inventoryKind?: string;
  feedMixRecipe?: { components: { collection?: string }[] };
  feedName?: string;
  unit?: string;
  archived?: boolean;
  stockInHistory?: MixBatch[];
  usageHistory?: Usage[];
  totalStock: number;
  totalCost: number;
};

const transferSource = 'treatmentMixProduction';
const nonNegative = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const invalidHistory = () => new Error('The original batch ingredients could not be verified.');

export function latestActiveFeedMixBatch(mix: Pick<FeedMix, 'stockInHistory' | 'usageHistory'>) {
  const reversed = new Set(mix.usageHistory?.map(usage => usage.reversedBatchId).filter(Boolean));
  return mix.stockInHistory?.findLast(batch => !batch.voided && !reversed.has(batch.id));
}

function hasUsageSinceBatch(usage: Usage, batch: MixBatch) {
  if (!(Number(usage.quantity) > 0) || usage.reversedBatchId) return false;
  const usedAt = usage.createdAt?.toMillis?.();
  const madeAt = batch.createdAt?.toMillis?.();
  if (typeof usedAt === 'number' && typeof madeAt === 'number') return usedAt >= madeAt;
  return !usage.date || !batch.date || usage.date >= batch.date;
}

type FirestoreOperations = Pick<typeof import('firebase/firestore'),
  'arrayUnion' | 'collection' | 'doc' | 'runTransaction' | 'serverTimestamp' | 'Timestamp'>;

// A Firestore instance, document references, and field values must come from the same SDK installation.
export function bindFeedSupplementInventory(db: Firestore, {
  arrayUnion, collection, doc, runTransaction, serverTimestamp, Timestamp,
}: FirestoreOperations) {
  async function reverseFeedMixBatch(companyId: string, mixId: string, batchId: string, timeZone?: string) {
    const mixRef = doc(db, 'companies', companyId, 'feeds', mixId);
    await runTransaction(db, async tx => {
      const mix = (await tx.get(mixRef)).data() as FeedMix | undefined;
      if (mix?.inventoryKind !== 'feedMix' || mix.archived) throw new Error('Mix not found');
      if (mix.usageHistory?.some(usage => usage.reversedBatchId === batchId)) return;
      const batch = latestActiveFeedMixBatch(mix);
      if (!batch || batch.id !== batchId || batch.source !== transferSource) {
        throw new Error('Only the latest feed mix batch can be undone.');
      }
      if (!nonNegative(batch.quantity) || batch.quantity === 0 || !nonNegative(batch.totalCost)
          || !nonNegative(mix.totalStock) || !nonNegative(mix.totalCost)
          || roundInventoryQuantity(mix.totalStock - batch.quantity) < 0
          || roundInventoryCost(mix.totalCost - batch.totalCost) < 0
          || (mix.usageHistory ?? []).some(usage => hasUsageSinceBatch(usage, batch))) {
        throw new Error('This batch has already been used and cannot be undone.');
      }
      const components = batch.components;
      if (!components?.length || components.some(component => !component || !nonNegative(component.totalCost))
          || new Set(components.map(component => `${component.collection ?? 'additives'}:${component.additiveId}`)).size !== components.length
          || roundInventoryCost(components.reduce((sum, component) => sum + component.totalCost, 0)) !== batch.totalCost) {
        throw invalidHistory();
      }

      const now = Timestamp.now();
      const date = getFarmDateKey(now.toDate(), timeZone);
      const returns = await Promise.all(components.map(async component => {
        const { additiveId, collection: kind = 'additives', quantity, totalCost, unit } = component;
        if (!additiveId || additiveId.includes('/') || !['feeds', 'additives'].includes(kind)
            || !nonNegative(quantity) || quantity === 0) throw invalidHistory();
        const ref = doc(db, 'companies', companyId, kind, additiveId);
        const item = (await tx.get(ref)).data() as FeedMix | undefined;
        const deductionId = `${batchId}-${kind}:${additiveId}`;
        const history = item?.usageHistory ?? [];
        const index = history.findIndex(usage => usage.id === deductionId);
        const deduction = history[index];
        if (!item || item.archived || (item.unit || 'kg') !== unit || !nonNegative(item.totalStock) || !nonNegative(item.totalCost)
            || !deduction || history.findLastIndex(usage => usage.id === deductionId) !== index
            || deduction.source !== transferSource || deduction.batchId !== batchId
            || deduction.treatmentMixId !== mixId || deduction.quantity !== quantity || deduction.totalCost !== totalCost) {
          throw invalidHistory();
        }
        const usageHistory = history.map((usage, position) => position === index
          ? { ...usage, quantity: 0, totalCost: 0, reversedQuantity: quantity, reversedCost: totalCost, reversedAt: now }
          : usage);
        const restoredCost = roundInventoryCost(item.totalCost + totalCost);
        // If later additive usage consumed from this FIFO ledger, make sure its valuation
        // still agrees after undoing the deduction. Keep the batch intact if it does not.
        if (kind === 'additives' && history.slice(index + 1).some(usage => usage.quantity > 0)) {
          const valuation = calculateFifoConsumption(item.stockInHistory ?? [], usageHistory, quantity);
          if (Math.abs(valuation.remainingCost + valuation.totalCost - restoredCost) > 0.011) {
            throw new Error('A later ingredient use prevents this batch from being safely undone.');
          }
        }
        return { ref, usageHistory, totalStock: roundInventoryQuantity(item.totalStock + quantity), totalCost: restoredCost };
      }));

      for (const { ref, ...stock } of returns) tx.update(ref, { ...stock, lastUpdated: serverTimestamp() });
      tx.update(mixRef, {
        usageHistory: arrayUnion({
          id: `feed-mix-undo:${batchId}`, date, quantity: batch.quantity, totalCost: batch.totalCost,
          source: transferSource, reversedBatchId: batchId, createdAt: now,
        }),
        totalStock: roundInventoryQuantity(mix.totalStock - batch.quantity),
        totalCost: roundInventoryCost(mix.totalCost - batch.totalCost),
        lastUpdated: serverTimestamp(),
      });
    });
  }

  async function applyFeedSupplementMix(
    companyId: string, mixId: string, pondId: string, quantityKg: number,
    timeZone?: string, notes?: string, operationId?: string,
  ) {
    const quantity = roundInventoryQuantity(quantityKg);
    if (!Number.isFinite(quantity) || quantity <= 0) throw new Error('Enter a mix quantity of at least 0.001 kg.');
    const mixRef = doc(db, 'companies', companyId, 'feeds', mixId);
    const pondRef = doc(db, 'companies', companyId, 'ponds', pondId);
    const ledgerRef = doc(db, 'companies', companyId, 'additives', `feed-supplement-applications:${mixId}`);
    const usageId = operationId || doc(collection(db, 'companies', companyId, 'feeds')).id;
    await runTransaction(db, async tx => {
      const [mixSnapshot, pondSnapshot, ledgerSnapshot] = await Promise.all([
        tx.get(mixRef), tx.get(pondRef), tx.get(ledgerRef),
      ]);
      const mix = mixSnapshot.data() as FeedMix | undefined;
      if (mix?.usageHistory?.some(entry => entry.id === usageId)) return;
      if (!mix || mix.archived || !isFeedSupplementMix(mix)) throw new Error('Only additive-only feed mixes can be applied here.');
      const pond = pondSnapshot.data();
      if (!pond?.pondName || pond.cycleStatus === 'ended') throw new Error('Select an active pond.');
      const remainingStock = roundInventoryQuantity((mix.totalStock || 0) - quantity);
      if (remainingStock < 0) throw new Error(`Only ${mix.totalStock || 0} kg is available.`);
      if (!nonNegative(mix.totalCost) || !(mix.totalStock > 0)) throw new Error('Invalid mix stock or cost.');
      const ledger = ledgerSnapshot.data();
      if (ledger && ledger.feedSupplementMixId !== mixId) throw new Error('The mix application history could not be verified.');
      const now = Timestamp.now();
      const unitPrice = mix.totalCost / mix.totalStock;
      const totalCost = roundInventoryCost(Math.min(mix.totalCost, unitPrice * quantity));
      const application = {
        id: usageId, date: getFarmDateKey(now.toDate(), timeZone), unit: 'kg',
        unitPrice: roundInventoryCost(unitPrice), totalCost,
        pondId, pondName: pond.pondName, createdAt: now,
        ...(pond.cycleId ? { cycleId: pond.cycleId } : {}),
        ...(pond.cycleName ? { cycleName: pond.cycleName } : {}),
        ...(pond.pondCycleId ? { pondCycleId: pond.pondCycleId } : {}),
        ...(notes?.trim() ? { notes: notes.trim() } : {}),
      };
      // The feed-side transfer adjusts stock. The archived additive ledger records the
      // actual expense using the reporting contract already supported by installed apps.
      tx.update(mixRef, {
        usageHistory: arrayUnion({ ...application, quantity, source: transferSource, feedSupplementApplication: true }),
        totalStock: remainingStock,
        totalCost: roundInventoryCost(mix.totalCost - totalCost),
        lastUpdated: serverTimestamp(),
      });
      const ledgerEntry = {
        ...application, source: 'treatmentMixApplication', quantity: 0, appliedQuantityKg: quantity,
      };
      if (ledger) tx.update(ledgerRef, { usageHistory: arrayUnion(ledgerEntry), lastUpdated: serverTimestamp() });
      else tx.set(ledgerRef, {
        id: ledgerRef.id, companyId, feedSupplementMixId: mixId, additiveName: mix.feedName || 'Feed supplement',
        inventoryKind: 'treatmentMix', category: 'Other', unit: 'kg', archived: true,
        stockInHistory: [], usageHistory: [ledgerEntry], totalStock: 0, totalCost: 0,
        createdAt: serverTimestamp(), lastUpdated: serverTimestamp(),
      });
    });
  }

  async function archiveFeedMix(companyId: string, mixId: string) {
    const ref = doc(db, 'companies', companyId, 'feeds', mixId);
    await runTransaction(db, async tx => {
      const mix = (await tx.get(ref)).data() as FeedMix | undefined;
      if (mix?.inventoryKind !== 'feedMix') throw new Error('Mix not found');
      if (mix.archived) return;
      if (mix.totalStock !== 0) throw new Error('Use the remaining stock before deleting this mix.');
      tx.update(ref, { archived: true, lastUpdated: serverTimestamp() });
    });
  }

  return { reverseFeedMixBatch, applyFeedSupplementMix, archiveFeedMix };
}
