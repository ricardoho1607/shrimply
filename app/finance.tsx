import { FARM_HEADER_OVERLAP, farmEdgeStyles } from './components/FarmEdgeGradient';
import { farmSurfaceColors } from '../constants/Colors';
import FarmActionMenu from './components/FarmActionMenu';
import FarmCompactFilter from './components/FarmCompactFilter';
import FarmModal from './components/FarmModal';
import FarmModalBackdrop from './components/FarmModalBackdrop';
import FarmPageHeader, { FarmHeaderButton, farmPageStyles } from './components/FarmPageHeader';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';
import { getUserErrorMessage } from '../shared/userError';
import { AppAlert as Alert } from '../components/alerts/appAlert';
import { useSaveOperation } from '../shared/useSaveOperation';
import { isSourceLinkedFinance, isSupplierReturn, monetaryValue, outstandingPayment } from '../shared/financeIntegrity';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { memo, useCallback, useState, useEffect, useMemo, useRef } from 'react';
import { FlatList, View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Platform, StatusBar, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useCurrency } from '../context/CurrencyContext';
import { financeService, type Expense, type ExpenseInput } from './services/financeService';
import { revenueService, type Revenue } from './services/revenueService';
import { isWorkspaceOnline, loadOfflineCollectionWithMutations } from './services/offlineWorkspace';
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

const PERIOD_OPTIONS = ['Today', 'Last 7 Days', 'This Month', 'All Time'] as const;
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

const ExpensePieChart = ({ data }: { data: ExpensePieDatum[] }) => {
  const total = data.reduce((sum, item) => sum + item.population, 0);
  const radius = 80;
  const center = 100;

  return (
    <Svg
      width="100%"
      height={160}
      viewBox="0 0 200 200"
      accessible
      accessibilityLabel="Expense distribution chart"
      accessibilityRole="image"
    >
      {data.map((item, index) => {
        const startAngle = total > 0 ? data.slice(0, index).reduce((sum, previous) => sum + previous.population, 0) / total * 360 : 0;
        const sweepAngle = total > 0 ? (item.population / total) * 360 : 0;
        const endAngle = startAngle + sweepAngle;
        const slicePath = createPieSlicePath(center, center, radius, startAngle, endAngle);
        return sweepAngle >= 359.999
          ? <Circle key={item.name} cx={center} cy={center} r={radius} fill={item.color} />
          : <Path key={item.name} d={slicePath} fill={item.color} />;
      })}
    </Svg>
  );
};

type FormData = {
  date: string; category: string; item: string; amount: string; paymentType: string;
  reference: string; linkedInventory: string; notes: string; cycleId: string;
};

type LedgerItemCardProps = {
  item: Expense | Revenue;
  original: Expense | Revenue;
  type: 'expense' | 'revenue';
  categoryText: string;
  generalLabel: string;
  editLabel: string;
  deleteLabel: string;
  balanceDueLabel: string;
  canManageFinance: boolean;
  allocationCopy: ReturnType<typeof getFinanceAllocationCopy>;
  formatCurrency: (value: number) => string;
  onRecordPayment: (original: Expense | Revenue, type: 'expense' | 'revenue', hasSupplierCredit: boolean) => void;
  onEdit: (type: 'expense' | 'revenue', original: Expense | Revenue) => void;
  onDelete: (type: 'expense' | 'revenue', original: Expense | Revenue) => void;
};

const LedgerItemCard = memo(function LedgerItemCard({
  item,
  original,
  type,
  categoryText,
  generalLabel,
  editLabel,
  deleteLabel,
  balanceDueLabel,
  canManageFinance,
  allocationCopy,
  formatCurrency,
  onRecordPayment,
  onEdit,
  onDelete,
}: LedgerItemCardProps) {
  const isSynced = isSourceLinkedFinance(original);
  const hasSupplierCredit = type === 'expense' && Boolean((original as Expense).supplierReturnApplied);
  const canRecordPayment = !isSupplierReturn(original) && (!hasSupplierCredit || outstandingPayment(original) > 0);

  return (
    <View style={styles.ledgerItem}>
      <View style={styles.ledgerHeader}>
        <View style={styles.ledgerLeft}>
          <View style={styles.categoryPill}>
            <Text style={styles.categoryPillText}>{categoryText}</Text>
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
          <Ionicons name="repeat-outline" size={12} color="#95A5A6" /> {item.cycleName || ((item as Expense).pondAllocations?.length ? allocationCopy.production : generalLabel)}
        </Text>
      </View>
      {'billAmount' in item && <Text style={styles.ledgerMetaText}>{allocationCopy.billTotal}: {formatCurrency(Number(item.billAmount))}</Text>}
      {hasSupplierCredit && <Text style={styles.ledgerMetaText}>{balanceDueLabel} · {formatCurrency(outstandingPayment(original))}</Text>}
      {type === 'expense' && <FinanceAllocationBreakdown rows={(item as Expense).pondAllocations || []} copy={allocationCopy} formatCurrency={formatCurrency} />}
      {item.reference && !isSynced && <Text style={styles.ledgerReference}>Ref: {item.reference}</Text>}
      <View style={styles.ledgerFooter}>
        <Text style={styles.ledgerAddedBy}>{item.addedByName}</Text>
        {canManageFinance && <View style={styles.ledgerActions}>
          {canRecordPayment && (
            <TouchableOpacity accessibilityRole="button" style={styles.recordPaymentButton} onPress={() => onRecordPayment(original, type, hasSupplierCredit)}>
              <Text style={{ color: '#0F4C75' }}>Record payment</Text>
            </TouchableOpacity>
          )}
          <FarmHeaderButton icon="create-outline" label={editLabel} disabled={isSynced} onPress={() => onEdit(type, original)} />
          <FarmHeaderButton icon="trash-outline" label={deleteLabel} color={farmSurfaceColors.danger} disabled={isSynced} onPress={() => onDelete(type, original)} />
        </View>}
      </View>
    </View>
  );
});

export default function FinancePage() {
  const router = useRouter();
  const { user, company } = useAuth();
  const { t } = useLanguage();
  const hasFinanceAccess = hasFarmPermission(user, 'viewFinance', company?.ownerId);
  const companyId = company?.id;
  const goBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [router]);

  useEffect(() => {
    if (hasFinanceAccess && companyId) return;
    if (!hasFinanceAccess) {
      Alert.alert(t.finance?.accessDenied || 'Access Denied', t.finance?.noPermission || 'You do not have permission to view finance data.');
    } else {
      Alert.alert('Error', 'No company found. Please set up your company first.');
    }
    goBack();
  }, [hasFinanceAccess, companyId, goBack, t.finance]);

  if (!user?.uid || !companyId || !hasFinanceAccess) return null;
  return <FinanceWorkspace key={JSON.stringify([user.uid, companyId])} goBack={goBack} />;
}

