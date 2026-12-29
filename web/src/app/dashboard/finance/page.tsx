"use client";
import { getUserErrorMessage } from '@/lib/userError';

import { showAppAlert, confirmAppAction } from '@/lib/appDialogs';


import { isSourceLinkedFinance, isSupplierReturn, appendSettlement, outstandingPayment } from '../../../../../shared/financeIntegrity';
import { useSaveOperation } from '../../../../../shared/useSaveOperation';
import { createRecordOnce } from '@/lib/saveData';
import { prepareSaveData as removeUndefinedFields } from '@/lib/saveData';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { 
  Search, 
  Calendar, 
  Trash2, 
  Loader2,
  AlertCircle,
  X,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  Plus,
  FileText,
} from 'lucide-react';
import { 
  doc, 
  runTransaction,
  deleteDoc, 
  serverTimestamp 
} from 'firebase/firestore';
import { app, db } from '@/lib/firebase';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { getFinanceBalanceMessage, useDashboardCopy } from '@/hooks/useDashboardCopy';
import { useAuth } from '@/contexts/AuthContext';
import {
  useCompanyCycles,
  useDebouncedValue,
} from '@/hooks/useDashboardData';
import { useWebFinanceView } from '@/hooks/useWebFinanceView';
import { useFarmDateKey } from '@/hooks/useFarmDateKey';
import {
  allocateExpenseAcrossCyclePonds,
  getOpenFinanceCycles,
  isCompanyWideExpenseCategory,
} from '../../../../../shared/financeCycleAllocation';
import { useFarmPermissions } from '@/hooks/useFarmPermissions';
import { getOperatingMarginDisplay } from '../../../../../shared/financeMetrics';
import styles from './finance.module.css';
import FinanceAllocationPanel, { FinanceAllocationBreakdown } from '@/components/FinanceAllocationPanel';
import { buildProductionAllocation, getActiveExpensePonds, getPlExpensePonds, productionAllocationMethod, productionExpenseFields, normalizeProductionExpenseCategory, savedAllocationPonds, scopeExpenseRecords, type ExpensePond, type ExpenseAllocationFields } from '../../../../../shared/financeExpenseAllocation';
import { getFinanceAllocationCopy, productionExpenseLabel } from '../../../../../shared/financeAllocationCopy';

/* --- Types --------------------------------------------------- */
interface Transaction extends ExpenseAllocationFields {
  id: string;
  date: string;
  category: string;
  item: string;
  amount: number;
  settlements?: { id: string; date: string; amount: number }[];
  supplierReturnApplied?: number;
  supplierRefundAmount?: number;
  paymentType: string;
  reference: string;
  notes: string;
  addedByName: string;
  timestamp: number;
  type: 'expense' | 'income';
  cycleId?: string;
  cycleName?: string;
}

interface FinanceCycle { id: string; cycleName: string; status?: string; blockName?: string; blockNames?: string[] }
type FinancePond = ExpensePond;

const conciseFinanceDescription = (value: string) => value
  .replace(/\s*\(Batch:[^)]+\)/gi, '')
  .replace(/\s+/g, ' ')
  .trim();

const canRecordPayment = (record: Transaction) =>
  !isSupplierReturn(record) && (!record.supplierReturnApplied || outstandingPayment(record) > 0);

