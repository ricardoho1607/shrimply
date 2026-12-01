"use client";
import { getUserErrorMessage } from '@/lib/userError';


import { useSaveOperation } from '../../../../../shared/useSaveOperation';
import { prepareSaveData as removeUndefinedFields } from '@/lib/saveData';
import { updateRecordOnline } from '@/lib/saveData';
import { useState, useEffect, useMemo } from 'react';
import { 
  Target, 
  TrendingUp, 
  Waves, 
  Sparkles, 
  Loader2, 
  Download,
  Pencil,
  Save,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  doc, 
  serverTimestamp,
  } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useGemini } from '@/hooks/useGemini';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { calculateOrsonHarvestProjection } from '../../../../../orson/harvestProjection';
import { createDefaultOrsonCalibration, normalizeOrsonCalibration } from '../../../../../orson/learning';
import type { OrsonCalibrationProfile } from '../../../../../orson/types';
import { filterActiveCyclePonds } from '@/lib/pondLifecycle';
import { calculatePondMetricsWithHarvest } from '../../../../../shared/pondCalculations';
import { FARM_OPERATIONAL_DAY_ROLLOVER_HOUR, getFarmDateKey } from '../../../../../shared/farmDate';
import {
  buildDailyFeedTotalsForPond,
  buildPondProfitabilityCostSnapshot,
  calculateHarvestProfitability,
  calculateRecordedDailyMortalityRate,
  type ExpenseCostLike,
  type InventoryItemWithUsage,
  type PriceTier,
} from '../../../../../shared/harvestProfitability';
import {
  HARVEST_MARKET_SIZE_TIERS,
  buildPersistedHarvestMarketPrices,
  createEmptyHarvestMarketPriceInputs,
  harvestMarketPriceInputsEqual,
  normalizeHarvestMarketPriceInputs,
  type HarvestMarketPriceInputs,
} from '../../../../../shared/harvestProjectionSettings';
import { useFarmPermissions } from '@/hooks/useFarmPermissions';
import { useFarmDateKey } from '@/hooks/useFarmDateKey';
import { useDashboardCopy } from '@/hooks/useDashboardCopy';
import styles from './ProjectionsPage.module.css';

/* --- Types --------------------------------------------------- */
interface Pond {
  id: string;
  pondName: string;
  docStart: string;
  initialPopulation: number;
  initialStock?: number;
  initialWeight?: number;
  samplings: Array<Record<string, unknown>>;
  mortalityRecords?: Array<Record<string, unknown>>;
  cycleId?: string;
  pondCycleId?: string;
  cycleStatus?: 'active' | 'ended';
  cycleStartedAt?: string;
  cycleEndedAt?: string;
}

interface FarmCycle {
  id: string;
  status?: 'planning' | 'stocking' | 'active' | 'closing' | 'closed';
}

const totalScenarioCosts = (costs: { feed: number | null; additives: number | null; generalExpenses: number | null; other: number | null }) =>
  Object.values(costs).some((value) => value === null)
    ? null
    : costs.feed! + costs.additives! + costs.generalExpenses! + costs.other!;

export default function HarvestProjectionsPage() {
  const { user, company } = useAuth();
  const hasPermission = useFarmPermissions();
  const canViewProjection = hasPermission('viewFinance') && hasPermission('viewReports');
  if (!canViewProjection) return <div role="alert">You do not have permission to view financial reports.</div>;
  if (!user?.uid || !company?.id || company.id !== user.companyId) {
    return <div style={{ display: 'flex', justifyContent: 'center', padding: '100px' }}><Loader2 className="animate-spin" size={40} color="var(--primary)" /></div>;
  }
  return <ProjectionWorkspace key={JSON.stringify([user.uid, company.id])} />;
}

