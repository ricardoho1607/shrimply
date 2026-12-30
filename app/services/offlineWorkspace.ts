import { mergeAssetSave } from '../../shared/assetSave';
import { removeAdditiveUsage } from '../../shared/additiveUsageRemoval';
import { applyDailyFeedMutation } from './dailyFeedTransaction';
import NetInfo from '@react-native-community/netinfo';
import * as FileSystem from 'expo-file-system/legacy';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  Timestamp,
  runTransaction,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { Platform } from 'react-native';
import app, { auth, db, storage } from '../../config/firebase';
import {
  createOfflineCollectionSnapshot,
  createOfflineMutationQueue,
  applyOfflineMutationsToCollection,
  getOfflineCollectionKey,
  getOfflineMutationQueueKey,
  parseOfflineCollectionSnapshot,
  parseOfflineMutationQueue,
  type OfflineMutation,
  type OfflineInventoryMutationData,
} from '../../shared/offlineWorkspace';
import { isUsableNetworkState } from '../../shared/offlineSnapshotPolicy';
import { buildInventoryLedgerEntries, financeSourceEntry } from '../../shared/financeSync';
import { getUsageReturnCost, appendSettlement } from '../../shared/financeIntegrity';
import { isDailyFeedUsage } from '../../shared/feedInventoryUsage';
import { calculateFifoConsumption } from '../../shared/treatmentMix';
import {
  readProtectedItem,
  removeProtectedItem,
  writeProtectedItem,
} from './protectedStorage';

const cacheWriteChains = new Map<string, Promise<void>>();
const queueWriteChains = new Map<string, Promise<void>>();
const queueFlushes = new Map<string, Promise<number>>();
const retryAttempts = new Map<string, number>();
const retryTimers = new Map<string, ReturnType<typeof setTimeout>>();

const isLocalFileUri = (value: string): boolean =>
  value.startsWith('file://') || value.startsWith('content://');

const mapNestedValues = async (
  value: unknown,
  mapString: (value: string) => Promise<string>,
): Promise<unknown> => {
  if (typeof value === 'string') return mapString(value);
  if (Array.isArray(value)) return Promise.all(value.map((entry) => mapNestedValues(entry, mapString)));
  if (!value || typeof value !== 'object') return value;
  const entries = await Promise.all(Object.entries(value).map(async ([key, entry]) => [
    key,
    await mapNestedValues(entry, mapString),
  ] as const));
  return Object.fromEntries(entries);
};

const persistMutationLocalFiles = async (mutation: OfflineMutation): Promise<OfflineMutation> => {
  if (!mutation.uploadLocalFiles || !mutation.data || Platform.OS === 'web' || !FileSystem.documentDirectory) {
    return mutation;
  }
  const directory = `${FileSystem.documentDirectory}offline-uploads/${mutation.id}/`;
  await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
  let fileIndex = 0;
  const data = await mapNestedValues(mutation.data, async (value) => {
    if (!isLocalFileUri(value) || value.startsWith(directory)) return value;
    const extension = value.match(/\.([a-zA-Z0-9]{1,8})(?:\?|$)/)?.[1] ?? 'bin';
    const destination = `${directory}${fileIndex++}.${extension}`;
    await FileSystem.copyAsync({ from: value, to: destination });
    return destination;
  });
  return { ...mutation, data: data as Record<string, unknown> };
};

