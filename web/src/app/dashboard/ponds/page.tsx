"use client";
import { showAppAlert, confirmAppAction } from '@/lib/appDialogs';


import { useSaveOperation } from '../../../../../shared/useSaveOperation';
import { prepareSaveData as removeUndefinedFields } from '@/lib/saveData';
import { createRecordOnce, updateRecordOnline } from '@/lib/saveData';
import React, { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import {
  Plus,
  Waves,
  Search,
  RotateCcw,
  Calendar,
  X,
  Loader2,
  Lock,
  Pencil,
  Trash2,
  LayoutGrid,
  List,
  ChevronRight,
  Check
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { doc, serverTimestamp, deleteDoc, writeBatch } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { app, db } from '@/lib/firebase';
import { useLanguage } from '@/contexts/LanguageContext';
import { useDashboardCopy } from '@/hooks/useDashboardCopy';
import AccessibleDialog from '@/components/AccessibleDialog';
import ConfirmationModal from '@/components/ConfirmationModal';
import { useCompanyBlocks, useCompanyCycles, useCompanyPhysicalPonds, useCompanyPonds, useDebouncedValue } from '@/hooks/useDashboardData';
import { useAuth } from '@/contexts/AuthContext';
import { useCompanyTechnicians } from '@/hooks/useCompanyTechnicians';
import { resolveCycleTechnicianId } from '../../../../../shared/cycleTechnicianAssignment';
import { useFarmDateKey } from '@/hooks/useFarmDateKey';
import { FARM_OPERATIONAL_DAY_ROLLOVER_HOUR, getFarmOperationalDateKey } from '../../../../../shared/farmDate';
import { hasFinalHarvestForPondCycle, type HarvestType } from '../../../../../shared/harvestCalculations';
import StartPondCycleModal from '@/components/StartPondCycleModal';
import { PHYSICAL_POND_LINK_ERROR } from '../../../../../shared/physicalPondIdentity';
import {
  StartPondCycleError,
  startPondCycle,
  type StartPondCycleFormValue,
} from '@/lib/startPondCycle';
import { filterEnterpriseRecordsForUser } from '../../../../../shared/enterpriseBlocks';
import {
  calculatePondMetricsWithHarvest,
  getLatestGrowthSampling,
  toFiniteNumber,
  type SharedMortalityRecord,
} from '../../../../../shared/pondCalculations';
import { useFarmPermissions } from '@/hooks/useFarmPermissions';

/* --- Types --------------------------------------------------- */
interface Sampling {
  id: string; date: string; mbw: number; mortality: number; feed: number;
  feedData?: { totalDailyFeed?: number | string | null; feedingResponse?: 'strong' | 'normal' | 'weak' | null } | null;
  cycleId?: string; cycleName?: string; pondCycleId?: string;
  isBaselineEstimate?: boolean; source?: string;
  estimatedPopulation?: number; estimatedSurvivalRate?: number; cumulativeFeedToDate?: number;
}

interface Pond {
  physicalPondId?: string;
  id: string; pondName: string; pondArea?: number; area?: number; density?: number; initialPopulation: number;
  blockId?: string;
  blockName?: string;
  docStart: string; supplier: string; plSupplier?: string; initialWeight: number; samplings: Sampling[];
  mortalityRecords?: SharedMortalityRecord[];
  totalHarvestedBiomass?: number; totalHarvestedPopulation?: number;
  cycleId?: string;
  cycleName?: string;
  pondCycleId?: string;
  cycleStatus?: 'active' | 'ended';
  cycleStartedAt?: string;
  cycleEndedAt?: string;
  cycleEndedBy?: string;
  cycleEndReason?: 'harvested' | 'disease' | 'reset' | 'other';
  previousCyclePondId?: string;
  cycleStartMode?: 'new' | 'midcycle';
  baselineDate?: string;
  baselineDoc?: number;
  baselineMbw?: number;
  baselineEstimatedPopulation?: number;
  baselineSurvivalRate?: number;
  baselineCumulativeFeed?: number;
  baselineSource?: string;
  createdAt?: { toDate?: () => Date; seconds?: number };
  updatedAt?: { toDate?: () => Date; seconds?: number };
}

interface FarmCycle {
  id: string;
  cycleName: string;
  status: 'planning' | 'stocking' | 'active' | 'closing' | 'closed';
  plannedStartDate?: string;
  stockingStartDate?: string;
  stockingEndDate?: string;
  closedAt?: string;
}

interface HarvestRecord {
  id: string;
  cycleId?: string;
  ponds: {
    pondId: string;
    pondCycleId?: string;
    cycleId?: string;
    harvestType?: HarvestType;
  }[];
}

interface PhysicalPond {
  id: string;
  pondName: string;
  pondArea?: number;
  area?: number;
  blockId?: string;
  blockName?: string;
  status?: 'idle' | 'active';
  activePondId?: string | null;
  createdAt?: { toDate?: () => Date; seconds?: number };
  updatedAt?: { toDate?: () => Date; seconds?: number };
}

interface FarmBlock {
  id: string;
  companyId: string;
  name: string;
  assignedTechnicianId?: string | null;
}

type InactivePondOption = PhysicalPond;
type DeleteTarget = {
  isOpen: boolean;
  id: string | null;
  type: 'physical' | 'cycle' | null;
  pondName?: string;
};

const getCycleStatus = (pond: Pond) => pond.cycleStatus === 'ended' ? 'ended' : 'active';
const isActiveCycle = (pond: Pond) => getCycleStatus(pond) === 'active';
const isPhysicalPondActive = (pond: PhysicalPond) => pond.status === 'active' || Boolean(pond.activePondId);
const getPlSupplier = (pond: Pond) => pond.plSupplier || pond.supplier || 'N/A';
const isOpenFarmCycle = (cycle: FarmCycle) => ['planning', 'stocking', 'active'].includes(cycle.status);
const getPhysicalPondKey = (pondName: string) => pondName.trim().toLowerCase();
const formatPondMeasurement = (value: number | undefined, suffix = '') => {
  const measurement = toFiniteNumber(value);
  return measurement > 0 ? `${measurement.toLocaleString()}${suffix}` : '-';
};
const DAY_MS = 24 * 60 * 60 * 1000;

const getDateOnlyUtcTime = (dateString: string): number => {
  const [year, month, day] = dateString.split('-').map(Number);
  return Date.UTC(year, (month || 1) - 1, day || 1);
};

const calculateDocFromDates = (startDate: string, baselineDate: string): number =>
  Math.floor((getDateOnlyUtcTime(baselineDate) - getDateOnlyUtcTime(startDate)) / DAY_MS);

const memoizePondValue = <T,>(calculate: (pond: Pond) => T) => {
  const values = new WeakMap<Pond, T>();
  return (pond: Pond): T => {
    const cached = values.get(pond);
    if (cached !== undefined) return cached;
    const value = calculate(pond);
    values.set(pond, value);
    return value;
  };
};

const createDateFormatter = (options: Intl.DateTimeFormatOptions) => {
  let formatter: Intl.DateTimeFormat | undefined;
  return (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return date.toLocaleDateString();
    formatter ??= new Intl.DateTimeFormat(undefined, options);
    return formatter.format(date);
  };
};

export default function PondsPage() {
  const copy = useDashboardCopy();
  const router = useRouter();
  const { t } = useLanguage();
  const { company } = useAuth();
  const { data: ponds, loading: pondsLoading, companyId, user, harvestRecords } = useCompanyPonds<Pond, HarvestRecord>('desc');
  const { data: physicalPonds, loading: physicalPondsLoading } = useCompanyPhysicalPonds<PhysicalPond>('asc');
  const { data: farmBlocks } = useCompanyBlocks<FarmBlock>('asc');
  const { data: cycles, loading: cyclesLoading } = useCompanyCycles<FarmCycle>();
  const today = useFarmDateKey(company?.timeZone);
  const operationalToday = useFarmDateKey(company?.timeZone, FARM_OPERATIONAL_DAY_ROLLOVER_HOUR);
  const isPondsPageLoading = pondsLoading || physicalPondsLoading || cyclesLoading;

  const [isModalOpen, setModalOpen] = useState(false);
  const { save, busy: savePending } = useSaveOperation();
  const [cycleFilter, setCycleFilter] = useState<'active' | 'inactive' | 'ended'>('active');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const startRequestHandledRef = useRef(false);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebouncedValue(searchTerm, 50);
  const [cycleNameDraft, setCycleNameDraft] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    pondName: '',
    pondArea: '',
    blockId: '',
    density: '',
    docStart: today,
    supplier: '',
    plValue: '',
    cycleStartMode: 'new' as 'new' | 'midcycle',
    baselineDate: today,
    baselineMbw: '',
    baselineEstimatedPopulation: '',
    baselineSurvivalRate: '',
    baselineCumulativeFeed: ''
  });

  const [deleteConfirm, setDeleteConfirm] = useState<DeleteTarget>({
    isOpen: false,
    id: null,
    type: null,
  });
  const [endCyclePond, setEndCyclePond] = useState<Pond | null>(null);
  const [endCycleForm, setEndCycleForm] = useState({
    cycleEndedAt: today,
    cycleEndReason: 'harvested' as 'harvested' | 'disease' | 'reset' | 'other',
  });
  const [startCyclePond, setStartCyclePond] = useState<(Pond | PhysicalPond) | null>(null);
  const [pendingPhysicalPonds, setPendingPhysicalPonds] = useState<PhysicalPond[]>([]);
  const [startingPondCycle, setStartingPondCycle] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [finalHarvestPromptPonds, setFinalHarvestPromptPonds] = useState<Pond[]>([]);
  const [baselineEditPond, setBaselineEditPond] = useState<Pond | null>(null);
  const [baselineForm, setBaselineForm] = useState({
    baselineDate: today,
    baselineMbw: '',
    baselineEstimatedPopulation: '',
    baselineSurvivalRate: '',
    baselineCumulativeFeed: ''
  });

  const allPhysicalPonds = useMemo(() => {
    if (pendingPhysicalPonds.length === 0) return physicalPonds;

    const serverIds = new Set(physicalPonds.map((pond) => pond.id));
    const serverNames = new Set(physicalPonds.map((pond) => getPhysicalPondKey(pond.pondName)));
    const unconfirmedPonds = pendingPhysicalPonds.filter((pond) =>
      !serverIds.has(pond.id) && !serverNames.has(getPhysicalPondKey(pond.pondName))
    );

    return [...physicalPonds, ...unconfirmedPonds];
  }, [pendingPhysicalPonds, physicalPonds]);

  useEffect(() => {
    if (pendingPhysicalPonds.length === 0 || physicalPonds.length === 0) return;

    let isActive = true;
    const serverIds = new Set(physicalPonds.map((pond) => pond.id));
    const serverNames = new Set(physicalPonds.map((pond) => getPhysicalPondKey(pond.pondName)));

    queueMicrotask(() => {
      if (!isActive) return;
      setPendingPhysicalPonds((pending) =>
        pending.filter((pond) =>
          !serverIds.has(pond.id) && !serverNames.has(getPhysicalPondKey(pond.pondName))
        )
      );
    });

    return () => {
      isActive = false;
    };
  }, [pendingPhysicalPonds.length, physicalPonds]);

  const [selectedCycleId, setSelectedCycleId] = useState('');
  const openFarmCycles = useMemo(() => cycles.filter(isOpenFarmCycle), [cycles]);
  const activeFarmCycle = useMemo(() => {
    if (selectedCycleId) {
      const selected = openFarmCycles.find((cycle) => cycle.id === selectedCycleId);
      if (selected) return selected;
    }
    return openFarmCycles[0] || undefined;
  }, [openFarmCycles, selectedCycleId]);
  const hasPermission = useFarmPermissions();
  const canEditPonds = hasPermission('managePonds');
  const isEnterpriseFarm = company?.businessSize === 'enterprise';
  const { technicians: companyTechnicians } = useCompanyTechnicians(isEnterpriseFarm ? null : companyId, user?.uid);
  const canManageFarmCycle = hasPermission('manageCycles');
  const availableFarmBlocks = useMemo(() => {
    if (!isEnterpriseFarm || !canEditPonds) return [];
    if (user?.role === 'technician') return farmBlocks.filter((block) => block.assignedTechnicianId === user.uid);
    return farmBlocks;
  }, [canEditPonds, farmBlocks, isEnterpriseFarm, user]);
  const accessiblePonds = useMemo(() => filterEnterpriseRecordsForUser(ponds, {
    businessSize: company?.businessSize,
    role: user?.role,
    userId: user?.uid,
    blocks: farmBlocks,
  }), [company?.businessSize, farmBlocks, ponds, user?.role, user?.uid]);
  const accessiblePhysicalPonds = useMemo(() => filterEnterpriseRecordsForUser(allPhysicalPonds, {
    businessSize: company?.businessSize,
    role: user?.role,
    userId: user?.uid,
    blocks: farmBlocks,
  }), [allPhysicalPonds, company?.businessSize, farmBlocks, user?.role, user?.uid]);
  const activeCyclePonds = useMemo(
    () => activeFarmCycle
      ? accessiblePonds.filter((pond) => isActiveCycle(pond) && (pond.cycleId === activeFarmCycle.id || (!pond.cycleId && openFarmCycles.length <= 1)))
      : [],
    [accessiblePonds, activeFarmCycle, openFarmCycles.length]
  );
  const activePondCount = activeCyclePonds.length;
  const endedPondCount = useMemo(
    () => accessiblePonds.filter((pond) => getCycleStatus(pond) === 'ended').length,
    [accessiblePonds],
  );

  useEffect(() => {
    queueMicrotask(() => setCycleNameDraft(activeFarmCycle?.cycleName || ''));
  }, [activeFarmCycle?.id, activeFarmCycle?.cycleName]);

  const ensureActiveCycle = async (stockingDate: string, assignedTechnicianId?: string | null) => {
    if (!companyId || !user || !canEditPonds) return null;
    const activeCycle = cycles.find(isOpenFarmCycle);
    if (activeCycle) return activeCycle;
    if (isEnterpriseFarm) {
      showAppAlert(t.enterprise.ownerMustStartCycle);
      return null;
    }

    const cycleName = `${copy('Cycle')} ${cycles.length + 1}`;
    const docRef = doc(db, 'companies', companyId, 'cycles', save.id(`farm-cycle:${companyId}`));
    await createRecordOnce(db, docRef, {
      assignedTechnicianId: assignedTechnicianId || null,
      cycleName,
      status: 'stocking',
      plannedStartDate: stockingDate,
      stockingStartDate: stockingDate,
      createdAt: serverTimestamp(),
      createdBy: user.uid,
      updatedAt: serverTimestamp(),
      updatedBy: user.uid,
    });
    return { id: docRef.id, cycleName, status: 'stocking' as const, plannedStartDate: stockingDate, stockingStartDate: stockingDate };
  };

  const handleRenameCycle = async () => {
    if (!companyId || !user || !activeFarmCycle) return;
    if (!canManageFarmCycle) return;
    const nextName = cycleNameDraft.trim();
    if (!nextName) {
      showAppAlert(copy('Cycle name cannot be empty.'));
      return;
    }

    try {
      for (let index = 0; index < activeCyclePonds.length; index += 400) {
        const batch = writeBatch(db);
        activeCyclePonds.slice(index, index + 400).forEach((pond) => {
          batch.update(doc(db, 'companies', companyId, 'ponds', pond.id), {
            cycleName: nextName,
            updatedAt: serverTimestamp(),
            updatedBy: user.uid,
          });
        });
        await batch.commit();
      }
      await updateRecordOnline(db, doc(db, 'companies', companyId, 'cycles', activeFarmCycle.id), removeUndefinedFields({
        cycleName: nextName,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      }));
    } catch (error) {
      console.error('Error renaming cycle:', error);
      showAppAlert(t.messages.error || 'Failed to rename cycle.');
    }
  };

  const handleCloseFarmCycle = async () => {
    if (!companyId || !user || !activeFarmCycle) return;
    if (!canManageFarmCycle) return;
    const missingFinalHarvestPonds = activeCyclePonds.filter((pond) =>
      !hasFinalHarvestForPondCycle(harvestRecords, pond)
    );
    if (missingFinalHarvestPonds.length > 0) {
      setFinalHarvestPromptPonds(missingFinalHarvestPonds);
      return;
    }
    if (!(await confirmAppAction(`End ${activeFarmCycle.cycleName} and move ${activeCyclePonds.length} pond${activeCyclePonds.length === 1 ? '' : 's'} to history?`))) return;

    try {
      const activePondsToEnd = activeCyclePonds.filter(isActiveCycle);
      const activePondIds = new Set(activePondsToEnd.map((pond) => pond.id));
      const activePondNames = new Set(activePondsToEnd.map((pond) => getPhysicalPondKey(pond.pondName)));
      const lifecycleUpdates: Array<{
        ref: ReturnType<typeof doc>;
        data: Record<string, unknown>;
      }> = [];
      activePondsToEnd.forEach((pond) => {
        lifecycleUpdates.push({ ref: doc(db, 'companies', companyId, 'ponds', pond.id), data: {
          cycleStatus: 'ended',
          cycleEndedAt: today,
          cycleEndReason: 'harvested',
          cycleEndedBy: user.uid,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        } });
      });
      accessiblePhysicalPonds
        .filter((physicalPond) =>
          (physicalPond.activePondId && activePondIds.has(physicalPond.activePondId)) ||
          (isPhysicalPondActive(physicalPond) && activePondNames.has(getPhysicalPondKey(physicalPond.pondName)))
        )
        .forEach((physicalPond) => {
          lifecycleUpdates.push({ ref: doc(db, 'companies', companyId, 'physicalPonds', physicalPond.id), data: {
            status: 'idle',
            activePondId: null,
            updatedAt: serverTimestamp(),
            updatedBy: user.uid,
          } });
        });

      for (let index = 0; index < lifecycleUpdates.length; index += 400) {
        const batch = writeBatch(db);
        lifecycleUpdates.slice(index, index + 400).forEach((update) => {
          batch.update(update.ref, update.data);
        });
        await batch.commit();
      }
      await updateRecordOnline(db, doc(db, 'companies', companyId, 'cycles', activeFarmCycle.id), removeUndefinedFields({
        status: 'closed',
        closedAt: today,
        stockingEndDate: activeFarmCycle.stockingEndDate || today,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      }));

      setCycleFilter('ended');
      const openReport = (await confirmAppAction(`${t.farmCycle.endFarmCycleSuccess.replace('{{cycleName}}', activeFarmCycle.cycleName)}\n\n${t.farmCycle.viewCycleReport}`));
      if (openReport) router.push(`/dashboard/reports/cycles?cycleId=${encodeURIComponent(activeFarmCycle.id)}`);
    } catch (error) {
      console.error('Error ending cycle:', error);
      showAppAlert(t.messages.error || 'Failed to end cycle.');
    }
  };

  const handleAddPond = async (e: React.FormEvent) => {
    e.preventDefault();
    if (save.busy) return;
    if (!companyId || !user) return;
    if (!canEditPonds) return;

    if (!save.acquire()) return;
    try {
      const pondName = formData.pondName.trim();
      const pondArea = Number(formData.pondArea);
      const selectedBlock = availableFarmBlocks.find((block) => block.id === formData.blockId);
      if (isEnterpriseFarm && !selectedBlock) {
        showAppAlert(availableFarmBlocks.length === 0 ? t.enterprise.noAssignedBlocks : t.enterprise.blockRequired);
        return;
      }
      const pondKey = getPhysicalPondKey(pondName);
      const alreadyExists = allPhysicalPonds.some((pond) => getPhysicalPondKey(pond.pondName) === pondKey) ||
        ponds.some((pond) => getPhysicalPondKey(pond.pondName) === pondKey);

      if (alreadyExists) {
        showAppAlert(`${pondName} already exists. Use Start Cycle to begin production for this pond.`);
        return;
      }

      const physicalPondRef = doc(db, 'companies', companyId, 'physicalPonds', save.id(`physical-pond:${companyId}`));
      const pendingPond: PhysicalPond = {
        id: physicalPondRef.id,
        pondName,
        pondArea,
        blockId: selectedBlock?.id,
        blockName: selectedBlock?.name,
        status: 'idle',
      };
      setPendingPhysicalPonds((pending) => [...pending, pendingPond]);
      const createPhysicalPond = httpsCallable<
        { companyId: string; pondId: string; pond: Record<string, unknown> },
        { id: string }
      >(getFunctions(app), 'createCompanyPhysicalPond');
      await createPhysicalPond({
        companyId,
        pondId: physicalPondRef.id,
        pond: removeUndefinedFields({
          pondName,
          pondArea,
          blockId: selectedBlock?.id,
          blockName: selectedBlock?.name,
        }) as Record<string, unknown>,
      });
      save.complete();
      setModalOpen(false);
      setCycleFilter('inactive');
      setFormData({
        pondName: '',
        pondArea: '',
        blockId: '',
        density: '',
        docStart: today,
        supplier: '',
        plValue: '',
        cycleStartMode: 'new',
        baselineDate: today,
        baselineMbw: '',
        baselineEstimatedPopulation: '',
        baselineSurvivalRate: '',
        baselineCumulativeFeed: ''
      });

    } catch (error) {
      console.error('Error adding pond:', error);
      const failedPondKey = getPhysicalPondKey(formData.pondName);
      setPendingPhysicalPonds((pending) =>
        pending.filter((pond) => getPhysicalPondKey(pond.pondName) !== failedPondKey)
      );
      const message = error instanceof Error ? error.message : '';
      showAppAlert(message.includes('plan allows')
        ? `${message}\n\nOpen Settings → Billing & Plans to upgrade.`
        : t.messages.error || 'Failed to add pond. Please check your connection.');
    } finally {
      save.release();
    }
  };

  const handleEndCycle = async () => {
    if (!companyId || !user || !endCyclePond) return;
    if (!canEditPonds) return;
    if (
      endCycleForm.cycleEndReason === 'harvested' &&
      !hasFinalHarvestForPondCycle(harvestRecords, endCyclePond)
    ) {
      setFinalHarvestPromptPonds([endCyclePond]);
      setEndCyclePond(null);
      return;
    }
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'companies', companyId, 'ponds', endCyclePond.id), {
        cycleStatus: 'ended',
        cycleEndedAt: endCycleForm.cycleEndedAt,
        cycleEndReason: endCycleForm.cycleEndReason,
        cycleEndedBy: user.uid,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      });
      accessiblePhysicalPonds
        .filter((physicalPond) =>
          physicalPond.activePondId === endCyclePond.id ||
          (isPhysicalPondActive(physicalPond) && getPhysicalPondKey(physicalPond.pondName) === getPhysicalPondKey(endCyclePond.pondName))
        )
        .forEach((physicalPond) => {
          batch.update(doc(db, 'companies', companyId, 'physicalPonds', physicalPond.id), {
            status: 'idle',
            activePondId: null,
            updatedAt: serverTimestamp(),
            updatedBy: user.uid,
          });
        });
      await batch.commit();
      setEndCyclePond(null);
      setEndCycleForm({
        cycleEndedAt: today,
        cycleEndReason: 'harvested',
      });
      setCycleFilter('ended');
    } catch (error) {
      console.error('Error ending cycle:', error);
      showAppAlert(t.messages.error || 'Failed to end cycle.');
    }
  };

  const openStartCycle = useCallback((pond: Pond | PhysicalPond) => {
    if (!canEditPonds || !save.reset()) return;
    setStartCyclePond(pond);
  }, [canEditPonds, save]);

  useEffect(() => {
    if (
      startRequestHandledRef.current
      || isPondsPageLoading
      || !canEditPonds
      || typeof window === 'undefined'
    ) return;

    const params = new URLSearchParams(window.location.search);
    const requestedPondId = params.get('startPondId');
    const requestedPondType = params.get('startPondType');
    if (!requestedPondId || !['physical', 'cycle'].includes(requestedPondType || '')) return;

    const requestedPond = requestedPondType === 'cycle'
      ? accessiblePonds.find((pond) => pond.id === requestedPondId && getCycleStatus(pond) === 'ended')
      : accessiblePhysicalPonds.find((pond) => pond.id === requestedPondId && !isPhysicalPondActive(pond));
    if (!requestedPond) {
      startRequestHandledRef.current = true;
      window.history.replaceState(window.history.state, '', '/dashboard/ponds');
      showAppAlert(t.startPondCycle.invalidRequest);
      return;
    }

    startRequestHandledRef.current = true;
    queueMicrotask(() => {
      setCycleFilter('inactive');
      openStartCycle(requestedPond);
      window.history.replaceState(window.history.state, '', '/dashboard/ponds');
    });
  }, [
    accessiblePhysicalPonds,
    accessiblePonds,
    canEditPonds,
    isPondsPageLoading,
    openStartCycle,
    t.startPondCycle.invalidRequest,
  ]);

  const openBaselineEdit = (pond: Pond) => {
    if (!canEditPonds) return;
    const baselineSampling = (pond.samplings || []).filter((sampling) =>
      Boolean(sampling.isBaselineEstimate) || sampling.source === 'midcycle_onboarding'
    ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];

    setBaselineEditPond(pond);
    setBaselineForm({
      baselineDate: pond.baselineDate || baselineSampling?.date || today,
      baselineMbw: String(pond.baselineMbw ?? baselineSampling?.mbw ?? ''),
      baselineEstimatedPopulation: String(pond.baselineEstimatedPopulation ?? baselineSampling?.estimatedPopulation ?? ''),
      baselineSurvivalRate: String(pond.baselineSurvivalRate ?? baselineSampling?.estimatedSurvivalRate ?? ''),
      baselineCumulativeFeed: String(pond.baselineCumulativeFeed ?? baselineSampling?.cumulativeFeedToDate ?? baselineSampling?.feed ?? '')
    });
  };

  const handleUpdateBaseline = async (event: React.FormEvent) => {
    event.preventDefault();
    if (save.busy) return;
    if (!companyId || !user || !baselineEditPond) return;
    if (!canEditPonds) return;

    const cycleStartDate = baselineEditPond.docStart || baselineEditPond.cycleStartedAt || baselineForm.baselineDate;
    const baselineDocValue = calculateDocFromDates(cycleStartDate, baselineForm.baselineDate);
    const baselineMbwValue = parseFloat(baselineForm.baselineMbw);
    const baselinePopulationValue = parseFloat(baselineForm.baselineEstimatedPopulation);
    const baselineSurvivalValue = parseFloat(baselineForm.baselineSurvivalRate);
    const baselineFeedValue = parseFloat(baselineForm.baselineCumulativeFeed);

    if (!baselineForm.baselineMbw || Number.isNaN(baselineMbwValue) || baselineMbwValue <= 0) {
      showAppAlert(t.midcycleOnboarding?.baselineMbwRequired || 'Current MBW is required for an existing cycle.');
      return;
    }

    if (!baselineForm.baselineDate || !Number.isFinite(baselineDocValue) || baselineDocValue < 0) {
      showAppAlert(t.midcycleOnboarding?.baselineDocRequired || 'Current DOC is required for an existing cycle.');
      return;
    }

    const baselineSamplingIndex = (baselineEditPond.samplings || []).findIndex((sampling) =>
      Boolean(sampling.isBaselineEstimate) || sampling.source === 'midcycle_onboarding'
    );
    const existingBaseline = baselineSamplingIndex >= 0 ? baselineEditPond.samplings[baselineSamplingIndex] : undefined;
    const baselineSampling: Sampling = {
      id: existingBaseline?.id || `baseline-${Date.now()}`,
      date: baselineForm.baselineDate,
      mbw: baselineMbwValue,
      mortality: 0,
      feed: Number.isNaN(baselineFeedValue) ? 0 : baselineFeedValue,
      isBaselineEstimate: true,
      source: 'midcycle_onboarding',
      cycleId: baselineEditPond.cycleId,
      cycleName: baselineEditPond.cycleName,
      pondCycleId: baselineEditPond.pondCycleId || baselineEditPond.id,
      ...(Number.isNaN(baselinePopulationValue) ? {} : { estimatedPopulation: baselinePopulationValue }),
      ...(Number.isNaN(baselineSurvivalValue) ? {} : { estimatedSurvivalRate: baselineSurvivalValue }),
      ...(Number.isNaN(baselineFeedValue) ? {} : { cumulativeFeedToDate: baselineFeedValue }),
    };
    const samplings = baselineSamplingIndex >= 0
      ? baselineEditPond.samplings.map((sampling, index) => index === baselineSamplingIndex ? baselineSampling : sampling)
      : [baselineSampling, ...(baselineEditPond.samplings || [])];

    if (!save.acquire()) return;
    try {
      await updateRecordOnline(db, doc(db, 'companies', companyId, 'ponds', baselineEditPond.id), removeUndefinedFields({
        docStart: cycleStartDate,
        cycleStartedAt: cycleStartDate,
        cycleStartMode: 'midcycle',
        baselineDate: baselineForm.baselineDate,
        baselineDoc: baselineDocValue,
        baselineMbw: baselineMbwValue,
        baselineEstimatedPopulation: Number.isNaN(baselinePopulationValue) ? undefined : baselinePopulationValue,
        baselineSurvivalRate: Number.isNaN(baselineSurvivalValue) ? undefined : baselineSurvivalValue,
        baselineCumulativeFeed: Number.isNaN(baselineFeedValue) ? undefined : baselineFeedValue,
        baselineSource: 'user_midcycle_estimate',
        samplings,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      }) as Record<string, unknown>);
      setBaselineEditPond(null);
    } catch (error) {
      console.error('Error updating baseline:', error);
      showAppAlert(t.messages.error || 'Failed to update baseline.');
    } finally {
      save.release();
    }
  };

  const handleStartCycle = async (form: StartPondCycleFormValue) => {
    if (save.busy) return;
    if (!companyId || !user || !startCyclePond) return;
    if (!canEditPonds) return;

    setStartingPondCycle(true);
    if (!save.acquire()) return;
    try {
      const isNewCycle = form.cycleTargetMode === 'new';
      let targetCycle: FarmCycle | null | undefined = null;
      if (!isNewCycle) {
        targetCycle = (form.targetCycleId ? openFarmCycles.find((c) => c.id === form.targetCycleId) : null) || activeFarmCycle;
        if (!targetCycle) {
          targetCycle = await ensureActiveCycle(form.docStart, resolveCycleTechnicianId(form.assignedTechnicianId, companyTechnicians));
        }
        if (!targetCycle) return;
      }

      const result = await startPondCycle({
        companyId,
        userId: user.uid,
        pond: startCyclePond,
        pondType: 'cycleStatus' in startCyclePond ? 'cycle' : 'physical',
        activeCycle: targetCycle,
        form: { ...form, assignedTechnicianId: !isEnterpriseFarm ? resolveCycleTechnicianId(form.assignedTechnicianId, companyTechnicians) : undefined },
        today,
        activePonds: ponds,
        operationId: save.id(`pond-cycle:${companyId}:${startCyclePond.id}`),
      });
      if (result.cycleId) {
        setSelectedCycleId(result.cycleId);
      }
      save.complete();
      setStartCyclePond(null);
      setCycleFilter('active');
    } catch (error) {
      console.error('Error starting new cycle:', error);
      if (error instanceof Error && error.message === PHYSICAL_POND_LINK_ERROR) {
        showAppAlert(error.message);
        return;
      }
      const errorCode = error instanceof StartPondCycleError ? error.code : 'failed';
      showAppAlert(errorCode === 'blockMismatch'
        ? t.enterpriseCycle.pondBlockMismatch
        : errorCode === 'cycleMismatch'
          ? t.enterpriseCycle.pondCycleMismatch
          : t.startPondCycle.errors[errorCode]);
    } finally {
      save.release();
      setStartingPondCycle(false);
    }
  };

  const openDeletePhysicalPond = (pond: PhysicalPond) => {
    if (!canEditPonds) {
      showAppAlert(t.home?.onlyTechniciansCanDelete || 'Only technicians, owners, and co-owners can delete ponds.');
      return;
    }

    if (isPhysicalPondActive(pond)) {
      showAppAlert(t.ponds?.activeDeleteBlocked || 'End the active cycle for this pond before deleting it.');
      return;
    }

    setDeleteConfirm({
      isOpen: true,
      id: pond.id,
      type: 'physical',
      pondName: pond.pondName,
    });
  };

  const openDeleteCyclePond = (pond: Pond) => {
    if (!canEditPonds) {
      showAppAlert(t.home?.onlyTechniciansCanDelete || 'Only technicians, owners, and co-owners can delete ponds.');
      return;
    }

    if (isActiveCycle(pond)) {
      showAppAlert(t.ponds?.activeDeleteBlocked || 'End the active cycle for this pond before deleting it.');
      return;
    }

    setDeleteConfirm({
      isOpen: true,
      id: pond.id,
      type: 'cycle',
      pondName: pond.pondName,
    });
  };

  const confirmDelete = async () => {
    if (!deleteConfirm.id || !deleteConfirm.type || !companyId || !user) return;
    if (!canEditPonds) return;
    setIsDeleting(true);
    try {
      if (deleteConfirm.type === 'physical') {
        const physicalPond = accessiblePhysicalPonds.find((pond) => pond.id === deleteConfirm.id);

        if (!physicalPond) {
          showAppAlert(t.messages?.dataNotFound || 'Pond data not found.');
          return;
        }

        if (isPhysicalPondActive(physicalPond)) {
          showAppAlert(t.ponds?.activeDeleteBlocked || 'End the active cycle for this pond before deleting it.');
          return;
        }

        await deleteDoc(doc(db, 'companies', companyId, 'physicalPonds', physicalPond.id));
      } else {
        const pond = accessiblePonds.find((item) => item.id === deleteConfirm.id);

        if (!pond) {
          showAppAlert(t.messages?.dataNotFound || 'Pond data not found.');
          return;
        }

        if (isActiveCycle(pond)) {
          showAppAlert(t.ponds?.activeDeleteBlocked || 'End the active cycle for this pond before deleting it.');
          return;
        }

        const linkedPhysicalPond = accessiblePhysicalPonds.find((physicalPond) =>
          physicalPond.activePondId === pond.id ||
          (!isPhysicalPondActive(physicalPond) && getPhysicalPondKey(physicalPond.pondName) === getPhysicalPondKey(pond.pondName))
        );

        const batch = writeBatch(db);
        batch.delete(doc(db, 'companies', companyId, 'ponds', pond.id));
        if (linkedPhysicalPond?.activePondId === pond.id) {
          batch.update(doc(db, 'companies', companyId, 'physicalPonds', linkedPhysicalPond.id), {
            status: 'idle',
            activePondId: null,
            updatedAt: serverTimestamp(),
            updatedBy: user.uid,
          });
        }
        await batch.commit();
      }

      setDeleteConfirm({ isOpen: false, id: null, type: null });
      showAppAlert(t.ponds?.deleteSuccess || 'Pond deleted successfully.');
    } catch (error) {
      console.error('Error deleting pond:', error);
      showAppAlert(t.messages.error || 'Failed to delete pond.');
    } finally {
      setIsDeleting(false);
    }
  };

  // DOC uses the current farm clock, which can roll over before the date hook refreshes.
  const docDay = getFarmOperationalDateKey(new Date(), company?.timeZone);
  const pondDisplay = useMemo(() => ({
    ponds: accessiblePonds,
    metricsFor: memoizePondValue((pond) => {
      const { doc, currentPopulation } = calculatePondMetricsWithHarvest(pond, company?.timeZone, {
        currentDateKey: operationalToday, now: docDay,
      });
      return { doc, currentPopulation };
    }),
    latestDateFor: memoizePondValue((pond) => getLatestGrowthSampling(pond)?.date || null),
  }), [accessiblePonds, company?.timeZone, operationalToday, docDay]);

  const filteredPonds = useMemo(() => {
    if (cycleFilter === 'inactive') return [];
    const normalizedSearch = debouncedSearchTerm.trim().toLowerCase();
    const statusFiltered = pondDisplay.ponds.filter((p) => {
      if (getCycleStatus(p) !== cycleFilter) return false;
      if (cycleFilter === 'active' && activeFarmCycle && openFarmCycles.length > 1) {
        return p.cycleId === activeFarmCycle.id;
      }
      return true;
    });
    if (!normalizedSearch) return statusFiltered;
    return statusFiltered.filter((p) => p.pondName.toLowerCase().includes(normalizedSearch));
  }, [pondDisplay, activeFarmCycle, cycleFilter, debouncedSearchTerm, openFarmCycles.length]);
  const inactivePondOptions = useMemo<InactivePondOption[]>(() => {
    const activeNames = new Set(accessiblePonds.filter(isActiveCycle).map((pond) => getPhysicalPondKey(pond.pondName)));
    return accessiblePhysicalPonds.filter((pond) =>
      !isPhysicalPondActive(pond) && !activeNames.has(getPhysicalPondKey(pond.pondName))
    );
  }, [accessiblePhysicalPonds, accessiblePonds]);
  const filteredPhysicalPonds = useMemo<InactivePondOption[]>(() => {
    if (cycleFilter !== 'inactive') return [];
    const normalizedSearch = debouncedSearchTerm.trim().toLowerCase();
    return inactivePondOptions
      .filter((pond) => !normalizedSearch || pond.pondName.toLowerCase().includes(normalizedSearch));
  }, [cycleFilter, debouncedSearchTerm, inactivePondOptions]);
  const deletePondName = deleteConfirm.pondName || t.ponds?.pondName || 'this pond';
  const deleteTitle = deleteConfirm.type === 'physical'
    ? (t.ponds?.deleteInactiveTitle || 'Delete inactive pond?')
    : (t.ponds?.deleteEndedTitle || 'Delete ended pond record?');
  const deleteMessageTemplate = deleteConfirm.type === 'physical'
    ? (t.ponds?.deleteInactiveConfirm || 'Delete {{pondName}}? This removes the inactive physical pond placeholder and cannot be undone.')
    : (t.ponds?.deleteEndedConfirm || 'Delete {{pondName}}? This permanently removes this ended cycle record and its sampling history.');
  const deleteMessage = deleteMessageTemplate.replace('{{pondName}}', deletePondName);
  const visiblePondItems = [
    ...filteredPhysicalPonds.map((pond) => ({ kind: 'physical' as const, pond })),
    ...filteredPonds.map((pond) => ({ kind: 'cycle' as const, pond })),
  ];
  const formatStarted = createDateFormatter({ month: 'short', day: 'numeric', year: '2-digit' });
  const formatSampled = createDateFormatter({ month: 'short', day: 'numeric' });

  if (isPondsPageLoading) {
    return (
      <div
        className="dashboard-page ponds-page"
        style={{ maxWidth: '1200px', margin: '0 auto' }}
        aria-busy="true"
        aria-label={copy('Loading ponds')}
      >
        <div className="ponds-loading-state">
          <Loader2 className="animate-spin" size={30} color="var(--primary)" />
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page ponds-page" style={{ maxWidth: '1200px', margin: '0 auto' }}>
      <section className="glass-card animate-fade-up ponds-cycle-panel" aria-label={copy('Current farm cycle')}>
        <div className="ponds-cycle-primary">
          <div className="ponds-cycle-copy">
            <div className="ponds-cycle-label-row">
              <span className="ponds-eyebrow">{copy('Current cycle')}</span>
              <span className={`ponds-status-badge ${activeFarmCycle ? 'is-active' : ''}`}>
                {activeFarmCycle?.status || copy('waiting')}
              </span>
            </div>
            <strong>{activeFarmCycle?.cycleName || `${copy('Cycle')} ${cycles.length + 1} ${copy('not started')}`}</strong>
          </div>
        </div>

        <div className="ponds-cycle-meta">
          <span><Calendar size={14} />{activeFarmCycle?.stockingStartDate || activeFarmCycle?.plannedStartDate || copy('No start date')}</span>
        </div>

        {canManageFarmCycle && activeFarmCycle && (
          <div className="ponds-cycle-actions">
            <div className="ponds-cycle-name-field">
              <input
                value={cycleNameDraft}
                onChange={(event) => setCycleNameDraft(event.target.value)}
                placeholder={copy('Cycle name')}
                aria-label={copy('Cycle name')}
              />
              <button type="button" onClick={handleRenameCycle} title={copy('Save cycle name')} aria-label={copy('Save cycle name')} disabled={savePending}>
                <Check size={15} />
              </button>
            </div>
            <button type="button" onClick={handleCloseFarmCycle} title={copy('End cycle')} aria-label={copy('End cycle')} className="is-danger" disabled={savePending}>
              <Lock size={15} />
            </button>
          </div>
        )}

        {openFarmCycles.length > 1 && (
          <div className="ponds-cycle-switcher" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', width: '100%', marginTop: '12px' }}>
            {openFarmCycles.map((cycle) => (
              <button
                key={cycle.id}
                type="button"
                className={`ponds-filter-tab ${cycle.id === activeFarmCycle?.id ? 'is-active' : ''}`}
                onClick={() => setSelectedCycleId(cycle.id)}
                style={{ padding: '6px 14px', borderRadius: '20px', fontSize: '13px', cursor: 'pointer' }} disabled={savePending}
              >
                {cycle.cycleName}
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="glass-card animate-fade-up animate-delay-1 ponds-toolbar" aria-label={copy('Pond controls')}>
        <div className="ponds-search-field">
          <Search size={17} aria-hidden="true" />
          <input
            placeholder={t.ponds.searchPlaceholder || 'Search ponds by name...'}
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>

        <div className="ponds-filter-tabs" role="tablist" aria-label={copy('Pond cycle status')}>
          {([
            ['active', t.ponds.active || 'Active', activePondCount],
            ['inactive', t.ponds.inactive || 'Inactive', inactivePondOptions.length],
            ['ended', copy('Ended'), endedPondCount],
          ] as const).map(([value, label, count]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={cycleFilter === value}
              className={cycleFilter === value ? 'is-active' : ''}
              onClick={() => setCycleFilter(value)} disabled={savePending}
            >
              {label}<span>{count}</span>
            </button>
          ))}
        </div>

        <div className="dashboard-view-toggle ponds-view-toggle" aria-label={copy('Pond view')}>
          <button
            type="button"
            aria-label={copy('Grid view')}
            aria-pressed={viewMode === 'grid'}
            onClick={() => setViewMode('grid')}
            className={viewMode === 'grid' ? 'is-active' : ''} disabled={savePending}
          >
            <LayoutGrid size={17} />
          </button>
          <button
            type="button"
            aria-label={copy('List view')}
            aria-pressed={viewMode === 'list'}
            onClick={() => setViewMode('list')}
            className={viewMode === 'list' ? 'is-active' : ''} disabled={savePending}
          >
            <List size={17} />
          </button>
        </div>

        {canEditPonds && (
          <button className="dashboard-action dashboard-action-primary ponds-add-button" onClick={() => {
            setFormData((previous) => ({ ...previous, docStart: today, baselineDate: today }));
            setModalOpen(true);
          }} disabled={savePending}>
            <Plus size={18} />
            <span>{t.ponds.addNew || 'Add pond'}</span>
          </button>
        )}
      </section>

      {visiblePondItems.length === 0 ? (
        <div className="glass-card animate-fade-up animate-delay-2 ponds-empty-state">
          <div className="ponds-empty-icon"><Waves size={26} /></div>
          <h2>{t.ponds.noPondsFound || 'No ponds found'}</h2>
          <p>{t.ponds.noPondsSubtitle || 'Get started by adding your first shrimp pond to the system.'}</p>
          {canEditPonds && (
            <button type="button" className="ponds-empty-add-button" onClick={() => {
              setFormData((previous) => ({ ...previous, docStart: today, baselineDate: today }));
              setModalOpen(true);
            }} disabled={savePending}>
              {t.ponds.addNew || 'Add pond'}
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="animate-fade-up animate-delay-2 ponds-card-grid">
          {visiblePondItems.map((item) => {
            const isPhysical = item.kind === 'physical';
            const pond = item.pond;
            const cyclePond = item.kind === 'cycle' ? item.pond : null;
            const metrics = cyclePond ? pondDisplay.metricsFor(cyclePond) : null;
            const statusKey = isPhysical ? 'inactive' : (isActiveCycle(cyclePond!) ? 'doc' : 'ended');
            const statusLabel = isPhysical ? copy('Inactive') : (isActiveCycle(cyclePond!) ? `DOC ${metrics?.doc ?? '-'}` : copy('Ended'));
            const latestDate = cyclePond ? pondDisplay.latestDateFor(cyclePond) : null;
            const pondHref = cyclePond ? `/dashboard/ponds/detail?id=${cyclePond.id}` : null;

            return (
              <article key={`${item.kind}-${pond.id}`} className="glass-card ponds-overview-card">
                <div className="ponds-card-header">
                  <div className="ponds-card-identity">
                    {pondHref ? (
                      <Link className="dashboard-pond-name-badge" href={pondHref} title={pond.pondName}>{pond.pondName}</Link>
                    ) : (
                      <div className="dashboard-pond-name-badge" title={pond.pondName}>{pond.pondName}</div>
                    )}
                    <div>
                      <span className={`ponds-card-status is-${statusKey}`}>{statusLabel}</span>
                      <p>{cyclePond ? getPlSupplier(cyclePond) : t.startPondCycle.readyForNextCycle}</p>
                    </div>
                  </div>
                  {canEditPonds && (
                    <div className="ponds-card-actions">
                      {cyclePond?.cycleStartMode === 'midcycle' && isActiveCycle(cyclePond) && (
                        <button type="button" onClick={() => openBaselineEdit(cyclePond)} title={copy('Edit baseline estimates')} aria-label={`${copy('Edit Baseline')} ${pond.pondName}`} disabled={savePending}>
                          <Pencil size={15} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => isPhysical ? openStartCycle(pond) : (isActiveCycle(cyclePond!) ? setEndCyclePond(cyclePond) : openStartCycle(cyclePond!))}
                        title={isPhysical || !isActiveCycle(cyclePond!) ? copy('Start cycle') : copy('End cycle')}
                        aria-label={`${isPhysical || !isActiveCycle(cyclePond!) ? copy('Start') : copy('End')} ${pond.pondName} ${copy('Cycle').toLowerCase()}`} disabled={savePending}
                      >
                        {isPhysical || !isActiveCycle(cyclePond!) ? <RotateCcw size={15} /> : <Lock size={15} />}
                      </button>
                      {(isPhysical || !isActiveCycle(cyclePond!)) && (
                        <button
                          type="button"
                          className="is-danger"
                          onClick={() => isPhysical ? openDeletePhysicalPond(pond) : openDeleteCyclePond(cyclePond!)}
                          title={copy('Delete pond')}
                          aria-label={`${copy('Delete')} ${pond.pondName}`} disabled={savePending}
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="ponds-card-metrics">
                  <div><span>{t.ponds.area || 'Area'}</span><strong>{formatPondMeasurement(pond.pondArea ?? pond.area, ' m²')}</strong></div>
                  <div><span>{t.ponds.density || 'Density'}</span><strong>{formatPondMeasurement(cyclePond?.density, ' PL/m²')}</strong></div>
                  <div><span>{t.ponds.population || 'Population'}</span><strong>{metrics ? metrics.currentPopulation.toLocaleString() : '-'}</strong></div>
                  <div><span>{t.ponds.started || 'Started'}</span><strong>{cyclePond ? formatStarted(cyclePond.docStart) : copy('Not started')}</strong></div>
                </div>

                <div className="ponds-card-footer">
                  <span>{cyclePond ? `${t.ponds.lastSampled || 'Last sampled'}: ${latestDate ? formatSampled(latestDate) : (t.ponds.never || 'Never')}` : t.startPondCycle.readyForNextCycle}</span>
                  {pondHref && (
                    <Link href={pondHref} aria-label={`${copy('View')} ${pond.pondName} ${copy('details')}`}><ChevronRight size={17} /></Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="animate-fade-up animate-delay-2 ponds-list-panel">
          <div className="ponds-list-row ponds-list-header" aria-hidden="true">
            <span>{copy('Pond')}</span><span className="ponds-list-status">{cycleFilter === 'active' ? 'DOC' : copy('Status')}</span><span>{copy('Area')}</span><span>{copy('Density')}</span><span>{copy('Population')}</span><span>{copy('Actions')}</span>
          </div>
          {visiblePondItems.map((item) => {
            const isPhysical = item.kind === 'physical';
            const pond = item.pond;
            const cyclePond = item.kind === 'cycle' ? item.pond : null;
            const metrics = cyclePond ? pondDisplay.metricsFor(cyclePond) : null;
            const statusKey = isPhysical ? 'inactive' : (isActiveCycle(cyclePond!) ? 'doc' : 'ended');
            const statusLabel = isPhysical ? copy('Inactive') : (isActiveCycle(cyclePond!) ? `DOC ${metrics?.doc ?? '-'}` : copy('Ended'));

            return (
              <div className="ponds-list-row ponds-list-data" key={`${item.kind}-${pond.id}`}>
                <div className="ponds-list-name">
                  {cyclePond ? <Link href={`/dashboard/ponds/detail?id=${cyclePond.id}`}>{pond.pondName}</Link> : <strong>{pond.pondName}</strong>}
                  <small>{statusLabel}</small>
                </div>
                <span className={`ponds-list-status is-${statusKey}`}>{statusLabel}</span>
                <span>{formatPondMeasurement(pond.pondArea ?? pond.area, ' m²')}</span>
                <span>{formatPondMeasurement(cyclePond?.density)}</span>
                <span>{metrics ? metrics.currentPopulation.toLocaleString() : '-'}</span>
                <div className="ponds-list-actions">
                  {cyclePond && <Link href={`/dashboard/ponds/detail?id=${cyclePond.id}`} aria-label={`${copy('View')} ${pond.pondName} ${copy('details')}`}><ChevronRight size={16} /></Link>}
                  {canEditPonds && (
                    <button
                      type="button"
                      onClick={() => isPhysical ? openStartCycle(pond) : (isActiveCycle(cyclePond!) ? setEndCyclePond(cyclePond) : openStartCycle(cyclePond!))}
                      aria-label={`${isPhysical || !isActiveCycle(cyclePond!) ? copy('Start') : copy('End')} ${pond.pondName} ${copy('Cycle').toLowerCase()}`}
                      title={isPhysical || !isActiveCycle(cyclePond!) ? copy('Start cycle') : copy('End cycle')} disabled={savePending}
                    >
                      {isPhysical || !isActiveCycle(cyclePond!) ? <RotateCcw size={15} /> : <Lock size={15} />}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* -- MODAL --------------------------------------------- */}
      {isModalOpen && (
        <AccessibleDialog title={t.ponds.addNew || 'Add pond'} onClose={() => { if (!save.busy) setModalOpen(false); }} className="responsive-modal-overlay" style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(12px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px'
        }}>
          <div className="glass-card animate-fade-up responsive-modal" style={{
            width: '100%', maxWidth: '640px', background: '#FFFFFF', padding: '0',
            overflow: 'hidden', boxShadow: '0 30px 60px rgba(0,0,0,0.2)'
          }}>
            <div className="responsive-modal-header" style={{ padding: '32px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 600 }}>{t.ponds.addNew || 'Add New Pond'}</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '4px' }}>{copy('Create a physical pond placeholder. Start cycle details are added separately.')}</p>
              </div>
              <button
                aria-label={copy('Close')} onClick={() => setModalOpen(false)}
                style={{
                  background: 'var(--bg-mid)', border: 'none', borderRadius: '12px',
                  padding: '10px', cursor: 'pointer', transition: 'all 0.2s'
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--border)'}
                onMouseLeave={e => e.currentTarget.style.background = 'var(--bg-mid)'} disabled={savePending}
              >
                <X size={20} />
              </button>
            </div>

            <form className="responsive-modal-body" onSubmit={handleAddPond} style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '28px' }}><fieldset disabled={savePending} style={{ display: 'contents' }}>
              <div className="responsive-form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', gridColumn: 'span 2' }}>
                  <label htmlFor="add-pond-name" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t.ponds.pondName || 'Pond Name'}</label>
                  <input
                    id="add-pond-name" required placeholder={t.ponds.pondNamePlaceholder || "e.g. Pond Alpha 1"}
                    value={formData.pondName}
                    onChange={e => setFormData({...formData, pondName: e.target.value})}
                    style={{
                      padding: '14px 18px', borderRadius: '12px', border: '1px solid var(--border)',
                      background: 'var(--bg-mid)', outline: 'none', fontSize: '1rem', fontWeight: 600,
                      transition: 'all 0.2s'
                    }}
                    onFocus={e => { e.target.style.borderColor = 'var(--primary)'; e.target.style.background = '#FFF'; }}
                    onBlur={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.background = 'var(--bg-mid)'; }}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label htmlFor="add-pond-area" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t.ponds.area || 'Pond Area'} (m²)</label>
                  <input
                    id="add-pond-area" required type="number" placeholder="1000"
                    value={formData.pondArea}
                    onChange={e => setFormData({...formData, pondArea: e.target.value})}
                    style={{
                      padding: '14px 18px', borderRadius: '12px', border: '1px solid var(--border)',
                      background: 'var(--bg-mid)', outline: 'none', fontSize: '1rem', fontWeight: 600
                    }}
                    onFocus={e => { e.target.style.borderColor = 'var(--primary)'; e.target.style.background = '#FFF'; }}
                    onBlur={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.background = 'var(--bg-mid)'; }}
                  />
                </div>

                {isEnterpriseFarm && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', gridColumn: 'span 2' }}>
                    <label htmlFor="add-pond-block" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t.enterprise.selectBlock}</label>
                    {availableFarmBlocks.length > 0 ? (
                      <select id="add-pond-block"
                        required
                        value={formData.blockId}
                        onChange={e => setFormData({ ...formData, blockId: e.target.value })}
                        style={{ padding: '14px 18px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--bg-mid)', fontSize: '1rem', fontWeight: 600 }}
                      >
                        <option value="">{t.enterprise.selectBlock}</option>
                        {availableFarmBlocks.map((block) => <option key={block.id} value={block.id}>{block.name}</option>)}
                      </select>
                    ) : <p style={{ margin: 0, color: '#B42318', fontSize: '0.82rem' }}>{t.enterprise.noAssignedBlocks}</p>}
                  </div>
                )}

              </div>

              <div style={{ marginTop: '12px', display: 'flex', gap: '20px' }}>
                <button type="button" onClick={() => setModalOpen(false)} style={{
                  flex: 1, padding: '16px', borderRadius: '14px', border: '1px solid var(--border)',
                  background: 'transparent', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s'
                }} onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-mid)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'} disabled={savePending}>
                  {t.common.cancel || 'Cancel'}
                </button>
                <button type="submit" className="btn-primary" style={{ flex: 1, padding: '16px', borderRadius: '14px' }} disabled={savePending}>
                  {t.ponds.addNew || 'Add Pond'}
                </button>
              </div>
            </fieldset></form>
          </div>
        </AccessibleDialog>
      )}

      {baselineEditPond && (
        <AccessibleDialog title={copy('Edit Baseline')} onClose={() => { if (!save.busy) setBaselineEditPond(null); }} className="responsive-modal-overlay" style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(12px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px'
        }}>
          <div className="glass-card animate-fade-up responsive-modal" style={{ width: '100%', maxWidth: '620px', background: '#FFFFFF', padding: '0', overflow: 'hidden' }}>
            <div className="responsive-modal-header" style={{ padding: '28px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 600 }}>{copy('Edit Baseline')}</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '4px' }}>
                  {copy('Corrects baseline estimates only. This will not deduct inventory or create normal sampling history.')}
                </p>
              </div>
              <button aria-label={copy('Close')} onClick={() => setBaselineEditPond(null)} style={{ background: 'var(--bg-mid)', border: 'none', borderRadius: '12px', padding: '10px', cursor: 'pointer' }} disabled={savePending}>
                <X size={20} />
              </button>
            </div>
            <form className="responsive-modal-body responsive-form-grid" onSubmit={handleUpdateBaseline} style={{ padding: '28px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}><fieldset disabled={savePending} style={{ display: 'contents' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {t.midcycleOnboarding?.baselineDate || 'Baseline Date'}
                <input required type="date" value={baselineForm.baselineDate} onChange={e => setBaselineForm(prev => ({ ...prev, baselineDate: e.target.value }))} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-mid)' }} />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {t.midcycleOnboarding?.currentMbw || 'Current MBW (g)'}
                <input required type="number" step="0.01" value={baselineForm.baselineMbw} onChange={e => setBaselineForm(prev => ({ ...prev, baselineMbw: e.target.value }))} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-mid)' }} />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {t.midcycleOnboarding?.currentPopulation || 'Current Population (optional)'}
                <input type="number" value={baselineForm.baselineEstimatedPopulation} onChange={e => setBaselineForm(prev => ({ ...prev, baselineEstimatedPopulation: e.target.value }))} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-mid)' }} />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {t.midcycleOnboarding?.survivalRate || 'Current SR % (optional)'}
                <input type="number" step="0.1" value={baselineForm.baselineSurvivalRate} onChange={e => setBaselineForm(prev => ({ ...prev, baselineSurvivalRate: e.target.value }))} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-mid)' }} />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {t.midcycleOnboarding?.feedUsedSoFar || 'Feed Used So Far (kg, optional)'}
                <input type="number" step="0.01" value={baselineForm.baselineCumulativeFeed} onChange={e => setBaselineForm(prev => ({ ...prev, baselineCumulativeFeed: e.target.value }))} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-mid)' }} />
              </label>
              <div style={{ gridColumn: 'span 2', display: 'flex', gap: '14px', marginTop: '8px' }}>
                <button type="button" onClick={() => setBaselineEditPond(null)} style={{ flex: 1, padding: '14px', borderRadius: '12px', border: '1px solid var(--border)', background: 'transparent', fontWeight: 600, cursor: 'pointer' }} disabled={savePending}>{copy('Cancel')}</button>
                <button type="submit" className="btn-primary" style={{ flex: 1, padding: '14px', borderRadius: '12px', fontWeight: 600 }} disabled={savePending}>{copy('Save Baseline')}</button>
              </div>
            </fieldset></form>
          </div>
        </AccessibleDialog>
      )}

      {endCyclePond && (
        <AccessibleDialog title={copy('End Cycle')} onClose={() => { if (!save.busy) setEndCyclePond(null); }} className="responsive-modal-overlay" style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(12px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px'
        }}>
          <div className="glass-card animate-fade-up responsive-modal" style={{ width: '100%', maxWidth: '520px', background: '#FFFFFF', padding: '0', overflow: 'hidden' }}>
            <div className="responsive-modal-header" style={{ padding: '28px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 600 }}>{copy('End Cycle')}</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '4px' }}>{endCyclePond.pondName} {copy('history will stay saved.')}</p>
              </div>
              <button aria-label={copy('Close')} onClick={() => setEndCyclePond(null)} style={{ background: 'var(--bg-mid)', border: 'none', borderRadius: '12px', padding: '10px', cursor: 'pointer' }} disabled={savePending}>
                <X size={20} />
              </button>
            </div>
            <div className="responsive-modal-body" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {copy('End Date')}
                <input type="date" required value={endCycleForm.cycleEndedAt} onChange={e => setEndCycleForm(prev => ({ ...prev, cycleEndedAt: e.target.value }))} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-mid)', color: 'var(--text-primary)' }} />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {copy('Reason')}
                <select value={endCycleForm.cycleEndReason} onChange={e => setEndCycleForm(prev => ({ ...prev, cycleEndReason: e.target.value as typeof endCycleForm.cycleEndReason }))} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-mid)', color: 'var(--text-primary)' }}>
                  <option value="harvested">{copy('Harvested')}</option>
                  <option value="disease">{copy('Disease')}</option>
                  <option value="reset">{copy('Reset')}</option>
                  <option value="other">{copy('Other')}</option>
                </select>
              </label>
              <div style={{ display: 'flex', gap: '14px', marginTop: '8px' }}>
                <button type="button" onClick={() => setEndCyclePond(null)} style={{ flex: 1, padding: '14px', borderRadius: '12px', border: '1px solid var(--border)', background: 'transparent', fontWeight: 600, cursor: 'pointer' }} disabled={savePending}>{copy('Cancel')}</button>
                <button type="button" onClick={handleEndCycle} className="btn-primary" style={{ flex: 1, padding: '14px', borderRadius: '12px', fontWeight: 600 }} disabled={savePending}>{copy('End Cycle')}</button>
              </div>
            </div>
          </div>
        </AccessibleDialog>
      )}

      {startCyclePond && (
        <StartPondCycleModal
          key={`${companyId}:${startCyclePond.id}`}
          pond={startCyclePond}
          today={today}
          openCycles={openFarmCycles}
          activeCycleId={activeFarmCycle?.id}
          technicians={companyTechnicians}
          allowTechnicianAssignment={!isEnterpriseFarm}
          saving={startingPondCycle}
          onClose={() => { if (!save.busy) setStartCyclePond(null); }}
          onSubmit={handleStartCycle}
        />
      )}

      <ConfirmationModal
        isOpen={finalHarvestPromptPonds.length > 0}
        title={t.farmCycle.finalHarvestRequiredTitle}
        message={t.farmCycle.finalHarvestRequiredMessage.replace(
          '{{pondNames}}',
          finalHarvestPromptPonds.map((pond) => pond.pondName).join(', ')
        )}
        confirmText={t.farmCycle.goToHarvest}
        cancelText={t.common.cancel}
        onConfirm={() => {
          setFinalHarvestPromptPonds([]);
          router.push('/dashboard/harvest');
        }}
        onCancel={() => setFinalHarvestPromptPonds([])}
        isDanger={false}
      />

      <ConfirmationModal
        isOpen={deleteConfirm.isOpen}
        title={deleteTitle}
        message={deleteMessage}
        confirmText={t.ponds?.deletePond || 'Delete Pond'}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteConfirm({ isOpen: false, id: null, type: null })}
        isLoading={isDeleting}
      />
    </div>

  );
}
