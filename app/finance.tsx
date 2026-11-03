import { useShallow } from 'zustand/react/shallow';
import { getUserErrorMessage } from '../shared/userError';
import { AppAlert as Alert } from '../components/alerts/appAlert';
import { useSaveOperation } from '../shared/useSaveOperation';
import { isSourceLinkedFinance, monetaryValue } from '../shared/financeIntegrity';
// app/finance.tsx - Optimized with consistent Android styles
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState, useEffect, useMemo } from 'react';
import { FlatList, View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Modal, Dimensions, Platform, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useCurrency } from '../context/CurrencyContext';
import financeService, { Expense, ExpenseInput } from './services/financeService';
import revenueService, { Revenue } from './services/revenueService';
import { usePondStore } from './store/pondStore';
import { useFeedAdditiveStore } from './store/feedAdditiveStore';
import { getFarmDateKey, getFarmPeriodDateKeys, isDateKeyInRange } from '../shared/farmDate';
import AppDatePicker from './components/forms/AppDatePicker';
import CycleSelector from './components/forms/CycleSelector';
import {
  allocateExpenseAcrossCyclePonds,
  getOpenFinanceCycles,
  isCompanyWideExpenseCategory,
} from '../shared/financeCycleAllocation';
import FinanceAllocationPanel, { FinanceAllocationBreakdown } from './components/FinanceAllocationPanel';
import { buildProductionAllocation, getActiveExpensePonds, getPlExpensePonds, productionAllocationMethod, productionExpenseFields, normalizeProductionExpenseCategory, savedAllocationPonds, scopeExpenseRecords, type ExpensePond, type ExpenseAllocationLink } from '../shared/financeExpenseAllocation';
import { getFinanceAllocationCopy, productionExpenseLabel } from '../shared/financeAllocationCopy';
import { hasFarmPermission } from '../shared/permissions';

const PERIOD_OPTIONS = ['Today', 'This Week', 'This Month', 'All Time'] as const;
const conciseFinanceDescription = (value: string) => value
  .replace(/\s*\(Batch:[^)]+\)/gi, '')
  .replace(/\s+/g, ' ')
  .trim();

const COLORS: Record<string, string> = {
  General: '#607D8B',
  Feed: '#0d2137', 'Pond Additives': '#315f57', Labor: '#dbe7df',
  Repairs: '#0d2137', Utilities: '#5DADE2', Miscellaneous: '#85C1E9',
  'Shrimp Sales': '#27AE60', Consultation: '#2ECC71',
  'Equipment Rental': '#52BE80', 'Other Income': '#7DCEA0',
};

const { width: screenWidth } = Dimensions.get('window');

type ExpensePieDatum = {
  name: string;
  population: number;
  color: string;
};

const pointOnCircle = (centerX: number, centerY: number, radius: number, angle: number) => {
  const radians = ((angle - 90) * Math.PI) / 180;
  return {
    x: centerX + radius * Math.cos(radians),
    y: centerY + radius * Math.sin(radians),
  };
};

const createPieSlicePath = (
  centerX: number,
  centerY: number,
  radius: number,
  startAngle: number,
  endAngle: number,
) => {
  const start = pointOnCircle(centerX, centerY, radius, endAngle);
  const end = pointOnCircle(centerX, centerY, radius, startAngle);
  const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0;
  return [
    `M ${centerX} ${centerY}`,
    `L ${start.x} ${start.y}`,
    `A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`,
    'Z',
  ].join(' ');
};

const ExpensePieChart = ({ data, width, height }: { data: ExpensePieDatum[]; width: number; height: number }) => {
  const total = data.reduce((sum, item) => sum + item.population, 0);
  const radius = height / 2.5;
  const centerX = width / 4 + 15;
  const centerY = height / 2;

  return (
    <Svg
      width={width}
      height={height}
      accessible
      accessibilityLabel="Expense distribution chart"
      accessibilityRole="image"
    >
      {data.map((item, index) => {
        const startAngle = total > 0 ? data.slice(0, index).reduce((sum, previous) => sum + previous.population, 0) / total * 360 : 0;
        const sweepAngle = total > 0 ? (item.population / total) * 360 : 0;
        const endAngle = startAngle + sweepAngle;
        const slicePath = createPieSlicePath(centerX, centerY, radius, startAngle, endAngle);
        return sweepAngle >= 359.999
          ? <Circle key={item.name} cx={centerX} cy={centerY} r={radius} fill={item.color} />
          : <Path key={item.name} d={slicePath} fill={item.color} />;
      })}
    </Svg>
  );
};

type FormData = {
  date: string; category: string; item: string; amount: string; paymentType: string;
  reference: string; linkedInventory: string; notes: string; cycleId: string;
};