const uploadMutationLocalFiles = async (
  mutation: OfflineMutation,
  uploadedFiles: Map<string, string>,
): Promise<Record<string, unknown>> => {
  if (!mutation.uploadLocalFiles || !mutation.data) return mutation.data ?? {};
  let fileIndex = 0;
  return await mapNestedValues(mutation.data, async (value) => {
    if (!isLocalFileUri(value)) return value;
    const response = await fetch(value);
    const blob = await response.blob();
    const assetId = mutation.path[0] === 'assets' ? mutation.path[1] : undefined;
    const labReportId = mutation.path[2] === 'labReports' ? mutation.path[3] : undefined;
    const storagePath = assetId
      ? `companies/${mutation.companyId}/assets/${assetId}/${mutation.data?.maintenanceHistory && !mutation.data?.photos ? 'maintenance' : 'asset'}/${mutation.id}-${fileIndex}.jpg`
      : labReportId ? `companies/${mutation.companyId}/labReports/${labReportId}/source.pdf` : undefined;
    if (!storagePath) throw new Error('Unsupported upload destination');
    fileIndex += 1;
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, blob, {
      contentType: labReportId ? 'application/pdf' : (blob.type?.startsWith('image/') ? blob.type : 'image/jpeg'),
      customMetadata: { companyId: mutation.companyId, ...(labReportId ? { labReportId } : { assetId: assetId! }) },
    });
    const url = await getDownloadURL(storageRef);
    if (assetId) uploadedFiles.set(value, url);
    return url;
  }) as Record<string, unknown>;
};

const cleanupMutationLocalFiles = async (mutation: OfflineMutation): Promise<void> => {
  if (!mutation.uploadLocalFiles || Platform.OS === 'web' || !FileSystem.documentDirectory) return;
  const directory = `${FileSystem.documentDirectory}offline-uploads/${mutation.id}/`;
  await FileSystem.deleteAsync(directory, { idempotent: true }).catch(() => undefined);
};

const serializeWrite = (
  chains: Map<string, Promise<void>>,
  key: string,
  operation: () => Promise<void>,
): Promise<void> => {
  const previous = chains.get(key) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(operation);
  chains.set(key, next);
  return next.finally(() => {
    if (chains.get(key) === next) chains.delete(key);
  });
};

export const isWorkspaceOnline = async (): Promise<boolean> => {
  const state = await NetInfo.fetch();
  return isUsableNetworkState(state);
};

export const loadOfflineCollection = async <T>(
  userId: string,
  companyId: string,
  scope: string,
): Promise<T[]> => {
  const key = getOfflineCollectionKey(userId, companyId, scope);
  try {
    const raw = await readProtectedItem(userId, key);
    const snapshot = raw
      ? parseOfflineCollectionSnapshot<T>(raw, userId, companyId, scope)
      : null;
    if (!snapshot && raw) await removeProtectedItem(key);
    return snapshot?.data ?? [];
  } catch (error) {
    console.error(`[OfflineWorkspace] failed to load ${scope}:`, error);
    return [];
  }
};

const replayCollection = <T extends { id: string }>(
  data: T[],
  mutations: OfflineMutation[],
  collectionPath: string[],
): T[] => {
  const matching = mutations.filter((mutation) => (
    mutation.kind === 'inventory'
      ? collectionPath[collectionPath.length - 1] === mutation.inventory?.collection
      : mutation.path.length === collectionPath.length + 1
        && collectionPath.every((segment, index) => mutation.path[index] === segment)
  ));
  return applyOfflineMutationsToCollection(data, matching);
};

export const loadOfflineCollectionWithMutations = async <T extends { id: string }>(
  userId: string,
  companyId: string,
  scope: string,
  collectionPath: string[],
): Promise<T[]> => {
  const [cached, mutations] = await Promise.all([
    loadOfflineCollection<T>(userId, companyId, scope),
    listOfflineMutations(userId, companyId),
  ]);
  return replayCollection(cached, mutations, collectionPath);
};

export const overlayOfflineMutations = async <T extends { id: string }>(
  data: T[],
  userId: string,
  companyId: string,
  collectionPath: string[],
): Promise<T[]> => {
  const mutations = await listOfflineMutations(userId, companyId);
  return replayCollection(data, mutations, collectionPath);
};

export const persistCollectionAfterMutation = async <T extends { id: string }>(
  mutation: OfflineMutation,
  scope: string,
  collectionPath: string[],
): Promise<T[]> => {
  await saveDurableMutation(mutation, { deferFlush: true });
  const data = await loadOfflineCollectionWithMutations<T>(
    mutation.userId,
    mutation.companyId,
    scope,
    collectionPath,
  );
  await persistOfflineCollection(mutation.userId, mutation.companyId, scope, data);
  requestOfflineMutationFlush(mutation.userId, mutation.companyId);
  return data;
};

