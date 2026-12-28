import { useShallow } from 'zustand/react/shallow';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useEnterpriseBlocks } from "../../app/hooks/useEnterpriseBlocks";
import { useFarmDateKey } from "../../app/hooks/useFarmDateKey";
import { getActiveFarmCycle, getPhysicalPondKey, getPondCycleStatus, isPondCycleActive, usePondStore, type FarmCycle, type PhysicalPond, type Pond } from "../../app/store/pondStore";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import {
  filterEnterpriseRecordsForUser
} from "../../shared/enterpriseBlocks";
import { FARM_OPERATIONAL_DAY_ROLLOVER_HOUR, getFarmDateKey } from "../../shared/farmDate";
import { createFinalHarvestDateLookup } from "../../shared/harvestCalculations";
import { hasFarmPermission } from "../../shared/permissions";
import { calculatePondMetricsWithHarvest, getPondCurrentDoc } from "../../shared/pondCalculations";
import { compareByPondName, FormData, groupPondsByCycle, pondNameOrderKey, sortedPondIndices } from './PondManagementModel';

export function usePondManagementState() {
  const router = useRouter();

  const { t } = useLanguage();

  const { user, company } = useAuth();

  const farmToday = useFarmDateKey(company?.timeZone, FARM_OPERATIONAL_DAY_ROLLOVER_HOUR);

  const canManagePonds = hasFarmPermission(user, 'managePonds', company?.ownerId);

  const canRecordPondData = hasFarmPermission(user, 'recordPondData', company?.ownerId);

  const canEditPonds = canManagePonds || canRecordPondData;

  const isEnterpriseFarm = company?.businessSize === 'enterprise';

  const canManageFarmCycle = hasFarmPermission(user, 'manageCycles', company?.ownerId);

  const canManageEnterpriseBlocks = hasFarmPermission(user, 'manageEnterpriseBlocks', company?.ownerId);

  const enterpriseBlocks = useEnterpriseBlocks(isEnterpriseFarm ? company?.id : undefined, user?.uid);

  const {
    ponds,
    physicalPonds,
    cycles,
    harvestRecords,
    addFarmCycle,
    addPhysicalPond,
    deletePhysicalPond,
    addPond,
    updatePond,
    deletePond,
    addSampling,
    addMortalityRecord,
    endPondCycle,
    updateFarmCycle,
    closeFarmCycle,
    currentTimeZone,
  } = usePondStore(useShallow((state) => ({
    ponds: state.ponds,
    physicalPonds: state.physicalPonds,
    cycles: state.cycles,
    harvestRecords: state.harvestRecords,
    addFarmCycle: state.addFarmCycle,
    addPhysicalPond: state.addPhysicalPond,
    deletePhysicalPond: state.deletePhysicalPond,
    addPond: state.addPond,
    updatePond: state.updatePond,
    deletePond: state.deletePond,
    addSampling: state.addSampling,
    addMortalityRecord: state.addMortalityRecord,
    endPondCycle: state.endPondCycle,
    updateFarmCycle: state.updateFarmCycle,
    closeFarmCycle: state.closeFarmCycle,
    currentTimeZone: state.currentTimeZone,
  })));

  const [modalVisible, setModalVisible] = useState(false);

  const [menuModalVisible, setMenuModalVisible] = useState(false);

  const [cycleFilter, setCycleFilter] = useState<'active' | 'inactive' | 'ended'>('active');

  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitLockRef = useRef(false);

  const mortalityDraftIdRef = useRef<string | null>(null);

  const [modalType, setModalType] = useState<'pond' | 'sampling' | 'mortality' | 'cycle' | 'baseline'>('pond');

  const [cycleNameDraft, setCycleNameDraft] = useState('');

  const [selectedDashboardCycleId, setSelectedDashboardCycleId] = useState('');

  const [cycleManagerExpanded, setCycleManagerExpanded] = useState(false);

  const [dashboardMode, setDashboardMode] = useState<'enterprise' | 'normal'>('enterprise');

  const [editingBaselinePondId, setEditingBaselinePondId] = useState<string | null>(null);

  const [formData, setFormData] = useState<FormData>({
    pondName: '',
    pondArea: '',
    blockId: '',
    density: '',
    supplier: '',
    plValue: '',
    docStart: new Date(),
    cycleStartMode: 'new',
    baselineDate: new Date(),
    baselineMbw: '',
    baselineEstimatedPopulation: '',
    baselineSurvivalRate: '',
    baselineCumulativeFeed: '',
    cyclePondId: '',
    cycleId: '',
    cycleTargetMode: 'existing',
    newCycleName: '',
    selectedPond: '',
    mbw: '',
    feed: '',
    samplingDate: new Date(),
    mortalityObservationType: 'observed_recovered',
    mortalityCount: '',
    siponShift: 'morning',
    siphonedCount: '',
    mortalCount: '',
    mortalityDate: new Date(),
    mortalityNotes: '',
  });

  const updateForm = useCallback((key: keyof FormData, value: any) =>
    setFormData(prev => ({ ...prev, [key]: value })),
    []);

  const resetForm = useCallback(() => setFormData({
    pondName: '',
    pondArea: '',
    blockId: '',
    density: '',
    supplier: '',
    plValue: '',
    docStart: new Date(),
    cycleStartMode: 'new',
    baselineDate: new Date(),
    baselineMbw: '',
    baselineEstimatedPopulation: '',
    baselineSurvivalRate: '',
    baselineCumulativeFeed: '',
    cyclePondId: '',
    cycleId: '',
    cycleTargetMode: 'existing',
    newCycleName: '',
    selectedPond: '',
    mbw: '',
    feed: '',
    samplingDate: new Date(),
    mortalityObservationType: 'observed_recovered',
    mortalityCount: '',
    siponShift: 'morning',
    siphonedCount: '',
    mortalCount: '',
    mortalityDate: new Date(),
    mortalityNotes: '',
  }), []);

  const convertPlToGrams = useCallback((plValue: string): number => {
    const numericValue = parseFloat(plValue);
    return isNaN(numericValue) ? 0 : numericValue / 10;
  }, []);

  const parseNumericInput = useCallback((value: string): number => {
    const parsed = Number(String(value).trim().replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : 0;
  }, []);

  const formatLocalDateKey = useCallback((date: Date): string => {
    const safeDate = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
    const year = safeDate.getFullYear();
    const month = String(safeDate.getMonth() + 1).padStart(2, '0');
    const day = String(safeDate.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, []);

  const normalizeDateValue = useCallback((value: unknown): Date => {
    if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
    if (typeof value === 'string' || typeof value === 'number') {
      const parsed = new Date(value);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    return new Date();
  }, []);

  const calculateDocFromDates = useCallback((startDate: Date, baselineDate: Date): number => {
    const startTime = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate()).getTime();
    const baselineTime = new Date(baselineDate.getFullYear(), baselineDate.getMonth(), baselineDate.getDate()).getTime();
    return Math.floor((baselineTime - startTime) / (24 * 60 * 60 * 1000));
  }, []);

  const availableEnterpriseBlocks = useMemo(() => {
    if (!isEnterpriseFarm || !canManagePonds) return [];
    if (user?.role === 'technician') return enterpriseBlocks.blocksAssignedToUser;
    return enterpriseBlocks.blocks;
  }, [canManagePonds, enterpriseBlocks.blocks, enterpriseBlocks.blocksAssignedToUser, isEnterpriseFarm, user?.role]);

  const accessiblePonds = useMemo(() => filterEnterpriseRecordsForUser(ponds, {
    businessSize: company?.businessSize,
    role: user?.role,
    userId: user?.uid,
    blocks: enterpriseBlocks.blocks,
  }), [company?.businessSize, enterpriseBlocks.blocks, ponds, user?.role, user?.uid]);

  const accessiblePhysicalPonds = useMemo(() => filterEnterpriseRecordsForUser(physicalPonds, {
    businessSize: company?.businessSize,
    role: user?.role,
    userId: user?.uid,
    blocks: enterpriseBlocks.blocks,
  }), [company?.businessSize, enterpriseBlocks.blocks, physicalPonds, user?.role, user?.uid]);

  // Reuse only positions. Always read records and cycle status from the current access scope.
  const orderKey = useMemo(() => pondNameOrderKey(accessiblePonds), [accessiblePonds]);
  const pondOrder = useMemo(() => sortedPondIndices(orderKey), [orderKey]);
  const { activePonds, endedPonds } = useMemo(
    () => groupPondsByCycle(accessiblePonds, pondOrder, isPondCycleActive),
    [accessiblePonds, pondOrder]
  );

  const activePhysicalPondNames = useMemo(
    () => new Set(activePonds.map((pond) => getPhysicalPondKey(pond.pondName))),
    [activePonds]
  );

  const idlePhysicalPonds = useMemo(() => {
    return accessiblePhysicalPonds
      .filter((pond) => pond.status !== 'active' && !activePhysicalPondNames.has(getPhysicalPondKey(pond.pondName)))
      .sort(compareByPondName);
  }, [accessiblePhysicalPonds, activePhysicalPondNames]);

  const startableEndedPonds = useMemo(() => {
    const latestByPondName = new Map<string, Pond>();

    endedPonds.forEach((pond) => {
      const pondKey = getPhysicalPondKey(pond.pondName);
      if (activePhysicalPondNames.has(pondKey)) return;

      const current = latestByPondName.get(pondKey);
      const pondDate = new Date(pond.cycleEndedAt || pond.docStart || 0).getTime();
      const currentDate = current ? new Date(current.cycleEndedAt || current.docStart || 0).getTime() : -Infinity;
      if (!current || pondDate >= currentDate) {
        latestByPondName.set(pondKey, pond);
      }
    });

    return Array.from(latestByPondName.values()).sort(compareByPondName);
  }, [activePhysicalPondNames, endedPonds]);

  const startablePondOptions = useMemo<(PhysicalPond | Pond)[]>(
    () => [...idlePhysicalPonds, ...startableEndedPonds].sort(compareByPondName),
    [idlePhysicalPonds, startableEndedPonds]
  );

  const inferredFarmCycle = useMemo<FarmCycle | undefined>(() => {
    if (cycles.length > 0 || accessiblePonds.length === 0) return undefined;

    const groupedPonds = accessiblePonds.reduce((groups, pond) => {
      const cycleId = pond.cycleId || 'legacy-active-cycle';
      const existing = groups.get(cycleId);
      if (existing) existing.push(pond);
      else groups.set(cycleId, [pond]);
      return groups;
    }, new Map<string, Pond[]>());

    const latestGroup = Array.from(groupedPonds.entries()).sort(([, firstPonds], [, secondPonds]) => {
      const firstLatest = Math.max(...firstPonds.map((pond) => new Date(pond.cycleStartedAt || pond.docStart || 0).getTime()));
      const secondLatest = Math.max(...secondPonds.map((pond) => new Date(pond.cycleStartedAt || pond.docStart || 0).getTime()));
      return secondLatest - firstLatest;
    })[0];

    if (!latestGroup) return undefined;
    const [cycleId, cyclePonds] = latestGroup;
    const firstPond = cyclePonds[0];

    return {
      id: cycleId,
      cycleName: firstPond.cycleName || t.farmCycle.currentCycle,
      status: 'active',
      plannedStartDate: firstPond.cycleStartedAt || firstPond.docStart,
      stockingStartDate: cyclePonds
        .map((pond) => pond.cycleStartedAt || pond.docStart)
        .filter(Boolean)
        .sort()[0],
    };
  }, [accessiblePonds, cycles.length, t.farmCycle.currentCycle]);

  const accessibleFarmCycles = useMemo(() => {
    if (!isEnterpriseFarm || user?.role !== 'technician') return cycles;
    const assignedBlockIds = new Set(availableEnterpriseBlocks.map((block) => block.id));
    let scannedPonds = false;
    let accessibleCycleIds: Set<Pond['cycleId']> | undefined;
    return cycles.filter((cycle) => {
      if (cycle.blockIds?.some((blockId) => assignedBlockIds.has(blockId))) return true;
      if (cycle.blockId) return assignedBlockIds.has(cycle.blockId);

      // Avoid building an index for a single fallback, even in a mix of assigned cycles.
      if (!scannedPonds) {
        scannedPonds = true;
        const cycleId = cycle.id;
        return accessiblePonds.some((pond) => pond.cycleId === cycleId);
      }
      accessibleCycleIds ??= new Set(accessiblePonds.map((pond) => pond.cycleId));
      // Preserve strict equality for malformed IDs since Set treats NaN as equal to itself.
      return !Number.isNaN(cycle.id) && accessibleCycleIds.has(cycle.id);
    });
  }, [accessiblePonds, availableEnterpriseBlocks, cycles, isEnterpriseFarm, user?.role]);

  const openAccessibleFarmCycles = useMemo(
    () => accessibleFarmCycles.filter((cycle) => ['planning', 'stocking', 'active'].includes(cycle.status)),
    [accessibleFarmCycles],
  );

  const activeFarmCycle = useMemo(() => (
    openAccessibleFarmCycles.find((cycle) => cycle.id === selectedDashboardCycleId)
    || getActiveFarmCycle(accessibleFarmCycles)
    || inferredFarmCycle
  ), [accessibleFarmCycles, inferredFarmCycle, openAccessibleFarmCycles, selectedDashboardCycleId]);

  const currentCyclePonds = useMemo(() => {
    if (!activeFarmCycle) return activePonds;
    return accessiblePonds
      .filter((pond) =>
        pond.cycleId === activeFarmCycle.id ||
        (activeFarmCycle.id === 'legacy-active-cycle' && !pond.cycleId) ||
        (!pond.cycleId && openAccessibleFarmCycles.length <= 1 && isPondCycleActive(pond))
      )
      .sort(compareByPondName);
  }, [accessiblePonds, activeFarmCycle, activePonds, openAccessibleFarmCycles.length]);

  const activeCyclePonds = useMemo(() => currentCyclePonds.filter(isPondCycleActive), [currentCyclePonds]);

  const currentCycleTitle = activeFarmCycle?.cycleName || (currentCyclePonds.length > 0 ? t.farmCycle.currentCycle : t.farmCycle.noActiveCycle);

  const currentCycleStatus = activeFarmCycle?.status || (currentCyclePonds.length > 0 ? t.farmCycle.status.active : t.farmCycle.status.waiting);

  const visiblePonds = useMemo(
    () => cycleFilter === 'inactive'
      ? []
      : accessiblePonds
        .filter((pond) => {
          if (getPondCycleStatus(pond) !== cycleFilter) return false;
          if (cycleFilter === 'active' && activeFarmCycle && openAccessibleFarmCycles.length > 1) {
            return pond.cycleId === activeFarmCycle.id;
          }
          return true;
        })
        .sort(compareByPondName),
    [accessiblePonds, activeFarmCycle, cycleFilter, openAccessibleFarmCycles.length]
  );

  const [cycleDraftSource, setCycleDraftSource] = useState({ id: activeFarmCycle?.id, name: activeFarmCycle?.cycleName });

  if (cycleDraftSource.id !== activeFarmCycle?.id || cycleDraftSource.name !== activeFarmCycle?.cycleName) {
    setCycleDraftSource({ id: activeFarmCycle?.id, name: activeFarmCycle?.cycleName });
    setCycleNameDraft(activeFarmCycle?.cycleName || '');
    if (activeFarmCycle && cycleDraftSource.id !== activeFarmCycle.id) setSelectedDashboardCycleId(activeFarmCycle.id);
  }

  const metricsDate = getFarmDateKey(new Date(), currentTimeZone);
  const resolveFinalHarvestDates = useMemo(
    () => createFinalHarvestDateLookup(harvestRecords),
    [harvestRecords],
  );
  const calculateMetrics = useCallback((pond: Pond) => {
    const pondWithHarvestDates = resolveFinalHarvestDates(pond);
    return {
      doc: getPondCurrentDoc(pondWithHarvestDates, company?.timeZone, farmToday),
      currentPopulation: calculatePondMetricsWithHarvest(pondWithHarvestDates, currentTimeZone, {
        currentDateKey: metricsDate,
      }).currentPopulation,
    };
  }, [company?.timeZone, currentTimeZone, farmToday, metricsDate, resolveFinalHarvestDates]);

  const closeModal = useCallback(() => {
    if (submitLockRef.current) return;
    mortalityDraftIdRef.current = null;
    resetForm();
    setEditingBaselinePondId(null);
    setModalVisible(false);
  }, [resetForm]);

  const currentCompanyId = company?.id;
  return {
    router,
    t,
    user,
    company,
    canManagePonds,
    canRecordPondData,
    canEditPonds,
    isEnterpriseFarm,
    canManageFarmCycle,
    canManageEnterpriseBlocks,
    enterpriseBlocks,
    ponds,
    physicalPonds,
    cycles,
    harvestRecords,
    addFarmCycle,
    addPhysicalPond,
    deletePhysicalPond,
    addPond,
    updatePond,
    deletePond,
    addSampling,
    addMortalityRecord,
    endPondCycle,
    updateFarmCycle,
    closeFarmCycle,
    modalVisible,
    setModalVisible,
    menuModalVisible,
    setMenuModalVisible,
    cycleFilter,
    setCycleFilter,
    isSubmitting,
    setIsSubmitting,
    submitLockRef,
    mortalityDraftIdRef,
    modalType,
    setModalType,
    cycleNameDraft,
    setCycleNameDraft,
    setSelectedDashboardCycleId,
    cycleManagerExpanded,
    setCycleManagerExpanded,
    dashboardMode,
    setDashboardMode,
    editingBaselinePondId,
    setEditingBaselinePondId,
    formData,
    setFormData,
    updateForm,
    convertPlToGrams,
    parseNumericInput,
    formatLocalDateKey,
    normalizeDateValue,
    calculateDocFromDates,
    availableEnterpriseBlocks,
    accessiblePonds,
    activePonds,
    activePhysicalPondNames,
    idlePhysicalPonds,
    startablePondOptions,
    openAccessibleFarmCycles,
    activeFarmCycle,
    currentCyclePonds,
    activeCyclePonds,
    currentCycleTitle,
    currentCycleStatus,
    visiblePonds,
    calculateMetrics,
    closeModal,
    currentCompanyId,
  };
}