export default function FinancePage() {
  const router = useRouter();
  const { user, company } = useAuth();
  const { t, currentLanguage } = useLanguage();
  const allocationCopy = getFinanceAllocationCopy(currentLanguage);
  const categoryLabel = (category: string) => normalizeProductionExpenseCategory(category) === 'Utilities' ? (t.finance?.utilities || 'Utilities') : productionExpenseLabel(category, allocationCopy);
  const { formatCurrency: displayCurrency, currencyConfig } = useCurrency();
  const formatCurrency = (value: number) => Number.isFinite(value) ? displayCurrency(value) : 'N/A';
  const { cycles, ponds } = usePondStore(useShallow((state) => ({
    cycles: state.cycles,
    ponds: state.ponds,
  })));
  const activeCycles = useMemo(() => getOpenFinanceCycles(cycles), [cycles]);
  const feedAdditiveStore = useFeedAdditiveStore();

  const CATEGORIES = [
    t.financeCycle.general,
    t.inventory?.feeds || 'Feed',
    t.inventory?.additives || 'Pond Additives',
    'Salary', 'Consumption', 'Diesel', 'Petrol', 'Seed / PL',
    t.finance?.repairs || 'Repairs',
    t.finance?.utilities || 'Utilities',
    t.finance?.miscellaneous || 'Miscellaneous', 'Equipment', 'Property', 'Infrastructure', 'Interest', 'Taxes', 'Loan Payment', 'Owner Withdrawal', 'Dividend'
  ];

  const REVENUE_CATEGORIES = [
    t.finance?.shrimpSales || 'Shrimp Sales',
    t.finance?.consultation || 'Consultation',
    t.finance?.equipmentRental || 'Equipment Rental',
    t.finance?.otherIncome || 'Other Income', 'Loan Received', 'Capital Contribution', 'Asset Sale'
  ];

  const TRANSLATED_PAYMENT_TYPES = [
    t.finance?.cash || 'Cash',
    t.finance?.bankTransfer || 'Bank Transfer',
    t.finance?.mobilePayment || 'Mobile Payment'
  ];

  const { save, busy: savePending } = useSaveOperation();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [revenues, setRevenues] = useState<Revenue[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formType, setFormType] = useState<'expense' | 'revenue'>('expense');
  const [selectedPeriod, setSelectedPeriod] = useState<typeof PERIOD_OPTIONS[number]>('Today');
  const [cycleScope, setCycleScope] = useState('all');
  const [filterCategory, setFilterCategory] = useState(t.finance?.all || 'All');
  const [submitting, setSubmitting] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [editingRevenue, setEditingRevenue] = useState<Revenue | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'expenses' | 'revenues'>('overview');

  const [paymentTarget, setPaymentTarget] = useState<{ item: Expense | Revenue; type: 'expense' | 'revenue' } | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(getFarmDateKey(new Date(), company?.timeZone));
  const [savingPayment, setSavingPayment] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    date: getFarmDateKey(new Date(), company?.timeZone),
    category: CATEGORIES[0], 
    item: '', 
    amount: '',
    paymentType: TRANSLATED_PAYMENT_TYPES[0], 
    reference: '', 
    linkedInventory: '', 
    notes: '',
    cycleId: activeCycles[0]?.id || '',
  });

  const selectedFormCycle = cycles.find((cycle) => cycle.id === formData.cycleId);
  const formCycleOptions = selectedFormCycle && !activeCycles.some((cycle) => cycle.id === selectedFormCycle.id)
    ? [...activeCycles, selectedFormCycle]
    : activeCycles;
  const selectedFormCyclePonds = selectedFormCycle
    ? ponds.filter((pond) => pond.cycleId === selectedFormCycle.id)
    : [];
  const isCompanyWideExpense = formType === 'expense' && isCompanyWideExpenseCategory(formData.category);

  const [selectedPlIds, setSelectedPlIds] = useState<string[]>([]);
  const [selectedAreaIds, setSelectedAreaIds] = useState<string[] | null>(null);
  const [plQuantities, setPlQuantities] = useState<Record<string, string | number>>({});
  const [fixedAllocationPonds, setFixedAllocationPonds] = useState<ExpensePond[] | null>(null);
  const allocationMethod = formType === 'expense' ? productionAllocationMethod(formData.category) : null;
  const financePonds = ponds.map(pond => ({ ...pond, cycleName: pond.cycleName || cycles.find(cycle => cycle.id === pond.cycleId)?.cycleName }));
  const activeAreaPonds = fixedAllocationPonds || getActiveExpensePonds(financePonds, cycles, formData.date, company?.timeZone);
  const selectableAreaPonds = getActiveExpensePonds(financePonds, cycles, '9999-12-31', company?.timeZone);
  fixedAllocationPonds?.forEach(pond => { const index = selectableAreaPonds.findIndex(row => row.id === pond.id); if (index < 0) selectableAreaPonds.push(pond); else selectableAreaPonds[index] = pond; });
  const areaIds = selectedAreaIds ?? activeAreaPonds.map(pond => pond.id);
  const areaTargets = selectedAreaIds === null ? activeAreaPonds : areaIds.map(id => selectableAreaPonds.find(pond => pond.id === id)).filter((pond): pond is ExpensePond => Boolean(pond));
  const selectablePlPonds = [...getPlExpensePonds(financePonds, cycles, formData.date, company?.timeZone)];
  fixedAllocationPonds?.forEach(pond => { const index = selectablePlPonds.findIndex(row => row.id === pond.id); if (index < 0) selectablePlPonds.push(pond); else selectablePlPonds[index] = pond; });
  const plTargets = selectedPlIds.map(id => selectablePlPonds.find(pond => pond.id === id)).filter((pond): pond is ExpensePond => Boolean(pond));
  const allocationDecimals = editingExpense?.allocationDecimalPlaces ?? currencyConfig.decimalPlaces;
  const allocationPreview = buildProductionAllocation(Number(formData.amount), allocationMethod || 'active_pond_area', allocationMethod === 'pl_quantity' ? plTargets : areaTargets, plQuantities, allocationDecimals);
  if (allocationMethod === 'pl_quantity' && plTargets.length !== selectedPlIds.length) allocationPreview.error = 'noPonds';
  if (allocationMethod === 'active_pond_area' && areaTargets.length !== areaIds.length) allocationPreview.error = 'noPonds';

  const hasFinanceAccess = hasFarmPermission(user, 'viewFinance', company?.ownerId);
  const canManageFinance = hasFarmPermission(user, 'manageFinance', company?.ownerId);

  const getTranslatedPeriod = (period: typeof PERIOD_OPTIONS[number]) => {
    switch (period) {
      case 'Today': return t.finance?.today || 'Today';
      case 'This Week': return t.finance?.thisWeek || 'This Week';
      case 'This Month': return t.finance?.thisMonth || 'This Month';
      case 'All Time': return t.finance?.allTime || 'All Time';
      default: return period;
    }
  };

  useEffect(() => {
    if (!hasFinanceAccess) {
      Alert.alert(t.finance?.accessDenied || 'Access Denied', t.finance?.noPermission || 'You do not have permission to view finance data.');
      router.back();
      return;
    }
    if (!company?.id) {
      Alert.alert('Error', 'No company found. Please set up your company first.');
      router.back();
      return;
    }
    loadData();
    feedAdditiveStore.setCurrentCompanyId(company.id, company.timeZone);
    const stopInventory = feedAdditiveStore.initializeForCompany(company.id, company.timeZone);
    const onLedgerError = (error: Error) => console.error('Finance listener:', error);
    const stopExpenses = financeService.subscribe(company.id, setExpenses, onLedgerError);
    const stopRevenues = revenueService.subscribe(company.id, setRevenues, onLedgerError);
    return () => { stopExpenses(); stopRevenues(); stopInventory?.(); };
  }, [company?.id, company?.timeZone]);

  async function loadData() {
    if (!company?.id) return;
    setLoading(true);
    try {
      const [fetchedExpenses, fetchedRevenues] = await Promise.all([
        financeService.getExpenses(company.id),
        revenueService.getRevenues(company.id),
      ]);
      setExpenses(fetchedExpenses);
      setRevenues(fetchedRevenues);

    } catch (error: any) {
      console.error('Failed to load finance data:', error);
      Alert.alert('Error', 'Failed to load finance data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!canManageFinance) return;
    if (!formData.item.trim() || !formData.amount) {
      Alert.alert(t.finance?.validationError || 'Validation Error', t.finance?.fillAllFields || 'Please fill in all required fields');
      return;
    }

    const amount = Math.round(Number(formData.amount) * 10 ** allocationDecimals) / 10 ** allocationDecimals;
    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert(t.finance?.validationError || 'Validation Error', t.finance?.validAmount || 'Please enter a valid amount');
      return;
    }

    if (!company?.id || !user?.uid) {
      Alert.alert('Error', 'User or company information missing');
      return;
    }

    if (editingExpense && amount < (editingExpense.settlements || []).reduce((sum, payment) => sum + payment.amount, 0)) { Alert.alert('Invalid amount', 'The invoice amount cannot be lower than confirmed payments.'); return; }
    if (allocationMethod && allocationPreview.error) { Alert.alert(t.finance?.validationError || 'Validation Error', allocationCopy[allocationPreview.error]); return; }
    const selectedCycle = isCompanyWideExpense || allocationMethod ? undefined : cycles.find((cycle) => cycle.id === formData.cycleId);
    if (!isCompanyWideExpense && !allocationMethod && !selectedCycle) {
      Alert.alert(t.financeCycle.selectCycleTitle, t.financeCycle.selectCycleMessage);
      return;
    }

    if (!save.acquire()) return;
    setSubmitting(true);
    try {
      const baseData = {
        date: formData.date, category: allocationMethod ? normalizeProductionExpenseCategory(formData.category) : formData.category, item: formData.item, amount,
        paymentType: formData.paymentType, reference: formData.reference, notes: formData.notes,
        cycleId: isCompanyWideExpense ? '' : selectedCycle?.id || '',
        cycleName: isCompanyWideExpense ? '' : selectedCycle?.cycleName || '',
      };

      if (formType === 'expense') {
        const pondAllocations = allocateExpenseAcrossCyclePonds(amount, selectedCycle?.id, ponds);
        const expenseData: ExpenseInput = {
          ...baseData,
          linkedInventory: formData.linkedInventory,
          allocationMethod: isCompanyWideExpense ? null : 'equal_per_pond',
          pondAllocations: isCompanyWideExpense ? [] : pondAllocations,
          allocationBasisTotal: null, allocationRate: null, allocationCurrencyCode: null, allocationDecimalPlaces: null,
          ...(allocationMethod ? productionExpenseFields(allocationPreview, allocationMethod, editingExpense?.allocationCurrencyCode || currencyConfig.code, allocationDecimals) : {}),
        };
        if (editingExpense) {
          await financeService.updateExpense(company.id, editingExpense.id, expenseData);
          Alert.alert('Success', `${t.finance?.expenses || 'Expense'} updated successfully`);
        } else {
          await financeService.addExpense(company.id, expenseData, user.uid, user.name || user.email?.split('@')[0] || 'Unknown', save.id(`finance:${company.id}:${formType}`));
          Alert.alert('Success', `${t.finance?.expenses || 'Expense'} added successfully`);
        }
      } else {
        if (editingRevenue) {
          await revenueService.updateRevenue(company.id, editingRevenue.id, baseData);
          Alert.alert('Success', `${t.finance?.revenue || 'Revenue'} updated successfully`);
        } else {
          await revenueService.addRevenue(company.id, baseData, user.uid, user.name || user.email?.split('@')[0] || 'Unknown', save.id(`finance:${company.id}:${formType}`));
          Alert.alert('Success', `${t.finance?.revenue || 'Revenue'} added successfully`);
        }
      }

      save.complete();
      resetForm();
      setShowForm(false);
      void loadData().catch(error => console.error('Saved, but refresh failed:', error));
    } catch (error: any) {
      console.error('Failed to save finance data:', error);
      Alert.alert('Error', 'Failed to save data. Please try again.');
    } finally {
      save.release();
      setSubmitting(false);
    }
  };

  const handleEdit = (type: 'expense' | 'revenue', item: Expense | Revenue) => {
    if (!canManageFinance) return;
    if (isSourceLinkedFinance(item)) {
      Alert.alert(t.finance?.cannotEdit || 'Cannot Edit', t.finance?.cannotEditHarvest || 'This revenue was auto-synced from a harvest record and cannot be edited directly.');
      return;
    }
    if (type === 'expense' && item.reference?.startsWith('INVENTORY-')) {
      Alert.alert(t.finance?.cannotEdit || 'Cannot Edit', t.finance?.cannotEditInventory || 'This expense was auto-synced from an inventory stock-in and cannot be edited directly.');
      return;
    }

    if (!save.reset()) return;
    const isExpense = type === 'expense';
    setFormData({
      date: item.date, category: normalizeProductionExpenseCategory(item.category) === 'Utilities' ? (t.finance?.utilities || 'Utilities') : ['Labor', 'Tenaga Kerja', '人工', 'แรงงาน', 'Lao động'].includes(item.category) ? 'Salary' : normalizeProductionExpenseCategory(item.category), item: item.item, amount: item.amount.toString(),
      paymentType: item.paymentType, reference: item.reference,
      linkedInventory: isExpense ? (item as Expense).linkedInventory || '' : '', notes: item.notes,
      cycleId: item.cycleId || '',
    });
    const allocation = isExpense ? (item as Expense) : null;
    setFixedAllocationPonds(allocation ? savedAllocationPonds(allocation) : null);
    setSelectedAreaIds(null);
    setSelectedPlIds(allocation?.allocationMethod === 'pl_quantity' ? allocation.pondAllocations?.map(row => row.pondId) || [] : []);
    setPlQuantities(Object.fromEntries((allocation?.pondAllocations || []).filter(row => row.plQuantity !== undefined).map(row => [row.pondId, row.plQuantity!])));
    if (isExpense) setEditingExpense(item as Expense);
    else setEditingRevenue(item as Revenue);
    setFormType(type);
    setShowForm(true);
  };

  const handleDelete = async (type: 'expense' | 'revenue', item: Expense | Revenue) => {
    if (isSourceLinkedFinance(item)) { Alert.alert('Linked entry', 'Correct or void this entry from its source record.'); return; }
    if (!canManageFinance) return;
    if (type === 'revenue' && item.reference?.startsWith('HARVEST-')) {
      Alert.alert(t.finance?.cannotDelete || 'Cannot Delete', t.finance?.cannotDeleteHarvest || 'This revenue was auto-synced from a harvest record. To remove it, delete the corresponding harvest record or disable harvest sync.');
      return;
    }
    if (type === 'expense' && item.reference?.startsWith('INVENTORY-')) {
      Alert.alert(t.finance?.cannotDelete || 'Cannot Delete', t.finance?.cannotDeleteInventory || 'This expense was auto-synced from inventory. To remove it, delete the stock-in record from inventory or disable inventory sync.');
      return;
    }

    Alert.alert(
      `Delete ${type === 'expense' ? t.finance?.expenses || 'Expense' : t.finance?.revenue || 'Revenue'}`,
      `${t.finance?.deleteConfirm || 'Are you sure you want to delete this'} ${type}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: async () => {
            if (!company?.id) return;
            try {
              if (type === 'expense') await financeService.deleteExpense(company.id, item.id);
              else await revenueService.deleteRevenue(company.id, item.id);
              Alert.alert('Success', `${type === 'expense' ? t.finance?.expenses || 'Expense' : t.finance?.revenue || 'Revenue'} ${t.finance?.deleteSuccess || 'deleted successfully'}`);
              await loadData();
            } catch (error: any) {
              console.error(`Failed to delete ${type}:`, error);
              Alert.alert('Error', `Failed to delete ${type}. Please try again.`);
            }
          },
        },
      ]
    );
  };

  const resetForm = () => {
    setFormData({
      date: getFarmDateKey(new Date(), company?.timeZone),
      category: formType === 'expense' ? CATEGORIES[0] : REVENUE_CATEGORIES[0],
      item: '', amount: '', paymentType: TRANSLATED_PAYMENT_TYPES[0], reference: '', linkedInventory: '', notes: '',
      cycleId: cycleScope === 'all' ? (activeCycles[0]?.id || '') : cycleScope,
    });
    setSelectedPlIds([]); setSelectedAreaIds(null); setPlQuantities({}); setFixedAllocationPonds(null);
    setEditingExpense(null);
    setEditingRevenue(null);
  };

  const getCycleScopedData = <T extends { cycleId?: string; amount: number; pondAllocations?: ExpenseAllocationLink[] }>(data: T[]) => {
    if (cycleScope === 'all') return data;
    return scopeExpenseRecords(data, cycleScope, ponds);
  };

  const getFilteredData = <T extends { date: string; category?: string; cycleId?: string; amount: number; pondAllocations?: ExpenseAllocationLink[] }>(data: T[], useCategory = true) => {
    const period = selectedPeriod === 'Today'
      ? 'today'
      : selectedPeriod === 'This Week'
        ? 'week'
        : selectedPeriod === 'This Month'
          ? 'month'
          : 'all';
    const { startDateKey, endDateKey } = getFarmPeriodDateKeys(period, new Date(), company?.timeZone);
    
    let filtered = getCycleScopedData(data).filter(item => {
      if (selectedPeriod === 'All Time') return true;
      return isDateKeyInRange(item.date, startDateKey, endDateKey, company?.timeZone);
    });

    if (useCategory && filterCategory !== (t.finance?.all || 'All')) {
      filtered = filtered.filter(item => normalizeProductionExpenseCategory(item.category || '') === normalizeProductionExpenseCategory(filterCategory));
    }
    return filtered;
  };

  const getFilteredExpenses = () => getFilteredData(expenses);
  const getFilteredRevenues = () => getFilteredData(revenues, false);

  const calculateTotals = (data: Expense[] | Revenue[], service: typeof financeService | typeof revenueService) => {
    const total = data.some(row => monetaryValue(row.amount) === null) ? Number.NaN : service.calculateTotal(data);
    const byCategory = service.getCategoryBreakdown(data);
    const top = service === financeService 
      ? (service as typeof financeService).getTopExpenses(data as Expense[], 3)
      : (service as typeof revenueService).getTopRevenues(data as Revenue[], 3);
    return { total, byCategory, top };
  };

  const expenseTotals = calculateTotals(getFilteredExpenses(), financeService);
  const revenueTotals = calculateTotals(getFilteredRevenues(), revenueService);
  const profit = revenueTotals.total - expenseTotals.total;

  const profitLossData = useMemo(() => {
    const scopedExpenses = scopeExpenseRecords(expenses, cycleScope, ponds);
    const scopedRevenues = cycleScope === 'all' ? revenues : revenues.filter(row => row.cycleId === cycleScope);
    if (scopedExpenses.length === 0 && scopedRevenues.length === 0) return null;

    const allDates = [...scopedExpenses.map(e => e.date), ...scopedRevenues.map(r => r.date)];
    if (allDates.length === 0) return null;

    const earliestDate = new Date(Math.min(...allDates.map(d => new Date(d).getTime())));
    const now = new Date();
    const months: { month: string; revenue: number; expense: number; profit: number }[] = [];
    let currentDate = new Date(earliestDate.getFullYear(), earliestDate.getMonth(), 1);

    while (currentDate <= now) {
      const monthKey = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = currentDate.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });

      const monthRevenue = scopedRevenues.filter(r => r.date.startsWith(monthKey)).reduce((sum, r) => sum + r.amount, 0);
      const monthExpense = scopedExpenses.filter(e => e.date.startsWith(monthKey)).reduce((sum, e) => sum + e.amount, 0);

      months.push({ month: monthLabel, revenue: monthRevenue, expense: monthExpense, profit: monthRevenue - monthExpense });
      currentDate.setMonth(currentDate.getMonth() + 1);
    }
    return months;
  }, [expenses, revenues, cycleScope, ponds]);

  const createPieChartData = (byCategory: Record<string, number>) =>
    Object.entries(byCategory).map(([name, population]) => ({
      name, population, color: COLORS[name] || '#dbe7df',
    }));

  const expensePieChartData = createPieChartData(expenseTotals.byCategory);

  const savePayment = async () => {
    if (!company?.id || !paymentTarget || !canManageFinance || savingPayment) return;
    if (!save.acquire()) return;
    setSavingPayment(true);
    try {
      const payment = { id: save.id(`payment:${paymentTarget.item.id}`), date: paymentDate, amount: Number(paymentAmount) };
      if (paymentTarget.type === 'expense') await financeService.recordPayment(company.id, paymentTarget.item as Expense, payment);
      else await revenueService.recordPayment(company.id, paymentTarget.item as Revenue, payment);
      save.complete();
      setPaymentTarget(null); void loadData().catch(error => console.error('Saved, but refresh failed:', error));
    } catch (error) { Alert.alert('Payment not saved', getUserErrorMessage(error, 'Try again')); }
    finally { save.release(); setSavingPayment(false); }
  };

  const renderLedgerItem = (item: Expense | Revenue, type: 'expense' | 'revenue') => {
    const original = type === 'expense' ? expenses.find(row => row.id === item.id) || item : item;
    const isSynced = isSourceLinkedFinance(original);
    
    return (
      <View key={item.id} style={styles.ledgerItem}>
        <View style={styles.ledgerHeader}>
          <View style={styles.ledgerLeft}>
            <View style={[styles.categoryPill, type === 'revenue' ? styles.revenuePill : styles.expensePill]}>
              <Text style={styles.categoryPillText}>{categoryLabel(item.category)}</Text>
            </View>
            <Text style={styles.ledgerItemName} numberOfLines={2}>{conciseFinanceDescription(item.item)}</Text>
          </View>
          <Text style={[styles.ledgerAmount, type === 'revenue' ? styles.revenueColor : styles.expenseColor]}>
            {formatCurrency(item.amount)}
          </Text>
        </View>
        <View style={styles.ledgerMeta}>
          <Text style={styles.ledgerMetaText}>
            <Ionicons name="calendar-outline" size={12} color="#95A5A6" /> {new Date(item.date).toLocaleDateString('id-ID')}
          </Text>
          <Text style={styles.ledgerMetaText}>
            <Ionicons name="card-outline" size={12} color="#95A5A6" /> {item.paymentType}
          </Text>
          <Text style={styles.ledgerMetaText}>
            <Ionicons name="repeat-outline" size={12} color="#95A5A6" /> {item.cycleName || ((item as Expense).pondAllocations?.length ? allocationCopy.production : t.financeCycle.general)}
          </Text>
        </View>
        {'billAmount' in item && <Text style={styles.ledgerMetaText}>{allocationCopy.billTotal}: {formatCurrency(Number(item.billAmount))}</Text>}
        {type === 'expense' && <FinanceAllocationBreakdown rows={(item as Expense).pondAllocations || []} copy={allocationCopy} formatCurrency={formatCurrency} />}
        {item.reference && !isSynced && <Text style={styles.ledgerReference}>Ref: {item.reference}</Text>}
        <View style={styles.ledgerFooter}>
          <Text style={styles.ledgerAddedBy}>{item.addedByName}</Text>
          {canManageFinance && <View style={styles.ledgerActions}>
            <TouchableOpacity onPress={() => { setPaymentTarget({ item: original, type }); setPaymentAmount(''); setPaymentDate(getFarmDateKey(new Date(), company?.timeZone)); }}><Text style={{ color: '#0F4C75' }}>Record payment</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => handleEdit(type, original)}
              style={[styles.iconButton, isSynced && styles.iconButtonDisabled]} disabled={isSynced}>
              <Ionicons name="create-outline" size={18} color={isSynced ? "#BDC3C7" : "#3498DB"} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleDelete(type, original)}
              style={[styles.iconButton, isSynced && styles.iconButtonDisabled]} disabled={isSynced}>
              <Ionicons name="trash-outline" size={18} color={isSynced ? "#BDC3C7" : "#E74C3C"} />
            </TouchableOpacity>
          </View>}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3498DB" />
        <Text style={styles.loadingText}>{t.finance?.loadingFinance || 'Loading finance data...'}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.headerButton}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={24} color="#2C3E50" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t.finance?.title || 'Finance'}</Text>
          {canManageFinance && <View style={styles.headerActions}>
            <TouchableOpacity onPress={() => {
                if (!save.reset()) return;
                resetForm();
                setFormType('revenue');
                setFormData(prev => ({ ...prev, category: REVENUE_CATEGORIES[0] }));
                setShowForm(true);
              }} style={styles.addButtonIcon}>
              <Ionicons name="arrow-down-circle" size={28} color="#27AE60" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => {
                if (!save.reset()) return;
                resetForm();
                setFormType('expense');
                setFormData(prev => ({ ...prev, category: CATEGORIES[0] }));
                setShowForm(true);
              }} style={styles.addButtonIcon}>
              <Ionicons name="arrow-up-circle" size={28} color="#E74C3C" />
            </TouchableOpacity>
          </View>}
        </View>
      </SafeAreaView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.workspaceNavScroll}
        contentContainerStyle={styles.workspaceNav}
        accessibilityRole="tablist"
      >
        {[
          { key: 'overview', label: t.finance?.overview || 'Overview', icon: 'stats-chart-outline' },
          { key: 'revenues', label: t.finance?.revenues || 'Revenue', icon: 'arrow-up-outline' },
          { key: 'expenses', label: t.finance?.expenses || 'Expenses', icon: 'arrow-down-outline' },
          { key: 'reports', label: t.sidebar?.financialReports || 'Financial Reports', icon: 'document-text-outline' },
        ].map(({ key, label, icon }) => {
          const isActive = key !== 'reports' && activeTab === key;
          return (
            <TouchableOpacity
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              style={[styles.workspaceNavItem, isActive && styles.workspaceNavItemActive]}
              onPress={() => key === 'reports' ? router.push('/financial-reports') : setActiveTab(key as 'overview' | 'expenses' | 'revenues')}
            >
              <Ionicons name={icon as any} size={18} color={isActive ? '#0F4C75' : '#6B7F8E'} />
              <Text style={[styles.workspaceNavText, isActive && styles.workspaceNavTextActive]}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.periodContainer, styles.datePeriodContainer]}>
          {PERIOD_OPTIONS.map(period => (
            <TouchableOpacity key={period}
              style={[styles.periodTab, selectedPeriod === period && styles.periodTabActive]}
              onPress={() => setSelectedPeriod(period)}>
              <Text style={[styles.periodTabText, selectedPeriod === period && styles.periodTabTextActive]}>
                {getTranslatedPeriod(period)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.cycleFilterContainer}>
          <CycleSelector
            value={cycleScope}
            options={activeCycles}
            onChange={setCycleScope}
            includeAllHistory
            placeholder={t.financeCycle.selectCycle}
            allHistoryLabel={t.financeCycle.allHistory}
            sheetEyebrow={t.financeCycle.cycle}
            sheetTitle={t.financeCycle.selectCycle}
          />
        </View>

        <View style={styles.summaryContainer}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryRowLabel}>{t.finance?.revenue || 'Revenue'}</Text>
            <Text style={[styles.summaryRowAmount, styles.revenueColor]}>{formatCurrency(revenueTotals.total)}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryRow}>
            <Text style={styles.summaryRowLabel}>{t.finance?.expenses || 'Expenses'}</Text>
            <Text style={[styles.summaryRowAmount, styles.expenseColor]}>{formatCurrency(expenseTotals.total)}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryRow}>
            <Text style={styles.summaryRowLabel}>{'Recorded balance'}</Text>
            <Text style={[styles.summaryRowAmount, profit >= 0 ? styles.revenueColor : styles.expenseColor]}>
              {formatCurrency(Math.abs(profit))}
            </Text>
          </View>
          {[...expenses, ...revenues].some(row => monetaryValue(row.amount) === null) && <Text style={styles.balanceWarning}>Some amounts are invalid. Review entries before relying on totals.</Text>}
        </View>

        {activeTab === 'overview' && (
          <>
            <View style={styles.chartCard}>
              <Text style={styles.chartTitle}>{t.finance?.monthlyPerformance || 'Monthly Performance'}</Text>
              {profitLossData && profitLossData.length > 0 ? (
                <>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.monthlyCardsScroll}>
                    <View style={styles.monthlyCardsContainer}>
                      {profitLossData.map((data) => {
                        const isProfit = data.profit >= 0;
                        
                        return (
                          <View key={data.month} style={styles.monthCard}>
                            <View style={styles.monthCardHeader}>
                              <Text style={styles.monthCardMonth}>{data.month}</Text>
                            </View>
                            
                            <View style={styles.monthCardBody}>
                              <View style={styles.amountRow}>
                                <View style={styles.amountLabel}>
                                  <View style={[styles.amountDot, { backgroundColor: '#27AE60' }]} />
                                  <Text style={styles.amountLabelText}>{t.finance?.revenue || 'Revenue'}</Text>
                                </View>
                                <Text style={styles.amountValue}>{formatCurrency(data.revenue)}</Text>
                              </View>
                              
                              <View style={styles.amountRow}>
                                <View style={styles.amountLabel}>
                                  <View style={[styles.amountDot, { backgroundColor: '#E74C3C' }]} />
                                  <Text style={styles.amountLabelText}>{t.finance?.expenses || 'Expenses'}</Text>
                                </View>
                                <Text style={styles.amountValue}>{formatCurrency(data.expense)}</Text>
                              </View>
                              
                              <View style={styles.dividerLine} />
                              
                              <View style={styles.profitRow}>
                                <Text style={styles.profitLabel}>{isProfit ? 'Recorded balance' : 'Recorded deficit'}</Text>
                                <Text style={[styles.profitValue, isProfit ? styles.profitPositive : styles.profitNegative]}>
                                  {formatCurrency(Math.abs(data.profit))}
                                </Text>
                              </View>
                            </View>
                            
                            <View style={styles.monthCardFooter}>
                              <View style={styles.progressBar}>
                                <View style={[styles.progressFill, { 
                                  width: data.revenue > 0 ? `${Math.min((data.expense / data.revenue) * 100, 100)}%` : '0%',
                                  backgroundColor: data.expense > data.revenue ? '#E74C3C' : '#F39C12'
                                }]} />
                              </View>
                              <Text style={styles.progressText}>
                                {data.revenue > 0 ? `${((data.expense / data.revenue) * 100).toFixed(0)}% ${t.finance?.ofRevenueSpent || 'of revenue spent'}` : t.finance?.noRevenue || 'No revenue'}
                              </Text>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </ScrollView>
                  
                  <View style={styles.performanceSummary}>
                    <View style={styles.summaryMetric}>
                      <Ionicons name="trending-up-outline" size={20} color="#27AE60" />
                      <Text style={styles.summaryMetricLabel}>{t.finance?.bestMonth || 'Best Month'}</Text>
                      <Text style={styles.summaryMetricValue}>
                        {profitLossData.reduce((best, current) => current.profit > best.profit ? current : best).month}
                      </Text>
                    </View>
                    <View style={styles.summaryDividerVertical} />
                    <View style={styles.summaryMetric}>
                      <Ionicons name="bar-chart-outline" size={20} color="#3498DB" />
                      <Text style={styles.summaryMetricLabel}>{t.finance?.avgProfit || 'Avg Profit'}</Text>
                      <Text style={styles.summaryMetricValue}>
                        {formatCurrency(profitLossData.reduce((sum, d) => sum + d.profit, 0) / profitLossData.length)}
                      </Text>
                    </View>
                  </View>
                </>
              ) : (
                <View style={styles.emptyChart}>
                  <Ionicons name="trending-up-outline" size={48} color="#BDC3C7" />
                  <Text style={styles.emptyChartText}>{t.finance?.noDataMonthly || 'No data for monthly performance'}</Text>
                </View>
              )}
            </View>

            <View style={styles.chartCard}>
              <Text style={styles.chartTitle}>{t.finance?.expenseDistribution || 'Expense Distribution'}</Text>
              {expensePieChartData.length > 0 ? (
                <>
                  <ExpensePieChart data={expensePieChartData} width={screenWidth - 64} height={200} />
                  <View style={styles.legend}>
                    {Object.entries(expenseTotals.byCategory).map(([category, amount]) => (
                      <View key={category} style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: COLORS[category] }]} />
                        <Text style={styles.legendLabel}>{categoryLabel(category)}</Text>
                        <Text style={styles.legendValue}>{((amount / expenseTotals.total) * 100).toFixed(0)}%</Text>
                      </View>
                    ))}
                  </View>
                </>
              ) : (
                <View style={styles.emptyChart}>
                  <Ionicons name="pie-chart-outline" size={48} color="#BDC3C7" />
                  <Text style={styles.emptyChartText}>{t.finance?.noExpenseData || 'No expense data'}</Text>
                </View>
              )}
            </View>

            {expenseTotals.top.length > 0 && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>{t.finance?.top3Expenses || 'Top 3 Expenses'}</Text>
                {expenseTotals.top.map((expense, index) => (
                  <View key={expense.id} style={styles.topItem}>
                    <View style={styles.topRank}>
                      <Text style={styles.topRankText}>{index + 1}</Text>
                    </View>
                    <View style={styles.topInfo}>
                      <Text style={styles.topName} numberOfLines={2}>{conciseFinanceDescription(expense.item)}</Text>
                      <Text style={styles.topCategory}>{expense.category}</Text>
                    </View>
                    <Text style={styles.topAmount}>{formatCurrency(expense.amount)}</Text>
                  </View>
                ))}
              </View>
            )}

            {Object.keys(expenseTotals.byCategory).length > 0 && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>{t.finance?.expenseBreakdown || 'Expense Breakdown'}</Text>
                {Object.keys(expenseTotals.byCategory).filter(category => expenseTotals.byCategory[category] > 0).map(category => (
                  <View key={category} style={styles.breakdownRow}>
                    <Text style={styles.breakdownCategory}>{categoryLabel(category)}</Text>
                    <View style={styles.breakdownRight}>
                      <View style={styles.breakdownBar}>
                        <View style={[styles.breakdownFill, { 
                          width: `${(expenseTotals.byCategory[category] / expenseTotals.total) * 100}%`, 
                          backgroundColor: COLORS[category] 
                        }]} />
                      </View>
                      <Text style={styles.breakdownAmount}>{formatCurrency(expenseTotals.byCategory[category])}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </>
        )}

        {activeTab === 'expenses' && (
          <View style={styles.ledgerSection}>
            <View style={styles.ledgerHeader}>
              <Text style={styles.ledgerTitle}>{t.finance?.expenseLedger || 'Expense Ledger'}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
                {[t.finance?.all || 'All', ...CATEGORIES].map(cat => (
                  <TouchableOpacity key={cat}
                    style={[styles.filterPill, filterCategory === cat && styles.filterPillActive]}
                    onPress={() => setFilterCategory(cat)}>
                    <Text style={[styles.filterPillText, filterCategory === cat && styles.filterPillTextActive]}>{categoryLabel(cat)}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
            {getFilteredExpenses().length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="receipt-outline" size={64} color="#BDC3C7" />
                <Text style={styles.emptyStateText}>{t.finance?.noExpenses || 'No expenses found'}</Text>
                <Text style={styles.emptyStateSubtext}>{t.finance?.addFirstExpense || 'Add your first expense to get started'}</Text>
              </View>
            ) : (
              <FlatList
                data={getFilteredExpenses()}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
                renderItem={({ item }) => renderLedgerItem(item, 'expense')}
              />
            )}
          </View>
        )}

        {activeTab === 'revenues' && (
          <View style={styles.ledgerSection}>
            <Text style={styles.ledgerTitle}>{t.finance?.revenueLedger || 'Revenue Ledger'}</Text>
            {getFilteredRevenues().length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="cash-outline" size={64} color="#BDC3C7" />
                <Text style={styles.emptyStateText}>{t.finance?.noRevenues || 'No revenues found'}</Text>
                <Text style={styles.emptyStateSubtext}>{t.finance?.addFirstRevenue || 'Add your first revenue to get started'}</Text>
              </View>
            ) : (
              <FlatList
                data={getFilteredRevenues()}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
                renderItem={({ item }) => renderLedgerItem(item, 'revenue')}
              />
            )}
          </View>
        )}
      </ScrollView>

      <Modal visible={Boolean(paymentTarget)} transparent animationType="slide" onRequestClose={() => { if (!save.busy) setPaymentTarget(null); }}>
        <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#0008' }}>
          <View style={{ backgroundColor: '#fff', padding: 24, borderRadius: 16, gap: 16 }}>
            <Text style={{ fontSize: 18, fontWeight: '600' }}>Record confirmed payment</Text>
            <Text>{paymentTarget?.item.item}</Text>
            <TextInput accessibilityLabel="Payment amount" placeholder="Amount paid or received" keyboardType="decimal-pad" value={paymentAmount} onChangeText={setPaymentAmount} style={{ borderWidth: 1, borderColor: '#ccc', padding: 12 }} />
            <TextInput accessibilityLabel="Payment date" placeholder="YYYY-MM-DD" value={paymentDate} onChangeText={setPaymentDate} style={{ borderWidth: 1, borderColor: '#ccc', padding: 12 }} />
            <TouchableOpacity disabled={savingPayment} onPress={savePayment}><Text style={{ color: '#0F4C75' }}>{savingPayment ? 'Saving…' : 'Save payment'}</Text></TouchableOpacity>
            <TouchableOpacity disabled={savePending} onPress={() => { if (!save.busy) setPaymentTarget(null); }}><Text>Cancel</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal visible={showForm} animationType="slide" transparent onRequestClose={() => { if (save.busy) return; save.reset(); resetForm(); setShowForm(false); }}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent} pointerEvents={savePending ? 'none' : 'auto'}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {formType === 'expense'
                  ? (editingExpense ? t.finance?.editExpense || 'Edit Expense' : t.finance?.addExpense || 'Add Expense')
                  : (editingRevenue ? t.finance?.editRevenue || 'Edit Revenue' : t.finance?.addRevenue || 'Add Revenue')}
              </Text>
              <TouchableOpacity onPress={() => { if (save.busy) return; save.reset(); resetForm(); setShowForm(false); }}>
                <Ionicons name="close" size={28} color="#2C3E50" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.formContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={styles.formGroup}>
                <AppDatePicker
                  label={`${t.forms.date} ${t.finance?.required || '*'}`}
                  value={formData.date}
                  maximumDate={new Date()}
                  onChange={(date) => { const dateKey = getFarmDateKey(date, company?.timeZone); if (dateKey !== formData.date) { setFixedAllocationPonds(null); setSelectedAreaIds(null); } setFormData(current => ({ ...current, date: dateKey })); }}
                  cancelLabel={t.actions.cancel}
                  confirmLabel={t.actions.confirm}
                />
              </View>


              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>{t.financeCycle.category} {t.finance?.required || '*'}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
                  {(formType === 'expense' ? CATEGORIES : REVENUE_CATEGORIES).map(cat => (
                    <TouchableOpacity key={cat}
                      style={[styles.categoryOption, formData.category === cat && styles.categoryOptionActive]}
                      onPress={() => { if (cat !== formData.category) { setFixedAllocationPonds(null); setSelectedAreaIds(null); } setFormData(prev => ({ ...prev, category: cat })); }}>
                      <Text style={[styles.categoryOptionText, formData.category === cat && styles.categoryOptionTextActive]}>{categoryLabel(cat)}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>{t.finance?.itemDescription || 'Item/Description'} {t.finance?.required || '*'}</Text>
                <TextInput style={styles.formInput} value={formData.item}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, item: text }))}
                  placeholder={t.finance?.enterDescription || 'Enter description'} placeholderTextColor="#6b8aa0" />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>{t.finance?.amountRp || 'Amount (Rp)'} {t.finance?.required || '*'}</Text>
                <TextInput style={styles.formInput} value={formData.amount}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, amount: text }))}
                  placeholder="0" placeholderTextColor="#6b8aa0" keyboardType="numeric" />
              </View>

              {allocationMethod ? <View style={styles.formGroup}>
                <FinanceAllocationPanel method={allocationMethod} ponds={allocationMethod === 'pl_quantity' ? selectablePlPonds : selectableAreaPonds}
                  preview={allocationPreview} selectedIds={allocationMethod === 'pl_quantity' ? selectedPlIds : areaIds} quantities={plQuantities} onSelection={allocationMethod === 'pl_quantity' ? setSelectedPlIds : setSelectedAreaIds}
                  onQuantity={(id, value) => setPlQuantities(current => ({ ...current, [id]: value }))}
                  copy={allocationCopy} formatCurrency={formatCurrency} currencySymbol={currencyConfig.symbol}
                  usingSaved={Boolean(fixedAllocationPonds) && selectedAreaIds === null} onRecalculate={allocationMethod === 'active_pond_area' ? () => { setFixedAllocationPonds(null); setSelectedAreaIds(null); } : undefined} />
              </View> : <>
              <View style={styles.formGroup}>
                <CycleSelector
                  label={isCompanyWideExpense ? t.financeCycle.general : t.financeCycle.allocateToCycle}
                  value={isCompanyWideExpense ? '' : formData.cycleId}
                  options={formCycleOptions}
                  onChange={(cycleId) => setFormData((current) => ({ ...current, cycleId }))}
                  placeholder={isCompanyWideExpense ? t.financeCycle.general : t.financeCycle.selectCycle}
                  disabled={isCompanyWideExpense}
                  sheetEyebrow={t.financeCycle.cycle}
                  sheetTitle={t.financeCycle.selectCycle}
                />
                {isCompanyWideExpense ? <Text style={styles.allocationHint}>{t.financeCycle.companyWideHint}</Text> : null}
                {!isCompanyWideExpense && formType === 'expense' && selectedFormCycle ? (
                  <Text style={styles.allocationHint}>
                    {t.financeCycle.splitAcrossPonds
                      .replace('{{count}}', String(selectedFormCyclePonds.length))
                      .replace('{{cycleName}}', selectedFormCycle.cycleName)}
                  </Text>
                ) : null}
              </View>
              </>}

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>{t.finance?.paymentType || 'Payment Type'} {t.finance?.required || '*'}</Text>
                <View style={styles.paymentOptions}>
                  {TRANSLATED_PAYMENT_TYPES.map(type => (
                    <TouchableOpacity key={type}
                      style={[styles.paymentOption, formData.paymentType === type && styles.paymentOptionActive]}
                      onPress={() => setFormData(prev => ({ ...prev, paymentType: type }))}>
                      <Text style={[styles.paymentOptionText, formData.paymentType === type && styles.paymentOptionTextActive]}>{type}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>{t.finance?.referenceInvoice || 'Reference/Invoice #'}</Text>
                <TextInput style={styles.formInput} value={formData.reference}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, reference: text }))}
                  placeholder={t.finance?.optional || 'Optional'} placeholderTextColor="#6b8aa0" />
              </View>

              {formType === 'expense' && (
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>{t.finance?.linkedInventory || 'Linked Inventory'}</Text>
                  <TextInput style={styles.formInput} value={formData.linkedInventory}
                    onChangeText={(text) => setFormData(prev => ({ ...prev, linkedInventory: text }))}
                    placeholder={t.finance?.optional || 'Optional'} placeholderTextColor="#6b8aa0" />
                </View>
              )}

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Notes</Text>
                <TextInput style={[styles.formInput, styles.formTextArea]} value={formData.notes}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, notes: text }))}
                  placeholder={t.finance?.additionalNotes || 'Additional notes (optional)'} placeholderTextColor="#6b8aa0"
                  multiline numberOfLines={4} />
              </View>

              <TouchableOpacity style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
                onPress={handleSubmit} disabled={submitting}>
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                    <Text style={styles.submitButtonText}>
                      {formType === 'expense'
                        ? (editingExpense ? t.finance?.updateExpense || 'Update Expense' : t.finance?.addExpense || 'Add Expense')
                        : (editingRevenue ? t.finance?.updateRevenue || 'Update Revenue' : t.finance?.addRevenue || 'Add Revenue')}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9FB' },
  safeArea: { backgroundColor: '#FFFFFF' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F5F7FA' },
  loadingText: { marginTop: Platform.OS === 'android' ? 14 : 16, fontSize: Platform.OS === 'android' ? 14 : 15, color: '#7F8C8D', fontWeight: '500' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Platform.OS === 'android' ? 18 : 20, paddingTop: Platform.OS === 'android' ? 14 : 16, paddingBottom: Platform.OS === 'android' ? 10 : 12, backgroundColor: '#FFFFFF' },
  headerButton: { padding: Platform.OS === 'android' ? 7 : 8 },
  headerTitle: { fontSize: Platform.OS === 'android' ? 20 : 22, fontWeight: '700', color: '#2C3E50', flex: 1, textAlign: 'center', marginHorizontal: Platform.OS === 'android' ? 14 : 16 },
  headerActions: { flexDirection: 'row', gap: Platform.OS === 'android' ? 10 : 12 },
  addButtonIcon: { padding: 4 },
  workspaceNavScroll: { flexGrow: 0, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#DCE6EC' },
  workspaceNav: { paddingHorizontal: Platform.OS === 'android' ? 12 : 14, gap: 6 },
  workspaceNavItem: { minHeight: 50, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  workspaceNavItemActive: { borderBottomColor: '#0F4C75' },
  workspaceNavText: { color: '#6B7F8E', fontSize: Platform.OS === 'android' ? 12 : 13, fontWeight: '600' },
  workspaceNavTextActive: { color: '#0F4C75' },
  content: { flex: 1 },
  periodContainer: { flexDirection: 'row', marginHorizontal: Platform.OS === 'android' ? 18 : 20, backgroundColor: '#FFFFFF', borderRadius: Platform.OS === 'android' ? 10 : 12, padding: 4, borderWidth: 1, borderColor: '#DCE6EC' },
  datePeriodContainer: { marginTop: Platform.OS === 'android' ? 12 : 14, marginBottom: 6 },
  periodTab: { flex: 1, paddingVertical: Platform.OS === 'android' ? 9 : 10, alignItems: 'center', justifyContent: 'center', borderRadius: Platform.OS === 'android' ? 7 : 8 },
  periodTabActive: { backgroundColor: '#0F4C75' },
  periodTabText: { fontSize: Platform.OS === 'android' ? 13 : 14, lineHeight: Platform.OS === 'android' ? 17 : 19, fontWeight: '600', color: '#7F8C8D', textAlign: 'center' },
  periodTabTextActive: { color: '#FFFFFF' },
  cycleFilterContainer: { marginHorizontal: Platform.OS === 'android' ? 18 : 20, marginBottom: Platform.OS === 'android' ? 12 : 14 },
  summaryContainer: { marginHorizontal: Platform.OS === 'android' ? 18 : 20, marginBottom: Platform.OS === 'android' ? 16 : 18, backgroundColor: '#FFFFFF', borderRadius: Platform.OS === 'android' ? 14 : 16, paddingHorizontal: Platform.OS === 'android' ? 16 : 18, paddingVertical: Platform.OS === 'android' ? 8 : 10, borderWidth: 1, borderColor: '#DCE6EC' },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: Platform.OS === 'android' ? 10 : 12 },
  summaryRowLabel: { fontSize: Platform.OS === 'android' ? 12 : 13, fontWeight: '700', color: '#6B7F8E', textTransform: 'uppercase', letterSpacing: 0.5 },
  summaryRowAmount: { fontSize: Platform.OS === 'android' ? 18 : 20, fontWeight: '700' },
  balanceWarning: { color: '#e74c3c', fontSize: 14, lineHeight: 21, marginTop: 8 },
  summaryDivider: { height: 1, backgroundColor: '#ECF0F1' },
  tabContainer: { flexDirection: 'row', marginHorizontal: Platform.OS === 'android' ? 18 : 20, marginBottom: Platform.OS === 'android' ? 18 : 20, backgroundColor: '#FFFFFF', borderRadius: Platform.OS === 'android' ? 10 : 12, padding: 4, shadowColor: '#dce8f2', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: Platform.OS === 'android' ? 10 : 12, borderRadius: Platform.OS === 'android' ? 7 : 8, gap: Platform.OS === 'android' ? 5 : 6 },
  tabActive: { backgroundColor: '#EBF5FB' },
  tabText: { fontSize: Platform.OS === 'android' ? 12 : 13, fontWeight: '600', color: '#95A5A6' },
  tabTextActive: { color: '#3498DB' },
  chartCard: { marginHorizontal: Platform.OS === 'android' ? 18 : 20, marginBottom: Platform.OS === 'android' ? 14 : 16, backgroundColor: '#FFFFFF', borderRadius: Platform.OS === 'android' ? 14 : 16, padding: Platform.OS === 'android' ? 18 : 20, borderWidth: 1, borderColor: '#DCE6EC' },
  chartTitle: { fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '700', color: '#2C3E50', marginBottom: Platform.OS === 'android' ? 14 : 16 },
  monthlyCardsScroll: { marginBottom: Platform.OS === 'android' ? 18 : 20 },
  monthlyCardsContainer: { flexDirection: 'row', gap: Platform.OS === 'android' ? 10 : 12, paddingRight: Platform.OS === 'android' ? 18 : 20 },
  monthCard: { width: Platform.OS === 'android' ? 260 : 280, backgroundColor: '#F8FAFB', borderRadius: Platform.OS === 'android' ? 14 : 16, padding: Platform.OS === 'android' ? 14 : 16, borderWidth: 1, borderColor: '#ECF0F1' },
  monthCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Platform.OS === 'android' ? 14 : 16 },
  monthCardMonth: { fontSize: Platform.OS === 'android' ? 16 : 18, fontWeight: '700', color: '#2C3E50' },
  monthCardBody: { gap: Platform.OS === 'android' ? 10 : 12 },
  amountRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  amountLabel: { flexDirection: 'row', alignItems: 'center', gap: Platform.OS === 'android' ? 7 : 8 },
  amountDot: { width: Platform.OS === 'android' ? 7 : 8, height: Platform.OS === 'android' ? 7 : 8, borderRadius: 4 },
  amountLabelText: { fontSize: Platform.OS === 'android' ? 12 : 13, color: '#7F8C8D', fontWeight: '500' },
  amountValue: { fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '600', color: '#2C3E50' },
  dividerLine: { height: 1, backgroundColor: '#E0E0E0', marginVertical: 4 },
  profitRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: Platform.OS === 'android' ? 7 : 8 },
  profitLabel: { fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '700', color: '#2C3E50' },
  profitValue: { fontSize: Platform.OS === 'android' ? 16 : 18, fontWeight: '700' },
  profitPositive: { color: '#27AE60' },
  profitNegative: { color: '#E74C3C' },
  monthCardFooter: { marginTop: Platform.OS === 'android' ? 14 : 16, gap: Platform.OS === 'android' ? 7 : 8 },
  progressBar: { height: Platform.OS === 'android' ? 5 : 6, backgroundColor: '#E0E0E0', borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  progressText: { fontSize: Platform.OS === 'android' ? 10 : 11, color: '#95A5A6', fontWeight: '500' },
  performanceSummary: { flexDirection: 'row', backgroundColor: '#F8FAFB', borderRadius: Platform.OS === 'android' ? 10 : 12, padding: Platform.OS === 'android' ? 14 : 16, marginTop: 4 },
  summaryMetric: { flex: 1, alignItems: 'center', gap: Platform.OS === 'android' ? 7 : 8 },
  summaryMetricLabel: { fontSize: Platform.OS === 'android' ? 11 : 12, color: '#7F8C8D', fontWeight: '500' },
  summaryMetricValue: { fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '700', color: '#2C3E50', textAlign: 'center' },
  summaryDividerVertical: { width: 1, backgroundColor: '#E0E0E0', marginHorizontal: Platform.OS === 'android' ? 14 : 16 },
  emptyChart: { alignItems: 'center', paddingVertical: Platform.OS === 'android' ? 35 : 40 },
  emptyChartText: { fontSize: Platform.OS === 'android' ? 13 : 14, color: '#BDC3C7', marginTop: Platform.OS === 'android' ? 10 : 12, fontWeight: '500' },
  legend: { marginTop: Platform.OS === 'android' ? 14 : 16, gap: Platform.OS === 'android' ? 7 : 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Platform.OS === 'android' ? 9 : 10 },
  legendDot: { width: Platform.OS === 'android' ? 10 : 12, height: Platform.OS === 'android' ? 10 : 12, borderRadius: 6 },
  legendLabel: { flex: 1, fontSize: Platform.OS === 'android' ? 12 : 13, color: '#34495E', fontWeight: '500' },
  legendValue: { fontSize: Platform.OS === 'android' ? 12 : 13, color: '#7F8C8D', fontWeight: '600' },
  sectionCard: { marginHorizontal: Platform.OS === 'android' ? 18 : 20, marginBottom: Platform.OS === 'android' ? 14 : 16, backgroundColor: '#FFFFFF', borderRadius: Platform.OS === 'android' ? 14 : 16, padding: Platform.OS === 'android' ? 18 : 20, borderWidth: 1, borderColor: '#DCE6EC' },
  sectionTitle: { fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '700', color: '#2C3E50', marginBottom: Platform.OS === 'android' ? 14 : 16 },
  topItem: { flexDirection: 'row', alignItems: 'center', marginBottom: Platform.OS === 'android' ? 10 : 12, padding: Platform.OS === 'android' ? 10 : 12, backgroundColor: '#F8FAFB', borderRadius: Platform.OS === 'android' ? 9 : 10 },
  topRank: { width: Platform.OS === 'android' ? 30 : 32, height: Platform.OS === 'android' ? 30 : 32, borderRadius: 16, backgroundColor: '#3498DB', justifyContent: 'center', alignItems: 'center', marginRight: Platform.OS === 'android' ? 10 : 12 },
  topRankText: { fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '700', color: '#FFFFFF' },
  topInfo: { flex: 1 },
  topName: { fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '600', color: '#2C3E50', marginBottom: 2 },
  topCategory: { fontSize: Platform.OS === 'android' ? 11 : 12, color: '#7F8C8D' },
  topAmount: { fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '700', color: '#3498DB' },
  breakdownRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Platform.OS === 'android' ? 14 : 16 },
  breakdownCategory: { fontSize: Platform.OS === 'android' ? 12 : 13, fontWeight: '600', color: '#34495E', width: Platform.OS === 'android' ? 95 : 100 },
  breakdownRight: { flex: 1, gap: 4 },
  breakdownBar: { height: Platform.OS === 'android' ? 5 : 6, backgroundColor: '#ECF0F1', borderRadius: 3, overflow: 'hidden' },
  breakdownFill: { height: '100%', borderRadius: 3 },
  breakdownAmount: { fontSize: Platform.OS === 'android' ? 11 : 12, color: '#7F8C8D', fontWeight: '600', textAlign: 'right' },
  ledgerSection: { paddingHorizontal: Platform.OS === 'android' ? 18 : 20, paddingBottom: Platform.OS === 'android' ? 28 : 32 },
  ledgerHeader: { marginBottom: Platform.OS === 'android' ? 14 : 16 },
  ledgerTitle: { fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '700', color: '#2C3E50', marginBottom: Platform.OS === 'android' ? 10 : 12 },
  filterScroll: { marginTop: Platform.OS === 'android' ? 7 : 8 },
  filterPill: { paddingHorizontal: Platform.OS === 'android' ? 14 : 16, paddingVertical: Platform.OS === 'android' ? 7 : 8, backgroundColor: '#F8FAFB', borderRadius: Platform.OS === 'android' ? 18 : 20, marginRight: Platform.OS === 'android' ? 7 : 8, borderWidth: 1, borderColor: '#ECF0F1' },
  filterPillActive: { backgroundColor: '#3498DB', borderColor: '#3498DB' },
  filterPillText: { fontSize: Platform.OS === 'android' ? 11 : 12, fontWeight: '600', color: '#7F8C8D' },
  filterPillTextActive: { color: '#FFFFFF' },
  ledgerItem: { backgroundColor: '#FFFFFF', borderRadius: Platform.OS === 'android' ? 10 : 12, padding: Platform.OS === 'android' ? 14 : 16, marginBottom: Platform.OS === 'android' ? 10 : 12, borderWidth: 1, borderColor: '#DCE6EC' },
  ledgerLeft: { flex: 1, marginRight: Platform.OS === 'android' ? 10 : 12, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Platform.OS === 'android' ? 5 : 6 },
  categoryPill: { alignSelf: 'flex-start', paddingHorizontal: Platform.OS === 'android' ? 9 : 10, paddingVertical: 4, borderRadius: Platform.OS === 'android' ? 5 : 6 },
  expensePill: { backgroundColor: '#FADBD8' },
  revenuePill: { backgroundColor: '#D5F4E6' },
  categoryPillText: { fontSize: Platform.OS === 'android' ? 9 : 10, fontWeight: '700', color: '#2C3E50', textTransform: 'uppercase', letterSpacing: 0.5 },
  ledgerItemName: { fontSize: Platform.OS === 'android' ? 14 : 15, fontWeight: '600', color: '#2C3E50', width: '100%', marginTop: 4 },
  ledgerAmount: { fontSize: Platform.OS === 'android' ? 16 : 18, fontWeight: '700' },
  expenseColor: { color: '#E74C3C' },
  revenueColor: { color: '#27AE60' },
  ledgerMeta: { flexDirection: 'row', gap: Platform.OS === 'android' ? 14 : 16, marginBottom: Platform.OS === 'android' ? 7 : 8, marginTop: Platform.OS === 'android' ? 7 : 8 },
  ledgerMetaText: { fontSize: Platform.OS === 'android' ? 11 : 12, color: '#95A5A6', fontWeight: '500' },
  ledgerReference: { fontSize: Platform.OS === 'android' ? 11 : 12, color: '#7F8C8D', fontStyle: 'italic', marginBottom: 4 },
  ledgerFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Platform.OS === 'android' ? 7 : 8, paddingTop: Platform.OS === 'android' ? 10 : 12, borderTopWidth: 1, borderTopColor: '#ECF0F1' },
  ledgerAddedBy: { fontSize: Platform.OS === 'android' ? 10 : 11, color: '#95A5A6', fontWeight: '500' },
  ledgerActions: { flexDirection: 'row', gap: Platform.OS === 'android' ? 10 : 12 },
  iconButton: { padding: Platform.OS === 'android' ? 5 : 6 },
  iconButtonDisabled: { opacity: 0.3 },
  emptyState: { alignItems: 'center', paddingVertical: Platform.OS === 'android' ? 50 : 60 },
  emptyStateText: { fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '600', color: '#7F8C8D', marginTop: Platform.OS === 'android' ? 14 : 16 },
  emptyStateSubtext: { fontSize: Platform.OS === 'android' ? 12 : 13, color: '#BDC3C7', marginTop: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(44, 62, 80, 0.7)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#FFFFFF', borderTopLeftRadius: Platform.OS === 'android' ? 20 : 24, borderTopRightRadius: Platform.OS === 'android' ? 20 : 24, maxHeight: '92%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Platform.OS === 'android' ? 18 : 20, paddingVertical: Platform.OS === 'android' ? 15 : 16, borderBottomWidth: 1, borderBottomColor: '#ECF0F1' },
  modalTitle: { fontSize: Platform.OS === 'android' ? 18 : 20, fontWeight: '700', color: '#2C3E50' },
  formContent: { paddingHorizontal: Platform.OS === 'android' ? 18 : 20, paddingTop: Platform.OS === 'android' ? 15 : 16 },
  formGroup: { marginBottom: Platform.OS === 'android' ? 13 : 14 },
  formLabel: { fontSize: Platform.OS === 'android' ? 12 : 13, fontWeight: '600', color: '#34495E', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 },
  formInput: { backgroundColor: '#F8FAFB', borderWidth: 1, borderColor: '#ECF0F1', borderRadius: Platform.OS === 'android' ? 9 : 10, paddingHorizontal: Platform.OS === 'android' ? 12 : 13, paddingVertical: Platform.OS === 'android' ? 10 : 11, fontSize: Platform.OS === 'android' ? 14 : 15, color: '#2C3E50' },
  formTextArea: { height: Platform.OS === 'android' ? 90 : 100, textAlignVertical: 'top' },
  categoryScroll: { marginTop: 0 },
  categoryOption: { paddingHorizontal: Platform.OS === 'android' ? 13 : 14, paddingVertical: Platform.OS === 'android' ? 8 : 9, backgroundColor: '#F8FAFB', borderRadius: Platform.OS === 'android' ? 9 : 10, marginRight: Platform.OS === 'android' ? 7 : 8, borderWidth: 1, borderColor: '#ECF0F1' },
  categoryOptionActive: { backgroundColor: '#3498DB', borderColor: '#3498DB' },
  categoryOptionText: { fontSize: Platform.OS === 'android' ? 12 : 13, fontWeight: '600', color: '#7F8C8D' },
  categoryOptionTextActive: { color: '#FFFFFF' },
  allocationHint: { marginTop: 7, color: '#60798A', fontSize: 11, lineHeight: 16, fontWeight: '600' },
  paymentOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  paymentOption: { flex: 1, flexBasis: 0, minWidth: 0, minHeight: Platform.OS === 'android' ? 44 : 48, paddingHorizontal: 4, paddingVertical: Platform.OS === 'android' ? 8 : 9, backgroundColor: '#F8FAFB', borderRadius: Platform.OS === 'android' ? 9 : 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#ECF0F1' },
  paymentOptionActive: { backgroundColor: '#3498DB', borderColor: '#3498DB' },
  paymentOptionText: { fontSize: Platform.OS === 'android' ? 11 : 12, fontWeight: '600', color: '#7F8C8D', textAlign: 'center' },
  paymentOptionTextActive: { color: '#FFFFFF' },
  submitButton: { flexDirection: 'row', backgroundColor: '#3498DB', padding: Platform.OS === 'android' ? 14 : 16, borderRadius: Platform.OS === 'android' ? 10 : 12, alignItems: 'center', justifyContent: 'center', marginTop: Platform.OS === 'android' ? 7 : 8, marginBottom: Platform.OS === 'android' ? 28 : 32, gap: Platform.OS === 'android' ? 7 : 8, shadowColor: '#3498DB', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  submitButtonDisabled: { opacity: 0.6 },
  submitButtonText: { color: '#FFFFFF', fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '700' },
});