export const persistOfflineCollection = async <T>(
  userId: string,
  companyId: string,
  scope: string,
  data: T[],
): Promise<void> => {
  const key = getOfflineCollectionKey(userId, companyId, scope);
  const snapshot = createOfflineCollectionSnapshot(userId, companyId, scope, data);
  await serializeWrite(cacheWriteChains, key, () =>
    writeProtectedItem(userId, key, JSON.stringify(snapshot))
  );
};

const readMutationQueue = async (
  userId: string,
  companyId: string,
): Promise<OfflineMutation[]> => {
  const key = getOfflineMutationQueueKey(userId, companyId);
  const raw = await readProtectedItem(userId, key);
  if (!raw) return [];
  const parsed = parseOfflineMutationQueue(raw, userId, companyId);
  if (!parsed) {
    await removeProtectedItem(key);
    return [];
  }
  return parsed.mutations;
};

const writeMutationQueue = async (
  userId: string,
  companyId: string,
  mutations: OfflineMutation[],
): Promise<void> => {
  const key = getOfflineMutationQueueKey(userId, companyId);
  if (mutations.length === 0) {
    await removeProtectedItem(key);
    return;
  }
  const queue = createOfflineMutationQueue(userId, companyId, mutations);
  if (queue.mutations.length !== mutations.length) throw new Error('Invalid offline change.');
  await writeProtectedItem(userId, key, JSON.stringify(queue), { required: true });
};

export const listOfflineMutations = async (
  userId: string,
  companyId: string,
): Promise<OfflineMutation[]> => {
  const key = getOfflineMutationQueueKey(userId, companyId);
  const pendingWrite = queueWriteChains.get(key);
  if (pendingWrite) await pendingWrite.catch(() => undefined);
  // Keep old SOP evidence and its files on device. Only active writes can sync.
  const mutations = await readMutationQueue(userId, companyId);
  return mutations.filter(mutation => mutation.kind !== 'callable');
};

const mergeMutationIntoQueue = (
  existing: OfflineMutation[],
  mutation: OfflineMutation,
): OfflineMutation[] => [
  ...existing.filter((entry) => entry.id !== mutation.id && !(mutation.dailyFeed && !entry.dailyFeed && entry.inventory?.adjustments.some(adjustment => adjustment.historyEntry.source === 'daily_feed_record' && adjustment.historyEntry.pondId === mutation.dailyFeed!.pondId && adjustment.historyEntry.date === mutation.dailyFeed!.date))),
  mutation,
];

export const enqueueOfflineMutations = async (mutations: OfflineMutation[]): Promise<void> => {
  if (mutations.length === 0) return;
  const groups = new Map<string, OfflineMutation[]>();
  for (const mutation of mutations) {
    const key = getOfflineMutationQueueKey(mutation.userId, mutation.companyId);
    const group = groups.get(key);
    if (group) group.push(mutation);
    else groups.set(key, [mutation]);
  }
  for (const [key, group] of groups) {
    const { userId, companyId } = group[0];
    await serializeWrite(queueWriteChains, key, async () => {
      let next = await readMutationQueue(userId, companyId);
      for (const mutation of group) {
        next = mergeMutationIntoQueue(next, mutation);
      }
      await writeMutationQueue(userId, companyId, next);
    });
  }
};

export const enqueueOfflineMutation = async (mutation: OfflineMutation): Promise<void> => {
  await enqueueOfflineMutations([mutation]);
};

