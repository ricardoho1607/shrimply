import { createHarvestOperation, groupHarvestEntriesByDate, expandHarvestOperationChange, isHarvestPayloadMatch, type HarvestOperation } from '../../shared/harvestOperation';
import { create } from "zustand";
import { resolvePhysicalPond } from '../../shared/physicalPondIdentity';
import {
  calculatePondMetricsWithHarvest as calculateSharedPondMetricsWithHarvest,
  isBaselineSampling,
  getPondCurrentDoc as getSharedPondCurrentDoc,
  toFiniteNumber,
  type MortalityObservationType,
  type PondMetricsWithHarvest,
  type FeedingResponse,
} from "../../shared/pondCalculations";
import { getFarmDateKey, resolveFarmTimeZone } from '../../shared/farmDate';
import {
  applyHarvestImpactToPond,
  getHarvestDateSampling,
  getInvalidHarvestDraftLine,
  getNextPartialHarvestNumber,
  reverseHarvestImpactOnPond,
  withHarvestReference,
  withFinalHarvestDates,
  type HarvestType,
} from '../../shared/harvestCalculations';
import { harvestPondsBelongToCycle } from '../../shared/harvestCycleScope';
import {
  applyPendingPondChanges,
  applyPendingHarvestChanges,
  createOfflineOperationId,
  isSameOfflineFarmIdentity,
  rollbackPendingHarvestCreate,
  rollbackPendingHarvestDelete,
  rollbackPendingHarvestEdit,
} from '../../shared/offlineWorkspace';

export {
  getPondBaselineFeed,
  getPondBaselinePopulation,
  getPondOperationalFeed,
  getPondTotalFeedConsumed,
  getSamplingFeedAmount,
  isBaselineSampling,
} from "../../shared/pondCalculations";
export type { FeedingResponse, MortalityObservationType } from "../../shared/pondCalculations";

export interface FeedAllocation {
  inventoryFeedId: string;
  quantityKg: number;
}

export interface FeedData { 
  totalDailyFeed: string; 
  feedingResponse?: FeedingResponse | null;
  inventoryFeedId?: string | null;
  feedAllocations?: FeedAllocation[];
  cycleId?: string;
  cycleName?: string;
  pondCycleId?: string;
}
export interface HarvestData { biomass: string; size: string; pricePerKg: string; subBiomass: string; subSize: string; subPricePerKg: string; cycleId?: string; cycleName?: string; pondCycleId?: string; }
export interface HarvestRecord { id: string; date: string; cycleId?: string; cycleName?: string; blockId?: string; blockName?: string; ponds: { pondId: string; pondName: string; cycleId?: string; cycleName?: string; pondCycleId?: string; blockId?: string; blockName?: string; harvestType?: HarvestType; partialHarvestNumber?: number; harvestReferenceSamplingId?: string | null; harvestReferenceSamplingDate?: string | null; harvestReferenceMbw?: number | string | null; biomass: string; size: string; price: string; subBiomass: string; subSize: string; subPrice: string; }[]; }

export type PondCycleStatus = 'active' | 'ended';
export type PondCycleEndReason = 'harvested' | 'disease' | 'reset' | 'other';
export type FarmCycleStatus = 'planning' | 'stocking' | 'active' | 'closing' | 'closed';

export interface FarmCycle {
  id: string;
  cycleName: string;
  status: FarmCycleStatus;
  blockIds?: string[];
  blockNames?: string[];
  blockId?: string;
  blockName?: string;
  plannedPondIds?: string[];
  assignedTechnicianId?: string | null;
  plannedStartDate?: string;
  plannedStockingEndDate?: string;
  stockingStartDate?: string;
  stockingEndDate?: string;
  closedAt?: string;
  createdAt?: any;
  updatedAt?: any;
  createdBy?: string;
  updatedBy?: string;
}

export interface PhysicalPond {
  id: string;
  pondName: string;
  pondArea: number;
  blockId?: string;
  blockName?: string;
  status?: 'idle' | 'active';
  activePondId?: string | null;
  createdAt?: any;
  updatedAt?: any;
  createdBy?: string;
  updatedBy?: string;
}

export interface Sampling {
  observedAt?: string;
  observedAtByField?: Record<string, string>;
  ammoniaBasis?: string;
  nitriteBasis?: string; nitriteMgL?: string;
  id: string; date: string; mbw: number; mortality: number; feed?: number;
  feedEntryStatus?: 'not_recorded' | 'fasted' | 'recorded';
  cycleId?: string; cycleName?: string; pondCycleId?: string;
  isBaselineEstimate?: boolean; source?: 'midcycle_onboarding' | string;
  estimatedPopulation?: number; estimatedSurvivalRate?: number; cumulativeFeedToDate?: number;
  phMorning?: string; phEvening?: string; doMorning?: string; doEvening?: string;
  transparency?: string; transparencyMorning?: string; transparencyEvening?: string;
  salinity?: string;
  temperature?: string; temperatureMorning?: string; temperatureEvening?: string;
  waterAppearance?: string; waterAppearanceMorning?: string; waterAppearanceEvening?: string;
  waterDepthCm?: string; waterDepthCmMorning?: string; waterDepthCmEvening?: string;
  alkalinity?: string;
  waterQualityRecordedByName?: string;
  ammonia?: string;
  operationalNotes?: string;
  weatherEvent?: 'rain' | 'heavy_rain' | 'sudden_cloud' | null;
  waterExchangePercent?: string;
  sludgeLoad?: 'low' | 'moderate' | 'high' | null;
  surfaceScum?: boolean | null;
  shrimpBehaviour?: 'normal' | 'abnormal' | null;
  feedData?: FeedData; harvestData?: HarvestData;
}

export const hasWaterQualityData = (
  sampling: Pick<Sampling, 'phMorning' | 'phEvening' | 'doMorning' | 'doEvening' | 'transparency' | 'salinity' | 'temperature' | 'waterAppearance' | 'waterDepthCm' | 'alkalinity' | 'operationalNotes' | 'ammonia' | 'nitriteMgL' | 'weatherEvent' | 'waterExchangePercent' | 'sludgeLoad' | 'surfaceScum' | 'shrimpBehaviour'>,
): boolean => [
  sampling.phMorning,
  sampling.phEvening,
  sampling.doMorning,
  sampling.doEvening,
  sampling.transparency,
  sampling.salinity,
  sampling.temperature,
  sampling.waterAppearance,
  sampling.waterDepthCm,
  sampling.alkalinity,
  sampling.ammonia,
  sampling.nitriteMgL,
  sampling.operationalNotes,
  sampling.weatherEvent,
  sampling.waterExchangePercent,
  sampling.sludgeLoad,
  sampling.surfaceScum,
  sampling.shrimpBehaviour,
].some((value) => value !== null && value !== undefined && String(value).trim() !== '');

export interface MortalityRecord {
  id: string;
  date: string;
  observationType: MortalityObservationType;
  count: number;
  siphonedCount?: number;
  mortalCount?: number;
  siponShift?: 'morning' | 'evening';
  mbwAtRecord?: number;
  notes?: string;
  recordedAt: string;
  recordedBy: string;
  cycleId?: string;
  cycleName?: string;
  pondCycleId: string;
}

export type CycleStartMode = 'new' | 'midcycle';

export type LabReportStatus = {
  labReportId?: string;
  reportType?: 'water_quality' | 'plankton' | 'combined';
  sampleDate?: string;
  status?: 'good' | 'info' | 'watch' | 'warning' | 'critical';
  mainIssue?: string;
  keyRisks?: string[];
  recommendations?: string[];
  updatedAt?: unknown;
};

export interface Pond {
  id: string; pondName: string; pondArea: number; density: number; initialPopulation: number; initialStock?: number; docStart: string; supplier: string; plSupplier?: string; initialWeight: number; samplings: Sampling[];
  physicalPondId?: string;
  blockId?: string;
  blockName?: string;
  mortalityRecords?: MortalityRecord[];
  totalHarvestedBiomass?: number; totalHarvestedPopulation?: number; totalHarvestedFeed?: number;
  partialHarvestCount?: number;
  finalHarvestDates?: string[] | null;
  postHarvestBaselineDate?: string | null;
  postHarvestRemainingBiomass?: number | null;
  postHarvestRemainingPopulation?: number | null;
  postHarvestReferenceSamplingId?: string | null;
  postHarvestReferenceSamplingDate?: string | null;
  postHarvestReferenceMbw?: number | null;
  appliedHarvestOperationId?: string;
  appliedHarvestOperationIds?: string[];
  reversedHarvestOperationIds?: string[];
  lastAppliedHarvestId?: string | null;
  appliedHarvestIds?: string[];
  latestLabStatus?: LabReportStatus & {
    byType?: {
      water_quality?: LabReportStatus;
      plankton?: LabReportStatus;
    };
  };
  cycleId?: string; cycleName?: string; pondCycleId?: string;
  cycleStatus?: PondCycleStatus; cycleStartedAt?: string; cycleEndedAt?: string; cycleEndedBy?: string; cycleEndReason?: PondCycleEndReason; previousCyclePondId?: string;
  cycleStartMode?: CycleStartMode;
  baselineDate?: string;
  baselineDoc?: number;
  baselineMbw?: number;
  baselineEstimatedPopulation?: number;
  baselineSurvivalRate?: number;
  baselineCumulativeFeed?: number;
  baselineSource?: 'user_midcycle_estimate' | string;
}