export default function FinancePage() {
  const copy = useDashboardCopy();
  const { t, currentLanguage } = useLanguage();
  const allocationCopy = getFinanceAllocationCopy(currentLanguage);
  const categoryLabel = (category: string) => normalizeProductionExpenseCategory(category) === 'Utilities' ? t.finance.utilities : copy(productionExpenseLabel(category, allocationCopy));
  const generalCategoryLabel = t.financeCycle.general;
  const { formatCurrency: displayCurrency, currencyConfig } = useCurrency();
  const formatCurrency = (value: number) => Number.isFinite(value) ? displayCurrency(value) : 'N/A';
  const { user, company } = useAuth();
  const hasPermission = useFarmPermissions();
  const canViewFinance = hasPermission('viewFinance');
  const canManageFinance = hasPermission('manageFinance');
  const today = useFarmDateKey(company?.timeZone);

  const EXPENSE_CATEGORIES = [t.financeCycle.general, 'Salary', 'Consumption', 'Diesel', 'Petrol', 'Seed / PL', t.finance.repairs, t.finance.utilities, t.finance.miscellaneous, t.financeCycle.feed, t.financeCycle.chemicals, t.financeCycle.probiotics, 'Equipment', 'Property', 'Infrastructure', 'Interest', 'Taxes', 'Loan Payment', 'Owner Withdrawal', 'Dividend'];
  const INCOME_CATEGORIES = [t.finance.shrimpSales, t.finance.consultation, t.finance.equipmentRental, t.finance.otherIncome, 'Loan Received', 'Capital Contribution', 'Asset Sale'];
  const PAYMENT_TYPES = [t.finance.cash, t.finance.bankTransfer, t.finance.mobilePayment];

  const [activeTab, setActiveTab] = useState<'overview' | 'expenses' | 'income'>('overview');
  const { save, busy: savePending } = useSaveOperation();
  const { data: cycles, loading: cyclesLoading, error: cyclesError } = useCompanyCycles<FinanceCycle>();
  const activeCycles = useMemo(() => getOpenFinanceCycles(cycles), [cycles]);
  const [cycleScope, setCycleScope] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebouncedValue(searchQuery);
  const financeView = useWebFinanceView<Transaction, FinancePond>(cycleScope, activeTab, debouncedSearchQuery, canViewFinance);
  const { ponds, loading, error: pondsError } = financeView;
  const pondsLoading = loading;
  const expenses = useMemo(() => financeView.records.filter(record => record.type === 'expense'), [financeView.records]);
  const income = useMemo(() => financeView.records.filter(record => record.type === 'income'), [financeView.records]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isInputMenuOpen, setInputMenuOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputMenuRef = useRef<HTMLDivElement>(null);
  
  // Form State
  const [formType, setFormType] = useState<'expense' | 'income'>('expense');
  const [formData, setFormData] = useState({
    date: today,
    category: EXPENSE_CATEGORIES[0],
    item: '',
    amount: '',
    paymentType: PAYMENT_TYPES[0],
    reference: '',
    notes: '',
    cycleId: activeCycles[0]?.id || '',
  });
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [selectedPlIds, setSelectedPlIds] = useState<string[]>([]);
  const [selectedAreaIds, setSelectedAreaIds] = useState<string[] | null>(null);
  const [plQuantities, setPlQuantities] = useState<Record<string, string | number>>({});
  const [fixedAllocationPonds, setFixedAllocationPonds] = useState<ExpensePond[] | null>(null);
  const allocationMethod = formType === 'expense' ? productionAllocationMethod(formData.category) : null;
  const needsAreaAllocation = isModalOpen && allocationMethod === 'active_pond_area';
  const needsPlAllocation = isModalOpen && allocationMethod === 'pl_quantity';
  const financePonds = useMemo(() => {
    if (!isModalOpen || !allocationMethod) return [] as ExpensePond[];
    const cycleNames = new Map<string, string>();
    for (const cycle of cycles) {
      if (!cycleNames.has(cycle.id)) cycleNames.set(cycle.id, cycle.cycleName);
    }
    return ponds.map(pond => ({ ...pond, cycleName: pond.cycleName || (pond.cycleId != null ? cycleNames.get(pond.cycleId) : undefined) }));
  }, [isModalOpen, allocationMethod, ponds, cycles]);
  const activeAreaPonds = useMemo(() => {
    if (!needsAreaAllocation) return [] as ExpensePond[];
    return fixedAllocationPonds || getActiveExpensePonds(financePonds, cycles, formData.date, company?.timeZone);
  }, [needsAreaAllocation, fixedAllocationPonds, financePonds, cycles, formData.date, company?.timeZone]);
  const selectableAreaPonds = useMemo(() => {
    if (!needsAreaAllocation) return [] as ExpensePond[];
    const rows = getActiveExpensePonds(financePonds, cycles, '9999-12-31', company?.timeZone);
    if (!fixedAllocationPonds?.length) return rows;
    const merged = [...rows];
    const indexById = new Map<string, number>();
    merged.forEach((row, index) => { if (!indexById.has(row.id)) indexById.set(row.id, index); });
    fixedAllocationPonds.forEach(pond => {
      const index = indexById.get(pond.id);
      if (index === undefined) {
        indexById.set(pond.id, merged.length);
        merged.push(pond);
      } else {
        merged[index] = pond;
      }
    });
    return merged;
  }, [needsAreaAllocation, financePonds, cycles, company?.timeZone, fixedAllocationPonds]);
  const areaIds = useMemo(() => (
    !needsAreaAllocation ? [] : (selectedAreaIds ?? activeAreaPonds.map(pond => pond.id))
  ), [needsAreaAllocation, selectedAreaIds, activeAreaPonds]);
  const areaTargets = useMemo(() => {
    if (!needsAreaAllocation) return [] as ExpensePond[];
    if (selectedAreaIds === null) return activeAreaPonds;
    const pondById = new Map<string, ExpensePond>();
    for (const pond of selectableAreaPonds) {
      if (!pondById.has(pond.id)) pondById.set(pond.id, pond);
    }
    return areaIds.map(id => pondById.get(id)).filter((pond): pond is ExpensePond => Boolean(pond));
  }, [needsAreaAllocation, selectedAreaIds, activeAreaPonds, selectableAreaPonds, areaIds]);
  const selectablePlPonds = useMemo(() => {
    if (!needsPlAllocation) return [] as ExpensePond[];
    const merged = [...getPlExpensePonds(financePonds, cycles, formData.date, company?.timeZone)];
    if (!fixedAllocationPonds?.length) return merged;
    const indexById = new Map<string, number>();
    merged.forEach((row, index) => { if (!indexById.has(row.id)) indexById.set(row.id, index); });
    fixedAllocationPonds.forEach(pond => {
      const index = indexById.get(pond.id);
      if (index === undefined) {
        indexById.set(pond.id, merged.length);
        merged.push(pond);
      } else {
        merged[index] = pond;
      }
    });
    return merged;
  }, [needsPlAllocation, financePonds, cycles, formData.date, company?.timeZone, fixedAllocationPonds]);
  const plTargets = useMemo(() => {
    if (!needsPlAllocation) return [] as ExpensePond[];
    const pondById = new Map<string, ExpensePond>();
    for (const pond of selectablePlPonds) {
      if (!pondById.has(pond.id)) pondById.set(pond.id, pond);
    }
    return selectedPlIds.map(id => pondById.get(id)).filter((pond): pond is ExpensePond => Boolean(pond));
  }, [needsPlAllocation, selectablePlPonds, selectedPlIds]);
  const allocationDecimals = editingTransaction?.allocationDecimalPlaces ?? currencyConfig.decimalPlaces;
  const allocationPreview = useMemo(() => {
    if (!isModalOpen || !allocationMethod) {
      return { allocations: [], totalBasis: 0, rate: 0, blockCount: 0, error: null };
    }
    const preview = buildProductionAllocation(
      Number(formData.amount),
      allocationMethod,
      allocationMethod === 'pl_quantity' ? plTargets : areaTargets,
      plQuantities,
      allocationDecimals,
    );
    if (allocationMethod === 'pl_quantity' && plTargets.length !== selectedPlIds.length) preview.error = 'noPonds';
    if (allocationMethod === 'active_pond_area' && areaTargets.length !== areaIds.length) preview.error = 'noPonds';
    return preview;
  }, [isModalOpen, allocationMethod, formData.amount, plTargets, areaTargets, plQuantities, allocationDecimals, selectedPlIds.length, areaIds.length]);
  const editedCycle = useMemo(() => cycles.find(cycle => cycle.id === editingTransaction?.cycleId), [cycles, editingTransaction?.cycleId]);
  const formCycles = useMemo(() => editedCycle && !activeCycles.some(cycle => cycle.id === editedCycle.id) ? [...activeCycles, editedCycle] : activeCycles, [editedCycle, activeCycles]);
  const isCompanyWideExpense = formType === 'expense' && isCompanyWideExpenseCategory(formData.category);

  useEffect(() => {
    if (!isInputMenuOpen) return;

    const closeInputMenu = (event: PointerEvent) => {
      if (!inputMenuRef.current?.contains(event.target as Node)) setInputMenuOpen(false);
    };
    const closeInputMenuOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setInputMenuOpen(false);
    };

    document.addEventListener('pointerdown', closeInputMenu);
    document.addEventListener('keydown', closeInputMenuOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeInputMenu);
      document.removeEventListener('keydown', closeInputMenuOnEscape);
    };
  }, [isInputMenuOpen]);

  const openTransactionForm = (type: 'expense' | 'income') => {
    if (!save.reset()) return;
    setInputMenuOpen(false);
    setEditingTransaction(null); setSelectedPlIds([]); setSelectedAreaIds(null); setPlQuantities({}); setFixedAllocationPonds(null);
    setFormType(type);
    setFormData((previous) => ({
      ...previous,
      date: today,
      category: type === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0],
      cycleId: cycleScope === 'all' ? (activeCycles[0]?.id || '') : cycleScope,
    }));
    setIsModalOpen(true);
  };

  const summary = financeView.summary;
  const stats = { totalExpense: summary?.totalExpense ?? Number.NaN, totalIncome: summary?.totalIncome ?? Number.NaN,
    profit: summary?.profit ?? Number.NaN, count: summary?.count ?? 0 };
  const balanceAvailable = Number.isFinite(stats.profit);
  const balanceNeutral = !balanceAvailable || stats.profit === 0;
  const balancePositive = balanceAvailable && stats.profit > 0;
  const balanceColor = balanceNeutral ? 'var(--text-muted)' : balancePositive ? '#27AE60' : '#ef4444';
  const operatingMarginDisplay = getOperatingMarginDisplay(stats.totalIncome, stats.profit);
  const monthlyPerformance = useMemo(() => (summary?.months || []).map(month => ({ ...month,
    label: new Date(`${month.key}-01T00:00:00`).toLocaleDateString(undefined, { month: 'short' }),
  })), [summary?.months]);
  const monthlyScale = useMemo(() => Math.max(1, ...monthlyPerformance.flatMap(month => [month.income, month.expenses])), [monthlyPerformance]);
  const scopeRows = useCallback((rows: Transaction[]): (Transaction & { billAmount?: number })[] => {
    if (cycleScope === 'all' || !rows.length) return rows;
    const expenseRecords: Transaction[] = [];
    let hasNonExpense = false;
    for (let i = 0; i < rows.length; i++) {
      const record = rows[i];
      if (record.type === 'expense') expenseRecords.push(record);
      else hasNonExpense = true;
    }
    if (!expenseRecords.length) return rows;
    if (!hasNonExpense) return scopeExpenseRecords(expenseRecords, cycleScope, ponds);
    const taggedExpenses = expenseRecords.map((record, index) => ({ ...record, __scopeIdx: index }));
    const scopedExpenses = scopeExpenseRecords(taggedExpenses, cycleScope, ponds);
    const scopedByIndex = new Map<number, Transaction & { billAmount?: number }>();
    for (let i = 0; i < scopedExpenses.length; i++) {
      const { __scopeIdx, ...clean } = scopedExpenses[i];
      scopedByIndex.set(__scopeIdx, clean as Transaction & { billAmount?: number });
    }
    const result: (Transaction & { billAmount?: number })[] = [];
    let expenseIndex = 0;
    for (let i = 0; i < rows.length; i++) {
      const record = rows[i];
      if (record.type === 'expense') {
        const scoped = scopedByIndex.get(expenseIndex++);
        if (scoped) result.push(scoped);
      } else {
        result.push(record);
      }
    }
    return result;
  }, [cycleScope, ponds]);
  const recentTransactions = useMemo(() => scopeRows(financeView.recent), [scopeRows, financeView.recent]);
  const filteredTransactions = useMemo(() => scopeRows(financeView.page), [scopeRows, financeView.page]);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (save.busy) return;
    if (!user || !company || !canManageFinance) return;
    const amountInput = Number(formData.amount);
    if (!Number.isFinite(amountInput) || amountInput <= 0) { showAppAlert(copy('Enter an amount greater than 0.')); return; }
    setIsSubmitting(true);

    const collectionName = formType === 'expense' ? 'expenses' : 'revenues';
    if (allocationMethod && (cyclesLoading || pondsLoading || cyclesError || pondsError)) { showAppAlert(copy('Pond data could not be loaded. Try again before saving.')); setIsSubmitting(false); return; }
    if (allocationMethod && allocationPreview.error) { showAppAlert(allocationCopy[allocationPreview.error]); setIsSubmitting(false); return; }
    const selectedCycle = isCompanyWideExpense || allocationMethod ? undefined : formCycles.find((cycle) => cycle.id === formData.cycleId);
    const amount = Math.round(Number(formData.amount) * 10 ** allocationDecimals) / 10 ** allocationDecimals;
    if (!isCompanyWideExpense && !allocationMethod && !selectedCycle) {
      showAppAlert(t.financeCycle.selectCycleMessage);
      setIsSubmitting(false);
      return;
    }

    if (!save.acquire()) { setIsSubmitting(false); return; }
    try {
      const payload = {
        ...formData,
        amount,
        category: allocationMethod ? normalizeProductionExpenseCategory(formData.category) : formData.category,
        cycleId: isCompanyWideExpense ? '' : selectedCycle?.id || '',
        cycleName: isCompanyWideExpense ? '' : selectedCycle?.cycleName || '',
        ...(formType === 'expense' ? {
          allocationMethod: isCompanyWideExpense ? null : 'equal_per_pond',
          pondAllocations: isCompanyWideExpense ? [] : allocateExpenseAcrossCyclePonds(amount, selectedCycle?.id, ponds),
          allocationBasisTotal: null, allocationRate: null, allocationCurrencyCode: null, allocationDecimalPlaces: null,
          ...(allocationMethod ? productionExpenseFields(allocationPreview, allocationMethod, editingTransaction?.allocationCurrencyCode || currencyConfig.code, allocationDecimals) : {}),
        } : {}),
        addedBy: user.uid,
        addedByName: user.name || 'Unknown',
        timestamp: new Date(formData.date).getTime(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      const savedId = editingTransaction?.id || save.id(`finance:${company.id}:${collectionName}`);
      if (editingTransaction) {
        const ref = doc(db, 'companies', company.id, collectionName, editingTransaction.id);
        await runTransaction(db, async tx => {
          const snapshot = await tx.get(ref);
          if (!snapshot.exists() || isSourceLinkedFinance(snapshot.data() as Transaction)) throw new Error('Correct linked entries from their source record.');
          const paid = (snapshot.data().settlements || []).reduce((sum: number, payment: { amount: number }) => sum + payment.amount, 0);
          if (amount < paid) throw new Error('The invoice amount cannot be lower than confirmed payments.');
          const { addedBy, addedByName, timestamp, createdAt, ...updated } = payload;
          void addedBy; void addedByName; void timestamp; void createdAt;
          tx.update(ref, removeUndefinedFields(updated));
        });
      } else {
        await createRecordOnce(db, doc(db, 'companies', company.id, collectionName, savedId), removeUndefinedFields(payload));
      }
      await financeView.refresh({ id: savedId, type: formType });
      setIsModalOpen(false);
      save.complete();
      resetForm();
    } catch (err) {
      console.error(err);
      showAppAlert(getUserErrorMessage(err, t.financeCycle.saveFailed));
    } finally {
      save.release();
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setEditingTransaction(null); setSelectedPlIds([]); setSelectedAreaIds(null); setPlQuantities({}); setFixedAllocationPonds(null);
    setFormData({
      date: today,
      category: formType === 'expense' ? EXPENSE_CATEGORIES[0] : INCOME_CATEGORIES[0],
      item: '', amount: '', paymentType: PAYMENT_TYPES[0], reference: '', notes: '',
      cycleId: cycleScope === 'all' ? (activeCycles[0]?.id || '') : cycleScope,
    });
  };

  const openEditTransaction = (record: Transaction) => {
    if (!canManageFinance || isSourceLinkedFinance(record) || !save.reset()) return;
    const type = record.type === 'income' ? 'income' : 'expense';
    const original = (type === 'expense' ? expenses : income).find(row => row.id === record.id) || record;
    setEditingTransaction(original); setFormType(type);
    const category = normalizeProductionExpenseCategory(original.category);
    setFormData({ date: original.date, category: category === 'Utilities' ? t.finance.utilities : ['Labor', 'Tenaga Kerja', '人工', 'แรงงาน', 'Lao động'].includes(category) ? 'Salary' : category, item: original.item, amount: String(original.amount), paymentType: original.paymentType, reference: original.reference || '', notes: original.notes || '', cycleId: original.cycleId || '' });
    setFixedAllocationPonds(savedAllocationPonds(original));
    setSelectedAreaIds(null);
    setSelectedPlIds(original.allocationMethod === 'pl_quantity' ? original.pondAllocations?.map(row => row.pondId) || [] : []);
    setPlQuantities(Object.fromEntries((original.pondAllocations || []).filter(row => row.plQuantity !== undefined).map(row => [row.pondId, row.plQuantity!])));
    setIsModalOpen(true);
  };

  const recordPayment = async (record: Transaction, type: 'expense' | 'income') => {
    if (save.busy) return;
    if (!company?.id || !canManageFinance) return;
    record = (type === 'expense' ? expenses : income).find(row => row.id === record.id) || record;
    if (!canRecordPayment(record)) return;
    const outstanding = outstandingPayment(record);
    const raw = window.prompt(`Amount ${type === 'income' ? 'received' : 'paid'} (${currencyConfig.symbol}), outstanding ${outstanding}`, String(outstanding));
    if (raw === null) return;
    const date = window.prompt('Payment date (YYYY-MM-DD)', today);
    if (!date) return;
    const payment = { id: save.id(`payment:${record.id}`), date, amount: Number(raw) };
    if (!save.acquire()) return;
    try {
      const ref = doc(db, 'companies', company.id, type === 'expense' ? 'expenses' : 'revenues', record.id);
      const credited = await runTransaction(db, async tx => {
        const snapshot = await tx.get(ref);
        if (!snapshot.exists()) throw new Error('Finance entry not found');
        if (type === 'expense' && snapshot.data().supplierReturnApplied > 0) return true;
        tx.update(ref, removeUndefinedFields({ settlements: appendSettlement(snapshot.data(), payment), updatedAt: serverTimestamp() }));
        return false;
      });
      if (credited) await httpsCallable(getFunctions(app), 'recordCreditedPurchasePayment')({
        companyId: company.id, expenseId: record.id, payment,
      });
      await financeView.refresh({ id: record.id, type });
      save.complete();
    } catch (error) { showAppAlert(getUserErrorMessage(error, 'Payment could not be recorded')); } finally {
      save.release();
    }
  };

  const handleDelete = async (id: string, type: 'expense' | 'income') => {
    if (!company?.id || !canManageFinance) return;
    const record = (type === 'expense' ? expenses : income).find(record => record.id === id);
    if (!record || isSourceLinkedFinance(record)) { showAppAlert('Correct or void linked entries from their source record.'); return; }
    if (!(await confirmAppAction(t.messages.deleteConfirm))) return;
    const collectionName = type === 'expense' ? 'expenses' : 'revenues';
    try {
      await deleteDoc(doc(db, 'companies', company.id, collectionName, id));
      await financeView.refresh({ id, type });
    } catch (err) {
      console.error(err);
    }
  };


  if (!canViewFinance) {
    return (
      <div style={{ textAlign: 'center', padding: '100px' }}>
        <AlertCircle size={48} color="#ef4444" style={{ marginBottom: '16px' }} />
        <h2 style={{ fontSize: '24px', fontWeight: 600 }}>{t.finance.accessDenied}</h2>
        <p style={{ color: 'var(--text-muted)' }}>{t.finance.noPermission}</p>
      </div>
    );
  }

  if (financeView.error) return <div role="alert" style={{ padding: 40 }}><p>{getUserErrorMessage(financeView.error, 'Finance could not be loaded.')}</p><button type="button" onClick={() => void financeView.refresh()}>{copy('Try again')}</button></div>;
  // The finance hook only exposes a summary for the current identity and query.
  // The all-history overview needs no cycle metadata. Keep every control gated.
  const cyclesReady = !cyclesLoading && !cyclesError;
  const canShowOverview = activeTab === 'overview' && cycleScope === 'all'
    && !isModalOpen && !isInputMenuOpen && !searchQuery && !debouncedSearchQuery
    && !financeView.saved && Number.isFinite(stats.totalIncome) && Number.isFinite(stats.totalExpense) && balanceAvailable
    && typeof window !== 'undefined' && !window.location.search && !window.location.hash;
  const cycleError = cyclesError && <p role="alert">{getUserErrorMessage(cyclesError, 'Cycles could not be loaded.')}</p>;
  if (cyclesError && !canShowOverview) return cycleError;
  if (loading || !summary || (!cyclesReady && !canShowOverview)) return <div style={{ display: 'flex', justifyContent: 'center', padding: '100px' }}><Loader2 className="animate-spin" size={40} color="var(--primary)" /></div>;

  return (
    <div className={`dashboard-page authenticated-compact-page business-dashboard-page ${styles.financePage}`}>
      {cyclesReady ? <>
      <div className={styles.workspaceNav} role="navigation" aria-label={t.finance.title}>
        {([
          { id: 'overview', label: t.finance.overview, icon: BarChart3 },
          { id: 'income', label: t.finance.revenues, icon: ArrowUpRight },
          { id: 'expenses', label: t.finance.expenses, icon: ArrowDownRight },
        ] as const).map((item) => (
          <button
            key={item.id}
            type="button"
            className={activeTab === item.id ? styles.workspaceNavActive : undefined}
            aria-pressed={activeTab === item.id}
            onClick={() => setActiveTab(item.id)} disabled={savePending}
          >
            <item.icon size={18} aria-hidden="true" />
            <span>{item.label}</span>
          </button>
        ))}
        <Link href="/dashboard/reports/financial">
          <FileText size={18} aria-hidden="true" />
          <span>{t.nav.reports}</span>
        </Link>
      </div>
      <div className="finance-input-toolbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '8px 10px', background: 'var(--bg-mid)', border: '1px solid var(--border)', borderRadius: '14px' }}>
        <div className="finance-cycle-control" style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '0 1 440px', minWidth: 0 }}>
          <label htmlFor="finance-cycle-filter" style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600, whiteSpace: 'nowrap' }}>{t.financeCycle.cycle}</label>
          <select
            id="finance-cycle-filter"
            value={cycleScope}
            onChange={(event) => setCycleScope(event.target.value)}
            style={{ flex: 1, minWidth: 0, padding: '9px 12px', borderRadius: '10px', border: '1px solid var(--border)', background: '#fff', color: 'var(--text-primary)', fontWeight: 600, outline: 'none' }}
          >
            {activeCycles.map((cycle) => <option key={cycle.id} value={cycle.id}>{cycle.cycleName}{cycle.blockNames?.length ? ` · ${cycle.blockNames.join(', ')}` : cycle.blockName ? ` · ${cycle.blockName}` : ''}</option>)}
            <option value="all">{t.financeCycle.allHistory}</option>
          </select>
        </div>

        {canManageFinance && <div className="pond-detail-record-menu finance-input-menu" ref={inputMenuRef} style={{ position: 'relative', flex: '0 0 auto', zIndex: 30 }}>
          <button
            type="button"
            className="pond-detail-record-trigger finance-input-trigger"
            aria-label={copy('Add finance input')}
            aria-expanded={isInputMenuOpen}
            aria-haspopup="menu"
            onClick={() => setInputMenuOpen((open) => !open)} disabled={savePending}
          >
            <Plus size={15} />
            <span>{copy('Input')}</span>
          </button>
          {isInputMenuOpen && (
            <div
              className="pond-detail-record-popover finance-input-popover"
              role="menu"
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                right: 0,
                bottom: 'auto',
                left: 'auto',
                width: 'min(238px, calc(100vw - 24px))',
                zIndex: 80,
              }}
            >
              <button type="button" role="menuitem" onClick={() => openTransactionForm('income')} disabled={savePending}>
                <ArrowUpRight size={16} />
                <span><strong>{t.finance.addRevenue}</strong><small>{copy('Record incoming funds')}</small></span>
              </button>
              <button type="button" role="menuitem" onClick={() => openTransactionForm('expense')} disabled={savePending}>
                <ArrowDownRight size={16} />
                <span><strong>{t.finance.addExpense}</strong><small>{copy('Record operating costs')}</small></span>
              </button>
            </div>
          )}
        </div>}
      </div>
      </> : cycleError || <div role="status"><Loader2 className="animate-spin" size={18} /> {t.financeCycle.allHistory}</div>}
      {financeView.saved && <p role="status">Unable to refresh. Showing saved finance data. Connect to refresh.</p>}
      <p className={styles.balanceNote}>{copy('Recorded balance compares income with purchases and expenses. Use the P&L report for profit and Cash Flow for confirmed payments. New entries require a separate payment confirmation.')}</p>
      {(summary?.totalExpense === null || summary?.totalIncome === null) && <p className={styles.dataWarning} role="alert">Some finance amounts are missing or invalid. Totals are unavailable until these entries are corrected.</p>}
      {/* Summary Cards */}
      <div className={`responsive-card-grid ${styles.summaryGrid}`} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
        <div className={`glass-card animate-fade-up ${styles.summaryCard} ${styles.incomeCard}`} style={{ padding: '20px', minHeight: '144px', background: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)', color: '#065F46', border: '1px solid #A7F3D0' }}>
          <div className={styles.summaryLabel}>{t.finance.revenues}</div>
          <div className={styles.summaryValue}>{formatCurrency(stats.totalIncome)}</div>
        </div>

        <div className={`glass-card animate-fade-up ${styles.summaryCard} ${styles.expenseCard}`} style={{ padding: '20px', minHeight: '144px', background: 'linear-gradient(135deg, #FEF2F2 0%, #FEE2E2 100%)', color: '#991B1B', border: '1px solid #FECACA', animationDelay: '0.1s' }}>
          <div className={styles.summaryLabel}>{t.finance.expenses}</div>
          <div className={styles.summaryValue}>{formatCurrency(stats.totalExpense)}</div>
        </div>

        <div className={`glass-card animate-fade-up ${styles.summaryCard} ${balanceNeutral ? '' : (balancePositive ? styles.incomeCard : styles.expenseCard)}`} style={{
          padding: '20px',
          minHeight: '144px',
          background: balanceNeutral ? 'var(--bg-mid)' : balancePositive ? 'linear-gradient(135deg, #F0FDF4 0%, #DCFCE7 100%)' : 'linear-gradient(135deg, #FFF1F2 0%, #FFE4E6 100%)',
          color: balanceNeutral ? 'var(--text-muted)' : balancePositive ? '#166534' : '#9F1239',
          border: balanceNeutral ? '1px solid var(--border)' : balancePositive ? '1px solid #BBF7D0' : '1px solid #FECDD3',
          animationDelay: '0.2s'
        }}>
          <div className={styles.summaryLabel}>{copy('Recorded balance')}</div>
          <div className={styles.summaryValue}>{formatCurrency(stats.profit)}</div>
        </div>
      </div>

      {activeTab === 'overview' ? (
        <>
        <div className={`responsive-two-column ${styles.overviewGrid}`} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px' }}>
          
          {/* Monthly P&L Table */}
          <div className={`glass-card ${styles.monthlyPanel}`} style={{ padding: '32px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Calendar size={20} color="var(--primary)" /> {t.finance.monthlyPerformance}
            </h3>
            {monthlyPerformance.length ? (
              <div className={styles.monthlyChart} role="img" aria-label={t.finance.monthlyPerformance}>
                {monthlyPerformance.map((month) => (
                  <div className={styles.monthGroup} key={month.key}>
                    <div className={styles.barArea}>
                      <span className={styles.incomeBar} style={{ height: `${Math.max(3, month.income / monthlyScale * 100)}%` }} title={`${t.finance.revenues}: ${formatCurrency(month.income)}`} />
                      <span className={styles.expenseBar} style={{ height: `${Math.max(3, month.expenses / monthlyScale * 100)}%` }} title={`${t.finance.expenses}: ${formatCurrency(month.expenses)}`} />
                    </div>
                    <small>{month.label}</small>
                  </div>
                ))}
              </div>
            ) : null}
            <div className={styles.monthlyDetails} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ padding: '16px 20px', borderRadius: '16px', background: 'var(--bg-mid)', display: 'flex', justifyContent: 'space-between', border: '1px solid var(--border)' }}>
                <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>{t.finance.revenues}</span>
                <span style={{ fontWeight: 600, color: '#27AE60' }}>{formatCurrency(stats.totalIncome)}</span>
              </div>
              <div style={{ padding: '16px 20px', borderRadius: '16px', background: 'var(--bg-mid)', display: 'flex', justifyContent: 'space-between', border: '1px solid var(--border)' }}>
                <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>{t.finance.expenses}</span>
                <span style={{ fontWeight: 600, color: '#ef4444' }}>{formatCurrency(stats.totalExpense)}</span>
              </div>
              <div style={{ marginTop: '12px', padding: '24px', borderRadius: '20px', background: 'var(--primary-dim)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid var(--border)' }}>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>{copy('Operating Margin')}</div>
                  <div style={{ fontSize: '28px', fontWeight: 600, color: 'var(--primary)' }}>
                    {operatingMarginDisplay}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>{copy('Recorded balance')}</div>
                  <div style={{ fontSize: '28px', fontWeight: 600, color: balanceColor }}>{formatCurrency(stats.profit)}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions / Tips */}
          <div className={styles.sideStack} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div className={`glass-card ${styles.healthPanel}`} style={{ padding: '32px' }}>
              <h4 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '20px', color: 'var(--text-primary)' }}>{copy('Financial Health')}</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ fontSize: '14px', display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                  <span style={{ color: 'var(--text-muted)' }}>{copy('Income Records')}</span>
                  <span style={{ fontWeight: 600, color: 'var(--primary)' }}>{summary?.incomeCount ?? 0}</span>
                </div>
                <div style={{ fontSize: '14px', display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                  <span style={{ color: 'var(--text-muted)' }}>{copy('Expense Records')}</span>
                  <span style={{ fontWeight: 600, color: '#ef4444' }}>{summary?.expenseCount ?? 0}</span>
                </div>
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: '20px', fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.6, fontWeight: 600 }}>
                  {getFinanceBalanceMessage(copy, stats.profit, stats.count)}
                </div>
              </div>
            </div>
          </div>

        </div>
        <section className={`glass-card ${styles.recentPanel}`}>
          <h3>{copy('Recent Transactions')}</h3>
          {recentTransactions.length ? (
            <div className={styles.recentList}>
              {recentTransactions.map((transaction) => (
                <div className={styles.recentRow} key={`${transaction.type}-${transaction.id}`}>
                  <time>{new Date(transaction.date).toLocaleDateString(currentLanguage === 'id' ? 'id-ID' : undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</time>
                  <span>{categoryLabel(transaction.category)}</span>
                  <strong title={transaction.item}>{conciseFinanceDescription(transaction.item)}</strong>
                  <em className={transaction.type === 'income' || isSupplierReturn(transaction) ? styles.incomeValue : styles.expenseValue}>{transaction.type === 'income' || isSupplierReturn(transaction) ? '+' : '-'}{formatCurrency(Math.abs(transaction.amount))}</em>
                </div>
              ))}
            </div>
          ) : <p className={styles.emptyState}>{t.finance.noDataMonthly}</p>}
        </section>
        </>
      ) : (
        <div className={`glass-card ${styles.ledgerPanel}`} style={{ padding: '0', overflow: 'hidden' }}>
          
          {/* Table Search */}
          <div className={styles.searchRow} style={{ padding: '24px 32px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-mid)' }}>
            <div style={{ position: 'relative', width: '100%', maxWidth: '400px' }}>
              <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
              <input 
                placeholder={`${t.actions.search} ${activeTab === 'expenses' ? t.finance.expenses : t.finance.revenues}...`}
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ padding: '12px 16px 12px 40px', borderRadius: '12px', border: '1px solid var(--border)', width: '100%', outline: 'none', fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}
              />
            </div>
          </div>

          {/* Table */}
          <div className={styles.tableScroll} style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
              <thead>
                <tr style={{ textAlign: 'left', background: 'var(--bg-mid)', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '16px 32px', fontSize: '11px', fontWeight: 600, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t.forms.date}</th>
                  <th style={{ padding: '16px 32px', fontSize: '11px', fontWeight: 600, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t.financeCycle.category}</th>
                  <th style={{ padding: '16px 32px', fontSize: '11px', fontWeight: 600, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t.finance.itemDescription}</th>
                  <th style={{ padding: '16px 32px', fontSize: '11px', fontWeight: 600, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t.financeCycle.amount.replace('{{currency}}', currencyConfig.symbol)}</th>
                  <th style={{ padding: '16px 32px', fontSize: '11px', fontWeight: 600, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t.finance.paymentType}</th>
                  <th style={{ padding: '16px 32px', fontSize: '11px', fontWeight: 600, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t.financeCycle.cycle}</th>
                  <th style={{ padding: '16px 32px', fontSize: '11px', fontWeight: 600, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: '0.05em' }}></th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((t) => (
                  <tr key={t.id} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.2s' }}>
                    <td style={{ padding: '20px 32px' }}>
                      <div style={{ fontSize: '14px', fontWeight: 600 }}>{new Date(t.date).toLocaleDateString(currentLanguage === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short' })}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-faint)', fontWeight: 600 }}>{new Date(t.date).getFullYear()}</div>
                    </td>
                    <td style={{ padding: '20px 32px' }}>
                      <span style={{ padding: '6px 12px', borderRadius: '8px', background: t.type === 'income' ? 'rgba(39, 174, 96, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: t.type === 'income' ? '#27AE60' : '#ef4444', fontSize: '12px', fontWeight: 600 }}>
                        {categoryLabel(t.category)}
                      </span>
                    </td>
                    <td style={{ padding: '20px 32px' }}>
                      <div title={t.item} style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{conciseFinanceDescription(t.item)}</div>
                      <FinanceAllocationBreakdown rows={t.pondAllocations || []} copy={allocationCopy} formatCurrency={formatCurrency} />
                    </td>
                    <td style={{ padding: '20px 32px' }}>
                      <div style={{ fontSize: '16px', fontWeight: 600, color: t.type === 'income' ? '#27AE60' : '#ef4444' }}>
                        {t.type === 'income' || isSupplierReturn(t) ? '+' : '-'}{formatCurrency(Math.abs(t.amount))}
                      </div>
                      {'billAmount' in t && <small>{allocationCopy.billTotal}: {formatCurrency(Number(t.billAmount))}</small>}
                    </td>
                    <td style={{ padding: '20px 32px' }}>
                      <div style={{ fontSize: '13px', fontWeight: 600 }}>{t.paymentType}</div>
                      {!isSupplierReturn(t) && <div style={{ fontSize: '11px', color: 'var(--text-faint)', fontWeight: 600 }}>Confirmed: {formatCurrency((t.settlements || []).reduce((sum, payment) => sum + payment.amount, 0))}</div>}
                      {!!t.supplierReturnApplied && <small>{currentLanguage === 'id' ? 'Sisa tagihan' : 'Balance due'} · {formatCurrency(outstandingPayment(t))}</small>}
                    </td>
                    <td style={{ padding: '20px 32px', fontSize: '13px', fontWeight: 600 }}>{t.cycleName || (t.pondAllocations?.length ? allocationCopy.production : generalCategoryLabel)}</td>
                    <td style={{ padding: '20px 32px', textAlign: 'right' }}>
                      {canManageFinance && canRecordPayment(t) && <button type="button" onClick={() => recordPayment(t, t.type)} style={{ color: '#0F4C75', padding: 8 }} disabled={savePending}>Record payment</button>}
                      {canManageFinance && !isSourceLinkedFinance(t) && <button type="button" onClick={() => openEditTransaction({ ...t, type: activeTab === 'income' ? 'income' : 'expense' })} disabled={savePending} style={{ color: '#0F4C75', padding: 8 }}>{copy('Edit')}</button>}
                      {canManageFinance && !isSourceLinkedFinance(t) && (
                      <button 
                        onClick={() => handleDelete(t.id, t.type)}
                        style={{ background: 'transparent', border: 'none', color: '#ef4444', opacity: 0.5, cursor: 'pointer', transition: 'opacity 0.2s' }}
                        onMouseOver={(e) => (e.currentTarget.style.opacity = '1')}
                        onMouseOut={(e) => (e.currentTarget.style.opacity = '0.5')} disabled={savePending}
                      >
                        <Trash2 size={18} />
                      </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className={styles.mobileLedgerList}>
            {filteredTransactions.map((transaction) => (
              <article className={styles.mobileLedgerRow} key={`mobile-${transaction.id}`}>
                <div className={styles.mobileLedgerMeta}>
                  <span>{transaction.category}</span>
                  <time>{new Date(transaction.date).toLocaleDateString()}</time>
                </div>
                <div className={styles.mobileLedgerMain}>
                  <div>
                    <h3 title={transaction.item}>{conciseFinanceDescription(transaction.item)}</h3>
                    <p>{transaction.paymentType} · {transaction.cycleName || (transaction.pondAllocations?.length ? allocationCopy.production : generalCategoryLabel)}</p>
                  </div>
                  <strong className={transaction.type === 'income' || isSupplierReturn(transaction) ? styles.incomeValue : styles.expenseValue}>{transaction.type === 'income' || isSupplierReturn(transaction) ? '+' : '-'}{formatCurrency(Math.abs(transaction.amount))}</strong>
                </div>
                <FinanceAllocationBreakdown rows={transaction.pondAllocations || []} copy={allocationCopy} formatCurrency={formatCurrency} />
                {'billAmount' in transaction && <small>{allocationCopy.billTotal}: {formatCurrency(Number(transaction.billAmount))}</small>}
                {!!transaction.supplierReturnApplied && <small>{currentLanguage === 'id' ? 'Sisa tagihan' : 'Balance due'} · {formatCurrency(outstandingPayment(transaction))}</small>}
                {canManageFinance ? <div className={styles.mobileLedgerActions}>{canRecordPayment(transaction) && <button type="button" onClick={() => recordPayment(transaction, transaction.type)} disabled={savePending}>Record payment</button>}{!isSourceLinkedFinance(transaction) && <button type="button" onClick={() => openEditTransaction({ ...transaction, type: activeTab === 'income' ? 'income' : 'expense' })} disabled={savePending}>{copy('Edit')}</button>}{!isSourceLinkedFinance(transaction) ? <button type="button" aria-label={t.actions.delete} onClick={() => handleDelete(transaction.id, transaction.type)} disabled={savePending}><Trash2 size={17} /></button> : null}</div> : null}
              </article>
            ))}
          </div>
        </div>
      )}

      {activeTab !== 'overview' && financeView.hasMore && <div style={{ textAlign: 'center', margin: '16px 0' }}>
        <button type="button" className="btn-secondary" disabled={financeView.loadingMore} onClick={() => void financeView.loadMore()}>
          {financeView.loadingMore ? copy('Loading...') : copy('Load more')}
        </button>
      </div>}

      {/* Log Modal */}
      {isModalOpen && (
        <div className="responsive-modal-overlay" style={{ position: 'fixed', inset: 0, zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(8px)', padding: '24px' }}>
          <div className="glass-card responsive-modal animate-fade-up" style={{ width: '100%', maxWidth: '600px', background: 'white', overflow: 'hidden', boxShadow: '0 20px 50px rgba(15, 76, 117, 0.2)' }}>
            <div className="responsive-modal-header" style={{ padding: '24px 32px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-mid)' }}>
              <div>
                <h2 style={{ fontSize: '20px', fontWeight: 600 }}>{t.financeCycle.logTransaction.replace('{{type}}', formType === 'income' ? t.finance.revenue : t.finance.expenses)}</h2>
              </div>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '10px', padding: '8px', cursor: 'pointer', color: 'var(--text-muted)' }} disabled={savePending}><X size={20} /></button>
            </div>

            <form className="responsive-modal-body" onSubmit={handlePost} style={{ padding: '24px 28px 28px', display: 'flex', flexDirection: 'column', gap: '18px' }}><fieldset disabled={savePending} style={{ display: 'contents' }}>
              <div className="responsive-form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: '16px', rowGap: '14px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 600 }}>{t.forms.date}</label>
                  <input type="date" required value={formData.date} onChange={e => { setFixedAllocationPonds(null); setSelectedAreaIds(null); setFormData({...formData, date: e.target.value}); }} onKeyDown={e => e.preventDefault()} onPaste={e => e.preventDefault()} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-mid)', outline: 'none', color: 'var(--text-primary)', fontWeight: 600 }} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 600 }}>{t.financeCycle.category}</label>
                  <select value={formData.category} onChange={e => { setFixedAllocationPonds(null); setSelectedAreaIds(null); setFormData({...formData, category: e.target.value}); }} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-mid)', outline: 'none', color: 'var(--text-primary)', fontWeight: 600 }}>
                    {(formType === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map(c => <option key={c} value={c}>{categoryLabel(c)}</option>)}
                  </select>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', gridColumn: 'span 2' }}>
                  <label style={{ fontSize: '13px', fontWeight: 600 }}>{t.finance.itemDescription}</label>
                  <input required value={formData.item} onChange={e => setFormData({...formData, item: e.target.value})} placeholder={t.finance.enterDescription} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-mid)', outline: 'none', color: 'var(--text-primary)', fontWeight: 600 }} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 600 }}>{t.financeCycle.amount.replace('{{currency}}', currencyConfig.symbol)}</label>
                  <input type="number" min="0" step={10 ** -allocationDecimals} required value={formData.amount} onChange={e => setFormData({...formData, amount: e.target.value})} placeholder="0.00" style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-mid)', outline: 'none', color: 'var(--text-primary)', fontWeight: 600 }} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 600 }}>{t.finance.paymentType}</label>
                  <select value={formData.paymentType} onChange={e => setFormData({...formData, paymentType: e.target.value})} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-mid)', outline: 'none', color: 'var(--text-primary)', fontWeight: 600 }}>
                    {PAYMENT_TYPES.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                {allocationMethod ? <div style={{ gridColumn: 'span 2' }}>
                  <FinanceAllocationPanel method={allocationMethod} ponds={allocationMethod === 'pl_quantity' ? selectablePlPonds : selectableAreaPonds}
                    preview={allocationPreview} selectedIds={allocationMethod === 'pl_quantity' ? selectedPlIds : areaIds} quantities={plQuantities} onSelection={allocationMethod === 'pl_quantity' ? setSelectedPlIds : setSelectedAreaIds}
                    onQuantity={(id, value) => setPlQuantities(current => ({ ...current, [id]: value }))}
                    copy={allocationCopy} formatCurrency={formatCurrency} currencySymbol={currencyConfig.symbol}
                    usingSaved={Boolean(fixedAllocationPonds) && selectedAreaIds === null} onRecalculate={allocationMethod === 'active_pond_area' ? () => { setFixedAllocationPonds(null); setSelectedAreaIds(null); } : undefined} />
                </div> : <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', gridColumn: 'span 2' }}>
                  <label style={{ fontSize: '13px', fontWeight: 600 }}>{isCompanyWideExpense ? generalCategoryLabel : t.financeCycle.allocateToCycle}</label>
                  <select required={!isCompanyWideExpense} disabled={isCompanyWideExpense} value={isCompanyWideExpense ? '' : formData.cycleId} onChange={e => setFormData({...formData, cycleId: e.target.value})} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: isCompanyWideExpense ? '#edf3f8' : 'var(--bg-mid)', outline: 'none', color: 'var(--text-primary)', fontWeight: 600 }}>
                    <option value="" disabled>{t.financeCycle.selectCycle}</option>
                    {formCycles.map((cycle) => <option key={cycle.id} value={cycle.id}>{cycle.cycleName}</option>)}
                  </select>
                  {isCompanyWideExpense ? <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>{t.financeCycle.companyWideHint}</span> : null}
                  {!isCompanyWideExpense && formType === 'expense' && formData.cycleId ? <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>
                    {t.financeCycle.splitAcrossPonds
                      .replace('{{count}}', String(ponds.filter((pond) => pond.cycleId === formData.cycleId).length))
                      .replace('{{cycleName}}', activeCycles.find((cycle) => cycle.id === formData.cycleId)?.cycleName || t.financeCycle.cycle)}
                  </span> : null}
                </div>
                </>}
              </div>

              <div className="responsive-modal-footer" style={{ display: 'flex', gap: '12px', borderTop: '1px solid var(--border)', paddingTop: '18px' }}>
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary" style={{ flex: '1 1 0', minWidth: 0, padding: '12px 16px', borderRadius: '12px', fontWeight: 600 }} disabled={savePending}>{t.actions.cancel}</button>
                <button type="submit" disabled={savePending || (isSubmitting)} className="btn-primary" style={{ flex: '1 1 0', minWidth: 0, padding: '12px 16px', borderRadius: '12px', background: 'var(--primary)', border: 'none', fontWeight: 600 }}>
                  {isSubmitting ? <Loader2 className="animate-spin" size={20} /> : `${t.actions.save} ${formType === 'income' ? t.finance.revenue : t.finance.expenses}`}
                </button>
              </div>
            </fieldset></form>
          </div>
        </div>
      )}

    </div>
  );
}