const removeOfflineMutations = async (
  userId: string,
  companyId: string,
  mutationIds: readonly string[],
  uploadedFilesMutation?: { mutation: OfflineMutation; uploadedFiles: ReadonlyMap<string, string> },
): Promise<void> => {
  if (mutationIds.length === 0) return;
  const key = getOfflineMutationQueueKey(userId, companyId);
  const removeSet = new Set(mutationIds);
  await serializeWrite(queueWriteChains, key, async () => {
    const existing = await readMutationQueue(userId, companyId);
    if (!existing.some(entry => removeSet.has(entry.id))) throw new Error('Pending change is unavailable.');
    // Keep readers from overlaying staged paths between the cache update and acknowledgment.
    if (uploadedFilesMutation && uploadedFilesMutation.uploadedFiles.size) {
      await updateCachedAssetFiles(uploadedFilesMutation.mutation, uploadedFilesMutation.uploadedFiles);
    }
    await writeMutationQueue(
      userId,
      companyId,
      existing.filter((entry) => !removeSet.has(entry.id)),
    );
  });
};

const removeOfflineMutation = async (mutation: OfflineMutation, uploadedFiles: ReadonlyMap<string, string>): Promise<void> => {
  await removeOfflineMutations(
    mutation.userId,
    mutation.companyId,
    [mutation.id],
    uploadedFiles.size ? { mutation, uploadedFiles } : undefined,
  );
};

type AssetUploadListener = (mutation: OfflineMutation, urls: ReadonlyMap<string, string>) => void;
const assetUploadListeners = new Set<AssetUploadListener>();

export const subscribeToAssetUploads = (listener: AssetUploadListener) => {
  assetUploadListeners.add(listener);
  return () => assetUploadListeners.delete(listener);
};

const updateCachedAssetFiles = async (mutation: OfflineMutation, urls: ReadonlyMap<string, string>) => {
  const { userId, companyId } = mutation;
  const key = getOfflineCollectionKey(userId, companyId, 'assets');
  await serializeWrite(cacheWriteChains, key, async () => {
    const raw = await readProtectedItem(userId, key);
    if (!raw) return;
    // Replace only staged paths. A newer edit may have already changed other fields.
    const updated = JSON.parse(raw, (_, value) => typeof value === 'string' ? urls.get(value) ?? value : value);
    await writeProtectedItem(userId, key, JSON.stringify(updated), { required: true });
  });
};