export const getPondCycleStatus = (pond: Pick<Pond, 'cycleStatus'>): PondCycleStatus => pond.cycleStatus === 'ended' ? 'ended' : 'active';
export const isPondCycleActive = (pond: Pick<Pond, 'cycleStatus'>): boolean => getPondCycleStatus(pond) === 'active';
export const getPondPlSupplier = (pond: Pick<Pond, 'plSupplier' | 'supplier'>): string => pond.plSupplier || pond.supplier || 'N/A';
export const isFarmCycleOpen = (cycle: Pick<FarmCycle, 'status'>): boolean => ['planning', 'stocking', 'active'].includes(cycle.status);
export const getActiveFarmCycle = (cycles: FarmCycle[]): FarmCycle | undefined => cycles.find(isFarmCycleOpen);
export const getPhysicalPondKey = (pondName: string): string => pondName.trim().toLowerCase();

const normalizeSamplingNumbers = <T extends Partial<Sampling>>(sampling: T): T => ({
  ...sampling,
  ...(sampling.mbw !== undefined ? { mbw: toFiniteNumber(sampling.mbw) } : {}),
  ...(sampling.mortality !== undefined ? { mortality: toFiniteNumber(sampling.mortality) } : {}),
  ...(sampling.feed !== undefined ? { feed: toFiniteNumber(sampling.feed) } : {}),
});
export const normalizeCycleTechnicianId = (
  technicianId?: string | null,
): string | null | undefined => {
  if (technicianId === undefined) return undefined;
  if (typeof technicianId !== 'string') return null;
  return technicianId.trim() || null;
};
interface AddPondOptions {
  cycle?: FarmCycle;
  assignedTechnicianId?: string | null;
}
export const buildDefaultFarmCycle = (existingCycles: FarmCycle[] = [], timeZone?: string): FarmCycle => {
  const now = Date.now();
  const today = getFarmDateKey(new Date(now), timeZone);
  return {
    id: `cycle-${now}`,
    cycleName: `Cycle ${existingCycles.length + 1}`,
    status: 'stocking',
    plannedStartDate: today,
    stockingStartDate: today,
  };
};
export const normalizePondLifecycle = (pond: Pond): Pond => ({
  ...pond,
  samplings: Array.isArray(pond.samplings) ? pond.samplings : [],
  mortalityRecords: Array.isArray(pond.mortalityRecords) ? pond.mortalityRecords : [],
  supplier: pond.supplier || pond.plSupplier || '',
  plSupplier: pond.plSupplier || pond.supplier || '',
  pondCycleId: pond.pondCycleId || pond.id,
  cycleStatus: getPondCycleStatus(pond),
  cycleStartedAt: pond.cycleStartedAt || pond.docStart,
  cycleStartMode: pond.cycleStartMode || 'new',
});

export type FarmCacheStatus = 'idle' | 'hydrating' | 'ready' | 'miss';

export type DurableOutcomeStatus = 'accepted' | 'rejected' | 'pending';

export interface DurableOutcome {
  success: boolean;
  status?: DurableOutcomeStatus;
  error?: string;
}

export type LifecycleChange = { action: 'create' | 'update' | 'delete' } & (
  | { type: 'pond'; data: Pond }
  | { type: 'physicalPond'; data: PhysicalPond }
  | { type: 'cycle'; data: FarmCycle }
);

// Guard overlapping edits while their shared local queue write is in flight.
const pendingLifecycleWrites = new WeakMap<() => PondStore, Set<string>>();
async function persistLifecycleChanges(state: PondStore, get: () => PondStore, changes: LifecycleChange[]) {
  if (!state.firebaseSync?.syncLifecycleChanges) throw new Error('Farm sync is not ready. Please try again.');
  const pending = pendingLifecycleWrites.get(get) || new Set<string>();
  pendingLifecycleWrites.set(get, pending);
  const keys = changes.map(change => `${state.farmCacheUserId}:${state.currentCompanyId}:${change.type}:${change.data.id}`);
  if (keys.some(key => pending.has(key))) throw new Error('This pond or cycle is still saving. Please try again shortly.');
  keys.forEach(key => pending.add(key));
  try {
    const outcome = await state.firebaseSync.syncLifecycleChanges(changes);
    if (!outcome.success) throw new Error(outcome.error || 'Unable to save farm changes locally.');
    const current = get();
    if (current.currentCompanyId !== state.currentCompanyId || current.farmCacheUserId !== state.farmCacheUserId) {
      throw new Error('Saved to the previous account queue. Return to that account to continue.');
    }
  } finally {
    keys.forEach(key => pending.delete(key));
  }
}

interface PondStore {
  ponds: Pond[]; physicalPonds: PhysicalPond[]; cycles: FarmCycle[]; harvestRecords: HarvestRecord[]; currentCompanyId?: string; currentTimeZone?: string; farmCacheUserId?: string; farmCacheStatus: FarmCacheStatus; lastFarmCacheUpdate?: number; isBackingUp: boolean; isRestoring: boolean; lastBackupTime?: number;
  firebaseSync?: { syncHarvestOperation?: (operation: HarvestOperation<HarvestRecord>) => Promise<DurableOutcome>; syncLifecycleChanges?: (changes: LifecycleChange[]) => Promise<DurableOutcome>; syncPond: (action: 'create' | 'update' | 'delete', pond: Pond) => Promise<DurableOutcome> | void; syncPhysicalPond?: (action: 'create' | 'update' | 'delete', pond: PhysicalPond) => Promise<DurableOutcome> | void; syncSampling: (action: 'create' | 'update' | 'delete', pondId: string, sampling: Sampling, samplingId?: string) => Promise<DurableOutcome> | void; syncMortality?: (action: 'create' | 'update' | 'delete', pondId: string, record: MortalityRecord, recordId?: string) => Promise<DurableOutcome> | void; syncHarvestRecord: (action: 'create' | 'update' | 'delete', harvestRecord: HarvestRecord, previousRecord?: HarvestRecord, operationId?: string) => Promise<DurableOutcome> | void; syncCycle?: (action: 'create' | 'update' | 'delete', cycle: FarmCycle) => Promise<DurableOutcome> | void; };
  
  addFarmCycle: (cycle?: Partial<FarmCycle>) => Promise<FarmCycle>;
  updateFarmCycle: (cycleId: string, updates: Partial<FarmCycle>) => Promise<void>;
  closeFarmCycle: (cycleId: string, closedAt: string, options?: { sync?: boolean; endedBy?: string }) => Promise<void>;
  addPhysicalPond: (pond: PhysicalPond, options?: { sync?: boolean }) => Promise<void>;
  updatePhysicalPond: (pondId: string, updates: Partial<PhysicalPond>) => Promise<void>;
  deletePhysicalPond: (pondId: string) => Promise<void>;
  addPond: (pond: Pond, options?: AddPondOptions) => Promise<boolean>; updatePond: (pondId: string, updates: Partial<Pond>) => Promise<void>; deletePond: (pondId: string) => Promise<void>; endPondCycle: (pondId: string, endedAt: string, reason: PondCycleEndReason, endedBy?: string) => Promise<void>; addSampling: (pondId: string, sampling: Sampling) => Promise<DurableOutcome>; updateSampling: (pondId: string, samplingId: string, updates: Partial<Sampling>) => void; deleteSampling: (pondId: string, samplingId: string) => void; addMortalityRecord: (pondId: string, record: MortalityRecord) => Promise<DurableOutcome>; updateMortalityRecord: (pondId: string, recordId: string, updates: Partial<MortalityRecord>) => void; deleteMortalityRecord: (pondId: string, recordId: string) => void;
  saveHarvestOperation: (operation: HarvestOperation<HarvestRecord>) => Promise<DurableOutcome>;
  addHarvestRecord: (record: HarvestRecord, operationId?: string) => Promise<DurableOutcome>; updateHarvestRecord: (harvestId: string, record: HarvestRecord, operationId?: string) => Promise<DurableOutcome>; removeHarvestRecord: (harvestId: string, operationId?: string) => Promise<DurableOutcome>; processHarvestImpact: (record: HarvestRecord) => void; reverseHarvestImpact: (record: HarvestRecord) => void;
  
  addWaterQuality: (pondId: string, record: { observedAtByField?: Record<string, string>; ammoniaBasis?: string; nitriteBasis?: string; nitriteMgL?: string; phMorning: string; phEvening: string; doMorning: string; doEvening: string; transparency: string; salinity: string; temperature?: string; waterAppearance?: string; waterDepthCm?: string; alkalinity?: string; waterQualityRecordedByName?: string; ammonia?: string; operationalNotes?: string; weatherEvent?: Sampling['weatherEvent']; waterExchangePercent?: string; sludgeLoad?: Sampling['sludgeLoad']; surfaceScum?: boolean | null; shrimpBehaviour?: Sampling['shrimpBehaviour']; }) => void;
  addFeedData: (pondId: string, record: FeedData, date: string, localOnly?: boolean) => void;
  addHarvestData: (pondId: string, record: HarvestData) => void;
  
  getPondById: (pondId: string) => Pond | undefined; getPondSamplingData: (pondName: string) => Sampling[]; getSamplingDataFlat: () => (Sampling & { pondName: string })[];
  
  calculatePondMetricsWithHarvest: (pond: Pond) => PondMetricsWithHarvest;
  
  switchAccount: (companyId: string, timeZone?: string, userId?: string) => void; clearData: () => void; setFirebaseSync: (sync: PondStore['firebaseSync']) => void;
  backupToFirebase: (userId: string) => Promise<void>; restoreFromFirebase: (userId: string) => Promise<void>;
}

