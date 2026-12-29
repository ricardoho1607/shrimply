import { db } from '@/config/firebase';
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  type SnapshotMetadata,
  Timestamp,
  where,
} from 'firebase/firestore';
import { useCallback, useEffect, useRef, useState } from 'react';
import { overlayDailyFeedIntents } from '../../../shared/dailyFeedTransaction';
import {
  areCollectionsEqual,
  getIncrementalSyncCursorMs,
  getTimestampSortMs,
  mergeIncrementalCollectionWithDiff,
} from '../../../shared/incrementalSync';
import {
  shouldApplyRemoteCollectionSnapshot
} from '../../../shared/offlineSnapshotPolicy';
import {
  applyPendingHarvestChanges,
  applyPendingPondChanges,
  sortPendingChanges,
  type OfflineMutation,
} from '../../../shared/offlineWorkspace';
import { createFirebaseSyncListenerOwner } from '../../hooks/firebaseSyncListenerOwner';
import { FarmCycle, HarvestRecord, normalizePondLifecycle, PhysicalPond, Pond, usePondStore } from '../../store/pondStore';
import { flushFarmCachePersist, scheduleFarmCacheFreshnessPersist, scheduleFarmCachePersist } from '../farmCache';
import { listOfflineMutations } from '../offlineWorkspace';
import { applyPendingEntityChanges, applyPendingPhysicalPondChanges } from './syncReconciliation';
import type { PendingChange, SyncRuntime } from './syncTypes';
import type { SyncQueue } from './useSyncQueue';

const FRESHNESS_PERSIST_COOLDOWN_MS = 5000;

const isPondPendingChange = (change: PendingChange): boolean =>
  change.type === 'pond'
  || change.type === 'sampling'
  || change.type === 'mortality'
  || change.type === 'harvest';
interface CachedOfflineMutationsEntry {
  mutations: OfflineMutation[];
  hasDailyFeedIntents: boolean;
}

const offlineMutationsCache = new Map<string, CachedOfflineMutationsEntry>();

const getOfflineMutationsCacheKey = (userId: string, companyId: string) => `${userId}:${companyId}`;

export const invalidateOfflineMutationsCache = (userId?: string, companyId?: string): void => {
  if (userId && companyId) {
    offlineMutationsCache.delete(getOfflineMutationsCacheKey(userId, companyId));
    return;
  }
  offlineMutationsCache.clear();
};

const getCachedOfflineMutations = async (
  userId: string,
  companyId: string,
): Promise<OfflineMutation[]> => {
  const cacheKey = getOfflineMutationsCacheKey(userId, companyId);
  const cached = offlineMutationsCache.get(cacheKey);
  if (cached && !cached.hasDailyFeedIntents) {
    return cached.mutations;
  }
  const mutations = await listOfflineMutations(userId, companyId);
  const hasDailyFeedIntents = mutations.some((mutation) => Boolean(mutation.dailyFeed));
  offlineMutationsCache.set(cacheKey, { mutations, hasDailyFeedIntents });
  return mutations;
};

interface RestoreRequest {
  resolve: () => void;
  reject: (error: unknown) => void;
}