const applyRemoteMutation = async (mutation: OfflineMutation, uploadedFiles: Map<string, string>): Promise<void> => {
  if (mutation.kind === 'callable') throw new Error('Unsupported offline command');
  if (mutation.dailyFeed) { await applyDailyFeedMutation(mutation); return; }
  if (mutation.kind === 'inventory') {
    if (mutation.inventory?.adjustments.some(adjustment => adjustment.historyEntry.source === 'daily_feed_record')) {
      throw new Error('Legacy feed edit needs review. Open Feeding and save this day again to reconcile it.');
    }
    const inventory = mutation.inventory as OfflineInventoryMutationData;
    await runTransaction(db, async (transaction) => {
      const references = inventory.adjustments.map((adjustment) =>
        doc(db, 'companies', mutation.companyId, inventory.collection, adjustment.itemId)
      );
      const snapshots = await Promise.all(references.map((reference) => transaction.get(reference)));

      inventory.adjustments.forEach((adjustment, index) => {
        let newFinanceEntries: Record<string, unknown> = {};
        if (adjustment.action === 'stockIn' && !(snapshots[index].data()?.stockInHistory || []).some((entry: { id?: string }) => entry.id === adjustment.historyEntry.id)) {
          const source = snapshots[index].data() || adjustment.createItem || {};
          const entries = buildInventoryLedgerEntries(adjustment.itemId, { ...source, stockInHistory: [adjustment.historyEntry] } as Parameters<typeof buildInventoryLedgerEntries>[1], inventory.collection === 'feeds' ? 'feed' : 'additive');
          const financeEntries = { ...(source.financeEntries || {}) };
          for (const entry of entries) {
            entry.record.sourceStockIndex = (source.stockInHistory || []).length;
            financeEntries[entry.id] = financeSourceEntry(entry.record);
            transaction.set(doc(db, 'companies', mutation.companyId, 'expenses', entry.id), { ...entry.record, companyId: mutation.companyId, addedBy: mutation.userId, addedByName: 'Inventory', timestamp: mutation.createdAt, updatedAt: serverTimestamp() }, { merge: true });
          }
          newFinanceEntries = financeEntries;
          if (entries.length && snapshots[index].exists()) transaction.set(references[index], { financeEntries }, { merge: true });
        }
        const snapshot = snapshots[index];
        if (!snapshot.exists()) {
          if (adjustment.action !== 'stockIn' || !adjustment.createItem) {
            throw new Error(`Inventory item ${adjustment.itemId} was not found`);
          }
          const historyEntry = restoreFirestoreValues(adjustment.historyEntry) as Record<string, unknown>;
          const price = Number(adjustment.price);
          if (!Number.isFinite(price) || price <= 0) throw new Error('Inventory price is missing');
          transaction.set(references[index], {
            ...restoreFirestoreValues(adjustment.createItem) as Record<string, unknown>,
            id: adjustment.itemId,
            financeEntries: newFinanceEntries,
            stockInHistory: [historyEntry],
            usageHistory: [],
            totalStock: adjustment.quantity,
            totalCost: adjustment.quantity * price,
            createdAt: serverTimestamp(),
            lastUpdated: serverTimestamp(),
          });
          return;
        }
        const item = snapshot.data() as {
          totalStock?: number;
          totalCost?: number;
          stockInHistory?: Record<string, unknown>[];
          usageHistory?: Record<string, unknown>[];
          removedUsageIds?: string[];
        };
        if (adjustment.action === 'removeUsage') {
          if (inventory.collection !== 'additives') throw new Error('Only additive usage can be removed here.');
          const update = removeAdditiveUsage(item, adjustment.historyEntry.id);
          if (update) transaction.update(references[index], { ...update, lastUpdated: serverTimestamp() });
          return;
        }
        const historyField = adjustment.action === 'stockIn' ? 'stockInHistory' : 'usageHistory';
        if (adjustment.action === 'consume' && item.removedUsageIds?.includes(adjustment.historyEntry.id)) return;
        const history = [...(item[historyField] ?? [])];
        if (history.some((entry) => entry.id === adjustment.historyEntry.id)) return;

        const currentStock = Number(item.totalStock) || 0;
        const currentCost = Number(item.totalCost) || 0;
        let nextStock = currentStock;
        let nextCost = currentCost;
        let historyEntry = restoreFirestoreValues(adjustment.historyEntry) as Record<string, unknown>;

        if (adjustment.action === 'stockIn') {
          const price = Number(adjustment.price);
          if (!Number.isFinite(price) || price <= 0) throw new Error('Inventory price is missing');
          nextStock += adjustment.quantity;
          nextCost += adjustment.quantity * price;
        } else {
          const suppliedUnitPrice = Number(adjustment.historyEntry.unitPrice);
          const fifoCost = adjustment.action === 'consume' && adjustment.useFifoCost
            ? calculateFifoConsumption(
              item.stockInHistory as any[] || [],
              item.usageHistory as any[] || [],
              adjustment.quantity,
            )
            : null;
          const returnCost = adjustment.action === 'restore'
            ? getUsageReturnCost((item.usageHistory || []).filter(usage => adjustment.historyEntry.feedRecordId
              ? isDailyFeedUsage(usage, String(adjustment.historyEntry.pondId), String(adjustment.historyEntry.date))
              : usage.pondId === adjustment.historyEntry.pondId && usage.notes === adjustment.historyEntry.notes), adjustment.quantity)
            : null;
          const unitPrice = returnCost ? returnCost.unitPrice : fifoCost
            ? fifoCost.unitPrice
            : adjustment.action === 'consume' && !adjustment.useFixedUnitPrice
              ? (currentStock > 0 ? currentCost / currentStock : 0)
              : suppliedUnitPrice > 0
                ? suppliedUnitPrice
                : currentStock > 0 ? currentCost / currentStock : 0;
          if (!Number.isFinite(unitPrice) || unitPrice <= 0) throw new Error('Inventory cost is missing');
          if (adjustment.action === 'consume') {
            if (adjustment.quantity > currentStock + 0.000001) throw new Error('Insufficient inventory stock');
            nextStock = currentStock - adjustment.quantity;
            nextCost = fifoCost?.remainingCost ?? Math.max(0, currentCost - (adjustment.quantity * unitPrice));
            historyEntry = {
              ...historyEntry,
              quantity: adjustment.quantity,
              unitPrice,
              totalCost: adjustment.quantity * unitPrice,
            };
          } else {
            nextStock = currentStock + adjustment.quantity;
            nextCost = currentCost + (adjustment.quantity * unitPrice);
            historyEntry = {
              ...historyEntry,
              quantity: -adjustment.quantity,
              unitPrice,
              totalCost: -(adjustment.quantity * unitPrice),
            };
          }
        }

        transaction.update(references[index], {
          [historyField]: [...history, historyEntry],
          ...(adjustment.action === 'stockIn' ? { archived: false } : {}),
          totalStock: nextStock,
          totalCost: nextCost,
          lastUpdated: serverTimestamp(),
        });
      });
    });
    return;
  }
  const reference = doc(db, mutation.path[0], ...mutation.path.slice(1));
  if (mutation.kind === 'set' && !mutation.createOnly && mutation.path[0] === 'companies' && ['feeds', 'additives'].includes(mutation.path[2]) && typeof mutation.data?.archived === 'boolean') {
    await runTransaction(db, async transaction => {
      const snapshot = await transaction.get(reference);
      if (!snapshot.exists()) throw new Error('Inventory item not found');
      if (mutation.data?.archived && Number(snapshot.data()?.totalStock) > 0) throw new Error('Use or correct remaining stock before archiving.');
      transaction.update(reference, { archived: mutation.data!.archived, lastUpdated: serverTimestamp() });
    });
    return;
  }
  if (mutation.settlement) {
    const payment = mutation.settlement;
    const credited = await runTransaction(db, async transaction => {
      const snapshot = await transaction.get(reference);
      if (!snapshot.exists()) throw new Error('Finance entry was not found');
      if (mutation.path[2] === 'expenses' && snapshot.data().supplierReturnApplied > 0) return true;
      transaction.update(reference, { settlements: appendSettlement(snapshot.data(), payment), updatedAt: serverTimestamp() });
      return false;
    });
    if (credited) await httpsCallable(getFunctions(app), 'recordCreditedPurchasePayment')({
      companyId: mutation.companyId, expenseId: reference.id, payment,
    });
    return;
  }
  if (mutation.kind === 'delete') {
    if (['feeds', 'additives'].includes(mutation.path[2])) {
      await runTransaction(db, async transaction => {
        const snapshot = await transaction.get(reference);
        if ((snapshot.data()?.stockInHistory || []).length || (snapshot.data()?.usageHistory || []).length) throw new Error('Inventory with financial history cannot be deleted');
        transaction.delete(reference);
      });
      return;
    }
    await deleteDoc(reference);
    return;
  }

  function restoreFirestoreValues(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(restoreFirestoreValues);
    if (!value || typeof value !== 'object') return value;
    const record = value as Record<string, unknown>;
    if (typeof record.seconds === 'number'
      && typeof record.nanoseconds === 'number'
      && Object.keys(record).every((key) => key === 'seconds' || key === 'nanoseconds')) {
      return new Timestamp(record.seconds, record.nanoseconds);
    }
    return Object.entries(record).reduce<Record<string, unknown>>((restored, [key, entry]) => {
      restored[key] = restoreFirestoreValues(entry);
      return restored;
    }, {});
  }
  const uploadedData = await uploadMutationLocalFiles(mutation, uploadedFiles);
  const data = restoreFirestoreValues(uploadedData) as Record<string, unknown>;
  mutation.serverTimestampFields?.forEach((field) => {
    data[field] = serverTimestamp();
  });
  if (mutation.path[0] === 'companies' && ['feeds', 'additives'].includes(mutation.path[2]) && mutation.createOnly) {
    await runTransaction(db, async transaction => {
      if ((await transaction.get(reference)).exists()) return;
      const entries = buildInventoryLedgerEntries(reference.id, data as Parameters<typeof buildInventoryLedgerEntries>[1], mutation.path[2] === 'feeds' ? 'feed' : 'additive');
      transaction.set(reference, { ...data, financeEntries: Object.fromEntries(entries.map(entry => [entry.id, financeSourceEntry(entry.record)])) });
      for (const entry of entries) transaction.set(doc(db, 'companies', mutation.companyId, 'expenses', entry.id), { ...entry.record, companyId: mutation.companyId, addedBy: mutation.userId, addedByName: 'Inventory', timestamp: mutation.createdAt, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true });
    });
    return;
  }
  if (mutation.path[0] === 'assets' && !mutation.createOnly) {
    await runTransaction(db, async transaction => {
      const snapshot = await transaction.get(reference);
      if (!snapshot.exists() || snapshot.data().companyId !== mutation.companyId) throw new Error('Asset no longer exists in this company.');
      const merged = mergeAssetSave(snapshot.data(), data);
      if (merged) transaction.update(reference, merged);
    });
    return;
  }
  if (mutation.createOnly) {
    await runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(reference);
      if (!snapshot.exists()) transaction.set(reference, data);
    });
  } else {
    await setDoc(reference, data, { merge: mutation.merge !== false });
  }
  if (mutation.functionCall) {
    const callable = httpsCallable(getFunctions(app), mutation.functionCall.name);
    await callable(mutation.functionCall.payload);
  }
};