function ProjectionWorkspace() {
  const copy = useDashboardCopy();
  const { t, currentLanguage } = useLanguage();
  const { formatCurrency, currencyConfig } = useCurrency();
  const formatNullableCurrency = (value: number | null | undefined, options?: { showSymbol?: boolean; showCode?: boolean }) =>
    value === null || value === undefined ? '—' : formatCurrency(value, options);
  
  const [ponds, setPonds] = useState<Pond[]>([]);
  const { save, busy: savePending } = useSaveOperation();
  const [selectedPondId, setSelectedPondId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { user, company } = useAuth();
  const operationalToday = useFarmDateKey(company?.timeZone, FARM_OPERATIONAL_DAY_ROLLOVER_HOUR);
  const [cycles, setCycles] = useState<FarmCycle[]>([]);
  const [feeds, setFeeds] = useState<InventoryItemWithUsage[]>([]);
  const [additives, setAdditives] = useState<InventoryItemWithUsage[]>([]);
  const [expenses, setExpenses] = useState<ExpenseCostLike[]>([]);
  const [financeDataWarning, setFinanceDataWarning] = useState<string | null>(null);
  const [calibrationState, setCalibrationState] = useState<{
    companyId: string;
    profile: OrsonCalibrationProfile;
  } | null>(null);
  const calibration = useMemo(
    () => calibrationState && calibrationState.companyId === company?.id
      ? calibrationState.profile
      : createDefaultOrsonCalibration(),
    [calibrationState, company?.id],
  );
  
  const [marketPrices, setMarketPrices] = useState<HarvestMarketPriceInputs>(createEmptyHarvestMarketPriceInputs);
  const [savedMarketPrices, setSavedMarketPrices] = useState<HarvestMarketPriceInputs>(createEmptyHarvestMarketPriceInputs);
  const [isEditingPrices, setIsEditingPrices] = useState(true);
  const [priceSaveStatus, setPriceSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [priceSaveError, setPriceSaveError] = useState<string | null>(null);
  
  // AI State
  const { sendMessage, loading: aiLoading } = useGemini();
  const [insight, setInsight] = useState<string | null>(null);

  useEffect(() => {
    if (!company?.id) return;
    const normalized = normalizeHarvestMarketPriceInputs(company.harvestProjectionMarketPrices);
    const hasSavedPrices = Object.values(normalized).some((value) => value !== '');
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setMarketPrices(normalized);
      setSavedMarketPrices(normalized);
      setIsEditingPrices(!hasSavedPrices);
      setPriceSaveStatus('idle');
      setPriceSaveError(null);
    });
    return () => {
      cancelled = true;
    };
  }, [company?.id, company?.harvestProjectionMarketPrices]);

  useEffect(() => {
    if (!company?.id) return;
    const q = query(collection(db, 'companies', company.id, 'ponds'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snapshot) => {
      const pondData = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() } as Pond));
      setPonds(pondData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching ponds in projections:", error);
      setLoading(false);
    });
    return () => unsub();
  }, [company?.id]);

  useEffect(() => {
    if (!company?.id) return;
    const companyId = company.id;
    const unsubFeeds = onSnapshot(collection(db, 'companies', companyId, 'feeds'), (snapshot) => {
      setFeeds(snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as InventoryItemWithUsage)));
    }, (error) => console.error('Error fetching feed costs in projections:', error));
    const unsubAdditives = onSnapshot(collection(db, 'companies', companyId, 'additives'), (snapshot) => {
      setAdditives(snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as InventoryItemWithUsage)));
    }, (error) => console.error('Error fetching additive costs in projections:', error));
    const unsubExpenses = onSnapshot(collection(db, 'companies', companyId, 'expenses'), (snapshot) => {
      setExpenses(snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as ExpenseCostLike)));
      setFinanceDataWarning(null);
    }, (error) => {
      console.error('Error fetching expenses in projections:', error);
      setFinanceDataWarning('General expenses could not be loaded. Review the result before using it.');
    });
    return () => {
      unsubFeeds();
      unsubAdditives();
      unsubExpenses();
    };
  }, [company?.id]);

  useEffect(() => {
    if (!company?.id) return;
    const companyId = company.id;
    return onSnapshot(
      doc(db, 'companies', companyId, 'orsonCalibration', 'current'),
      (snapshot) => setCalibrationState({
        companyId,
        profile: normalizeOrsonCalibration(snapshot.exists() ? snapshot.data() : null),
      }),
      (error) => {
        console.warn('Orson calibration listener failed; using safe defaults.', error);
        setCalibrationState({ companyId, profile: createDefaultOrsonCalibration() });
      },
    );
  }, [company?.id]);

  useEffect(() => {
    if (!company?.id) return;
    const q = query(collection(db, 'companies', company.id, 'cycles'), orderBy('createdAt', 'asc'));
    const unsub = onSnapshot(q, (snapshot) => {
      setCycles(snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as FarmCycle)));
    }, (error) => {
      console.error("Error fetching cycles in projections:", error);
    });
    return () => unsub();
  }, [company?.id]);

  const activePonds = useMemo(() => filterActiveCyclePonds(ponds, cycles), [ponds, cycles]);
  const selectedPond = useMemo(() => {
    return activePonds.find(p => p.id === selectedPondId) || activePonds[0] || null;
  }, [activePonds, selectedPondId]);

  const hasPermission = useFarmPermissions();
  const canManagePriceLadder = hasPermission('manageFinance');
  const canUseOrson = hasPermission('useOrson');
  const canExportReports = hasPermission('exportReports');
  const hasSavedPriceLadder = Object.values(savedMarketPrices).some((value) => value !== '');
  const hasUnsavedPriceChanges = !harvestMarketPriceInputsEqual(marketPrices, savedMarketPrices);

  const priceLadder = useMemo<PriceTier[]>(() => HARVEST_MARKET_SIZE_TIERS
    .map((sizeCountPerKg) => ({ sizeCountPerKg, pricePerKg: Number(savedMarketPrices[sizeCountPerKg]) }))
    .filter((tier) => Number.isFinite(tier.pricePerKg) && tier.pricePerKg > 0), [savedMarketPrices]);

  const financialComparison = useMemo(() => {
    if (!selectedPond || priceLadder.length === 0) return null;
    const today = getFarmDateKey(new Date(), company?.timeZone);
    const cycleStart = selectedPond.cycleStartedAt || selectedPond.docStart || today;
    const metrics = calculatePondMetricsWithHarvest(selectedPond, company?.timeZone, { currentDateKey: operationalToday });
    const costSnapshot = buildPondProfitabilityCostSnapshot({
      pond: selectedPond,
      ponds,
      feeds,
      additives,
      expenses,
      startDate: cycleStart,
      endDate: today,
      timeZone: company?.timeZone,
    });
    const mortality = calculateRecordedDailyMortalityRate({
      records: selectedPond.mortalityRecords || [],
      currentPopulation: metrics.currentPopulation,
      timeZone: company?.timeZone,
    });
    const result = calculateHarvestProfitability({
      currentPopulation: metrics.currentPopulation,
      initialPopulation: Number(selectedPond.initialPopulation || selectedPond.initialStock || 0),
      currentMbwG: metrics.latestMbw,
      currentSurvivalRatePercent: metrics.adjustedSR,
      adgGPerDay: metrics.adg,
      historicalFcr: metrics.biomassGainFCR > 0 ? metrics.biomassGainFCR : metrics.adjustedFCR,
      dailyMortalityRatePercent: mortality.dailyRatePercent,
      fallbackDailyMortalityRatePercent: metrics.biomassEstimate.expectedDailyMortalityRatePercent,
      recentDailyFeedTotals: buildDailyFeedTotalsForPond(feeds, selectedPond.id, company?.timeZone),
      feedUnitCostPerKg: costSnapshot.feedUnitCostPerKg,
      priceLadder,
      costsToDate: costSnapshot.costsToDate,
      projectedDailyAdditiveCost: costSnapshot.projectedDailyAdditiveCost,
      projectedDailyGeneralExpense: costSnapshot.projectedDailyGeneralExpense,
      timeZone: company?.timeZone,
    });
    return { result, costSnapshot, mortality };
  }, [selectedPond, priceLadder, company?.timeZone, operationalToday, ponds, feeds, additives, expenses]);

  const financialDecisionReason = useMemo(() => {
    if (!financialComparison) return '';
    const { result } = financialComparison;
    if (result.decision === 'keep_growing') {
      return (t.harvestProjectionScreen?.keepGrowingReason || 'Target size {{size}} is projected to improve operating profit by {{amount}}.')
        .replace('{{size}}', String(result.bestScenario.targetSizeCountPerKg))
        .replace('{{amount}}', formatNullableCurrency(result.bestScenario.incrementalProfitVsToday));
    }
    if (result.decision === 'harvest_now') {
      return t.harvestProjectionScreen?.harvestNowReason || 'Harvesting now has equal or higher projected operating profit than the reachable larger sizes.';
    }
    return t.harvestProjectionScreen?.reviewDataReason || 'Critical population, MBW, or market-price data is missing.';
  }, [financialComparison, formatNullableCurrency, t.harvestProjectionScreen]);

  const projection = useMemo(() => {
    if (!selectedPond || !financialComparison) return null;
    const bestScenario = financialComparison.result.bestScenario;

    return calculateOrsonHarvestProjection({
      pond: selectedPond,
      daysToHarvest: bestScenario.daysFromNow,
      expectedPricePerKg: bestScenario.pricePerKg ?? 0,
      dailyFeedCost: bestScenario.daysFromNow > 0
        ? (bestScenario.futureCosts.feed ?? 0) / bestScenario.daysFromNow
        : 0,
      targetAdgGPerDay: null,
      assumedSurvivalPercent: bestScenario.projectedSurvivalRatePercent,
      targetMarketSizeG: bestScenario.targetMbwG,
      calibration,
      timeZone: company?.timeZone,
    });
  }, [selectedPond, financialComparison, calibration, company?.timeZone]);

  const handleSavePrices = async () => {
    if (save.busy) return;
    if (!company?.id || !user?.uid || !canManagePriceLadder) return;
    setPriceSaveStatus('saving');
    setPriceSaveError(null);
    if (!save.acquire()) return;
    try {
      const persisted = buildPersistedHarvestMarketPrices(marketPrices);
      await updateRecordOnline(db, doc(db, 'companies', company.id), removeUndefinedFields({
        harvestProjectionMarketPrices: persisted,
        harvestProjectionMarketPricesUpdatedAt: serverTimestamp(),
        harvestProjectionMarketPricesUpdatedBy: user.uid,
      }));
      const normalized = normalizeHarvestMarketPriceInputs(persisted);
      setSavedMarketPrices(normalized);
      setMarketPrices(normalized);
      setIsEditingPrices(false);
      setPriceSaveStatus('saved');
      setInsight(null);
    } catch (error) {
      console.error('Failed to save harvest market prices:', error);
      setPriceSaveStatus('error');
      setPriceSaveError(getUserErrorMessage(error, 'Unable to save market prices.'));
    } finally {
      save.release();
    }
  };

  const handleCancelPriceEdit = () => {
    setMarketPrices(savedMarketPrices);
    setIsEditingPrices(false);
    setPriceSaveStatus('idle');
    setPriceSaveError(null);
  };

  const handleAskOrson = async () => {
    if (!canUseOrson) return;
    if (!selectedPond || !projection) return;
    const prompt = `Please provide a risk analysis for this harvest projection:
Pond: ${selectedPond.pondName}
Current DOC: ${projection.currentDoc} | Projected DOC: ${projection.futureDoc}
Current MBW: ${projection.currentMbwG ?? 'unknown'}g | Projected MBW: ${projection.projectedMbwG?.toFixed(2) ?? 'unknown'}g
Historical ADG: ${projection.historicalAdgGPerDay ?? 'unknown'}g/day | Assumed ADG: ${projection.assumedAdgGPerDay ?? 'unknown'}g/day
Assumed survival: ${projection.assumedSurvivalPercent ?? 'unknown'}% (${projection.survivalConfidence} confidence)
Projected FCR: ${projection.projectedFcr ?? 'unknown'} | Market size status: ${projection.marketSizeRisk}
${financialComparison ? `Harvest-today operating profit: ${formatNullableCurrency(financialComparison.result.today.operatingProfit)}
Best scenario: ${financialComparison.result.bestScenario.kind === 'today' ? 'Harvest now' : `Size ${financialComparison.result.bestScenario.targetSizeCountPerKg}`} — ${formatNullableCurrency(financialComparison.result.bestScenario.operatingProfit)}
Decision: ${financialComparison.result.decision} — ${financialComparison.result.decisionReason}
Market price ladder: ${priceLadder.map((tier) => `${tier.sizeCountPerKg}=${formatCurrency(tier.pricePerKg)}/kg`).join(', ')}` : 'Comprehensive operating-profit comparison is waiting for market price inputs.'}
Projection confidence: ${(projection.confidenceScore * 100).toFixed(0)}%
Structured risks: ${projection.risks.map((risk) => `${risk.severity}: ${risk.summary}`).join('; ') || 'none'}

Give a concise recommendation based on the operating-profit comparison and Orson's structured projection risk. Do not use the legacy feed-only profit calculation.
Respond in ${currentLanguage === 'id' ? 'Indonesian' : currentLanguage === 'th' ? 'Thai' : currentLanguage === 'vi' ? 'Vietnamese' : currentLanguage === 'zh' ? 'Simplified Chinese' : 'English'}.`;

    try {
      const response = await sendMessage(prompt, activePonds, {
        companyId: company?.id,
        timeZone: company?.timeZone,
        aiFunction: 'projection',
        calibration,
        projectionSnapshot: {
          pond: selectedPond as unknown as Record<string, unknown>,
          projection,
        },
      });
      setInsight(response);
    } catch {
      setInsight("Orson is currently unavailable to provide an analysis.");
    }
  };


  const handleExport = async () => {
    if (!canExportReports || !selectedPond || !projection || !financialComparison) return;
    setExportLoading(true);
    try {
      const [{ generateProjectionHTML }, { downloadMobilePdf }] = await Promise.all([
        import('./projectionReport'),
        import('@/lib/mobilePdfExport'),
      ]);
      const html = generateProjectionHTML({
        ...projection,
        pondName: selectedPond.pondName,
        companyName: company?.companyName || 'My Farm',
        insight: insight,
        operatingComparison: {
          decision: financialComparison.result.decision,
          decisionReason: financialDecisionReason,
          currentSizeCountPerKg: financialComparison.result.currentSizeCountPerKg,
          feedDailyIncreaseRatePercent: financialComparison.result.feedDailyIncreaseRatePercent,
          dailyMortalityRatePercent: financialComparison.result.dailyMortalityRatePercent,
          mortalityRecordedDays: financialComparison.mortality.recordedDays,
          todayRevenue: financialComparison.result.today.revenue,
          todayOperatingProfit: financialComparison.result.today.operatingProfit,
          bestTargetSizeCountPerKg: financialComparison.result.bestScenario.targetSizeCountPerKg,
          bestDaysFromNow: financialComparison.result.bestScenario.daysFromNow,
          bestRevenue: financialComparison.result.bestScenario.revenue,
          bestOperatingProfit: financialComparison.result.bestScenario.operatingProfit,
          incrementalProfit: financialComparison.result.bestScenario.incrementalProfitVsToday,
          costsToDate: financialComparison.result.today.totalCosts,
          futureCosts: financialComparison.result.bestScenario.futureCosts,
          inventoryPurchasesExcluded: financialComparison.costSnapshot.excludedInventoryPurchaseIds.length > 0,
          dataQualityWarning: financialComparison.costSnapshot.warnings.length > 0 || financialComparison.result.warnings.length > 0 || financialComparison.mortality.recordedDays === 0 || Boolean(financeDataWarning),
        },
      }, currentLanguage, formatNullableCurrency);

      await downloadMobilePdf({ html,
        filename: `Projection_${selectedPond.pondName}_${new Date().toLocaleDateString()}.pdf`,
        orientation: 'portrait', paperFormat: 'a4',
      });
    } catch (err) {
      console.error("Export failed:", err);
    } finally {
      setExportLoading(false);
    }
  };

  const [exportLoading, setExportLoading] = useState(false);

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: '100px' }}><Loader2 className="animate-spin" size={40} color="var(--primary)" /></div>;

  return (
    <div className="dashboard-page authenticated-compact-page business-dashboard-page">
      <div className="dashboard-action-row">
        <button 
          className="btn-primary" 
          onClick={handleExport}
          disabled={savePending || (!canExportReports || exportLoading || !projection || !financialComparison)}
        >
          {exportLoading ? <Loader2 className="animate-spin" size={20} /> : <Download size={20} />}
          {exportLoading ? 'Generating...' : t.actions.export + ' Audit PDF'}
        </button>
      </div>
      <div className={styles.mainGrid} style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '32px', alignItems: 'start' }}>
        
        {/* Settings Card */}
        <div className={styles.settingsColumn} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="glass-card" style={{ background: '#FFF', padding: '24px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Waves size={20} color="var(--primary)" /> 1. {t.forms.selectPond}
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {activePonds.map(p => (
                <button
                  key={p.id}
                  onClick={() => { setSelectedPondId(p.id); setInsight(null); }}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '20px',
                    border: 'none',
                    background: selectedPond?.id === p.id ? 'var(--primary)' : 'var(--bg-mid)',
                    color: selectedPond?.id === p.id ? '#FFF' : 'var(--text-muted)',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }} disabled={savePending}
                >
                  {p.pondName}
                </button>
              ))}
            </div>
          </div>

          <div className="glass-card" style={{ background: '#FFF', padding: '24px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Target size={20} color="var(--primary)" /> {t.harvestProjectionScreen?.marketPriceLadder || '2. Market Price by Size'}
            </h3>
            <p style={{ fontSize: '12px', lineHeight: 1.5, color: 'var(--text-muted)', marginBottom: '16px' }}>
              {t.harvestProjectionScreen?.marketPriceHelp || 'Save the farm-gate price per kg for each size. Saved prices are reused for every pond until edited.'}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '10px' }}>
              {HARVEST_MARKET_SIZE_TIERS.map((size) => (
                <label key={size} style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '10px', fontWeight: 600, color: 'var(--text-muted)' }}>
                  {size} {t.harvestProjectionScreen?.countPerKg || 'count/kg'}
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={marketPrices[size]}
                    disabled={!isEditingPrices || !canManagePriceLadder}
                    placeholder={`${currencyConfig.symbol}/kg`}
                    onChange={(event) => {
                      setMarketPrices((current) => ({ ...current, [size]: event.target.value }));
                      setPriceSaveStatus('idle');
                      setPriceSaveError(null);
                      setInsight(null);
                    }}
                    style={{ width: '100%', padding: '10px', borderRadius: '9px', border: '1px solid var(--border)', background: isEditingPrices ? 'var(--bg-mid)' : '#FFF', outline: 'none', opacity: canManagePriceLadder ? 1 : 0.75 }}
                  />
                </label>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginTop: '18px', flexWrap: 'wrap' }}>
              {canManagePriceLadder && isEditingPrices && (
                <>
                  <button
                    className="btn-primary"
                    onClick={handleSavePrices}
                    disabled={savePending || (priceSaveStatus === 'saving' || !hasUnsavedPriceChanges)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}
                  >
                    {priceSaveStatus === 'saving' ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                    {priceSaveStatus === 'saving'
                      ? (t.harvestProjectionScreen?.savingPrices || 'Saving...')
                      : (t.harvestProjectionScreen?.savePrices || 'Save prices')}
                  </button>
                  {hasSavedPriceLadder && (
                    <button className="btn-secondary" onClick={handleCancelPriceEdit} style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }} disabled={savePending}>
                      <X size={16} /> {t.actions.cancel || 'Cancel'}
                    </button>
                  )}
                </>
              )}
              {canManagePriceLadder && !isEditingPrices && (
                <button className="btn-secondary" onClick={() => { setIsEditingPrices(true); setPriceSaveStatus('idle'); }} style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }} disabled={savePending}>
                  <Pencil size={16} /> {t.harvestProjectionScreen?.editPrices || 'Edit prices'}
                </button>
              )}
              {priceSaveStatus === 'saved' && <span style={{ fontSize: '12px', fontWeight: 600, color: '#059669' }}>{t.harvestProjectionScreen?.pricesSaved || 'Prices saved.'}</span>}
              {priceSaveError && <span style={{ fontSize: '12px', fontWeight: 600, color: '#B91C1C' }}>{t.harvestProjectionScreen?.priceSaveError || priceSaveError}</span>}
              {!canManagePriceLadder && <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{t.harvestProjectionScreen?.priceEditRestricted || 'Only owners and finance managers can edit saved prices.'}</span>}
            </div>
          </div>
        </div>

        {/* Projections Display */}
        <div className={styles.resultsColumn} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          <div className="glass-card" style={{ background: '#FFF', padding: '32px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <TrendingUp size={22} color="var(--primary)" /> {t.harvestProjectionScreen?.step3 || '3. Financial Projected Outcomes'}
            </h3>

            {!selectedPond ? (
              <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>{t.forms.selectPond || 'Please select a pond to begin.'}</div>
            ) : !hasSavedPriceLadder ? (
              <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
                {t.harvestProjectionScreen?.priceRequired || 'Save at least one market price to calculate harvest-today versus target-size operating profit.'}
              </div>
            ) : financialComparison && projection ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
                <div style={{ padding: '28px', borderRadius: '22px', background: 'linear-gradient(135deg, #F0F9FF 0%, #E0F2FE 100%)', border: '1px solid #BAE6FD' }}>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#0369A1', textTransform: 'uppercase' }}>
                    {financialComparison.result.decision === 'keep_growing'
                      ? (t.harvestProjectionScreen?.keepGrowing || 'Keep Growing')
                      : financialComparison.result.decision === 'harvest_now'
                        ? (t.harvestProjectionScreen?.harvestNow || 'Harvest Now')
                        : (t.harvestProjectionScreen?.reviewData || 'Review Data')}
                  </div>
                  <div style={{ fontSize: '14px', color: '#334155', marginTop: '6px' }}>{financialDecisionReason}</div>
                </div>

                <div className={styles.outcomeGrid}>
                  <div className={styles.outcomeCard} style={{ padding: '18px', borderRadius: '16px', background: 'var(--bg-mid)' }}>
                    <div className={styles.outcomeLabel} style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>{t.harvestProjectionScreen?.harvestTodayProfit || 'HARVEST-TODAY PROFIT'}</div>
                    <div className={styles.outcomeValue} style={{ fontSize: '25px', fontWeight: 600, color: 'var(--text-primary)', marginTop: '7px' }}>{formatNullableCurrency(financialComparison.result.today.operatingProfit)}</div>
                    <div className={styles.outcomeMeta} style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>{t.harvestProjectionScreen?.revenue || 'Revenue'}: {formatNullableCurrency(financialComparison.result.today.revenue)}</div>
                    <div className={styles.outcomeMeta} style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>{t.harvestProjectionScreen?.totalCosts || 'Total costs'}: {formatNullableCurrency(totalScenarioCosts(financialComparison.result.today.totalCosts))}</div>
                  </div>
                  <div className={styles.outcomeCard} style={{ padding: '18px', borderRadius: '16px', background: '#ECFDF5' }}>
                    <div className={styles.outcomeLabel} style={{ fontSize: '11px', fontWeight: 600, color: '#047857' }}>
                      {financialComparison.result.bestScenario.kind === 'today'
                        ? (t.harvestProjectionScreen?.bestOption || 'BEST OPTION')
                        : `${t.harvestProjectionScreen?.targetSize || 'TARGET SIZE'} ${financialComparison.result.bestScenario.targetSizeCountPerKg}`}
                    </div>
                    <div className={styles.outcomeValue} style={{ fontSize: '25px', fontWeight: 600, color: '#059669', marginTop: '7px' }}>{formatNullableCurrency(financialComparison.result.bestScenario.operatingProfit)}</div>
                    <div className={styles.outcomeMeta} style={{ fontSize: '11px', color: '#047857', marginTop: '6px' }}>{financialComparison.result.bestScenario.daysFromNow} {t.harvestProjectionScreen?.days || 'days'} · {t.harvestProjectionScreen?.revenue || 'Revenue'} {formatNullableCurrency(financialComparison.result.bestScenario.revenue)}</div>
                    <div className={styles.outcomeMeta} style={{ fontSize: '11px', color: '#047857', marginTop: '2px' }}>{t.harvestProjectionScreen?.totalCosts || 'Total costs'}: {formatNullableCurrency(totalScenarioCosts(financialComparison.result.bestScenario.totalCosts))}</div>
                  </div>
                  <div className={styles.outcomeCard} style={{ padding: '18px', borderRadius: '16px', background: financialComparison.result.bestScenario.incrementalProfitVsToday === null ? 'var(--bg-mid)' : financialComparison.result.bestScenario.incrementalProfitVsToday >= 0 ? '#EFF6FF' : '#FEF2F2' }}>
                    <div className={styles.outcomeLabel} style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>{t.harvestProjectionScreen?.profitDifference || 'PROFIT DIFFERENCE'}</div>
                    <div className={styles.outcomeValue} style={{ fontSize: '25px', fontWeight: 600, color: financialComparison.result.bestScenario.incrementalProfitVsToday === null ? 'var(--text-muted)' : financialComparison.result.bestScenario.incrementalProfitVsToday >= 0 ? '#2563EB' : '#DC2626', marginTop: '7px' }}>
                      {formatNullableCurrency(financialComparison.result.bestScenario.incrementalProfitVsToday)}
                    </div>
                    <div className={styles.outcomeMeta} style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>{t.harvestProjectionScreen?.versusHarvestToday || 'versus harvesting today'}</div>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '10px' }}>{t.harvestProjectionScreen?.sizeComparison || 'Profit by harvest size'}</div>
                  <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: '14px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '650px', fontSize: '12px' }}>
                      <thead style={{ background: 'var(--bg-mid)', color: 'var(--text-muted)' }}>
                        <tr>
                          <th style={{ padding: '11px', textAlign: 'left' }}>{t.harvestProjectionScreen?.harvestSize || 'Harvest size'}</th>
                          <th style={{ padding: '11px', textAlign: 'right' }}>{t.harvestProjectionScreen?.days || 'Days'}</th>
                          <th style={{ padding: '11px', textAlign: 'right' }}>{t.harvestProjectionScreen?.revenue || 'Revenue'}</th>
                          <th style={{ padding: '11px', textAlign: 'right' }}>{t.harvestProjectionScreen?.totalCosts || 'Total costs'}</th>
                          <th style={{ padding: '11px', textAlign: 'right' }}>{t.harvestProjectionScreen?.operatingProfit || 'Operating profit'}</th>
                          <th style={{ padding: '11px', textAlign: 'right' }}>{t.harvestProjectionScreen?.changeVsToday || 'Change vs today'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[financialComparison.result.today, ...financialComparison.result.targets].map((scenario) => (
                          <tr key={`${scenario.kind}-${scenario.targetSizeCountPerKg}`} style={{ borderTop: '1px solid var(--border)', background: scenario === financialComparison.result.bestScenario ? '#ECFDF5' : '#FFF' }}>
                            <td style={{ padding: '11px', fontWeight: 600 }}>{scenario.kind === 'today' ? `${t.harvestProjectionScreen?.today || 'Today'} (${scenario.targetSizeCountPerKg})` : scenario.targetSizeCountPerKg}</td>
                            <td style={{ padding: '11px', textAlign: 'right' }}>{scenario.daysFromNow}</td>
                            <td style={{ padding: '11px', textAlign: 'right' }}>{formatNullableCurrency(scenario.revenue)}</td>
                            <td style={{ padding: '11px', textAlign: 'right' }}>{formatNullableCurrency(totalScenarioCosts(scenario.totalCosts))}</td>
                            <td style={{ padding: '11px', textAlign: 'right', fontWeight: 600, color: scenario.operatingProfit === null ? 'var(--text-muted)' : scenario.operatingProfit >= 0 ? '#059669' : '#DC2626' }}>{formatNullableCurrency(scenario.operatingProfit)}</td>
                            <td style={{ padding: '11px', textAlign: 'right', color: scenario.incrementalProfitVsToday === null ? 'var(--text-muted)' : scenario.incrementalProfitVsToday >= 0 ? '#2563EB' : '#DC2626' }}>{formatNullableCurrency(scenario.incrementalProfitVsToday)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className={styles.metricGrid}>
                  <div className={styles.metricCard} style={{ padding: '16px', borderRadius: '14px', background: 'var(--bg-mid)', textAlign: 'center' }}><div className={styles.metricLabel} style={{ fontSize: '10px', fontWeight: 600, color: 'var(--text-muted)' }}>{t.harvestProjectionScreen?.harvestDOC || 'HARVEST DOC'}</div><div className={styles.metricValue} style={{ fontSize: '20px', fontWeight: 600, marginTop: '5px' }}>{projection.futureDoc ?? '-'}</div></div>
                  <div className={styles.metricCard} style={{ padding: '16px', borderRadius: '14px', background: 'var(--bg-mid)', textAlign: 'center' }}><div className={styles.metricLabel} style={{ fontSize: '10px', fontWeight: 600, color: 'var(--text-muted)' }}>{t.harvestProjectionScreen?.projBiomass || 'PROJ. BIOMASS'}</div><div className={styles.metricValue} style={{ fontSize: '20px', fontWeight: 600, marginTop: '5px' }}>{financialComparison.result.bestScenario.projectedBiomassKg.toFixed(0)} kg</div></div>
                  <div className={styles.metricCard} style={{ padding: '16px', borderRadius: '14px', background: 'var(--bg-mid)', textAlign: 'center' }}><div className={styles.metricLabel} style={{ fontSize: '10px', fontWeight: 600, color: 'var(--text-muted)' }}>{t.harvestProjectionScreen?.projectedSurvival || 'PROJECTED SURVIVAL'}</div><div className={styles.metricValue} style={{ fontSize: '20px', fontWeight: 600, marginTop: '5px' }}>{financialComparison.result.bestScenario.projectedSurvivalRatePercent.toFixed(1)}%</div></div>
                </div>

                <div className={styles.costDetails} style={{ borderTop: '1px solid var(--border)', paddingTop: '16px', fontSize: '12px', lineHeight: 1.8, color: 'var(--text-muted)' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>{t.harvestProjectionScreen?.costsIncluded || 'Costs included to date'}</strong><br />
                  {t.inventory?.feeds || 'Feed'}: {formatNullableCurrency(financialComparison.costSnapshot.costsToDate.feed)} · {t.inventory?.additives || 'Additives'}: {formatNullableCurrency(financialComparison.costSnapshot.costsToDate.additives)}<br />
                  {t.harvestProjectionScreen?.generalExpenses || 'Allocated general expenses'}: {formatNullableCurrency(financialComparison.costSnapshot.costsToDate.generalExpenses)}<br />
                  {t.harvestProjectionScreen?.feedTrend || 'Daily feed trend'}: {financialComparison.result.feedDailyIncreaseRatePercent.toFixed(2)}% · {t.harvestProjectionScreen?.mortalityTrend || 'Daily mortality benchmark'}: {financialComparison.result.dailyMortalityRatePercent.toFixed(4)}%
                  {financialComparison.costSnapshot.excludedInventoryPurchaseIds.length > 0 && <div style={{ color: '#92400E' }}>• {t.harvestProjectionScreen?.inventorySafeguard || 'Unused inventory is excluded; only consumed feed and additives are counted.'}</div>}
                  {(financialComparison.costSnapshot.warnings.length > 0 || financialComparison.result.warnings.length > 0 || financialComparison.mortality.recordedDays === 0) && <div style={{ color: '#92400E' }}>• {t.harvestProjectionScreen?.dataQualityWarning || 'Some projection inputs are incomplete. Review the recorded data before deciding.'}</div>}
                  {financeDataWarning && <div style={{ color: '#92400E' }}>• {t.harvestProjectionScreen?.financeLoadWarning || 'General expenses could not be loaded. Review the result before using it.'}</div>}
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>{t.harvestProjectionScreen?.dataQualityWarning || 'Projection data is still loading or incomplete.'}</div>
            )}
          </div>

          {/* Orson AI Card */}
          {canUseOrson && <div className="glass-card" style={{ background: '#FFF', padding: '32px', border: '2px solid #BAE6FD' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Sparkles size={24} color="#0EA5E9" />
                <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#0369A1' }}>{t.sidebar.aiAssistant} {copy('Risk Analysis')}</h3>
              </div>
              {insight && <button onClick={() => setInsight(null)} style={{ fontSize: '12px', fontWeight: 600, color: 'var(--primary)', background: 'none', border: 'none', cursor: 'pointer' }} disabled={savePending}>{copy('Recalculate')}</button>}
            </div>

            {insight ? (
              <div style={{ fontSize: '15px', lineHeight: 1.6, color: 'var(--text-primary)', background: '#F8FAFC', padding: '20px', borderRadius: '16px' }}>
                {insight}
              </div>
            ) : (
              <button 
                onClick={handleAskOrson}
                disabled={savePending || (aiLoading || !projection)}
                style={{
                  width: '100%',
                  padding: '16px',
                  borderRadius: '16px',
                  background: '#0F4C75',
                  color: '#FFF',
                  border: 'none',
                  fontWeight: 600,
                  fontSize: '15px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                  cursor: 'pointer',
                  opacity: (aiLoading || !projection) ? 0.7 : 1
                }}
              >
                {aiLoading ? <Loader2 className="animate-spin" size={20} /> : <Sparkles size={20} />}
                {copy(aiLoading ? 'Analyzing Trends...' : 'Analyze Financial Risk')}
              </button>
            )}
            {!insight && !aiLoading && (
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', marginTop: '16px' }}>
                {copy('Orson will evaluate your growth rates, market pricing, and biological risks.')}
              </p>
            )}
          </div>}

        </div>

      </div>

    </div>
  );
}
