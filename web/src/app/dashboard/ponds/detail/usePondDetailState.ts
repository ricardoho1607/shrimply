"use client";
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useCompanyBlocks, useCompanyCycles, useCompanyHarvestRecords } from '@/hooks/useDashboardData';
import { useFarmDateKey } from '@/hooks/useFarmDateKey';
import { useFarmPermissions } from '@/hooks/useFarmPermissions';
import { db } from '@/lib/firebase';
import {
  doc,
  onSnapshot,
} from 'firebase/firestore';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getAssignedEnterpriseBlockIds,
  type FarmBlock,
} from "../../../../../../shared/enterpriseBlocks";
import { FARM_OPERATIONAL_DAY_ROLLOVER_HOUR } from "../../../../../../shared/farmDate";
import {
  type MortalityObservationType
} from "../../../../../../shared/pondCalculations";
import { useSaveOperation } from "../../../../../../shared/useSaveOperation";
import { withFinalHarvestDates, type HarvestRecordForReadiness } from '../../../../../../shared/harvestCalculations';
import { FarmCycle, MortalityFormState, Pond } from './PondDetailModel';

export function usePondDetailState() {
  const { save, busy: savePending } = useSaveOperation();

  const { user, company, loading: authLoading, companyLoading } = useAuth();

  const { t } = useLanguage();

  const copy = t.pondDetail;

  const searchParams = useSearchParams();

  const id = searchParams.get('id');

  const requestedAction = searchParams.get('action');

  const router = useRouter();

  const companyId = user?.uid && user.companyId && company?.id === user.companyId
    ? user.companyId
    : null;
  const userRole = user?.role;
  const pondKey = companyId && id ? `${companyId}:${id}` : null;

  const [pondState, setPondState] = useState<{ key: string | null; pond: Pond | null }>({
    key: null,
    pond: null,
  });

  const today = useFarmDateKey(company?.timeZone);

  const operationalToday = useFarmDateKey(company?.timeZone, FARM_OPERATIONAL_DAY_ROLLOVER_HOUR);

  const { data: cycles } = useCompanyCycles<FarmCycle>('asc', Boolean(companyId && id));

  const [isSamplingModalOpen, setSamplingModalOpen] = useState(requestedAction === 'sampling');

  const [isMortalityModalOpen, setMortalityModalOpen] = useState(requestedAction === 'mortality');

  const [isMortalityHistoryOpen, setMortalityHistoryOpen] = useState(true);

  const [isRecordMenuOpen, setRecordMenuOpen] = useState(false);

  const recordMenuRef = useRef<HTMLDivElement>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isDeletingPond, setIsDeletingPond] = useState(false);

  const [isEndCycleOpen, setEndCycleOpen] = useState(false);

  const [endCycleForm, setEndCycleForm] = useState({
    cycleEndedAt: today,
    cycleEndReason: 'harvested' as 'harvested' | 'disease' | 'reset' | 'other',
  });

  const [isStartCycleOpen, setStartCycleOpen] = useState(false);

  const [startCycleForm, setStartCycleForm] = useState({
    density: '',
    docStart: today,
    plValue: '0.5',
    plSupplier: '',
  });

  const [isBaselineModalOpen, setBaselineModalOpen] = useState(false);

  const [baselineForm, setBaselineForm] = useState({
    baselineDate: today,
    baselineMbw: '',
    baselineEstimatedPopulation: '',
    baselineSurvivalRate: '',
    baselineCumulativeFeed: '',
  });

  const [samplingForm, setSamplingForm] = useState({
    date: today,
    mbw: '',
    feed: '',
    mortality: '0'
  });

  const [editingSamplingId, setEditingSamplingId] = useState<string | null>(null);

  const [editingMortalityId, setEditingMortalityId] = useState<string | null>(null);

  const [mortalityForm, setMortalityForm] = useState<MortalityFormState>({
    date: today,
    observationType: 'observed_recovered' as MortalityObservationType,
    count: '',
    siponShift: 'morning',
    siphonedCount: '',
    mortalCount: '',
    notes: '',
  });

  const { data: farmBlocks, loading: blocksLoading } = useCompanyBlocks<FarmBlock>('asc', Boolean(companyId && id));

  const assignedBlockIds = useMemo(
    () => getAssignedEnterpriseBlockIds(farmBlocks, user?.uid),
    [farmBlocks, user?.uid],
  );

  useEffect(() => {
    if (!isRecordMenuOpen) return;

    const closeRecordMenu = (event: PointerEvent) => {
      if (!recordMenuRef.current?.contains(event.target as Node)) setRecordMenuOpen(false);
    };

    document.addEventListener('pointerdown', closeRecordMenu);
    return () => document.removeEventListener('pointerdown', closeRecordMenu);
  }, [isRecordMenuOpen]);

  useEffect(() => {
    if (!companyId || !id || !pondKey) return;
    let active = true;
    const unsubPond = onSnapshot(doc(db, 'companies', companyId, 'ponds', id), (snapshot) => {
      if (!active) return;
      setPondState({
        key: pondKey,
        pond: snapshot.exists() ? ({ id: snapshot.id, ...snapshot.data() } as Pond) : null,
      });
    }, () => {
      if (!active) return;
      setPondState({ key: pondKey, pond: null });
    });
    return () => {
      active = false;
      unsubPond();
    };
  }, [companyId, id, pondKey]);

  const pond = pondKey && pondState.key === pondKey ? pondState.pond : null;
  const loading = authLoading || companyLoading || (Boolean(pondKey) && pondState.key !== pondKey);

  const isEnterpriseTechnician = company?.businessSize === 'enterprise' && userRole === 'technician';

  const hasPondAccess = !isEnterpriseTechnician
    || (typeof pond?.blockId === 'string' && assignedBlockIds.has(pond.blockId));

  const harvests = useCompanyHarvestRecords<HarvestRecordForReadiness>('desc', Boolean(companyId && id && pond && hasPondAccess));

  const hasPermission = useFarmPermissions();

  const canManagePond = hasPermission('managePonds') && hasPondAccess;

  const canRecordPondData = hasPermission('recordPondData') && hasPondAccess;

  const canManageCycles = hasPermission('manageCycles') && hasPondAccess;

  const canManageFeed = hasPermission('manageFeedInventory') && hasPondAccess;

  const canEditPond = canManagePond || canRecordPondData;
  return {
    save,
    savePending,
    company,
    t,
    copy,
    id,
    router,
    pond: pond && !harvests.loading && !harvests.error ? withFinalHarvestDates(pond, harvests.data) : pond,
    loading,
    companyId,
    today,
    operationalToday,
    cycles,
    isSamplingModalOpen,
    setSamplingModalOpen,
    isMortalityModalOpen,
    setMortalityModalOpen,
    isMortalityHistoryOpen,
    setMortalityHistoryOpen,
    isRecordMenuOpen,
    setRecordMenuOpen,
    recordMenuRef,
    isSubmitting,
    setIsSubmitting,
    isDeletingPond,
    setIsDeletingPond,
    isEndCycleOpen,
    setEndCycleOpen,
    endCycleForm,
    setEndCycleForm,
    isStartCycleOpen,
    setStartCycleOpen,
    startCycleForm,
    setStartCycleForm,
    isBaselineModalOpen,
    setBaselineModalOpen,
    baselineForm,
    setBaselineForm,
    samplingForm,
    setSamplingForm,
    editingSamplingId,
    setEditingSamplingId,
    editingMortalityId,
    setEditingMortalityId,
    mortalityForm,
    setMortalityForm,
    blocksLoading,
    isEnterpriseTechnician,
    hasPondAccess,
    canManagePond,
    canRecordPondData,
    canManageCycles,
    canManageFeed,
    canEditPond,
  };
}