const FIRESTORE_BATCH_LIMIT = 450;

const restoreFirestoreTimestampValues = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(restoreFirestoreTimestampValues);
  if (!value || typeof value !== 'object') return value;
  const record = value as Record<string, unknown>;
  if (typeof record.seconds === 'number'
    && typeof record.nanoseconds === 'number'
    && Object.keys(record).every((key) => key === 'seconds' || key === 'nanoseconds')) {
    return new Timestamp(record.seconds, record.nanoseconds);
  }
  const restored: Record<string, unknown> = {};
  for (const key in record) {
    if (Object.prototype.hasOwnProperty.call(record, key)) {
      restored[key] = restoreFirestoreTimestampValues(record[key]);
    }
  }
  return restored;
};

const isBatchableSimpleMutation = (mutation: OfflineMutation): boolean => {
  if (mutation.dailyFeed || mutation.settlement || mutation.uploadLocalFiles || mutation.createOnly || mutation.functionCall) {
    return false;
  }
  if (mutation.kind === 'delete') {
    return !['feeds', 'additives'].includes(mutation.path[2]);
  }
  if (mutation.kind === 'set') {
    if (mutation.path[0] === 'assets') return false;
    if (mutation.path[0] === 'companies' && ['feeds', 'additives'].includes(mutation.path[2]) && typeof mutation.data?.archived === 'boolean') {
      return false;
    }
    return true;
  }
  return false;
};