function FinanceWorkspace({ goBack }: { goBack: () => void }) {
  const router = useRouter();
  const { user, company } = useAuth();
  const companyId = company?.id;
  const timeZone = company?.timeZone;
  const { t, currentLanguage } = useLanguage();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const monthCardWidth = Math.min(Platform.OS === 'android' ? 260 : 280, Math.max(160, width - 84));
  const allocationCopy = useMemo(() => getFinanceAllocationCopy(currentLanguage), [currentLanguage]);
  const categoryLabel = useCallback((category: string) => (
    normalizeProductionExpenseCategory(category) === 'Utilities'
      ? (t.finance?.utilities || 'Utilities')
      : productionExpenseLabel(category, allocationCopy)
  ), [t.finance?.utilities, allocationCopy]);
  const { formatCurrency: displayCurrency, currencyConfig } = useCurrency();
  const formatCurrency = useCallback((value: number) => Number.isFinite(value) ? displayCurrency(value) : 'N/A', [displayCurrency]);
  const { cycles, ponds } = usePondStore(useShallow((state) => ({
    cycles: state.cycles,
    ponds: state.ponds,
  })));
  const activeCycles = useMemo(() => getOpenFinanceCycles(cycles), [cycles]);
  const initializeInventory = useFeedAdditiveStore(state => state.initializeForCompany);

  const CATEGORIES = [
    t.financeCycle.general,
    t.inventory?.feeds || 'Feed',
    t.inventory?.additives || 'Pond Additives',
    'Salary', 'Consumption', 'Diesel', 'Petrol', 'Seed / PL',
    t.finance?.repairs || 'Repairs',
    t.finance?.utilities || 'Utilities',
    t.finance?.miscellaneous || 'Miscellaneous', 'Equipment', 'Property', 'Infrastructure', 'Interest', 'Taxes', 'Loan Payment', 'Owner Withdrawal', 'Dividend'
  ];
  const expenseCategoryOptions = [
    { value: null, label: t.finance?.all || 'All' },
    ...CATEGORIES.map(value => ({ value, label: categoryLabel(value) })),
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
  const [headerHeight, setHeaderHeight] = useState(0);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formType, setFormType] = useState<'expense' | 'revenue'>('expense');
  const [selectedPeriod, setSelectedPeriod] = useState<typeof PERIOD_OPTIONS[number]>('Today');
  const [cycleScope, setCycleScope] = useState('all');
  const [filterCategory, setFilterCategory] = useState<string | null>(null);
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
  const [plQuantities, setPlQuantities] = useState<Record<string, string | number>>({});
  const [fixedAllocationPonds, setFixedAllocationPonds] = useState<ExpensePond[] | null>(null);
  const allocationMethod = formType === 'expense' ? productionAllocationMethod(formData.category) : null;
  const financePonds = useMemo(
    () => ponds.map(pond => ({ ...pond, cycleName: pond.cycleName || cycles.find(cycle => cycle.id === pond.cycleId)?.cycleName })),
    [ponds, cycles],
  );
  const activeAreaPonds = useMemo(
    () => (showForm ? (fixedAllocationPonds || getActiveExpensePonds(financePonds, cycles, formData.date, company?.timeZone)) : []),
    [showForm, fixedAllocationPonds, financePonds, cycles, formData.date, company?.timeZone],
  );
  const selectablePlPonds = useMemo(() => {
    if (!showForm) return [];
    const list = [...getPlExpensePonds(financePonds, cycles, formData.date, company?.timeZone)];
    fixedAllocationPonds?.forEach(pond => {
      const index = list.findIndex(row => row.id === pond.id);
      if (index < 0) list.push(pond);
      else list[index] = pond;
    });
    return list;
  }, [showForm, financePonds, cycles, formData.date, company?.timeZone, fixedAllocationPonds]);
  const plTargets = useMemo(() => {
    if (!showForm || selectedPlIds.length === 0) return [];
    const byId = new Map(selectablePlPonds.map(pond => [pond.id, pond]));
    return selectedPlIds.map(id => byId.get(id)).filter((pond): pond is ExpensePond => Boolean(pond));
  }, [showForm, selectedPlIds, selectablePlPonds]);
  const allocationDecimals = editingExpense?.allocationDecimalPlaces ?? currencyConfig.decimalPlaces;
  const allocationPreview = useMemo(() => {
    if (!showForm) {
      return { allocations: [], totalBasis: 0, rate: 0, blockCount: 0, error: null } as ReturnType<typeof buildProductionAllocation>;
    }
    const preview = buildProductionAllocation(
      Number(formData.amount),
      allocationMethod || 'active_pond_area',
      allocationMethod === 'pl_quantity' ? plTargets : activeAreaPonds,
      plQuantities,
      allocationDecimals,
    );
    if (allocationMethod === 'pl_quantity' && plTargets.length !== selectedPlIds.length) {
      return { ...preview, error: 'noPonds' as const };
    }
    return preview;
  }, [showForm, formData.amount, allocationMethod, plTargets, activeAreaPonds, plQuantities, allocationDecimals, selectedPlIds.length]);

  const canManageFinance = hasFarmPermission(user, 'manageFinance', company?.ownerId);

  useFocusEffect(useCallback(() => () => setAddMenuOpen(false), [setAddMenuOpen]));

  const closeAddMenu = useCallback(() => setAddMenuOpen(false), [setAddMenuOpen]);

  const getTranslatedPeriod = (period: typeof PERIOD_OPTIONS[number]) => {
    switch (period) {
      case 'Today': return t.finance?.today || 'Today';
      case 'Last 7 Days': return t.finance?.thisWeek || 'Last 7 Days';
      case 'This Month': return t.finance?.thisMonth || 'This Month';
      case 'All Time': return t.finance?.allTime || 'All Time';
      default: return period;
    }
  };

  const expensesSnapshotRef = useRef(false);
  const revenuesSnapshotRef = useRef(false);
  const initialExpensesRef = useRef(expenses);
  const initialRevenuesRef = useRef(revenues);

  useEffect(() => {
    if (expenses !== initialExpensesRef.current) expensesSnapshotRef.current = true;
    if (revenues !== initialRevenuesRef.current) revenuesSnapshotRef.current = true;
    if (loading && expensesSnapshotRef.current && revenuesSnapshotRef.current) {
      setLoading(false);
    }
  }, [expenses, revenues, loading]);

  useEffect(() => {
    if (!companyId) return;
    let active = true;
    const userId = user?.uid;
    if (userId) {
      void Promise.all([
        loadOfflineCollectionWithMutations<Expense>(userId, companyId, 'finance-expenses', ['companies', companyId, 'expenses']),
        loadOfflineCollectionWithMutations<Revenue>(userId, companyId, 'finance-revenues', ['companies', companyId, 'revenues']),
        isWorkspaceOnline(),
      ]).then(([cachedExpenses, cachedRevenues, online]) => {
        if (!active) return;
        const normalizedExpenses = cachedExpenses
          .filter(row => !row.voided)
          .map(row => ({ ...row, amount: monetaryValue(row.amount) ?? Number.NaN }))
          .sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0));
        const normalizedRevenues = cachedRevenues
          .filter(row => !row.voided)
          .map(row => ({ ...row, amount: monetaryValue(row.amount) ?? Number.NaN }))
          .sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0));
        if (!expensesSnapshotRef.current && (normalizedExpenses.length > 0 || !online)) {
          setExpenses(normalizedExpenses);
        }
        if (!revenuesSnapshotRef.current && (normalizedRevenues.length > 0 || !online)) {
          setRevenues(normalizedRevenues);
        }
        if (normalizedExpenses.length > 0 || normalizedRevenues.length > 0 || !online) {
          setLoading(false);
        }
      }).catch(error => {
        console.error('Failed to hydrate offline finance cache:', error);
      });
    }
    const stopInventory = initializeInventory(companyId, timeZone);
    const onLedgerError = (error: Error) => {
      console.error('Finance listener:', error);
      if (active) setLoading(false);
    };
    const stopExpenses = financeService.subscribe(companyId, setExpenses, onLedgerError);
    const stopRevenues = revenueService.subscribe(companyId, setRevenues, onLedgerError);
    return () => {
      active = false;
      stopExpenses();
      stopRevenues();
      stopInventory?.();
    };
  }, [companyId, timeZone, user?.uid, initializeInventory]);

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
    } catch (error: any) {
      console.error('Failed to save finance data:', error);
      Alert.alert('Error', 'Failed to save data. Please try again.');
    } finally {
      save.release();
      setSubmitting(false);
    }
  };

  const handleEdit = useCallback((type: 'expense' | 'revenue', item: Expense | Revenue) => {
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
    setSelectedPlIds(allocation?.allocationMethod === 'pl_quantity' ? allocation.pondAllocations?.map(row => row.pondId) || [] : []);
    setPlQuantities(Object.fromEntries((allocation?.pondAllocations || []).filter(row => row.plQuantity !== undefined).map(row => [row.pondId, row.plQuantity!])));
    if (isExpense) setEditingExpense(item as Expense);
    else setEditingRevenue(item as Revenue);
    setFormType(type);
    setShowForm(true);
  }, [canManageFinance, save, t.finance]);

  const handleDelete = useCallback(async (type: 'expense' | 'revenue', item: Expense | Revenue) => {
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
            } catch (error: any) {
              console.error(`Failed to delete ${type}:`, error);
              Alert.alert('Error', `Failed to delete ${type}. Please try again.`);
            }
          },
        },
      ]
    );
  }, [canManageFinance, company?.id, t.finance]);

  const resetForm = (type = formType) => {
    setFormData({
      date: getFarmDateKey(new Date(), company?.timeZone),
      category: type === 'expense' ? CATEGORIES[0] : REVENUE_CATEGORIES[0],
      item: '', amount: '', paymentType: TRANSLATED_PAYMENT_TYPES[0], reference: '', linkedInventory: '', notes: '',
      cycleId: cycleScope === 'all' ? (activeCycles[0]?.id || '') : cycleScope,
    });
    setSelectedPlIds([]); setPlQuantities({}); setFixedAllocationPonds(null);
    setEditingExpense(null);
    setEditingRevenue(null);
  };

  const openEntryForm = (type: 'expense' | 'revenue') => {
    setAddMenuOpen(false);
    if (!canManageFinance || !save.reset()) return;
    resetForm(type);
    setFormType(type);
    setShowForm(true);
  };

  const closeForm = () => {
    if (!save.reset()) return;
    resetForm();
    setShowForm(false);
  };

  const getFilteredData = useCallback(<T extends { date: string; category?: string; cycleId?: string; amount: number; pondAllocations?: ExpenseAllocationLink[] }>(data: T[], useCategory = true) => {
    const period = selectedPeriod === 'Today'
      ? 'today'
      : selectedPeriod === 'Last 7 Days'
        ? 'week'
        : selectedPeriod === 'This Month'
          ? 'month'
          : 'all';
    const { startDateKey, endDateKey } = getFarmPeriodDateKeys(period, new Date(), company?.timeZone);
    const scoped = cycleScope === 'all' ? data : scopeExpenseRecords(data, cycleScope, ponds);

    let filtered = selectedPeriod === 'All Time'
      ? scoped
      : scoped.filter(item => isDateKeyInRange(item.date, startDateKey, endDateKey, company?.timeZone));

    if (useCategory && filterCategory !== null) {
      const normalizedFilter = normalizeProductionExpenseCategory(filterCategory);
      filtered = filtered.filter(item => normalizeProductionExpenseCategory(item.category || '') === normalizedFilter);
    }
    return filtered;
  }, [selectedPeriod, company?.timeZone, cycleScope, ponds, filterCategory]);

  const filteredExpenses = useMemo(() => getFilteredData(expenses), [getFilteredData, expenses]);
  const filteredRevenues = useMemo(() => getFilteredData(revenues, false), [getFilteredData, revenues]);
  const hasAnyRecords = expenses.length > 0 || revenues.length > 0;
  const hasInvalidAmounts = useMemo(
    () => hasAnyRecords && (expenses.some(row => monetaryValue(row.amount) === null) || revenues.some(row => monetaryValue(row.amount) === null)),
    [hasAnyRecords, expenses, revenues],
  );
  const expensesById = useMemo(() => new Map(expenses.map(row => [row.id, row])), [expenses]);

  const expenseTotals = useMemo(() => {
    const total = filteredExpenses.some(row => monetaryValue(row.amount) === null) ? Number.NaN : financeService.calculateTotal(filteredExpenses);
    const byCategory = financeService.getCategoryBreakdown(filteredExpenses);
    const top = financeService.getTopExpenses(filteredExpenses, 3);
    return { total, byCategory, top };
  }, [filteredExpenses]);

  const revenueTotals = useMemo(() => {
    const total = filteredRevenues.some(row => monetaryValue(row.amount) === null) ? Number.NaN : revenueService.calculateTotal(filteredRevenues);
    const byCategory = revenueService.getCategoryBreakdown(filteredRevenues);
    const top = revenueService.getTopRevenues(filteredRevenues, 3);
    return { total, byCategory, top };
  }, [filteredRevenues]);

  const profit = revenueTotals.total - expenseTotals.total;

  const profitLossData = useMemo(() => {
    const scopedExpenses = scopeExpenseRecords(expenses, cycleScope, ponds);
    const scopedRevenues = cycleScope === 'all' ? revenues : revenues.filter(row => row.cycleId === cycleScope);
    if (scopedExpenses.length === 0 && scopedRevenues.length === 0) return null;

    const revenueByMonth = new Map<string, number>();
    const expenseByMonth = new Map<string, number>();
    let earliestTime = Infinity;

    for (const r of scopedRevenues) {
      const ts = new Date(r.date).getTime();
      if (Number.isFinite(ts) && ts < earliestTime) earliestTime = ts;
      const monthKey = typeof r.date === 'string' ? r.date.slice(0, 7) : '';
      if (monthKey.length === 7) {
        revenueByMonth.set(monthKey, (revenueByMonth.get(monthKey) || 0) + r.amount);
      }
    }

    for (const e of scopedExpenses) {
      const ts = new Date(e.date).getTime();
      if (Number.isFinite(ts) && ts < earliestTime) earliestTime = ts;
      const monthKey = typeof e.date === 'string' ? e.date.slice(0, 7) : '';
      if (monthKey.length === 7) {
        expenseByMonth.set(monthKey, (expenseByMonth.get(monthKey) || 0) + e.amount);
      }
    }

    if (!Number.isFinite(earliestTime)) return null;

    const earliestDate = new Date(earliestTime);
    const now = new Date();
    const months: { month: string; revenue: number; expense: number; profit: number }[] = [];
    const currentDate = new Date(earliestDate.getFullYear(), earliestDate.getMonth(), 1);

    while (currentDate <= now) {
      const monthKey = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = currentDate.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      const monthRevenue = revenueByMonth.get(monthKey) || 0;
      const monthExpense = expenseByMonth.get(monthKey) || 0;

      months.push({ month: monthLabel, revenue: monthRevenue, expense: monthExpense, profit: monthRevenue - monthExpense });
      currentDate.setMonth(currentDate.getMonth() + 1);
    }
    return months;
  }, [expenses, revenues, cycleScope, ponds]);

  const expensePieChartData = useMemo(
    () => Object.entries(expenseTotals.byCategory).map(([name, population]) => ({
      name, population, color: COLORS[name] || '#dbe7df',
    })),
    [expenseTotals.byCategory],
  );

  const savePayment = async () => {
    if (!company?.id || !paymentTarget || !canManageFinance || savingPayment) return;
    if (!save.acquire()) return;
    setSavingPayment(true);
    try {
      const payment = { id: save.id(`payment:${paymentTarget.item.id}`), date: paymentDate, amount: Number(paymentAmount) };
      if (paymentTarget.type === 'expense') await financeService.recordPayment(company.id, paymentTarget.item as Expense, payment);
      else await revenueService.recordPayment(company.id, paymentTarget.item as Revenue, payment);
      save.complete();
      setPaymentTarget(null);
    } catch (error) { Alert.alert('Payment not saved', getUserErrorMessage(error, 'Try again')); }
    finally { save.release(); setSavingPayment(false); }
  };

  const handleOpenRecordPayment = useCallback((original: Expense | Revenue, type: 'expense' | 'revenue', hasSupplierCredit: boolean) => {
    setPaymentTarget({ item: original, type });
    setPaymentAmount(hasSupplierCredit ? String(outstandingPayment(original)) : '');
    setPaymentDate(getFarmDateKey(new Date(), company?.timeZone));
  }, [company?.timeZone]);

  const ledgerData = useMemo<Array<Expense | Revenue>>(
    () => (activeTab === 'expenses' ? filteredExpenses : activeTab === 'revenues' ? filteredRevenues : []),
    [activeTab, filteredExpenses, filteredRevenues],
  );

  const ledgerKeyExtractor = useCallback((item: Expense | Revenue) => `${activeTab}:${item.id}`, [activeTab]);

  const balanceDueLabel = currentLanguage === 'id' ? 'Sisa tagihan' : 'Balance due';

  const renderLedgerRow = useCallback(({ item }: { item: Expense | Revenue }) => {
    const type: 'expense' | 'revenue' = activeTab === 'revenues' ? 'revenue' : 'expense';
    const original = type === 'expense' ? expensesById.get(item.id) || item : item;
    return (
      <View style={styles.ledgerSection}>
        <LedgerItemCard
          item={item}
          original={original}
          type={type}
          categoryText={categoryLabel(item.category)}
          generalLabel={t.financeCycle.general}
          editLabel={t.actions.edit}
          deleteLabel={t.actions.delete}
          balanceDueLabel={balanceDueLabel}
          canManageFinance={canManageFinance}
          allocationCopy={allocationCopy}
          formatCurrency={formatCurrency}
          onRecordPayment={handleOpenRecordPayment}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      </View>
    );
  }, [
    activeTab,
    expensesById,
    categoryLabel,
    t.financeCycle.general,
    t.actions.edit,
    t.actions.delete,
    balanceDueLabel,
    canManageFinance,
    allocationCopy,
    formatCurrency,
    handleOpenRecordPayment,
    handleEdit,
    handleDelete,
  ]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.topSafeArea} edges={['top', 'left', 'right']} onLayout={event => setHeaderHeight(event.nativeEvent.layout.height)}>
        <FarmPageHeader
          title={t.finance?.title || 'Finance'}
          onBack={goBack}
          backLabel={t.actions.back}
          right={canManageFinance && (
            <FarmHeaderButton
              icon="add"
              label={t.actions.add}
              expanded={addMenuOpen}
              disabled={savePending}
              onPress={() => setAddMenuOpen(true)}
            />
          )}
        />
      </SafeAreaView>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={farmSurfaceColors.primary} />
          <Text style={styles.loadingText}>{t.finance?.loadingFinance || 'Loading finance data...'}</Text>
        </View>
      ) : (
        <View style={[styles.content, farmEdgeStyles.underHeaderScroll]}>
          <FlatList<Expense | Revenue>
            data={ledgerData}
            keyExtractor={ledgerKeyExtractor}
            renderItem={renderLedgerRow}
            initialNumToRender={10}
            maxToRenderPerBatch={10}
            windowSize={7}
            removeClippedSubviews={Platform.OS === 'android'}
            ListEmptyComponent={activeTab === 'overview' ? undefined : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>{activeTab === 'expenses'
                  ? (t.finance?.noExpenses || 'No expenses found')
                  : (t.finance?.noRevenues || 'No revenues found')}</Text>
              </View>
            )}
            contentContainerStyle={{ paddingTop: FARM_HEADER_OVERLAP + 16, paddingBottom: Math.max(insets.bottom, 16) + 12 }}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={
              <>
                <View style={styles.workspaceNav}>
                  <FarmCompactFilter
                    value={activeTab}
                    onChange={setActiveTab}
                    options={[
                      { value: 'overview', label: t.finance?.overview || 'Overview' },
                      { value: 'revenues', label: t.finance?.revenues || 'Revenue' },
                      { value: 'expenses', label: t.finance?.expenses || 'Expenses' },
                    ]}
                  />
                </View>
                <View style={styles.periodBar} accessibilityRole="tablist">
                  {PERIOD_OPTIONS.map(period => (
                    <TouchableOpacity key={period}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: selectedPeriod === period }}
                      style={[styles.periodOption, selectedPeriod === period && styles.periodOptionSelected]}
                      onPress={() => setSelectedPeriod(period)}>
                      <Text style={[styles.periodLabel, selectedPeriod === period && styles.periodLabelSelected]}>{getTranslatedPeriod(period)}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.cycleFilterContainer}>
                  <View style={styles.cycleFilter}>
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
                  <FarmHeaderButton icon="document-text-outline" label={t.sidebar?.financialReports || 'Financial Reports'} onPress={() => router.push('/financial-reports')} />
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
                  {hasInvalidAmounts && <Text style={styles.balanceWarning}>Some amounts are invalid. Review entries before relying on totals.</Text>}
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
                                  <View key={data.month} style={[styles.monthCard, { width: monthCardWidth }]}>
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
                          <Text style={styles.emptyChartText}>{t.finance?.noDataMonthly || 'No data for monthly performance'}</Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.chartCard}>
                      <Text style={styles.chartTitle}>{t.finance?.expenseDistribution || 'Expense Distribution'}</Text>
                      {expensePieChartData.length > 0 ? (
                        <>
                          <ExpensePieChart data={expensePieChartData} />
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
                    <Text style={styles.ledgerTitle}>{t.finance?.expenseLedger || 'Expense Ledger'}</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
                      {expenseCategoryOptions.map(({ value, label }) => (
                        <TouchableOpacity key={value ?? 'all'}
                          accessibilityRole="button"
                          accessibilityState={{ selected: filterCategory === value }}
                          style={[styles.filterPill, filterCategory === value && styles.filterPillActive]}
                          onPress={() => setFilterCategory(value)}>
                          <Text style={[styles.filterPillText, filterCategory === value && styles.filterPillTextActive]}>{label}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}

                {activeTab === 'revenues' && (
                  <View style={styles.ledgerSection}>
                    <Text style={styles.ledgerTitle}>{t.finance?.revenueLedger || 'Revenue Ledger'}</Text>
                  </View>
                )}
              </>
            }
          />
        </View>
      )}

      <FarmActionMenu
        visible={addMenuOpen && canManageFinance}
        top={headerHeight - 4}
        closeLabel={t.actions.cancel}
        onClose={closeAddMenu}
        actions={[
          { label: t.finance?.addExpense || 'Add Expense', onPress: () => openEntryForm('expense') },
          { label: t.finance?.addRevenue || 'Add Revenue', onPress: () => openEntryForm('revenue') },
        ]}
      />

      <FarmModal visible={Boolean(paymentTarget)} transparent animationType="fade" onRequestClose={() => { if (!save.busy) setPaymentTarget(null); }}>{() => (
        <SafeAreaView style={styles.paymentOverlay}>
          <FarmModalBackdrop />
          <View style={[farmPageStyles.card, styles.paymentCard]}>
            <Text accessibilityRole="header" style={styles.modalTitle}>Record confirmed payment</Text>
            <Text style={styles.paymentItem}>{paymentTarget?.item.item}</Text>
            <TextInput
              accessibilityLabel="Payment amount"
              placeholder="Amount paid or received"
              placeholderTextColor={farmSurfaceColors.mutedText}
              keyboardType="decimal-pad"
              value={paymentAmount}
              onChangeText={setPaymentAmount}
              style={styles.formInput}
            />
            <TextInput
              accessibilityLabel="Payment date"
              placeholder="YYYY-MM-DD"
              placeholderTextColor={farmSurfaceColors.mutedText}
              value={paymentDate}
              onChangeText={setPaymentDate}
              style={styles.formInput}
            />
            <TouchableOpacity
              accessibilityRole="button"
              disabled={savingPayment}
              onPress={savePayment}
              style={[farmPageStyles.primaryButton, savingPayment && styles.submitButtonDisabled]}
            >
              <Text style={farmPageStyles.primaryButtonText}>{savingPayment ? 'Saving…' : 'Save payment'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              disabled={savePending}
              onPress={() => { if (!save.busy) setPaymentTarget(null); }}
              style={[farmPageStyles.secondaryButton, savePending && styles.submitButtonDisabled]}
            >
              <Text style={farmPageStyles.secondaryButtonText}>{t.actions.cancel}</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      )}</FarmModal>
      <FarmModal visible={showForm} animationType="slide" transparent onRequestClose={closeForm}>{() => (
        <View style={styles.modalOverlay}>
          <FarmModalBackdrop />
          <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.modalContent} pointerEvents={savePending ? 'none' : 'auto'}>
            <View style={styles.modalHeader}>
              <Text accessibilityRole="header" style={styles.modalTitle}>
                {formType === 'expense'
                  ? (editingExpense ? t.finance?.editExpense || 'Edit Expense' : t.finance?.addExpense || 'Add Expense')
                  : (editingRevenue ? t.finance?.editRevenue || 'Edit Revenue' : t.finance?.addRevenue || 'Add Revenue')}
              </Text>
              <FarmHeaderButton
                icon="close"
                label={t.actions.cancel}
                disabled={save.busy}
                onPress={closeForm}
              />
            </View>

            <ScrollView style={styles.formContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={styles.formGroup}>
                <AppDatePicker
                  label={`${t.forms.date} ${t.finance?.required || '*'}`}
                  value={formData.date}
                  maximumDate={new Date()}
                  onChange={(date) => { const dateKey = getFarmDateKey(date, company?.timeZone); if (dateKey !== formData.date) setFixedAllocationPonds(null); setFormData(current => ({ ...current, date: dateKey })); }}
                  cancelLabel={t.actions.cancel}
                  confirmLabel={t.actions.confirm}
                />
              </View>


              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>{t.financeCycle.category} {t.finance?.required || '*'}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
                  {(formType === 'expense' ? CATEGORIES : REVENUE_CATEGORIES).map(cat => (
                    <TouchableOpacity key={cat}
                      accessibilityRole="button"
                      accessibilityState={{ selected: formData.category === cat }}
                      style={[styles.categoryOption, formData.category === cat && styles.categoryOptionActive]}
                      onPress={() => { if (cat !== formData.category) setFixedAllocationPonds(null); setFormData(prev => ({ ...prev, category: cat })); }}>
                      <Text style={[styles.categoryOptionText, formData.category === cat && styles.categoryOptionTextActive]}>{categoryLabel(cat)}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>{t.finance?.itemDescription || 'Item/Description'} {t.finance?.required || '*'}</Text>
                <TextInput style={styles.formInput} value={formData.item}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, item: text }))}
                  placeholder={t.finance?.enterDescription || 'Enter description'} placeholderTextColor={farmSurfaceColors.mutedText} />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>{t.finance?.amountRp || 'Amount (Rp)'} {t.finance?.required || '*'}</Text>
                <TextInput style={styles.formInput} value={formData.amount}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, amount: text }))}
                  placeholder="0" placeholderTextColor={farmSurfaceColors.mutedText} keyboardType="numeric" />
              </View>

              {allocationMethod ? <View style={styles.formGroup}>
                <FinanceAllocationPanel method={allocationMethod} ponds={allocationMethod === 'pl_quantity' ? selectablePlPonds : activeAreaPonds}
                  preview={allocationPreview} selectedIds={selectedPlIds} quantities={plQuantities} onSelection={setSelectedPlIds}
                  onQuantity={(id, value) => setPlQuantities(current => ({ ...current, [id]: value }))}
                  copy={allocationCopy} formatCurrency={formatCurrency} currencySymbol={currencyConfig.symbol}
                  usingSaved={Boolean(fixedAllocationPonds)} onRecalculate={allocationMethod === 'active_pond_area' ? () => setFixedAllocationPonds(null) : undefined} />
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
                      accessibilityRole="button"
                      accessibilityState={{ selected: formData.paymentType === type }}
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
                  placeholder={t.finance?.optional || 'Optional'} placeholderTextColor={farmSurfaceColors.mutedText} />
              </View>

              {formType === 'expense' && (
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>{t.finance?.linkedInventory || 'Linked Inventory'}</Text>
                  <TextInput style={styles.formInput} value={formData.linkedInventory}
                    onChangeText={(text) => setFormData(prev => ({ ...prev, linkedInventory: text }))}
                    placeholder={t.finance?.optional || 'Optional'} placeholderTextColor={farmSurfaceColors.mutedText} />
                </View>
              )}

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>{t.forms.notes}</Text>
                <TextInput style={[styles.formInput, styles.formTextArea]} value={formData.notes}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, notes: text }))}
                  placeholder={t.finance?.additionalNotes || 'Additional notes (optional)'} placeholderTextColor={farmSurfaceColors.mutedText}
                  multiline numberOfLines={4} />
              </View>

              <TouchableOpacity accessibilityRole="button" style={[farmPageStyles.primaryButton, styles.submitButton, submitting && styles.submitButtonDisabled]}
                onPress={handleSubmit} disabled={submitting}>
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={farmPageStyles.primaryButtonText}>{t.actions.save}</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        </View>
      )}</FarmModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: farmSurfaceColors.background },
  topSafeArea: { zIndex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: farmSurfaceColors.background },
  loadingText: { marginTop: Platform.OS === 'android' ? 14 : 16, fontSize: Platform.OS === 'android' ? 14 : 15, color: farmSurfaceColors.mutedText, fontWeight: '500' },
  content: { flex: 1 },
  workspaceNav: { paddingHorizontal: 16, marginBottom: 8 },
  periodBar: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 8, padding: 3, borderWidth: 1, borderColor: farmSurfaceColors.border, borderRadius: 12, backgroundColor: farmSurfaceColors.card },
  periodOption: { flex: 1, minHeight: 34, paddingVertical: 4, justifyContent: 'center', alignItems: 'center', borderRadius: 8 },
  periodOptionSelected: { backgroundColor: farmSurfaceColors.selected },
  periodLabel: { color: farmSurfaceColors.mutedText, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  periodLabelSelected: { color: farmSurfaceColors.text },
  cycleFilterContainer: { marginHorizontal: 16, marginBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  cycleFilter: { flex: 1, minWidth: 0 },
  summaryContainer: { marginHorizontal: Platform.OS === 'android' ? 18 : 20, marginBottom: Platform.OS === 'android' ? 16 : 18, backgroundColor: farmSurfaceColors.card, borderRadius: Platform.OS === 'android' ? 14 : 16, paddingHorizontal: Platform.OS === 'android' ? 16 : 18, paddingVertical: Platform.OS === 'android' ? 8 : 10, borderWidth: 1, borderColor: farmSurfaceColors.border },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: Platform.OS === 'android' ? 10 : 12 },
  summaryRowLabel: { fontSize: Platform.OS === 'android' ? 12 : 13, fontWeight: '700', color: farmSurfaceColors.mutedText, textTransform: 'uppercase', letterSpacing: 0.5 },
  summaryRowAmount: { fontSize: Platform.OS === 'android' ? 18 : 20, fontWeight: '700' },
  balanceWarning: { color: '#e74c3c', fontSize: 14, lineHeight: 21, marginTop: 8 },
  summaryDivider: { height: 1, backgroundColor: farmSurfaceColors.border },
  chartCard: { marginHorizontal: Platform.OS === 'android' ? 18 : 20, marginBottom: Platform.OS === 'android' ? 14 : 16, backgroundColor: farmSurfaceColors.card, borderRadius: Platform.OS === 'android' ? 14 : 16, padding: Platform.OS === 'android' ? 18 : 20, borderWidth: 1, borderColor: farmSurfaceColors.border },
  chartTitle: { fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '700', color: farmSurfaceColors.text, marginBottom: Platform.OS === 'android' ? 14 : 16 },
  monthlyCardsScroll: { marginBottom: Platform.OS === 'android' ? 18 : 20 },
  monthlyCardsContainer: { flexDirection: 'row', gap: Platform.OS === 'android' ? 10 : 12, paddingRight: Platform.OS === 'android' ? 18 : 20 },
  monthCard: { backgroundColor: farmSurfaceColors.inset, borderRadius: Platform.OS === 'android' ? 14 : 16, padding: Platform.OS === 'android' ? 14 : 16, borderWidth: 1, borderColor: farmSurfaceColors.border },
  monthCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Platform.OS === 'android' ? 14 : 16 },
  monthCardMonth: { fontSize: Platform.OS === 'android' ? 16 : 18, fontWeight: '700', color: farmSurfaceColors.text },
  monthCardBody: { gap: Platform.OS === 'android' ? 10 : 12 },
  amountRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  amountLabel: { flexDirection: 'row', alignItems: 'center', gap: Platform.OS === 'android' ? 7 : 8 },
  amountDot: { width: Platform.OS === 'android' ? 7 : 8, height: Platform.OS === 'android' ? 7 : 8, borderRadius: 4 },
  amountLabelText: { fontSize: Platform.OS === 'android' ? 12 : 13, color: farmSurfaceColors.mutedText, fontWeight: '500' },
  amountValue: { fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '600', color: farmSurfaceColors.text },
  dividerLine: { height: 1, backgroundColor: farmSurfaceColors.border, marginVertical: 4 },
  profitRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: Platform.OS === 'android' ? 7 : 8 },
  profitLabel: { fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '700', color: farmSurfaceColors.text },
  profitValue: { fontSize: Platform.OS === 'android' ? 16 : 18, fontWeight: '700' },
  profitPositive: { color: '#27AE60' },
  profitNegative: { color: '#E74C3C' },
  monthCardFooter: { marginTop: Platform.OS === 'android' ? 14 : 16, gap: Platform.OS === 'android' ? 7 : 8 },
  progressBar: { height: Platform.OS === 'android' ? 5 : 6, backgroundColor: farmSurfaceColors.border, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  progressText: { fontSize: Platform.OS === 'android' ? 10 : 11, color: farmSurfaceColors.mutedText, fontWeight: '500' },
  performanceSummary: { flexDirection: 'row', backgroundColor: farmSurfaceColors.inset, borderRadius: Platform.OS === 'android' ? 10 : 12, padding: Platform.OS === 'android' ? 14 : 16, marginTop: 4 },
  summaryMetric: { flex: 1, alignItems: 'center', gap: Platform.OS === 'android' ? 7 : 8 },
  summaryMetricLabel: { fontSize: Platform.OS === 'android' ? 11 : 12, color: farmSurfaceColors.mutedText, fontWeight: '500' },
  summaryMetricValue: { fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '700', color: farmSurfaceColors.text, textAlign: 'center' },
  summaryDividerVertical: { width: 1, backgroundColor: farmSurfaceColors.border, marginHorizontal: Platform.OS === 'android' ? 14 : 16 },
  emptyChart: { alignItems: 'center', paddingVertical: Platform.OS === 'android' ? 35 : 40 },
  emptyChartText: { fontSize: Platform.OS === 'android' ? 13 : 14, color: farmSurfaceColors.mutedText, marginTop: Platform.OS === 'android' ? 10 : 12, fontWeight: '500' },
  legend: { marginTop: Platform.OS === 'android' ? 14 : 16, gap: Platform.OS === 'android' ? 7 : 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Platform.OS === 'android' ? 9 : 10 },
  legendDot: { width: Platform.OS === 'android' ? 10 : 12, height: Platform.OS === 'android' ? 10 : 12, borderRadius: 6 },
  legendLabel: { flex: 1, fontSize: Platform.OS === 'android' ? 12 : 13, color: farmSurfaceColors.secondaryText, fontWeight: '500' },
  legendValue: { fontSize: Platform.OS === 'android' ? 12 : 13, color: farmSurfaceColors.mutedText, fontWeight: '600' },
  sectionCard: { marginHorizontal: Platform.OS === 'android' ? 18 : 20, marginBottom: Platform.OS === 'android' ? 14 : 16, backgroundColor: farmSurfaceColors.card, borderRadius: Platform.OS === 'android' ? 14 : 16, padding: Platform.OS === 'android' ? 18 : 20, borderWidth: 1, borderColor: farmSurfaceColors.border },
  sectionTitle: { fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '700', color: farmSurfaceColors.text, marginBottom: Platform.OS === 'android' ? 14 : 16 },
  topItem: { flexDirection: 'row', alignItems: 'center', marginBottom: Platform.OS === 'android' ? 10 : 12, padding: Platform.OS === 'android' ? 10 : 12, backgroundColor: farmSurfaceColors.inset, borderRadius: Platform.OS === 'android' ? 9 : 10 },
  topRank: { width: Platform.OS === 'android' ? 30 : 32, height: Platform.OS === 'android' ? 30 : 32, borderRadius: 16, backgroundColor: '#3498DB', justifyContent: 'center', alignItems: 'center', marginRight: Platform.OS === 'android' ? 10 : 12 },
  topRankText: { fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '700', color: farmSurfaceColors.onPrimary },
  topInfo: { flex: 1 },
  topName: { fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '600', color: farmSurfaceColors.text, marginBottom: 2 },
  topCategory: { fontSize: Platform.OS === 'android' ? 11 : 12, color: farmSurfaceColors.mutedText },
  topAmount: { fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '700', color: '#3498DB' },
  breakdownRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Platform.OS === 'android' ? 14 : 16 },
  breakdownCategory: { fontSize: Platform.OS === 'android' ? 12 : 13, fontWeight: '600', color: farmSurfaceColors.secondaryText, width: Platform.OS === 'android' ? 95 : 100 },
  breakdownRight: { flex: 1, gap: 4 },
  breakdownBar: { height: Platform.OS === 'android' ? 5 : 6, backgroundColor: farmSurfaceColors.border, borderRadius: 3, overflow: 'hidden' },
  breakdownFill: { height: '100%', borderRadius: 3 },
  breakdownAmount: { fontSize: Platform.OS === 'android' ? 11 : 12, color: farmSurfaceColors.mutedText, fontWeight: '600', textAlign: 'right' },
  ledgerSection: { paddingHorizontal: 16 },
  ledgerHeader: { marginBottom: Platform.OS === 'android' ? 14 : 16 },
  ledgerTitle: { fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '700', color: farmSurfaceColors.text, marginBottom: Platform.OS === 'android' ? 10 : 12 },
  filterScroll: { marginTop: Platform.OS === 'android' ? 7 : 8 },
  filterPill: { minHeight: 44, justifyContent: 'center', paddingHorizontal: Platform.OS === 'android' ? 14 : 16, paddingVertical: Platform.OS === 'android' ? 7 : 8, backgroundColor: farmSurfaceColors.inset, borderRadius: Platform.OS === 'android' ? 18 : 20, marginRight: Platform.OS === 'android' ? 7 : 8, borderWidth: 1, borderColor: farmSurfaceColors.border },
  filterPillActive: { backgroundColor: farmSurfaceColors.selected, borderColor: farmSurfaceColors.border },
  filterPillText: { fontSize: Platform.OS === 'android' ? 11 : 12, fontWeight: '600', color: farmSurfaceColors.mutedText },
  filterPillTextActive: { color: farmSurfaceColors.text },
  ledgerItem: { backgroundColor: farmSurfaceColors.card, borderRadius: Platform.OS === 'android' ? 10 : 12, padding: Platform.OS === 'android' ? 14 : 16, marginBottom: Platform.OS === 'android' ? 10 : 12, borderWidth: 1, borderColor: farmSurfaceColors.border },
  ledgerLeft: { flex: 1, marginRight: Platform.OS === 'android' ? 10 : 12, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Platform.OS === 'android' ? 5 : 6 },
  categoryPill: { alignSelf: 'flex-start', paddingHorizontal: Platform.OS === 'android' ? 9 : 10, paddingVertical: 4, borderRadius: 6, backgroundColor: farmSurfaceColors.inset },
  categoryPillText: { fontSize: Platform.OS === 'android' ? 9 : 10, fontWeight: '700', color: farmSurfaceColors.text, textTransform: 'uppercase', letterSpacing: 0.5 },
  ledgerItemName: { fontSize: Platform.OS === 'android' ? 14 : 15, fontWeight: '600', color: farmSurfaceColors.text, width: '100%', marginTop: 4 },
  ledgerAmount: { fontSize: Platform.OS === 'android' ? 16 : 18, fontWeight: '700' },
  expenseColor: { color: farmSurfaceColors.danger },
  revenueColor: { color: '#256344' },
  ledgerMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: Platform.OS === 'android' ? 14 : 16, marginBottom: Platform.OS === 'android' ? 7 : 8, marginTop: Platform.OS === 'android' ? 7 : 8 },
  ledgerMetaText: { fontSize: Platform.OS === 'android' ? 11 : 12, color: farmSurfaceColors.mutedText, fontWeight: '500' },
  ledgerReference: { fontSize: Platform.OS === 'android' ? 11 : 12, color: farmSurfaceColors.mutedText, fontStyle: 'italic', marginBottom: 4 },
  ledgerFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Platform.OS === 'android' ? 7 : 8, paddingTop: Platform.OS === 'android' ? 10 : 12, borderTopWidth: 1, borderTopColor: farmSurfaceColors.border },
  ledgerAddedBy: { fontSize: Platform.OS === 'android' ? 10 : 11, color: farmSurfaceColors.mutedText, fontWeight: '500' },
  recordPaymentButton: { minHeight: 44, justifyContent: 'center' },
  ledgerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  emptyState: { alignItems: 'center', paddingVertical: Platform.OS === 'android' ? 50 : 60 },
  emptyStateText: { fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '600', color: farmSurfaceColors.mutedText, marginTop: Platform.OS === 'android' ? 14 : 16 },
  paymentOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  paymentCard: { width: '100%', maxWidth: 440, padding: 18, gap: 12 },
  paymentItem: { color: farmSurfaceColors.secondaryText },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalContent: { backgroundColor: farmSurfaceColors.card, borderTopLeftRadius: Platform.OS === 'android' ? 20 : 24, borderTopRightRadius: Platform.OS === 'android' ? 20 : 24, maxHeight: '92%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Platform.OS === 'android' ? 18 : 20, paddingVertical: Platform.OS === 'android' ? 15 : 16, borderBottomWidth: 1, borderBottomColor: farmSurfaceColors.border },
  modalTitle: { fontSize: Platform.OS === 'android' ? 18 : 20, fontWeight: '700', color: farmSurfaceColors.text },
  formContent: { paddingHorizontal: Platform.OS === 'android' ? 18 : 20, paddingTop: Platform.OS === 'android' ? 15 : 16 },
  formGroup: { marginBottom: Platform.OS === 'android' ? 13 : 14 },
  formLabel: { fontSize: Platform.OS === 'android' ? 12 : 13, fontWeight: '600', color: farmSurfaceColors.secondaryText, marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 },
  formInput: { backgroundColor: farmSurfaceColors.inset, borderWidth: 1, borderColor: farmSurfaceColors.border, borderRadius: Platform.OS === 'android' ? 9 : 10, paddingHorizontal: Platform.OS === 'android' ? 12 : 13, paddingVertical: Platform.OS === 'android' ? 10 : 11, fontSize: Platform.OS === 'android' ? 14 : 15, color: farmSurfaceColors.text },
  formTextArea: { height: Platform.OS === 'android' ? 90 : 100, textAlignVertical: 'top' },
  categoryScroll: { marginTop: 0 },
  categoryOption: { minHeight: 44, justifyContent: 'center', paddingHorizontal: Platform.OS === 'android' ? 13 : 14, paddingVertical: Platform.OS === 'android' ? 8 : 9, backgroundColor: farmSurfaceColors.inset, borderRadius: Platform.OS === 'android' ? 9 : 10, marginRight: Platform.OS === 'android' ? 7 : 8, borderWidth: 1, borderColor: farmSurfaceColors.border },
  categoryOptionActive: { backgroundColor: farmSurfaceColors.selected, borderColor: farmSurfaceColors.border },
  categoryOptionText: { fontSize: Platform.OS === 'android' ? 12 : 13, fontWeight: '600', color: farmSurfaceColors.mutedText },
  categoryOptionTextActive: { color: farmSurfaceColors.text },
  allocationHint: { marginTop: 7, color: farmSurfaceColors.mutedText, fontSize: 11, lineHeight: 16, fontWeight: '600' },
  paymentOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  paymentOption: { flex: 1, flexBasis: 0, minWidth: 0, minHeight: Platform.OS === 'android' ? 44 : 48, paddingHorizontal: 4, paddingVertical: Platform.OS === 'android' ? 8 : 9, backgroundColor: farmSurfaceColors.inset, borderRadius: Platform.OS === 'android' ? 9 : 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: farmSurfaceColors.border },
  paymentOptionActive: { backgroundColor: farmSurfaceColors.selected, borderColor: farmSurfaceColors.border },
  paymentOptionText: { fontSize: Platform.OS === 'android' ? 11 : 12, fontWeight: '600', color: farmSurfaceColors.mutedText, textAlign: 'center' },
  paymentOptionTextActive: { color: farmSurfaceColors.text },
  submitButton: { marginTop: 8, marginBottom: 20 },
  submitButtonDisabled: { opacity: 0.6 },
});