export function useSyncListeners(
  { activeCompanyId, user, setSyncStatus, isOnlineRef }: SyncRuntime,
  { pendingChangesRef, pendingStorageReady, pendingStorageKey, pendingIdentityRef }: SyncQueue,
) {
  const restoring = useRef<RestoreRequest | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const [pondLoad, setPondLoad] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [attempt, setAttempt] = useState(0);
  const retryPonds = useCallback(() => {
    if (restoring.current) return;
    setPondLoad('loading');
    setAttempt(value => value + 1);
  }, []);
  const [listenerOwner] = useState(createFirebaseSyncListenerOwner);
  const initialLoadComplete = useRef(false);
  const setupRealtimeListeners = useCallback((userId: string, companyId: string, restore?: RestoreRequest) => {
    let active = true;
    invalidateOfflineMutationsCache(userId, companyId);
    let cyclesAuthoritative = false;
    let physicalPondsAuthoritative = false;
    let pondsAuthoritative = false;
    let harvestAuthoritative = false;
    const newUnsubscribeCallbacks: (() => void)[] = [];
    const isActiveFarmIdentity = () => {
      const state = usePondStore.getState();
      return active && state.currentCompanyId === companyId && state.farmCacheUserId === userId;
    };
    const canApplySnapshot = (metadata: SnapshotMetadata) =>
      isActiveFarmIdentity() && (!restore || (!metadata.fromCache && !metadata.hasPendingWrites));
    const initialState = usePondStore.getState();
    let hasPersistedFullCache = initialState.currentCompanyId === companyId
      && initialState.farmCacheUserId === userId
      && initialState.farmCacheStatus === 'ready';
    let lastFreshnessPersistAt = 0;

    const persistCurrentFarmSnapshot = (fromCache: boolean, syncedAt?: number, harvestOnly = false) => {
      const state = usePondStore.getState();
      if (!isActiveFarmIdentity()) return;
      // Do not mark a partial restore as a fresh full cache.
      if (restore && !(cyclesAuthoritative && physicalPondsAuthoritative && pondsAuthoritative && harvestAuthoritative)) return;
      hasPersistedFullCache = true;
      scheduleFarmCachePersist(
        userId,
        companyId,
        state,
        fromCache ? state.lastFarmCacheUpdate : (syncedAt ?? Date.now()),
        harvestOnly && !restore ? 'harvest' : 'full',
      );
      if (restore) {
        restore.resolve();
        restore = undefined;
      }
    };
    const persistFreshnessUpdate = (syncedAt: number) => {
      if (!isActiveFarmIdentity()) return;
      if (restore || !hasPersistedFullCache) {
        persistCurrentFarmSnapshot(false, syncedAt);
        return;
      }
      if (lastFreshnessPersistAt > 0 && syncedAt - lastFreshnessPersistAt < FRESHNESS_PERSIST_COOLDOWN_MS) {
        return;
      }
      lastFreshnessPersistAt = syncedAt;
      if (typeof scheduleFarmCacheFreshnessPersist === 'function') {
        scheduleFarmCacheFreshnessPersist(userId, companyId, syncedAt);
      }
    };
    try {
      const canUseDeltaPrimitives = typeof where === 'function' && typeof Timestamp?.fromMillis === 'function';
      const isWarmCache = !restore && canUseDeltaPrimitives
        && initialState.currentCompanyId === companyId
        && initialState.farmCacheUserId === userId;
      const cyclesDeltaCursor = isWarmCache
        ? getIncrementalSyncCursorMs({
            farmCacheStatus: initialState.farmCacheStatus,
            lastFarmCacheUpdate: initialState.lastFarmCacheUpdate,
            cachedCount: initialState.cycles.length,
          })
        : null;
      const physicalPondsDeltaCursor = isWarmCache
        ? getIncrementalSyncCursorMs({
            farmCacheStatus: initialState.farmCacheStatus,
            lastFarmCacheUpdate: initialState.lastFarmCacheUpdate,
            cachedCount: initialState.physicalPonds.length,
          })
        : null;
      const pondsDeltaCursor = isWarmCache
        ? getIncrementalSyncCursorMs({
            farmCacheStatus: initialState.farmCacheStatus,
            lastFarmCacheUpdate: initialState.lastFarmCacheUpdate,
            cachedCount: initialState.ponds.length,
          })
        : null;

      // Listen to cycles collection (delta-only when local farm cache is warm < 12h)
      const cyclesQuery = cyclesDeltaCursor !== null
        ? query(collection(db, 'companies', companyId, 'cycles'), where('updatedAt', '>=', Timestamp.fromMillis(cyclesDeltaCursor)))
        : query(collection(db, 'companies', companyId, 'cycles'));

      const unsubscribeCycles = onSnapshot(cyclesQuery, { includeMetadataChanges: true },
        (snapshot) => {
          try {
            if (!canApplySnapshot(snapshot.metadata)) return;
            const serverCycles: FarmCycle[] = [];
            snapshot.forEach(doc => {
              const data = doc.data();
              serverCycles.push({
                id: doc.id,
                cycleName: data.cycleName || `Cycle ${serverCycles.length + 1}`,
                status: ['planning', 'stocking', 'active', 'closing', 'closed'].includes(data.status) ? data.status : 'active',
                blockIds: Array.isArray(data.blockIds) ? data.blockIds : [],
                blockNames: Array.isArray(data.blockNames) ? data.blockNames : [],
                blockId: data.blockId,
                blockName: data.blockName,
                plannedPondIds: Array.isArray(data.plannedPondIds) ? data.plannedPondIds : [],
                assignedTechnicianId: data.assignedTechnicianId ?? null,
                plannedStartDate: data.plannedStartDate,
                plannedStockingEndDate: data.plannedStockingEndDate,
                stockingStartDate: data.stockingStartDate,
                stockingEndDate: data.stockingEndDate,
                closedAt: data.closedAt,
                createdAt: data.createdAt,
                updatedAt: data.updatedAt,
                createdBy: data.createdBy,
                updatedBy: data.updatedBy,
              });
            });
            const sortCycles = (a: FarmCycle, b: FarmCycle) => {
              const getTime = (cycle: FarmCycle) => {
                const createdAt = cycle.createdAt?.toDate?.() || (cycle.createdAt?.seconds ? new Date(cycle.createdAt.seconds * 1000) : undefined);
                return new Date(
                  createdAt ||
                  cycle.plannedStartDate ||
                  cycle.stockingStartDate ||
                  cycle.closedAt ||
                  0
                ).getTime();
              };
              return getTime(a) - getTime(b);
            };
            const currentState = usePondStore.getState();
            const pendingCycleChanges = pendingChangesRef.current.filter((change) => change.type === 'cycle');
            let nextCycles: FarmCycle[];
            let hasChanges: boolean;

            if (cyclesDeltaCursor !== null && serverCycles.length === 0 && pendingCycleChanges.length === 0) {
              nextCycles = currentState.cycles;
              hasChanges = false;
            } else if (cyclesDeltaCursor !== null && pendingCycleChanges.length === 0) {
              const merged = mergeIncrementalCollectionWithDiff(currentState.cycles, serverCycles, sortCycles);
              nextCycles = merged.items;
              hasChanges = merged.changed;
            } else {
              const mergedServerCycles = cyclesDeltaCursor !== null
                ? mergeIncrementalCollectionWithDiff(currentState.cycles, serverCycles, sortCycles).items
                : [...serverCycles].sort(sortCycles);
              if (cyclesDeltaCursor === null && !shouldApplyRemoteCollectionSnapshot({
                fromCache: snapshot.metadata.fromCache,
                incomingCount: mergedServerCycles.length,
                currentCount: currentState.cycles.length,
              })) return;
              nextCycles = pendingCycleChanges.length > 0
                ? applyPendingEntityChanges(mergedServerCycles, pendingCycleChanges, 'cycle')
                : mergedServerCycles;
              hasChanges = !areCollectionsEqual(currentState.cycles, nextCycles);
            }

            const freshnessChanged = !snapshot.metadata.fromCache && !cyclesAuthoritative;
            if (!hasChanges && !freshnessChanged) return;
            if (!snapshot.metadata.fromCache) cyclesAuthoritative = true;
            const syncedAt = snapshot.metadata.fromCache
              ? usePondStore.getState().lastFarmCacheUpdate
              : Date.now();
            usePondStore.setState({
              ...(hasChanges ? { cycles: nextCycles } : {}),
              farmCacheStatus: 'ready',
              lastFarmCacheUpdate: syncedAt,
            });
            if (hasChanges) {
              persistCurrentFarmSnapshot(snapshot.metadata.fromCache, syncedAt);
            } else if (typeof syncedAt === 'number') {
              persistFreshnessUpdate(syncedAt);
            }
          } catch (error) {
            restore?.reject(error);
            console.error('Error processing cycles snapshot:', error);
            setSyncStatus(prev => ({ ...prev, error: 'Error processing cycle data' }));
          }
        },
        (error) => {
          restore?.reject(error);
          console.error('Error listening to cycles:', error);
          setSyncStatus(prev => ({ ...prev, error: 'Unable to sync cycle data' }));
        }
      );
      newUnsubscribeCallbacks.push(unsubscribeCycles);
      if (__DEV__) console.log('[FirebaseSync] cycles listener attached');

      const physicalPondsQuery = physicalPondsDeltaCursor !== null
        ? query(
            collection(db, 'companies', companyId, 'physicalPonds'),
            where('updatedAt', '>=', Timestamp.fromMillis(physicalPondsDeltaCursor)),
          )
        : query(
            collection(db, 'companies', companyId, 'physicalPonds'),
            orderBy('createdAt', 'asc'),
          );

      const unsubscribePhysicalPonds = onSnapshot(physicalPondsQuery, { includeMetadataChanges: true },
        (snapshot) => {
          try {
            if (!canApplySnapshot(snapshot.metadata)) return;
            const serverPhysicalPonds: PhysicalPond[] = [];
            snapshot.forEach(doc => {
              const data = doc.data();
              serverPhysicalPonds.push({
                id: doc.id,
                pondName: data.pondName || '',
                pondArea: data.pondArea || 0,
                blockId: data.blockId,
                blockName: data.blockName,
                status: data.status === 'active' ? 'active' : 'idle',
                activePondId: data.activePondId || null,
                createdAt: data.createdAt,
                updatedAt: data.updatedAt,
                createdBy: data.createdBy,
                updatedBy: data.updatedBy,
              });
            });
            const currentState = usePondStore.getState();
            const pendingPhysicalPondChanges = pendingChangesRef.current.filter((change) => change.type === 'physicalPond');
            const sortPhysicalPonds = (a: PhysicalPond, b: PhysicalPond) =>
              getTimestampSortMs(a.createdAt) - getTimestampSortMs(b.createdAt);
            let nextPhysicalPonds: PhysicalPond[];
            let hasChanges: boolean;

            if (physicalPondsDeltaCursor !== null && serverPhysicalPonds.length === 0 && pendingPhysicalPondChanges.length === 0) {
              nextPhysicalPonds = currentState.physicalPonds;
              hasChanges = false;
            } else if (physicalPondsDeltaCursor !== null && pendingPhysicalPondChanges.length === 0) {
              const merged = mergeIncrementalCollectionWithDiff(
                currentState.physicalPonds,
                serverPhysicalPonds,
                sortPhysicalPonds,
              );
              nextPhysicalPonds = merged.items;
              hasChanges = merged.changed;
            } else {
              const mergedPhysicalPonds = physicalPondsDeltaCursor !== null
                ? mergeIncrementalCollectionWithDiff(
                    currentState.physicalPonds,
                    serverPhysicalPonds,
                    sortPhysicalPonds,
                  ).items
                : serverPhysicalPonds;
              if (physicalPondsDeltaCursor === null && !shouldApplyRemoteCollectionSnapshot({
                fromCache: snapshot.metadata.fromCache,
                incomingCount: mergedPhysicalPonds.length,
                currentCount: currentState.physicalPonds.length,
              })) return;
              nextPhysicalPonds = pendingPhysicalPondChanges.length > 0
                ? applyPendingPhysicalPondChanges(mergedPhysicalPonds, pendingPhysicalPondChanges)
                : mergedPhysicalPonds;
              hasChanges = !areCollectionsEqual(currentState.physicalPonds, nextPhysicalPonds);
            }

            const freshnessChanged = !snapshot.metadata.fromCache && !physicalPondsAuthoritative;
            if (!hasChanges && !freshnessChanged) return;
            if (!snapshot.metadata.fromCache) physicalPondsAuthoritative = true;
            const syncedAt = snapshot.metadata.fromCache
              ? usePondStore.getState().lastFarmCacheUpdate
              : Date.now();
            usePondStore.setState({
              ...(hasChanges ? { physicalPonds: nextPhysicalPonds } : {}),
              farmCacheStatus: 'ready',
              lastFarmCacheUpdate: syncedAt,
            });
            if (hasChanges) {
              persistCurrentFarmSnapshot(snapshot.metadata.fromCache, syncedAt);
            } else if (typeof syncedAt === 'number') {
              persistFreshnessUpdate(syncedAt);
            }
          } catch (error) {
            restore?.reject(error);
            console.error('Error processing physical ponds snapshot:', error);
            setSyncStatus(prev => ({ ...prev, error: 'Error processing physical pond data' }));
          }
        },
        (error) => {
          restore?.reject(error);
          console.error('Error listening to physical ponds:', error);
          setSyncStatus(prev => ({ ...prev, error: 'Unable to sync physical pond data' }));
        }
      );
      newUnsubscribeCallbacks.push(unsubscribePhysicalPonds);
      if (__DEV__) console.log('[FirebaseSync] physicalPonds listener attached');

      const pondsQuery = pondsDeltaCursor !== null
        ? query(
            collection(db, 'companies', companyId, 'ponds'),
            where('updatedAt', '>=', Timestamp.fromMillis(pondsDeltaCursor)),
          )
        : query(
            collection(db, 'companies', companyId, 'ponds'),
            orderBy('createdAt', 'asc'),
          );

      let pondSnapshotVersion = 0;
      const unsubscribePonds = onSnapshot(pondsQuery, { includeMetadataChanges: true },
        async (snapshot) => {
          const version = ++pondSnapshotVersion;
          try {
            if (!canApplySnapshot(snapshot.metadata)) return;
            const serverPonds: Pond[] = [];

            snapshot.forEach(doc => {
              const data = doc.data();
              serverPonds.push(normalizePondLifecycle({
                id: doc.id,
                pondName: data.pondName || '',
                pondArea: data.pondArea || 0,
                blockId: data.blockId,
                blockName: data.blockName,
                density: data.density || 0,
                initialPopulation: data.initialPopulation || 0,
                docStart: data.docStart || '',
                supplier: data.supplier || '',
                plSupplier: data.plSupplier || data.supplier || '',
                initialWeight: data.initialWeight || 0,
                samplings: data.samplings || [],
                mortalityRecords: data.mortalityRecords || [],
                totalHarvestedBiomass: data.totalHarvestedBiomass || 0,
                totalHarvestedPopulation: data.totalHarvestedPopulation || 0,
                totalHarvestedFeed: data.totalHarvestedFeed || 0,
                partialHarvestCount: data.partialHarvestCount || 0,
                finalHarvestDates: data.finalHarvestDates || [],
                postHarvestBaselineDate: data.postHarvestBaselineDate ?? null,
                postHarvestRemainingBiomass: data.postHarvestRemainingBiomass ?? null,
                postHarvestRemainingPopulation: data.postHarvestRemainingPopulation ?? null,
                postHarvestReferenceSamplingId: data.postHarvestReferenceSamplingId ?? null,
                postHarvestReferenceSamplingDate: data.postHarvestReferenceSamplingDate ?? null,
                postHarvestReferenceMbw: data.postHarvestReferenceMbw ?? null,
                latestLabStatus: data.latestLabStatus,
                cycleId: data.cycleId,
                cycleName: data.cycleName,
                pondCycleId: data.pondCycleId || doc.id,
                cycleStatus: data.cycleStatus === 'ended' ? 'ended' : 'active',
                cycleStartedAt: data.cycleStartedAt || data.docStart || '',
                cycleEndedAt: data.cycleEndedAt,
                cycleEndedBy: data.cycleEndedBy,
                cycleEndReason: data.cycleEndReason,
                previousCyclePondId: data.previousCyclePondId,
                cycleStartMode: data.cycleStartMode || 'new',
                baselineDate: data.baselineDate,
                baselineDoc: data.baselineDoc,
                baselineMbw: data.baselineMbw,
                baselineEstimatedPopulation: data.baselineEstimatedPopulation,
                baselineSurvivalRate: data.baselineSurvivalRate,
                baselineCumulativeFeed: data.baselineCumulativeFeed,
                baselineSource: data.baselineSource,
                appliedHarvestOperationId: data.appliedHarvestOperationId,
                appliedHarvestOperationIds: data.appliedHarvestOperationIds,
                reversedHarvestOperationIds: data.reversedHarvestOperationIds,
                lastAppliedHarvestId: data.lastAppliedHarvestId,
                appliedHarvestIds: data.appliedHarvestIds,
              }));
            });

            const currentPondsBeforeOverlay = usePondStore.getState().ponds;
            if (pondsDeltaCursor === null && !shouldApplyRemoteCollectionSnapshot({
              fromCache: snapshot.metadata.fromCache,
              incomingCount: serverPonds.length,
              currentCount: currentPondsBeforeOverlay.length,
            })) return;

            const mutations = await getCachedOfflineMutations(userId, companyId);
            if (!isActiveFarmIdentity() || version !== pondSnapshotVersion) return;
            const intents = mutations.flatMap(mutation => mutation.dailyFeed ? [mutation.dailyFeed] : []);
            const pondPendingChanges = pendingChangesRef.current.filter(isPondPendingChange);
            const currentState = usePondStore.getState();
            const currentPonds = currentState.ponds;
            let mergedPonds: Pond[];
            let hasChanges: boolean;

            if (pondsDeltaCursor !== null && serverPonds.length === 0 && pondPendingChanges.length === 0 && intents.length === 0) {
              mergedPonds = currentPonds;
              hasChanges = false;
            } else if (pondsDeltaCursor !== null && pondPendingChanges.length === 0 && intents.length === 0) {
              const merged = mergeIncrementalCollectionWithDiff(currentPonds, serverPonds);
              mergedPonds = merged.items;
              hasChanges = merged.changed;
            } else {
              const basePonds = pondsDeltaCursor !== null
                ? mergeIncrementalCollectionWithDiff(currentPonds, serverPonds).items
                : serverPonds;
              const withPending = pondPendingChanges.length > 0
                ? applyPendingPondChanges(basePonds, sortPendingChanges(pondPendingChanges))
                : basePonds;
              const withIntents = intents.length > 0
                ? overlayDailyFeedIntents(withPending, intents)
                : withPending;
              const currentPondSet = new Set(currentPonds);
              mergedPonds = withIntents.map((pond) => (currentPondSet.has(pond) ? pond : normalizePondLifecycle(pond)));
              const needsColdInitialState = pondsDeltaCursor === null
                && !initialLoadComplete.current
                && currentState.farmCacheStatus !== 'ready';
              hasChanges = needsColdInitialState || !areCollectionsEqual(currentPonds, mergedPonds);
            }

            const freshnessChanged = !snapshot.metadata.fromCache && !pondsAuthoritative;

            if (hasChanges) {
              console.log(`Updating local store with ${serverPonds.length} ponds from server`);
              if (!snapshot.metadata.fromCache) pondsAuthoritative = true;
              const syncedAt = snapshot.metadata.fromCache
                ? usePondStore.getState().lastFarmCacheUpdate
                : Date.now();
              usePondStore.setState({
                ponds: mergedPonds,
                farmCacheStatus: 'ready',
                lastFarmCacheUpdate: syncedAt,
              });
              initialLoadComplete.current = true;
              persistCurrentFarmSnapshot(snapshot.metadata.fromCache, syncedAt);
            } else if (freshnessChanged) {
              pondsAuthoritative = true;
              initialLoadComplete.current = true;
              const syncedAt = Date.now();
              usePondStore.setState({
                farmCacheStatus: 'ready',
                lastFarmCacheUpdate: syncedAt,
              });
              persistFreshnessUpdate(syncedAt);
            } else if (pondsDeltaCursor !== null && !initialLoadComplete.current) {
              initialLoadComplete.current = true;
            }

            if (!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites) setPondLoad('ready');
            setSyncStatus(prev => ({ ...prev, lastSync: new Date(), error: pendingChangesRef.current.length ? prev.error : undefined }));
          } catch (error) {
            restore?.reject(error);
            if (!isActiveFarmIdentity() || version !== pondSnapshotVersion) return;
            setPondLoad('failed');
            console.error('Error processing ponds snapshot:', error);
            setSyncStatus(prev => ({ ...prev, error: 'Error processing pond data' }));
          }
        },
        (error) => {
          restore?.reject(error);
          if (!isActiveFarmIdentity()) return;
          pondSnapshotVersion++;
          setPondLoad('failed');
          console.error('Error listening to ponds:', error);
          setSyncStatus(prev => ({ ...prev, error: 'Unable to sync pond data' }));
        }
      );
      newUnsubscribeCallbacks.push(unsubscribePonds);
      if (__DEV__) console.log('[FirebaseSync] ponds listener attached');

      // Listen to harvest records collection
      const harvestQuery = query(
        collection(db, 'companies', companyId, 'harvestRecords'),
        orderBy('date', 'asc')
      );

      const unsubscribeHarvest = onSnapshot(harvestQuery, { includeMetadataChanges: true },
        (snapshot) => {
          try {
            if (!canApplySnapshot(snapshot.metadata)) return;
            const serverHarvestRecords: HarvestRecord[] = [];

            snapshot.forEach(doc => {
              const data = doc.data();
              if (data.voided) return;
              serverHarvestRecords.push({
                id: doc.id,
                date: data.date || '',
                cycleId: data.cycleId,
                cycleName: data.cycleName,
                ponds: data.ponds || []
              });
            });
            const currentState = usePondStore.getState();
            if (!shouldApplyRemoteCollectionSnapshot({
              fromCache: snapshot.metadata.fromCache,
              incomingCount: serverHarvestRecords.length,
              currentCount: currentState.harvestRecords.length,
            })) return;

            const pendingHarvestChanges = pendingChangesRef.current.filter((change) => change.type === 'harvest');
            const nextHarvestRecords = pendingHarvestChanges.length > 0
              ? applyPendingHarvestChanges(serverHarvestRecords, pendingHarvestChanges)
              : serverHarvestRecords;
            const hasChanges = !areCollectionsEqual(currentState.harvestRecords, nextHarvestRecords);
            const freshnessChanged = !snapshot.metadata.fromCache && !harvestAuthoritative;
            if (!hasChanges && !freshnessChanged) return;
            if (!snapshot.metadata.fromCache) harvestAuthoritative = true;
            const syncedAt = snapshot.metadata.fromCache
              ? usePondStore.getState().lastFarmCacheUpdate
              : Date.now();
            usePondStore.setState({
              ...(hasChanges ? { harvestRecords: nextHarvestRecords } : {}),
              farmCacheStatus: 'ready',
              lastFarmCacheUpdate: syncedAt,
            });
            if (hasChanges) {
              const harvestOnly = !snapshot.metadata.hasPendingWrites && pendingChangesRef.current.length === 0;
              persistCurrentFarmSnapshot(snapshot.metadata.fromCache, syncedAt, harvestOnly);
            } else if (typeof syncedAt === 'number') {
              persistFreshnessUpdate(syncedAt);
            }
            console.log(`Received ${serverHarvestRecords.length} harvest records from server`);
          } catch (error) {
            restore?.reject(error);
            console.error('Error processing harvest records snapshot:', error);
            setSyncStatus(prev => ({ ...prev, error: 'Error processing harvest data' }));
          }
        },
        (error) => {
          restore?.reject(error);
          console.error('Error listening to harvest records:', error);
          setSyncStatus(prev => ({ ...prev, error: 'Unable to sync harvest data' }));
        }
      );
      newUnsubscribeCallbacks.push(unsubscribeHarvest);
      if (__DEV__) console.log('[FirebaseSync] harvestRecords listener attached');
    } catch (error) {
      restore?.reject(error);
      active = false;
      newUnsubscribeCallbacks.splice(0).forEach((unsubscribe) => unsubscribe());
      setPondLoad('failed');
      console.error('Error setting up Firebase listeners:', error);
      setSyncStatus(prev => ({ ...prev, error: 'Failed to connect to Firebase' }));
    }
    return newUnsubscribeCallbacks.map(unsubscribe => () => {
      active = false;
      invalidateOfflineMutationsCache(userId, companyId);
      unsubscribe();
    });
  }, [pendingChangesRef, setSyncStatus]);

  // Setup real-time listeners when company is available.
  useEffect(() => {
    if (!activeCompanyId || !user?.uid || !pendingStorageReady) {
      listenerOwner.stop();
      initialLoadComplete.current = false;
      return;
    }

    if (__DEV__) console.log(`[FirebaseSync] initialize company ${activeCompanyId}`);
    listenerOwner.start(activeCompanyId, () => setupRealtimeListeners(user.uid, activeCompanyId));

    return () => {
      restoring.current?.reject(new Error('Farm changed during restore.'));
      const didStop = listenerOwner.stop(activeCompanyId);
      if (didStop) {
        initialLoadComplete.current = false;
        if (__DEV__) console.log(`[FirebaseSync] cleanup company ${activeCompanyId}`);
      }
    };
  }, [activeCompanyId, attempt, listenerOwner, pendingStorageReady, setupRealtimeListeners, user?.uid]);

  const manualRestore = useCallback(async () => {
    const companyId = activeCompanyId;
    const uid = user?.uid;
    const state = usePondStore.getState();
    if (!uid || !companyId || !isOnlineRef.current || !pendingStorageReady || !pendingStorageKey
      || pendingIdentityRef.current !== pendingStorageKey || listenerOwner.getActiveCompanyId() !== companyId
      || state.currentCompanyId !== companyId || state.farmCacheUserId !== uid || restoring.current) {
      throw new Error('Farm sync is not ready for restore.');
    }

    // Reuse the normal snapshot handlers so queued edits are applied on top of server data.
    setIsRestoring(true);
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      await new Promise<void>((resolve, reject) => {
        const request = { resolve, reject };
        restoring.current = request;
        timeout = setTimeout(() => reject(new Error('Cloud restore timed out.')), 30000);
        listenerOwner.stop(companyId);
        listenerOwner.start(companyId, () => setupRealtimeListeners(uid, companyId, request));
      });
      await flushFarmCachePersist(uid, companyId);
      if (listenerOwner.getActiveCompanyId() !== companyId || pendingIdentityRef.current !== pendingStorageKey) {
        throw new Error('Farm changed during restore.');
      }
    } catch (error) {
      if (listenerOwner.stop(companyId)) {
        listenerOwner.start(companyId, () => setupRealtimeListeners(uid, companyId));
      }
      throw error;
    } finally {
      clearTimeout(timeout);
      restoring.current = null;
      setIsRestoring(false);
    }
  }, [activeCompanyId, isOnlineRef, listenerOwner, pendingIdentityRef, pendingStorageKey, pendingStorageReady, setupRealtimeListeners, user?.uid]);

  return { manualRestore, isRestoring, pondLoad, retryPonds };
}