const commitBatchableMutations = async (mutations: OfflineMutation[]): Promise<void> => {
  const batch = writeBatch(db);
  for (const mutation of mutations) {
    const reference = doc(db, mutation.path[0], ...mutation.path.slice(1));
    if (mutation.kind === 'delete') {
      batch.delete(reference);
    } else {
      const data = restoreFirestoreTimestampValues(mutation.data ?? {}) as Record<string, unknown>;
      mutation.serverTimestampFields?.forEach((field) => {
        data[field] = serverTimestamp();
      });
      batch.set(reference, data, { merge: mutation.merge !== false });
    }
  }
  await batch.commit();
};

export const flushOfflineMutations = async (
  userId: string,
  companyId: string,
): Promise<number> => {
  const key = getOfflineMutationQueueKey(userId, companyId);
  const existingFlush = queueFlushes.get(key);
  if (existingFlush) return existingFlush;

  const flush = (async () => {
    if (auth.currentUser?.uid !== userId || !await isWorkspaceOnline()) return 0;
    let applied = 0;
    while (true) {
      const mutations = await listOfflineMutations(userId, companyId);
      if (mutations.length === 0) return applied;
      let firstError: unknown;
      let index = 0;
      while (index < mutations.length) {
        if (auth.currentUser?.uid !== userId) return applied;
        const mutation = mutations[index];
        if (typeof writeBatch === 'function' && isBatchableSimpleMutation(mutation)) {
          const chunk: OfflineMutation[] = [mutation];
          let scan = index + 1;
          while (
            scan < mutations.length
            && chunk.length < FIRESTORE_BATCH_LIMIT
            && isBatchableSimpleMutation(mutations[scan])
          ) {
            chunk.push(mutations[scan]);
            scan += 1;
          }
          if (chunk.length > 1) {
            try {
              await commitBatchableMutations(chunk);
              await removeOfflineMutations(userId, companyId, chunk.map((entry) => entry.id));
              applied += chunk.length;
              index = scan;
              continue;
            } catch (batchError) {
              console.error('[OfflineWorkspace] batch flush failed; retrying items individually:', batchError);
            }
          }
        }
        try {
          const uploadedFiles = new Map<string, string>();
          await applyRemoteMutation(mutation, uploadedFiles);
          await removeOfflineMutation(mutation, uploadedFiles);
          if (uploadedFiles.size) {
            for (const listener of assetUploadListeners) listener(mutation, uploadedFiles);
          }
          await cleanupMutationLocalFiles(mutation);
          applied += 1;
        } catch (error) {
          firstError ??= error;
          console.error(`[OfflineWorkspace] mutation ${mutation.id} is waiting to retry:`, error);
        }
        index += 1;
      }
      if (firstError) throw firstError;
    }
  })();
  queueFlushes.set(key, flush);
  try {
    return await flush;
  } finally {
    if (queueFlushes.get(key) === flush) queueFlushes.delete(key);
  }
};

