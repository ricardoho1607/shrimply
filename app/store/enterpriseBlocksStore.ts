import { areCollectionsEqual } from '../../shared/incrementalSync';
import { create } from 'zustand';
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { auth, db } from '@/config/firebase';
import {
  loadOfflineCollectionWithMutations,
  overlayOfflineMutations,
  persistOfflineCollection,
} from '../services/offlineWorkspace';
import {
  sortFarmBlocks,
  type EnterpriseTechnician,
  type FarmBlock,
} from '../../shared/enterpriseBlocks';
import { getCompanyTechnicians } from '../../shared/cycleTechnicianAssignment';

export interface CompanyEnterpriseSlice {
  blocks: FarmBlock[];
  technicians: EnterpriseTechnician[];
  loading: boolean;
  error: string | null;
}

export const EMPTY_BLOCKS: FarmBlock[] = [];
export const EMPTY_TECHNICIANS: EnterpriseTechnician[] = [];

const createDefaultSlice = (loading = false): CompanyEnterpriseSlice => ({
  blocks: EMPTY_BLOCKS,
  technicians: EMPTY_TECHNICIANS,
  loading,
  error: null,
});

interface ListenerEntry {
  refCount: number;
  userId?: string;
  active: boolean;
  unsubscribe: () => void;
}

const blockListeners = new Map<string, ListenerEntry>();
const technicianListeners = new Map<string, ListenerEntry>();

interface EnterpriseBlocksStore {
  byCompany: Record<string, CompanyEnterpriseSlice>;
  subscribeBlocks: (companyId: string, userId?: string) => () => void;
  subscribeTechnicians: (companyId: string, userId?: string) => () => void;
  setCompanyBlocks: (companyId: string, blocks: FarmBlock[]) => void;
  clearData: () => void;
}

const patchCompanySlice = (
  set: (updater: (state: EnterpriseBlocksStore) => Partial<EnterpriseBlocksStore>) => void,
  companyId: string,
  patch: Partial<CompanyEnterpriseSlice>,
) => {
  set((state) => {
    const existing = state.byCompany[companyId] ?? createDefaultSlice();
    return {
      byCompany: {
        ...state.byCompany,
        [companyId]: { ...existing, ...patch },
      },
    };
  });
};