export const usePondStore = create<PondStore>()(
    (set, get) => ({
      ponds: [], physicalPonds: [], cycles: [], harvestRecords: [], currentCompanyId: undefined, currentTimeZone: undefined, farmCacheUserId: undefined, farmCacheStatus: 'idle', lastFarmCacheUpdate: undefined, isBackingUp: false, isRestoring: false, lastBackupTime: undefined, firebaseSync: undefined,
      
      setFirebaseSync: (sync) => set({ firebaseSync: sync }),
      
      switchAccount: (companyId: string, timeZone?: string, userId?: string) => {
        const state = get();
        const resolvedTimeZone = resolveFarmTimeZone(timeZone);
        const userChanged = Boolean(userId && state.farmCacheUserId && state.farmCacheUserId !== userId);
        if (state.currentCompanyId !== companyId || userChanged) {
          console.log(`Switching account from ${state.currentCompanyId} to ${companyId}`);
          set({ ponds: [], physicalPonds: [], cycles: [], harvestRecords: [], currentCompanyId: companyId, currentTimeZone: resolvedTimeZone, farmCacheUserId: userId, farmCacheStatus: 'miss', lastFarmCacheUpdate: undefined });
        } else if (state.currentTimeZone !== resolvedTimeZone) {
          set({ currentTimeZone: resolvedTimeZone, ...(userId ? { farmCacheUserId: userId } : {}) });
        } else if (userId && state.farmCacheUserId !== userId) {
          set({ farmCacheUserId: userId });
        }
      },
      
      clearData: () => set({ ponds: [], physicalPonds: [], cycles: [], harvestRecords: [], currentCompanyId: undefined, currentTimeZone: undefined, farmCacheUserId: undefined, farmCacheStatus: 'idle', lastFarmCacheUpdate: undefined }),
      
      backupToFirebase: async (userId: string) => { console.log('Legacy backupToFirebase called - real-time sync handles this now'); return Promise.resolve(); },
      restoreFromFirebase: async (userId: string) => { console.log('Legacy restoreFromFirebase called - real-time sync handles this now'); return Promise.resolve(); },
      
      addFarmCycle: async (cycle) => {
        const state = get();
        const normalizedTechnicianId = normalizeCycleTechnicianId(cycle?.assignedTechnicianId);
        const newCycle: FarmCycle = {
          ...buildDefaultFarmCycle(state.cycles, state.currentTimeZone),
          ...cycle,
          ...(normalizedTechnicianId !== undefined ? { assignedTechnicianId: normalizedTechnicianId } : {}),
        };
        await persistLifecycleChanges(state, get, [{ type: 'cycle', action: 'create', data: newCycle }]);
        set((state) => ({ cycles: [...state.cycles.filter(cycle => cycle.id !== newCycle.id), newCycle] }));
        return newCycle;
      },

      updateFarmCycle: async (cycleId, updates) => {
        const state = get();
        const existingCycle = state.cycles.find((cycle) => cycle.id === cycleId);
        if (!existingCycle) return;

        const updatedCycle: FarmCycle = {
          ...existingCycle,
          ...updates,
        };

        await persistLifecycleChanges(state, get, [
          { type: 'cycle', action: 'update', data: updatedCycle },
          ...(updates.cycleName ? state.ponds.filter(pond => pond.cycleId === cycleId).map(pond => ({ type: 'pond' as const, action: 'update' as const, data: { ...pond, cycleName: updates.cycleName } })) : []),
        ]);
        set((state) => ({
          cycles: state.cycles.map((cycle) => cycle.id === cycleId ? updatedCycle : cycle),
          ponds: updates.cycleName
            ? state.ponds.map((pond) => pond.cycleId === cycleId ? { ...pond, cycleName: updates.cycleName } : pond)
            : state.ponds,
          harvestRecords: updates.cycleName
            ? state.harvestRecords.map((record) => record.cycleId === cycleId ? { ...record, cycleName: updates.cycleName } : record)
            : state.harvestRecords,
        }));

      },

      closeFarmCycle: async (cycleId, closedAt, options) => {
        const state = get();
        const cycleToClose = state.cycles.find((cycle) => cycle.id === cycleId);
        const cyclePonds = state.ponds.filter((pond) =>
          pond.cycleId === cycleId ||
          (cycleId === 'legacy-active-cycle' && !pond.cycleId)
        );
        if (!cycleToClose && cyclePonds.length === 0) return;

        const fallbackCycle: FarmCycle = {
          id: cycleId,
          cycleName: cyclePonds[0]?.cycleName || 'Current Cycle',
          status: 'active',
          plannedStartDate: cyclePonds[0]?.cycleStartedAt || cyclePonds[0]?.docStart || closedAt,
          stockingStartDate: cyclePonds
            .map((pond) => pond.cycleStartedAt || pond.docStart)
            .filter(Boolean)
            .sort()[0] || closedAt,
        };
        const sourceCycle = cycleToClose || fallbackCycle;

        const closedCycle: FarmCycle = {
          ...sourceCycle,
          status: 'closed',
          closedAt,
          stockingEndDate: sourceCycle.stockingEndDate || closedAt,
        };

        const activeCycle = getActiveFarmCycle(state.cycles);
        const endedPonds = state.ponds
          .filter((pond) =>
            isPondCycleActive(pond) &&
            (pond.cycleId === cycleId || !pond.cycleId || activeCycle?.id === cycleId)
          )
          .map((pond) => normalizePondLifecycle({
            ...pond,
            cycleId: pond.cycleId || cycleId,
            cycleName: pond.cycleName || sourceCycle.cycleName,
            cycleStatus: 'ended',
            cycleEndedAt: closedAt,
            cycleEndedBy: options?.endedBy || pond.cycleEndedBy,
            cycleEndReason: pond.cycleEndReason || 'harvested',
          }));
        const endedPondIds = new Set(endedPonds.map((pond) => pond.id));
        const endedPondNames = new Set(endedPonds.map((pond) => getPhysicalPondKey(pond.pondName)));
        const releasedPhysicalPonds = state.physicalPonds
          .filter((physicalPond) =>
            (physicalPond.activePondId && endedPondIds.has(physicalPond.activePondId)) ||
            (physicalPond.status === 'active' && endedPondNames.has(getPhysicalPondKey(physicalPond.pondName)))
          )
          .map((physicalPond) => ({ ...physicalPond, status: 'idle' as const, activePondId: null }));

        if (options?.sync !== false) await persistLifecycleChanges(state, get, [
          { type: 'cycle', action: 'update', data: closedCycle },
          ...endedPonds.map(data => ({ type: 'pond' as const, action: 'update' as const, data })),
          ...releasedPhysicalPonds.map(data => ({ type: 'physicalPond' as const, action: 'update' as const, data })),
        ]);
        set((state) => ({
          cycles: cycleToClose
            ? state.cycles.map((cycle) => cycle.id === cycleId ? closedCycle : cycle)
            : [...state.cycles, closedCycle],
          ponds: state.ponds.map((pond) => endedPonds.find((endedPond) => endedPond.id === pond.id) || pond),
          physicalPonds: releasedPhysicalPonds.length > 0
            ? state.physicalPonds.map((physicalPond) =>
                releasedPhysicalPonds.find((released) => released.id === physicalPond.id) || physicalPond
              )
            : state.physicalPonds,
        }));

      },

      addPhysicalPond: async (pond, options) => {
        const state = get();
        const pondKey = getPhysicalPondKey(pond.pondName);
        const duplicate = state.physicalPonds.find((existingPond) =>
          getPhysicalPondKey(existingPond.pondName) === pondKey
        );
        if (duplicate) {
          console.warn(`Skipped adding ${pond.pondName}: this physical pond already exists.`);
          return;
        }
        const newPond: PhysicalPond = { ...pond, status: pond.status || 'idle' };
        if (options?.sync !== false) await persistLifecycleChanges(state, get, [{ type: 'physicalPond', action: 'create', data: newPond }]);
        set((state) => ({ physicalPonds: [...state.physicalPonds.filter(pond => pond.id !== newPond.id), newPond] }));
      },

      updatePhysicalPond: async (pondId, updates) => {
        const state = get();
        const existingPond = state.physicalPonds.find((pond) => pond.id === pondId);
        if (!existingPond) return;
        const updatedPond = { ...existingPond, ...updates };
        await persistLifecycleChanges(state, get, [{ type: 'physicalPond', action: 'update', data: updatedPond }]);
        set((state) => ({
          physicalPonds: state.physicalPonds.map((pond) => pond.id === pondId ? updatedPond : pond),
        }));

      },

      deletePhysicalPond: async (pondId) => {
        const state = get();
        const pondToDelete = state.physicalPonds.find((pond) => pond.id === pondId);
        if (!pondToDelete) return;
        if (pondToDelete.status === 'active' || pondToDelete.activePondId) {
          console.warn(`Skipped deleting ${pondToDelete.pondName}: active physical ponds must be ended first.`);
          return;
        }

        await persistLifecycleChanges(state, get, [{ type: 'physicalPond', action: 'delete', data: pondToDelete }]);
        set((state) => ({
          physicalPonds: state.physicalPonds.filter((pond) => pond.id !== pondId),
        }));

      },

      addPond: async (pond, options) => {
        const state = get();
        const physicalPond = resolvePhysicalPond(pond, state.physicalPonds);
        if (!physicalPond) return false;
        const pondKey = getPhysicalPondKey(pond.pondName);
        const activeDuplicate = state.ponds.find((existingPond) =>
          existingPond.id !== pond.id &&
          isPondCycleActive(existingPond) &&
          getPhysicalPondKey(existingPond.pondName) === pondKey
        );

        if (activeDuplicate || physicalPond.status === 'active' || physicalPond.activePondId) {
          console.warn(`Skipped starting ${pond.pondName}: this physical pond already has an active cycle.`);
          return false;
        }

        let cycle = pond.cycleId ? state.cycles.find((item) => item.id === pond.cycleId) : getActiveFarmCycle(state.cycles);
        const needsCycle = !cycle;
        if (!cycle) {
          cycle = options?.cycle ?? {
            ...buildDefaultFarmCycle(state.cycles, state.currentTimeZone),
            stockingStartDate: pond.docStart,
            plannedStartDate: pond.docStart,
          };
          const assignedTechnicianId = normalizeCycleTechnicianId(
            cycle.assignedTechnicianId === undefined ? options?.assignedTechnicianId : cycle.assignedTechnicianId,
          );
          if (assignedTechnicianId !== undefined) cycle = { ...cycle, assignedTechnicianId };
        }
        if (Array.isArray(cycle.plannedPondIds) && !cycle.plannedPondIds.includes(physicalPond.id)) {
          return false;
        }
        const newPond = normalizePondLifecycle({
          ...pond,
          physicalPondId: physicalPond.id,
          pondName: physicalPond.pondName,
          cycleId: pond.cycleId || cycle.id,
          cycleName: pond.cycleName || cycle.cycleName,
          pondCycleId: pond.pondCycleId || pond.id,
          supplier: pond.plSupplier || pond.supplier,
          plSupplier: pond.plSupplier || pond.supplier,
          finalHarvestDates: [],
          totalHarvestedBiomass: 0,
          totalHarvestedPopulation: 0,
          totalHarvestedFeed: 0,
          cycleStatus: 'active',
          cycleStartedAt: pond.cycleStartedAt || pond.docStart,
          cycleEndedAt: undefined,
          cycleEndedBy: undefined,
          cycleEndReason: undefined,
        });
        const updatedPhysicalPond = { ...physicalPond, status: 'active' as const, activePondId: newPond.id };
        await persistLifecycleChanges(state, get, [
          ...(needsCycle ? [{ type: 'cycle' as const, action: 'create' as const, data: cycle }] : []),
          { type: 'physicalPond', action: 'update', data: updatedPhysicalPond },
          { type: 'pond', action: 'create', data: newPond },
        ]);
        set((state) => ({
          ponds: [...state.ponds.filter(pond => pond.id !== newPond.id), newPond],
          ...(needsCycle ? { cycles: [...state.cycles.filter(item => item.id !== cycle.id), cycle] } : {}),
        }));
        if (physicalPond) {
          set((state) => ({
            physicalPonds: state.physicalPonds.map((item) => item.id === physicalPond.id ? updatedPhysicalPond : item),
          }));

        }

        return true;
      },

      deletePond: async (pondId) => {
        const state = get();
        const pondToDelete = state.ponds.find(p => p.id === pondId);
        if (!pondToDelete) return;
        if (isPondCycleActive(pondToDelete)) {
          console.warn(`Skipped deleting ${pondToDelete.pondName}: active pond cycles must be ended first.`);
          return;
        }

        const linkedPhysicalPond = state.physicalPonds.find((physicalPond) =>
          physicalPond.activePondId === pondId ||
          (isPondCycleActive(pondToDelete) && getPhysicalPondKey(physicalPond.pondName) === getPhysicalPondKey(pondToDelete.pondName))
        );
        const updatedPhysicalPond = linkedPhysicalPond
          ? { ...linkedPhysicalPond, status: 'idle' as const, activePondId: null }
          : undefined;

        await persistLifecycleChanges(state, get, [
          { type: 'pond', action: 'delete', data: pondToDelete },
          ...(updatedPhysicalPond ? [{ type: 'physicalPond' as const, action: 'update' as const, data: updatedPhysicalPond }] : []),
        ]);
        set((state) => ({
          ponds: state.ponds.filter((pond) => pond.id !== pondId),
          physicalPonds: updatedPhysicalPond
            ? state.physicalPonds.map((physicalPond) => physicalPond.id === updatedPhysicalPond.id ? updatedPhysicalPond : physicalPond)
            : state.physicalPonds,
        }));

      },

      updatePond: async (pondId, updates) => {
        const state = get();
        const pond = state.ponds.find(item => item.id === pondId);
        if (!pond) return;
        const updatedPond = normalizePondLifecycle({ ...pond, ...updates });
        await persistLifecycleChanges(state, get, [{ type: 'pond', action: 'update', data: updatedPond }]);
        set((state) => ({ ponds: state.ponds.map(pond => pond.id === pondId ? updatedPond : pond) }));
      },

      endPondCycle: async (pondId, endedAt, reason, endedBy) => {
        const state = get();
        const pondToEnd = state.ponds.find(p => p.id === pondId);
        if (!pondToEnd) return;
        const activeCycle = getActiveFarmCycle(state.cycles);

        const endedPond = normalizePondLifecycle({
          ...pondToEnd,
          cycleId: pondToEnd.cycleId || activeCycle?.id,
          cycleName: pondToEnd.cycleName || activeCycle?.cycleName,
          cycleStatus: 'ended',
          cycleEndedAt: endedAt,
          cycleEndedBy: endedBy,
          cycleEndReason: reason,
        });
        const linkedPhysicalPond = state.physicalPonds.find((physicalPond) =>
          physicalPond.activePondId === pondId ||
          (physicalPond.status === 'active' && getPhysicalPondKey(physicalPond.pondName) === getPhysicalPondKey(pondToEnd.pondName))
        );
        const releasedPhysicalPond = linkedPhysicalPond
          ? { ...linkedPhysicalPond, status: 'idle' as const, activePondId: null }
          : undefined;

        await persistLifecycleChanges(state, get, [
          { type: 'pond', action: 'update', data: endedPond },
          ...(releasedPhysicalPond ? [{ type: 'physicalPond' as const, action: 'update' as const, data: releasedPhysicalPond }] : []),
        ]);
        set((state) => ({
          ponds: state.ponds.map((pond) => pond.id === pondId ? endedPond : pond),
          physicalPonds: releasedPhysicalPond
            ? state.physicalPonds.map((physicalPond) => physicalPond.id === releasedPhysicalPond.id ? releasedPhysicalPond : physicalPond)
            : state.physicalPonds,
        }));

      },

      saveHarvestOperation: async (draft) => {
        const before = get();
        const scope = { companyId: before.currentCompanyId, userId: before.farmCacheUserId };
        const reject = (error: string): DurableOutcome => ({ success: false, status: 'rejected', error });
        if (!before.firebaseSync?.syncHarvestOperation || !scope.companyId || !scope.userId) return reject('Sync provider, authentication, or scope is unavailable.');
        let operation: HarvestOperation<HarvestRecord>;
        try {
          if (!draft.records.length) throw new Error('No ponds specified for harvest.');
          if (new Set(draft.records.map(record => record.id)).size !== draft.records.length || draft.records.some(record => record.id === draft.previousRecord?.id)) throw new Error('Invalid harvest record IDs. Reopen the harvest form.');
          groupHarvestEntriesByDate(draft.records.flatMap(record => record.ponds.map(pond => ({ ...pond, date: record.date }))), getFarmDateKey(new Date(), before.currentTimeZone));
          const source = draft.previousRecord;
          if (source && !draft.records.every(record => isHarvestPayloadMatch(before.harvestRecords.find(item => item.id === record.id), record)) && !isHarvestPayloadMatch(before.harvestRecords.find(record => record.id === source.id), source)) throw new Error('The original harvest has changed. Reopen the harvest form.');
          const records = draft.records.map(record => {
            if (!record.ponds.length) throw new Error('No ponds specified for harvest.');
            if (record.ponds.some(line => !line.biomass || !line.size || !line.price || getInvalidHarvestDraftLine(line))) throw new Error('Enter a positive biomass, size, and price for every harvest grade.');
            const cached = before.harvestRecords.find(item => item.id === record.id);
            if (cached) {
              if (!isHarvestPayloadMatch(cached, record)) throw new Error('This harvest conflicts with an earlier save.');
              return cached;
            }
            const cycle = before.cycles.find(cycle => cycle.id === record.cycleId);
            if (cycle && !isFarmCycleOpen(cycle)) throw new Error('This production cycle is closed.');
            return { ...record, ponds: record.ponds.map(line => {
              const pond = before.ponds.find(pond => pond.id === line.pondId);
              if (!pond || pond.cycleStatus === 'ended' || ((line.cycleId || record.cycleId) && (line.cycleId || record.cycleId) !== pond.cycleId)
                || (line.pondCycleId && line.pondCycleId !== (pond.pondCycleId || pond.id))) throw new Error('A pond has moved to another cycle. Reopen the harvest form.');
              if (!getHarvestDateSampling(pond, record.date)) throw new Error(`${pond.pondName} requires a positive-MBW sampling on ${record.date}.`);
              const old = source?.ponds.find(item => item.pondId === line.pondId);
              const partialHarvestNumber = line.harvestType === 'partial'
                ? line.partialHarvestNumber || (old?.harvestType === 'partial' ? old.partialHarvestNumber : undefined) || getNextPartialHarvestNumber(pond) : undefined;
              return withHarvestReference(pond, { ...line, partialHarvestNumber }, record.date, before.currentTimeZone);
            }) };
          });
          if (new Set(records.map(record => record.cycleId).filter(Boolean)).size > 1) throw new Error('All ponds must belong to the same production cycle.');
          operation = createHarvestOperation(draft.id, records, source);
        } catch (error) { return reject(error instanceof Error ? error.message : 'Invalid harvest.'); }
        const change = { id: operation.id, type: 'harvest' as const, action: operation.previousRecord ? 'update' as const : 'create' as const, data: operation, timestamp: Date.now() };
        const children = expandHarvestOperationChange(change);
        set(state => ({ ponds: applyPendingPondChanges(state.ponds, [change]),
          harvestRecords: applyPendingHarvestChanges(state.harvestRecords, [change]) }));
        const rollback = () => {
          if (!isSameOfflineFarmIdentity(get(), scope)) return;
          const ids = new Set(operation.records.map(record => record.id));
          set(state => ({
            harvestRecords: [...(operation.previousRecord ? [operation.previousRecord] : []),
              ...state.harvestRecords.filter(record => !ids.has(record.id) && record.id !== operation.previousRecord?.id)],
            ponds: state.ponds.map(pond => {
              const child = children.find(item => item.data.ponds.some((line: any) => line.pondId === pond.id)
                || (item as any).previousData?.ponds.some((line: any) => line.pondId === pond.id));
              if (!child) return pond;
              const previous = before.ponds.find(item => item.id === pond.id);
              const oldRecord = (child as any).previousData;
              const next = child.data.ponds.find((line: any) => line.pondId === pond.id);
              if (child.action === 'delete') return rollbackPendingHarvestDelete(pond, previous, next, child.data, child.id);
              if (child.action === 'update') return rollbackPendingHarvestEdit(pond, previous,
                oldRecord?.ponds.find((line: any) => line.pondId === pond.id), next, child.data, oldRecord, child.data.id, child.id);
              return rollbackPendingHarvestCreate(pond, previous, next, child.data, child.id);
            }),
          }));
        };
        try {
          const outcome = await before.firebaseSync.syncHarvestOperation(operation);
          if (!outcome?.success) { rollback(); return reject(outcome?.error || 'Failed to save harvest locally.'); }
          if (!isSameOfflineFarmIdentity(get(), scope)) return reject('Saved to the previous account queue. Return to that account to continue.');
          return outcome;
        } catch (error) { rollback(); return reject(error instanceof Error ? error.message : 'Failed to save harvest locally.'); }
      },

      addHarvestRecord: async (record, operationId?: string) => {
        const operationState = get();
        const operationScope = { companyId: operationState.currentCompanyId, userId: operationState.farmCacheUserId };
        const ponds = operationState.ponds;
        const cycles = operationState.cycles;
        if (!record.ponds || record.ponds.length === 0) {
          return { success: false, status: 'rejected', error: 'No ponds specified for harvest.' };
        }
        const pondWithoutSampling = record.ponds.find((harvestPond) => {
          const pond = ponds.find((item) => item.id === harvestPond.pondId);
          return !pond || !getHarvestDateSampling(pond, record.date);
        });
        if (pondWithoutSampling) {
          const pond = ponds.find((item) => item.id === pondWithoutSampling.pondId);
          const pondName = pond?.pondName || pondWithoutSampling.pondName || 'Pond';
          return {
            success: false,
            status: 'rejected',
            error: `${pondName} requires a positive-MBW sampling on ${record.date}.`,
          };
        }
        const firstPond = ponds.find((pond) => record.ponds.some((item) => item.pondId === pond.id));
        const resolvedCycleId = record.cycleId || firstPond?.cycleId;
        const resolvedHarvestPonds = record.ponds.map((harvestPond) => ({
          cycleId: harvestPond.cycleId || ponds.find((pond) => pond.id === harvestPond.pondId)?.cycleId,
        }));
        if (resolvedCycleId && !harvestPondsBelongToCycle(resolvedHarvestPonds, resolvedCycleId)) {
          return {
            success: false,
            status: 'rejected',
            error: 'All ponds must belong to the same production cycle.',
          };
        }
        const endedPond = record.ponds.find((harvestPond) => {
          const pond = ponds.find((item) => item.id === harvestPond.pondId);
          return pond && pond.cycleStatus === 'ended';
        });
        if (endedPond) {
          return {
            success: false,
            status: 'rejected',
            error: `Pond ${endedPond.pondName} cycle has already ended.`,
          };
        }
        if (resolvedCycleId) {
          const cycle = cycles.find((c) => c.id === resolvedCycleId);
          if (cycle && !isFarmCycleOpen(cycle)) {
            return {
              success: false,
              status: 'rejected',
              error: `Cycle ${cycle.cycleName} is closed.`,
            };
          }
        }

        const harvestRecordId = record.id || Date.now().toString();
        const stableOperationId = operationId || createOfflineOperationId(`harvest-${harvestRecordId}-create`);

        const recordWithCycle: HarvestRecord = {
          ...record,
          id: harvestRecordId,
          cycleId: resolvedCycleId,
          cycleName: record.cycleName || firstPond?.cycleName,
          blockId: record.blockId || firstPond?.blockId,
          blockName: record.blockName || firstPond?.blockName,
          ponds: record.ponds.map((harvestPond) => {
            const pond = ponds.find((item) => item.id === harvestPond.pondId);
            const partialHarvestNumber = harvestPond.harvestType === 'partial'
              ? harvestPond.partialHarvestNumber || (pond ? getNextPartialHarvestNumber(pond) : 1)
              : undefined;
            return withHarvestReference(pond || {}, {
              ...harvestPond,
              partialHarvestNumber,
              cycleId: harvestPond.cycleId || pond?.cycleId,
              cycleName: harvestPond.cycleName || pond?.cycleName,
              pondCycleId: harvestPond.pondCycleId || pond?.pondCycleId || pond?.id,
              blockId: harvestPond.blockId || pond?.blockId,
              blockName: harvestPond.blockName || pond?.blockName,
            }, record.date, get().currentTimeZone);
          }),
        };
        set((state) => ({
          harvestRecords: [recordWithCycle, ...state.harvestRecords],
          ponds: state.ponds.map((pond) => {
            const harvestPond = recordWithCycle.ponds.find((item) => item.pondId === pond.id);
            if (!harvestPond) return pond;
            const updated = applyHarvestImpactToPond(
              pond,
              harvestPond,
              recordWithCycle.date,
              harvestPond.partialHarvestNumber,
              get().currentTimeZone,
            );
            const currentAppliedIds = Array.isArray(pond.appliedHarvestIds) ? pond.appliedHarvestIds : [];
            return {
              ...updated,
              appliedHarvestOperationId: stableOperationId,
              appliedHarvestOperationIds: [...new Set([...(pond.appliedHarvestOperationIds || []), stableOperationId])],
              lastAppliedHarvestId: recordWithCycle.id,
              appliedHarvestIds: currentAppliedIds.includes(recordWithCycle.id) ? currentAppliedIds : [...currentAppliedIds, recordWithCycle.id],
            };
          }),
        }));

        if (!get().firebaseSync?.syncHarvestRecord || !get().currentCompanyId || !get().farmCacheUserId) {
          if (!isSameOfflineFarmIdentity(get(), operationScope)) return { success: false, status: 'rejected', error: 'Farm account changed while saving harvest.' };
          set((state) => ({
            harvestRecords: state.harvestRecords.filter((item) => item.id !== recordWithCycle.id),
            ponds: state.ponds.map((pond) => {
              const harvestPond = recordWithCycle.ponds.find((item) => item.pondId === pond.id);
              if (!harvestPond) return pond;
              const before = operationState.ponds.find((item) => item.id === pond.id);
              return rollbackPendingHarvestCreate(pond, before, harvestPond, recordWithCycle, stableOperationId);
            }),
          }));
          return {
            success: false,
            status: 'rejected',
            error: 'Sync provider, authentication, or scope is unavailable.',
          };
        }

        try {
          const outcome = await get().firebaseSync!.syncHarvestRecord('create', recordWithCycle, undefined, stableOperationId);
          if (outcome && !outcome.success) {
            if (!isSameOfflineFarmIdentity(get(), operationScope)) return { success: false, status: 'rejected', error: 'Farm account changed while saving harvest.' };
            set((state) => ({
              harvestRecords: state.harvestRecords.filter((item) => item.id !== recordWithCycle.id),
              ponds: state.ponds.map((pond) => {
                const harvestPond = recordWithCycle.ponds.find((item) => item.pondId === pond.id);
                if (!harvestPond) return pond;
                const before = operationState.ponds.find((item) => item.id === pond.id);
                return rollbackPendingHarvestCreate(pond, before, harvestPond, recordWithCycle, stableOperationId);
              }),
            }));
            return {
              success: false,
              status: 'rejected',
              error: outcome.error || 'Failed to save harvest locally.',
            };
          }
          return outcome || { success: true, status: 'pending' };
        } catch (error) {
          if (!isSameOfflineFarmIdentity(get(), operationScope)) return { success: false, status: 'rejected', error: 'Farm account changed while saving harvest.' };
          set((state) => ({
            harvestRecords: state.harvestRecords.filter((item) => item.id !== recordWithCycle.id),
              ponds: state.ponds.map((pond) => {
                const harvestPond = recordWithCycle.ponds.find((item) => item.pondId === pond.id);
                if (!harvestPond) return pond;
                const before = operationState.ponds.find((item) => item.id === pond.id);
                return rollbackPendingHarvestCreate(pond, before, harvestPond, recordWithCycle, stableOperationId);
            }),
          }));
          return {
            success: false,
            status: 'rejected',
            error: error instanceof Error ? error.message : 'Failed to save harvest locally.',
          };
        }
      },

      updateHarvestRecord: async (harvestId, record, operationId?: string) => {
        const state = get();
        const previousPonds = state.ponds;
        const operationScope = { companyId: state.currentCompanyId, userId: state.farmCacheUserId };
        const previousRecord = state.harvestRecords.find((item) => item.id === harvestId);
        if (!previousRecord) {
          return { success: false, status: 'rejected', error: 'Harvest record not found' };
        }
        if (!record.ponds || record.ponds.length === 0) {
          return { success: false, status: 'rejected', error: 'No ponds specified for harvest.' };
        }
        const resolvedCycleId = record.cycleId || previousRecord.cycleId;
        if (resolvedCycleId && !harvestPondsBelongToCycle(record.ponds, resolvedCycleId)) {
          return { success: false, status: 'rejected', error: 'All ponds must belong to the same production cycle.' };
        }
        const endedPond = record.ponds.find((harvestPond) => {
          const pond = state.ponds.find((item) => item.id === harvestPond.pondId);
          return pond && pond.cycleStatus === 'ended';
        });
        if (endedPond) {
          return { success: false, status: 'rejected', error: `Pond ${endedPond.pondName} cycle has already ended.` };
        }

        const stableOperationId = operationId || createOfflineOperationId(`harvest-${harvestId}-update`);
        const affectedPondIds = new Set([
          ...previousRecord.ponds.map((pond) => pond.pondId),
          ...record.ponds.map((pond) => pond.pondId),
        ]);
        const replacementId = record.id && record.id !== harvestId
          ? record.id
          : `harvest-${harvestId}-rev-${Date.now()}`;

        const nextPonds = state.ponds.map((pond) => {
          if (!affectedPondIds.has(pond.id)) return pond;
          const previousHarvestPond = previousRecord.ponds.find((item) => item.pondId === pond.id);
          const nextHarvestPond = record.ponds.find((item) => item.pondId === pond.id);
          const currentAppliedIds = Array.isArray(pond.appliedHarvestIds) ? pond.appliedHarvestIds : [];
          if (previousHarvestPond && !nextHarvestPond) {
            const updated = reverseHarvestImpactOnPond(pond, previousHarvestPond, previousRecord.date);
            const nextAppliedIds = currentAppliedIds.filter((id) => id !== previousRecord.id && id !== replacementId);
            return {
              ...updated,
              appliedHarvestOperationId: stableOperationId,
              reversedHarvestOperationIds: [...new Set([...(pond.reversedHarvestOperationIds || []), stableOperationId])],
              lastAppliedHarvestId: pond.lastAppliedHarvestId === previousRecord.id ? (nextAppliedIds[nextAppliedIds.length - 1] ?? null) : pond.lastAppliedHarvestId,
              appliedHarvestIds: nextAppliedIds,
            };
          }
          if (!previousHarvestPond && nextHarvestPond) {
            const updated = applyHarvestImpactToPond(
              pond,
              nextHarvestPond,
              record.date,
              nextHarvestPond.partialHarvestNumber,
              get().currentTimeZone,
            );
            const nextAppliedIds = currentAppliedIds.includes(replacementId) ? currentAppliedIds : [...currentAppliedIds, replacementId];
            return {
              ...updated,
              appliedHarvestOperationId: stableOperationId,
              appliedHarvestOperationIds: [...new Set([...(pond.appliedHarvestOperationIds || []), stableOperationId])],
              lastAppliedHarvestId: replacementId,
              appliedHarvestIds: nextAppliedIds,
            };
          }
          const revertedPond = reverseHarvestImpactOnPond(pond, previousHarvestPond!, previousRecord.date);
          const updated = applyHarvestImpactToPond(
            revertedPond,
            nextHarvestPond!,
            record.date,
            nextHarvestPond!.partialHarvestNumber,
            get().currentTimeZone,
          );
          const nextAppliedIds = [
            ...currentAppliedIds.filter((id) => id !== previousRecord.id && id !== replacementId),
            replacementId,
          ];
          return {
            ...updated,
            appliedHarvestOperationId: stableOperationId,
            appliedHarvestOperationIds: [...new Set([...(pond.appliedHarvestOperationIds || []), stableOperationId])],
            lastAppliedHarvestId: replacementId,
            appliedHarvestIds: nextAppliedIds,
          };
        });

        const replacementRecord: HarvestRecord = {
          ...record,
          id: replacementId,
          cycleId: resolvedCycleId,
          ponds: record.ponds.map((harvestPond) => {
            const pond = nextPonds.find((item) => item.id === harvestPond.pondId);
            const previousHarvestPond = previousRecord.ponds.find((item) => item.pondId === harvestPond.pondId);
            const partialHarvestNumber = harvestPond.harvestType === 'partial'
              ? harvestPond.partialHarvestNumber
                || (previousHarvestPond?.harvestType === 'partial' ? previousHarvestPond.partialHarvestNumber : undefined)
                || (pond ? getNextPartialHarvestNumber(pond) : 1)
              : undefined;
            return withHarvestReference(pond || {}, { ...harvestPond, partialHarvestNumber }, record.date, get().currentTimeZone);
          }),
        };

        set((state) => ({
          harvestRecords: [
            replacementRecord,
            ...state.harvestRecords.filter((item) => item.id !== harvestId && item.id !== replacementRecord.id),
          ],
          ponds: nextPonds,
        }));

        if (!get().firebaseSync?.syncHarvestRecord || !get().currentCompanyId || !get().farmCacheUserId) {
          if (!isSameOfflineFarmIdentity(get(), operationScope)) return { success: false, status: 'rejected', error: 'Farm account changed while updating harvest.' };
          set((state) => ({
            harvestRecords: state.harvestRecords.map((item) => item.id === replacementRecord.id ? previousRecord : item),
            ponds: state.ponds.map((pond) => {
              if (!affectedPondIds.has(pond.id)) return pond;
              const prevHp = previousRecord.ponds.find((item) => item.pondId === pond.id);
              const nextHp = replacementRecord.ponds.find((item) => item.pondId === pond.id);
              return rollbackPendingHarvestEdit(
                pond, previousPonds.find((item) => item.id === pond.id), prevHp, nextHp,
                replacementRecord, previousRecord, replacementRecord.id, stableOperationId,
              );
            }),
          }));
          return {
            success: false,
            status: 'rejected',
            error: 'Sync provider, authentication, or scope is unavailable.',
          };
        }

        try {
          const outcome = await get().firebaseSync!.syncHarvestRecord('update', replacementRecord, previousRecord, stableOperationId);
          if (outcome && !outcome.success) {
            if (!isSameOfflineFarmIdentity(get(), operationScope)) return { success: false, status: 'rejected', error: 'Farm account changed while updating harvest.' };
            set((state) => ({
              harvestRecords: state.harvestRecords.map((item) => item.id === replacementRecord.id ? previousRecord : item),
              ponds: state.ponds.map((pond) => {
                if (!affectedPondIds.has(pond.id)) return pond;
                const prevHp = previousRecord.ponds.find((item) => item.pondId === pond.id);
                const nextHp = replacementRecord.ponds.find((item) => item.pondId === pond.id);
                return rollbackPendingHarvestEdit(
                  pond, previousPonds.find((item) => item.id === pond.id), prevHp, nextHp,
                  replacementRecord, previousRecord, replacementRecord.id, stableOperationId,
                );
              }),
            }));
            return {
              success: false,
              status: 'rejected',
              error: outcome.error || 'Failed to update harvest locally.',
            };
          }
          return outcome || { success: true, status: 'pending' };
        } catch (error) {
          if (!isSameOfflineFarmIdentity(get(), operationScope)) return { success: false, status: 'rejected', error: 'Farm account changed while updating harvest.' };
          set((state) => ({
            harvestRecords: state.harvestRecords.map((item) => item.id === replacementRecord.id ? previousRecord : item),
            ponds: state.ponds.map((pond) => {
              if (!affectedPondIds.has(pond.id)) return pond;
              const prevHp = previousRecord.ponds.find((item) => item.pondId === pond.id);
              const nextHp = replacementRecord.ponds.find((item) => item.pondId === pond.id);
              return rollbackPendingHarvestEdit(
                pond, previousPonds.find((item) => item.id === pond.id), prevHp, nextHp,
                replacementRecord, previousRecord, replacementRecord.id, stableOperationId,
              );
            }),
          }));
          return {
            success: false,
            status: 'rejected',
            error: error instanceof Error ? error.message : 'Failed to update harvest locally.',
          };
        }
      },

      removeHarvestRecord: async (harvestId, operationId?: string) => {
        const state = get();
        const previousPonds = state.ponds;
        const operationScope = { companyId: state.currentCompanyId, userId: state.farmCacheUserId };
        const harvestRecord = state.harvestRecords.find(r => r.id === harvestId);
        if (!harvestRecord) return { success: false, status: 'rejected', error: 'Harvest record not found' };

        const stableOperationId = operationId || createOfflineOperationId(`harvest-${harvestId}-delete`);

        set((state) => ({
          harvestRecords: state.harvestRecords.filter(r => r.id !== harvestId),
          ponds: harvestRecord
            ? state.ponds.map((pond) => {
                const harvestPond = harvestRecord.ponds.find((item) => item.pondId === pond.id);
                if (!harvestPond) return pond;
                const updated = reverseHarvestImpactOnPond(pond, harvestPond, harvestRecord.date);
                const currentAppliedIds = Array.isArray(pond.appliedHarvestIds) ? pond.appliedHarvestIds : [];
                const nextAppliedIds = currentAppliedIds.filter((id) => id !== harvestRecord.id);
                return {
                  ...updated,
                  appliedHarvestOperationId: stableOperationId,
                  reversedHarvestOperationIds: [...new Set([...(pond.reversedHarvestOperationIds || []), stableOperationId])],
                  lastAppliedHarvestId: pond.lastAppliedHarvestId === harvestRecord.id ? (nextAppliedIds[nextAppliedIds.length - 1] ?? null) : pond.lastAppliedHarvestId,
                  appliedHarvestIds: nextAppliedIds,
                };
              })
            : state.ponds,
        }));

        if (!state.firebaseSync?.syncHarvestRecord || !get().currentCompanyId || !get().farmCacheUserId) {
          if (!isSameOfflineFarmIdentity(get(), operationScope)) return { success: false, status: 'rejected', error: 'Farm account changed while deleting harvest.' };
          set((state) => ({
            harvestRecords: state.harvestRecords.some((item) => item.id === harvestRecord.id)
              ? state.harvestRecords
              : [harvestRecord, ...state.harvestRecords],
            ponds: state.ponds.map((pond) => {
              const harvestPond = harvestRecord.ponds.find((item) => item.pondId === pond.id);
              return harvestPond ? rollbackPendingHarvestDelete(
                pond, previousPonds.find((item) => item.id === pond.id), harvestPond, harvestRecord, stableOperationId,
              ) : pond;
            }),
          }));
          return {
            success: false,
            status: 'rejected',
            error: 'Sync provider, authentication, or scope is unavailable.',
          };
        }

        try {
          const outcome = await state.firebaseSync.syncHarvestRecord('delete', harvestRecord, undefined, stableOperationId);
          if (outcome && !outcome.success) {
            if (!isSameOfflineFarmIdentity(get(), operationScope)) return { success: false, status: 'rejected', error: 'Farm account changed while deleting harvest.' };
            set((state) => ({
              harvestRecords: state.harvestRecords.some((item) => item.id === harvestRecord.id)
                ? state.harvestRecords
                : [harvestRecord, ...state.harvestRecords],
              ponds: state.ponds.map((pond) => {
                const harvestPond = harvestRecord.ponds.find((item) => item.pondId === pond.id);
                return harvestPond ? rollbackPendingHarvestDelete(
                  pond, previousPonds.find((item) => item.id === pond.id), harvestPond, harvestRecord, stableOperationId,
                ) : pond;
              }),
            }));
            return {
              success: false,
              status: 'rejected',
              error: outcome.error || 'Failed to delete harvest locally.',
            };
          }
          return outcome || { success: true, status: 'pending' };
        } catch (error) {
          if (!isSameOfflineFarmIdentity(get(), operationScope)) return { success: false, status: 'rejected', error: 'Farm account changed while deleting harvest.' };
          set((state) => ({
            harvestRecords: state.harvestRecords.some((item) => item.id === harvestRecord.id)
              ? state.harvestRecords
              : [harvestRecord, ...state.harvestRecords],
            ponds: state.ponds.map((pond) => {
              const harvestPond = harvestRecord.ponds.find((item) => item.pondId === pond.id);
              return harvestPond ? rollbackPendingHarvestDelete(
                pond, previousPonds.find((item) => item.id === pond.id), harvestPond, harvestRecord, stableOperationId,
              ) : pond;
            }),
          }));
          return {
            success: false,
            status: 'rejected',
            error: error instanceof Error ? error.message : 'Failed to delete harvest locally.',
          };
        }
      },

      processHarvestImpact: (record) => {
        const updatedPonds: Pond[] = [];
        set((state) => ({
          ponds: state.ponds.map((pond) => {
            const harvestForPond = record.ponds.find(p => p.pondId === pond.id);
            if (!harvestForPond) return pond;

            const updatedPond = applyHarvestImpactToPond(
              pond,
              harvestForPond,
              record.date,
              harvestForPond.partialHarvestNumber,
              get().currentTimeZone,
            );
            updatedPonds.push(updatedPond);
            return updatedPond;
          })
        }));
        updatedPonds.forEach((pond) => get().firebaseSync?.syncPond('update', pond));
      },

      reverseHarvestImpact: (record) => {
        const updatedPonds: Pond[] = [];
        set((state) => ({
          ponds: state.ponds.map((pond) => {
            const harvestForPond = record.ponds.find(p => p.pondId === pond.id);
            if (!harvestForPond) return pond;

            const updatedPond = reverseHarvestImpactOnPond(pond, harvestForPond, record.date);
            updatedPonds.push(updatedPond);
            return updatedPond;
          })
        }));
        updatedPonds.forEach((pond) => get().firebaseSync?.syncPond('update', pond));
      },

      calculatePondMetricsWithHarvest: (pond) => calculateSharedPondMetricsWithHarvest(withFinalHarvestDates(pond, get().harvestRecords), get().currentTimeZone),
      addSampling: async (pondId, sampling) => {
        const operationState = get();
        const operationScope = { companyId: operationState.currentCompanyId, userId: operationState.farmCacheUserId };
        const pond = operationState.ponds.find((item) => item.id === pondId);
        if (!pond) return { success: false, status: 'rejected', error: 'Pond not found' };
        if (pond.cycleStatus === 'ended') {
          return { success: false, status: 'rejected', error: `Pond ${pond.pondName} cycle has ended.` };
        }
        if (!sampling.date) {
          return { success: false, status: 'rejected', error: 'Sampling date is required.' };
        }
        if (typeof sampling.mbw === 'number' && sampling.mbw <= 0 && !hasWaterQualityData(sampling) && !sampling.feedData) {
          return { success: false, status: 'rejected', error: 'Sampling MBW must be greater than 0.' };
        }

        const samplingWithId = normalizeSamplingNumbers({
          ...sampling,
          id: sampling.id || Date.now().toString(),
          cycleId: sampling.cycleId || pond.cycleId,
          cycleName: sampling.cycleName || pond.cycleName,
          pondCycleId: sampling.pondCycleId || pond.pondCycleId || pondId,
        });
        const updatedPond = { ...pond, samplings: [...(pond.samplings || []), samplingWithId] };
        set((state) => ({ ponds: state.ponds.map((p) => p.id === pondId ? updatedPond : p) }));

        if (!get().firebaseSync?.syncSampling || !get().currentCompanyId || !get().farmCacheUserId) {
          if (!isSameOfflineFarmIdentity(get(), operationScope)) return { success: false, status: 'rejected', error: 'Farm account changed while saving sampling.' };
          set((state) => ({
            ponds: state.ponds.map((p) => p.id === pondId
              ? { ...p, samplings: (p.samplings || []).filter((s) => s.id !== samplingWithId.id) }
              : p
            ),
          }));
          return {
            success: false,
            status: 'rejected',
            error: 'Sync provider, authentication, or scope is unavailable.',
          };
        }

        try {
          const outcome = await get().firebaseSync!.syncSampling('create', pondId, samplingWithId);
          if (outcome && !outcome.success) {
            if (!isSameOfflineFarmIdentity(get(), operationScope)) return { success: false, status: 'rejected', error: 'Farm account changed while saving sampling.' };
            set((state) => ({
              ponds: state.ponds.map((p) => p.id === pondId
                ? { ...p, samplings: (p.samplings || []).filter((s) => s.id !== samplingWithId.id) }
                : p
              ),
            }));
            return {
              success: false,
              status: 'rejected',
              error: outcome.error || 'Failed to save sampling locally.',
            };
          }
          return outcome || { success: true, status: 'pending' };
        } catch (error) {
          if (!isSameOfflineFarmIdentity(get(), operationScope)) return { success: false, status: 'rejected', error: 'Farm account changed while saving sampling.' };
          set((state) => ({
            ponds: state.ponds.map((p) => p.id === pondId
              ? { ...p, samplings: (p.samplings || []).filter((s) => s.id !== samplingWithId.id) }
              : p
            ),
          }));
          return {
            success: false,
            status: 'rejected',
            error: error instanceof Error ? error.message : 'Failed to save sampling locally.',
          };
        }
      },

      updateSampling: (pondId, samplingId, updates) => {
        const state = get();
        const pond = state.ponds.find(p => p.id === pondId);
        if (!pond) return;

        const updatedPond = {
          ...pond,
          samplings: (pond.samplings || []).map((sampling) => sampling.id === samplingId ? normalizeSamplingNumbers({ ...sampling, ...updates }) : sampling),
        };
        set((state) => ({
          ponds: state.ponds.map((pond) => pond.id === pondId ? updatedPond : pond)
        }));
        const updatedSampling = updatedPond.samplings.find((sampling) => sampling.id === samplingId);
        if (updatedSampling) state.firebaseSync?.syncSampling('update', pondId, updatedSampling, samplingId);
      },

      deleteSampling: (pondId, samplingId) => {
        const state = get();
        const pond = state.ponds.find(p => p.id === pondId);
        if (!pond) return;
        
        const updatedPond = {
          ...pond,
          samplings: (pond.samplings || []).filter((s) => s.id !== samplingId),
        };
        set((state) => ({ ponds: state.ponds.map((pond) => pond.id === pondId ? updatedPond : pond) }));
        const deletedSampling = (pond.samplings || []).find((sampling) => sampling.id === samplingId);
        if (deletedSampling) state.firebaseSync?.syncSampling('delete', pondId, deletedSampling, samplingId);
      },

      addMortalityRecord: async (pondId, record) => {
        const state = get();
        const pond = state.ponds.find((item) => item.id === pondId);
        if (!pond) return { success: false, status: 'rejected', error: 'Pond not found.' };
        if (pond.cycleStatus === 'ended') return { success: false, status: 'rejected', error: 'This pond cycle has ended.' };
        if (!state.currentCompanyId || !state.farmCacheUserId || !state.firebaseSync?.syncMortality) return { success: false, status: 'rejected', error: 'Farm account or sync provider is unavailable.' };
        const operationScope = { companyId: state.currentCompanyId, userId: state.farmCacheUserId };

        const normalizedRecord: MortalityRecord = {
          ...record,
          count: record.observationType === 'none_observed'
            ? 0
            : Math.max(0, Math.round(toFiniteNumber(record.count))),
          mbwAtRecord: record.mbwAtRecord === undefined
            ? undefined
            : Math.max(0, toFiniteNumber(record.mbwAtRecord)),
          cycleId: record.cycleId || pond.cycleId,
          cycleName: record.cycleName || pond.cycleName,
          pondCycleId: record.pondCycleId || pond.pondCycleId || pondId,
        };
        const existingRecords = pond.mortalityRecords || [];
        const mortalityRecords = existingRecords.some(item => item.id === normalizedRecord.id) ? existingRecords : [...existingRecords, normalizedRecord];
        const updatedPond = { ...pond, mortalityRecords };

        set((current) => ({
          ponds: current.ponds.map((item) => item.id === pondId ? updatedPond : item),
        }));
        try {
          const outcome = await state.firebaseSync.syncMortality('create', pondId, normalizedRecord);
          if (!outcome?.success) throw new Error(outcome?.error || 'Could not save mortality locally.');
          return outcome;
        } catch (error) {
          if (isSameOfflineFarmIdentity(get(), operationScope) && !existingRecords.some(item => item.id === normalizedRecord.id)) {
            set(current => ({ ponds: current.ponds.map(item => item.id === pondId
              ? { ...item, mortalityRecords: (item.mortalityRecords || []).filter(entry => entry.id !== normalizedRecord.id) } : item) }));
          }
          return { success: false, status: 'rejected', error: error instanceof Error ? error.message : 'Could not save mortality locally.' };
        }
      },

      updateMortalityRecord: (pondId, recordId, updates) => {
        const state = get();
        const pond = state.ponds.find((item) => item.id === pondId);
        if (!pond) return;

        const mortalityRecords = (pond.mortalityRecords || []).map((record) => {
          if (record.id !== recordId) return record;
          const merged = { ...record, ...updates };
          return {
            ...merged,
            count: merged.observationType === 'none_observed'
              ? 0
              : Math.max(0, Math.round(toFiniteNumber(merged.count))),
            mbwAtRecord: merged.mbwAtRecord === undefined
              ? undefined
              : Math.max(0, toFiniteNumber(merged.mbwAtRecord)),
          };
        });
        const updatedPond = { ...pond, mortalityRecords };

        set((current) => ({
          ponds: current.ponds.map((item) => item.id === pondId ? updatedPond : item),
        }));
        const updatedRecord = mortalityRecords.find((record) => record.id === recordId);
        if (updatedRecord) state.firebaseSync?.syncMortality?.('update', pondId, updatedRecord, recordId);
      },

      deleteMortalityRecord: (pondId, recordId) => {
        const state = get();
        const pond = state.ponds.find((item) => item.id === pondId);
        if (!pond) return;

        const mortalityRecords = (pond.mortalityRecords || []).filter((record) => record.id !== recordId);
        const updatedPond = { ...pond, mortalityRecords };

        set((current) => ({
          ponds: current.ponds.map((item) => item.id === pondId ? updatedPond : item),
        }));
        const deletedRecord = (pond.mortalityRecords || []).find((record) => record.id === recordId);
        if (deletedRecord) state.firebaseSync?.syncMortality?.('delete', pondId, deletedRecord, recordId);
      },

      addWaterQuality: (pondId, record) => {
        const today = getFarmDateKey(new Date(), get().currentTimeZone);
        const existingSamplingId = get().ponds.find((pond) => pond.id === pondId)?.samplings.find((sampling) => (
          !isBaselineSampling(sampling) && sampling.date === today && hasWaterQualityData(sampling)
        ))?.id;
        
        set((state) => ({
          ponds: state.ponds.map((p) => {
            if (p.id !== pondId) return p;
            const cycleFields = { cycleId: p.cycleId, cycleName: p.cycleName, pondCycleId: p.pondCycleId || p.id };
            
            const todayWQIndex = p.samplings.findIndex(s =>
              !isBaselineSampling(s) &&
              s.date === today &&
              hasWaterQualityData(s)
            );
            
            let updatedSamplings;
            if (todayWQIndex >= 0) {
              updatedSamplings = p.samplings.map((s, index) => index === todayWQIndex ? {
                ...s,
                ...cycleFields,
                observedAtByField: { ...s.observedAtByField, ...record.observedAtByField },
                ammoniaBasis: record.ammoniaBasis ?? s.ammoniaBasis,
                nitriteMgL: record.nitriteMgL ?? s.nitriteMgL,
                nitriteBasis: record.nitriteBasis ?? s.nitriteBasis,
                phMorning: record.phMorning || s.phMorning,
                phEvening: record.phEvening || s.phEvening,
                doMorning: record.doMorning || s.doMorning,
                doEvening: record.doEvening || s.doEvening,
                transparency: record.transparency || s.transparency,
                salinity: record.salinity || s.salinity,
                temperature: record.temperature || s.temperature,
                waterAppearance: record.waterAppearance || s.waterAppearance,
                waterDepthCm: record.waterDepthCm || s.waterDepthCm,
                alkalinity: record.alkalinity || s.alkalinity,
                waterQualityRecordedByName: record.waterQualityRecordedByName || s.waterQualityRecordedByName,
                ammonia: record.ammonia ?? s.ammonia,
                operationalNotes: record.operationalNotes ?? s.operationalNotes,
                weatherEvent: record.weatherEvent ?? null,
                waterExchangePercent: record.waterExchangePercent || s.waterExchangePercent,
                sludgeLoad: record.sludgeLoad ?? null,
                surfaceScum: record.surfaceScum ?? null,
                shrimpBehaviour: record.shrimpBehaviour ?? null,
              } : s);
            } else {
              updatedSamplings = [...p.samplings, { id: `wq-${Date.now()}`, date: today, mbw: 0, mortality: 0, feed: 0, ...cycleFields, ...record }];
            }
            
            return { ...p, samplings: updatedSamplings };
          })
        }));
        
        const state = get();
        const updatedPond = state.ponds.find(p => p.id === pondId);
        const updatedSampling = updatedPond?.samplings.find((sampling) => sampling.id === existingSamplingId)
          || updatedPond?.samplings.find((sampling) => sampling.date === today && hasWaterQualityData(sampling));
        if (updatedSampling) state.firebaseSync?.syncSampling(existingSamplingId ? 'update' : 'create', pondId, updatedSampling, updatedSampling.id);
      },

      addFeedData: (pondId, record, date, localOnly = false) => {
        const recordDate = /^\d{4}-\d{2}-\d{2}$/.test(date)
          ? date
          : getFarmDateKey(new Date(), get().currentTimeZone);
        const pondSamplings = get().ponds.find((pond) => pond.id === pondId)?.samplings || [];
        const existingSamplingId = (
          pondSamplings.find((sampling) => (
            !isBaselineSampling(sampling) && Boolean(sampling.feedData) && sampling.date === recordDate
          ))
          || pondSamplings.find((sampling) => (
            !isBaselineSampling(sampling)
            && sampling.date === recordDate
            && (sampling.feedEntryStatus === 'not_recorded' || sampling.feedEntryStatus === 'fasted')
          ))
        )?.id;
        
        set((state) => ({
          ponds: state.ponds.map((p) => {
            if (p.id !== pondId) return p;
            const cycleFields = { cycleId: p.cycleId, cycleName: p.cycleName, pondCycleId: p.pondCycleId || p.id };
            const feedRecord = { ...record, ...cycleFields };
            
            let existingIndex = p.samplings.findIndex(s => !isBaselineSampling(s) && s.feedData && s.date === recordDate);
            if (existingIndex < 0) {
              existingIndex = p.samplings.findIndex(s => (
                !isBaselineSampling(s)
                && s.date === recordDate
                && (s.feedEntryStatus === 'not_recorded' || s.feedEntryStatus === 'fasted')
              ));
            }
            
            let updatedSamplings;
            if (existingIndex >= 0) {
              updatedSamplings = p.samplings.map((s, index) => 
                index === existingIndex 
                  ? { ...s, ...cycleFields, feedEntryStatus: 'recorded' as const, feedData: { ...(s.feedData || {}), ...feedRecord } }
                  : s
              );
            } else {
              updatedSamplings = [...p.samplings, { id: `feed-${Date.now()}`, date: recordDate, mbw: 0, mortality: 0, feed: 0, feedEntryStatus: 'recorded' as const, ...cycleFields, feedData: feedRecord }];
            }
            
            return { ...p, samplings: updatedSamplings };
          })
        }));
        
        const state = get();
        const updatedPond = state.ponds.find(p => p.id === pondId);
        const updatedSampling = updatedPond?.samplings.find((sampling) => sampling.id === existingSamplingId)
          || updatedPond?.samplings.find((sampling) => sampling.date === recordDate && Boolean(sampling.feedData));
        if (updatedSampling && !localOnly) state.firebaseSync?.syncSampling(existingSamplingId ? 'update' : 'create', pondId, updatedSampling, updatedSampling.id);
      },

      addHarvestData: (pondId, record) => {
        const today = getFarmDateKey(new Date(), get().currentTimeZone);
        const existingSamplingId = get().ponds.find((pond) => pond.id === pondId)?.samplings.find((sampling) => (
          !isBaselineSampling(sampling) && Boolean(sampling.harvestData) && sampling.date === today
        ))?.id;
        
        set((state) => ({
          ponds: state.ponds.map((p) => {
            if (p.id !== pondId) return p;
            const cycleFields = { cycleId: p.cycleId, cycleName: p.cycleName, pondCycleId: p.pondCycleId || p.id };
            const harvestRecord = { ...record, ...cycleFields };
            
            const todayHarvestIndex = p.samplings.findIndex(s => !isBaselineSampling(s) && s.harvestData && s.date === today);
            
            let updatedSamplings;
            if (todayHarvestIndex >= 0) {
              updatedSamplings = p.samplings.map((s, index) => index === todayHarvestIndex ? { ...s, ...cycleFields, harvestData: { ...s.harvestData, ...harvestRecord } } : s);
            } else {
              updatedSamplings = [...p.samplings, { id: `harvest-${Date.now()}`, date: today, mbw: 0, mortality: 0, feed: 0, ...cycleFields, harvestData: harvestRecord }];
            }
            
            return { ...p, samplings: updatedSamplings };
          })
        }));
        
        const state = get();
        const updatedPond = state.ponds.find(p => p.id === pondId);
        const updatedSampling = updatedPond?.samplings.find((sampling) => sampling.id === existingSamplingId)
          || updatedPond?.samplings.find((sampling) => sampling.date === today && Boolean(sampling.harvestData));
        if (updatedSampling) state.firebaseSync?.syncSampling(existingSamplingId ? 'update' : 'create', pondId, updatedSampling, updatedSampling.id);
      },

      getPondById: (pondId) => get().ponds.find((p) => p.id === pondId),
      getPondSamplingData: (pondName) => { const pond = get().ponds.find((p) => p.pondName === pondName); return pond ? pond.samplings : []; },
      getSamplingDataFlat: () => get().ponds.flatMap((pond) => pond.samplings.map((sampling) => ({ ...sampling, pondName: pond.pondName }))),
    })
);

export const getPondCurrentDoc = (pond: Pond, timeZone?: string, now?: Date | string): number =>
  getSharedPondCurrentDoc(withFinalHarvestDates(pond, usePondStore.getState().harvestRecords), timeZone, now);