export const saveDurableMutations = async (
  mutations: OfflineMutation[],
  options: { deferFlush?: boolean } = {},
): Promise<OfflineMutation[]> => {
  if (mutations.length === 0) return [];
  const durableMutations = await Promise.all(mutations.map((mutation) => persistMutationLocalFiles(mutation)));
  await enqueueOfflineMutations(durableMutations);
  if (!options.deferFlush) {
    const flushedScopes = new Set<string>();
    for (const mutation of durableMutations) {
      const scopeKey = `${mutation.userId}:${mutation.companyId}`;
      if (!flushedScopes.has(scopeKey)) {
        flushedScopes.add(scopeKey);
        requestOfflineMutationFlush(mutation.userId, mutation.companyId);
      }
    }
  }
  return durableMutations;
};

export const saveDurableMutation = async (
  mutation: OfflineMutation,
  options: { deferFlush?: boolean } = {},
): Promise<OfflineMutation> => {
  const [durableMutation] = await saveDurableMutations([mutation], options);
  return durableMutation;
};

export const requestOfflineMutationFlush = (userId: string, companyId: string): void => {
  const key = getOfflineMutationQueueKey(userId, companyId);
  if (retryTimers.has(key)) return;

  void flushOfflineMutations(userId, companyId).then(async () => {
    retryAttempts.delete(key);
    if (await isWorkspaceOnline() && (await listOfflineMutations(userId, companyId)).length > 0) {
      requestOfflineMutationFlush(userId, companyId);
    }
  }).catch(async (error) => {
    console.error('[OfflineWorkspace] queued write is waiting to retry:', error);
    if (!await isWorkspaceOnline()) return;
    const attempt = retryAttempts.get(key) ?? 0;
    retryAttempts.set(key, attempt + 1);
    const delay = Math.min(1000 * (2 ** attempt), 30000);
    const timer = setTimeout(() => {
      retryTimers.delete(key);
      requestOfflineMutationFlush(userId, companyId);
    }, delay);
    retryTimers.set(key, timer);
  });
};

export const createOfflineOperationId = (prefix: string): string =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