export const useEnterpriseBlocksStore = create<EnterpriseBlocksStore>((set, get) => ({
  byCompany: {},

  subscribeBlocks: (companyId, userId) => {
    const effectiveUserId = userId ?? auth.currentUser?.uid;
    const existing = blockListeners.get(companyId);
    if (existing) {
      existing.refCount += 1;
      if (effectiveUserId && !existing.userId) {
        existing.userId = effectiveUserId;
      }
      let released = false;
      return () => {
        if (released) return;
        released = true;
        if (blockListeners.get(companyId) !== existing) return;
        existing.refCount = Math.max(0, existing.refCount - 1);
        if (existing.refCount === 0) {
          existing.active = false;
          blockListeners.delete(companyId);
          try {
            existing.unsubscribe();
          } catch {
            /* ignore */
          }
        }
      };
    }

    const currentSlice = get().byCompany[companyId];
    patchCompanySlice(set, companyId, {
      loading: currentSlice ? currentSlice.loading : true,
      error: null,
    });

    let blocksSnapshotVersion = 0;
    let lastPersistedBlocks: FarmBlock[] | null = null;
    const entry: ListenerEntry = {
      refCount: 1,
      userId: effectiveUserId,
      active: true,
      unsubscribe: () => undefined,
    };
    blockListeners.set(companyId, entry);

    if (effectiveUserId) {
      void loadOfflineCollectionWithMutations<FarmBlock>(
        effectiveUserId,
        companyId,
        'enterprise-blocks',
        ['companies', companyId, 'blocks'],
      ).then((cachedBlocks) => {
        if (!entry.active) return;
        if (cachedBlocks.length > 0 && blocksSnapshotVersion === 0) {
          const sortedCachedBlocks = sortFarmBlocks(cachedBlocks);
          lastPersistedBlocks = sortedCachedBlocks;
          patchCompanySlice(set, companyId, {
            blocks: sortedCachedBlocks,
            loading: false,
          });
        } else if (blocksSnapshotVersion === 0) {
          patchCompanySlice(set, companyId, { loading: false });
        }
      }).catch((cacheError) => {
        if (!entry.active) return;
        console.error('Unable to load cached enterprise data:', cacheError);
        patchCompanySlice(set, companyId, { loading: false });
      });
    }

    const blocksQuery = query(
      collection(db, 'companies', companyId, 'blocks'),
      orderBy('createdAt', 'asc'),
    );

    entry.unsubscribe = onSnapshot(blocksQuery, { includeMetadataChanges: true }, (snapshot) => {
      if (!entry.active) return;
      const remoteBlocks = sortFarmBlocks(snapshot.docs.map((blockDoc) => ({
        id: blockDoc.id,
        ...blockDoc.data(),
      } as FarmBlock)));
      if (snapshot.metadata.fromCache && remoteBlocks.length === 0) {
        patchCompanySlice(set, companyId, { loading: false });
        return;
      }
      const snapshotVersion = ++blocksSnapshotVersion;
      const cacheUserId = entry.userId ?? auth.currentUser?.uid;
      void (async () => {
        const nextBlocks = cacheUserId
          ? await overlayOfflineMutations(remoteBlocks, cacheUserId, companyId, ['companies', companyId, 'blocks'])
          : remoteBlocks;
        if (!entry.active || snapshotVersion !== blocksSnapshotVersion) return;
        const sortedNextBlocks = sortFarmBlocks(nextBlocks);
        const changed = !lastPersistedBlocks || !areCollectionsEqual(lastPersistedBlocks, sortedNextBlocks);
        if (changed) {
          patchCompanySlice(set, companyId, {
            blocks: sortedNextBlocks,
            loading: false,
          });
        } else {
          patchCompanySlice(set, companyId, { loading: false });
        }
        if (cacheUserId && changed) {
          lastPersistedBlocks = sortedNextBlocks;
          await persistOfflineCollection(cacheUserId, companyId, 'enterprise-blocks', sortedNextBlocks);
        }
      })().catch((overlayError) => {
        if (!entry.active) return;
        console.error('Unable to apply pending block changes:', overlayError);
        if (snapshotVersion === blocksSnapshotVersion) {
          patchCompanySlice(set, companyId, {
            blocks: remoteBlocks,
            loading: false,
          });
        }
      });
    }, (snapshotError) => {
      if (!entry.active) return;
      console.error('Error loading enterprise blocks:', snapshotError);
      patchCompanySlice(set, companyId, {
        error: 'Unable to load farm blocks.',
        loading: false,
      });
    });

    let released = false;
    return () => {
      if (released) return;
      released = true;
      if (blockListeners.get(companyId) !== entry) return;
      entry.refCount = Math.max(0, entry.refCount - 1);
      if (entry.refCount === 0) {
        entry.active = false;
        blockListeners.delete(companyId);
        try {
          entry.unsubscribe();
        } catch {
          /* ignore */
        }
      }
    };
  },

  subscribeTechnicians: (companyId, userId) => {
    const effectiveUserId = userId ?? auth.currentUser?.uid;
    const existing = technicianListeners.get(companyId);
    if (existing) {
      existing.refCount += 1;
      if (effectiveUserId && !existing.userId) {
        existing.userId = effectiveUserId;
      }
      let released = false;
      return () => {
        if (released) return;
        released = true;
        if (technicianListeners.get(companyId) !== existing) return;
        existing.refCount = Math.max(0, existing.refCount - 1);
        if (existing.refCount === 0) {
          existing.active = false;
          technicianListeners.delete(companyId);
          try {
            existing.unsubscribe();
          } catch {
            /* ignore */
          }
        }
      };
    }

    let techniciansSnapshotVersion = 0;
    let lastPersistedTechnicians: (EnterpriseTechnician & { id: string })[] | null = null;
    const entry: ListenerEntry = {
      refCount: 1,
      userId: effectiveUserId,
      active: true,
      unsubscribe: () => undefined,
    };
    technicianListeners.set(companyId, entry);

    if (effectiveUserId) {
      void loadOfflineCollectionWithMutations<EnterpriseTechnician & { id: string }>(
        effectiveUserId,
        companyId,
        'enterprise-technicians',
        ['users'],
      ).then((cachedTechnicians) => {
        if (!entry.active) return;
        if (cachedTechnicians.length > 0 && techniciansSnapshotVersion === 0) {
          lastPersistedTechnicians = cachedTechnicians.map((member) => ({ ...member, id: member.uid }));
          patchCompanySlice(set, companyId, { technicians: cachedTechnicians });
        }
      }).catch((cacheError) => {
        if (!entry.active) return;
        console.error('Unable to load cached enterprise technicians:', cacheError);
      });
    }

    const techniciansQuery = query(
      collection(db, 'users'),
      where('companyId', '==', companyId),
    );

    entry.unsubscribe = onSnapshot(techniciansQuery, { includeMetadataChanges: true }, (snapshot) => {
      if (!entry.active) return;
      const team = getCompanyTechnicians(
        snapshot.docs.map((userDoc) => ({ ...userDoc.data(), id: userDoc.id })),
        companyId,
      );
      if (snapshot.metadata.fromCache && team.length === 0) return;
      techniciansSnapshotVersion += 1;
      const comparableTeam = team.map((member) => ({ ...member, id: member.uid }));
      const changed = !lastPersistedTechnicians || !areCollectionsEqual(lastPersistedTechnicians, comparableTeam);
      if (changed) {
        patchCompanySlice(set, companyId, { technicians: team });
      }
      const cacheUserId = entry.userId ?? auth.currentUser?.uid;
      if (cacheUserId && changed && (!snapshot.metadata.fromCache || team.length > 0)) {
        lastPersistedTechnicians = comparableTeam;
        void persistOfflineCollection(cacheUserId, companyId, 'enterprise-technicians', team);
      }
    }, (snapshotError) => {
      if (!entry.active) return;
      console.error('Error loading enterprise technicians:', snapshotError);
      patchCompanySlice(set, companyId, {
        error: 'Farm blocks loaded, but technicians could not be loaded.',
      });
    });

    let released = false;
    return () => {
      if (released) return;
      released = true;
      if (technicianListeners.get(companyId) !== entry) return;
      entry.refCount = Math.max(0, entry.refCount - 1);
      if (entry.refCount === 0) {
        entry.active = false;
        technicianListeners.delete(companyId);
        try {
          entry.unsubscribe();
        } catch {
          /* ignore */
        }
      }
    };
  },

  setCompanyBlocks: (companyId, blocks) => {
    patchCompanySlice(set, companyId, { blocks: sortFarmBlocks(blocks) });
  },

  clearData: () => {
    for (const entry of blockListeners.values()) {
      entry.active = false;
      try { entry.unsubscribe(); } catch { /* ignore */ }
    }
    blockListeners.clear();
    for (const entry of technicianListeners.values()) {
      entry.active = false;
      try { entry.unsubscribe(); } catch { /* ignore */ }
    }
    technicianListeners.clear();
    set({ byCompany: {} });
  },
}));
