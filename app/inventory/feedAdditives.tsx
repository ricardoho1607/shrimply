import { useFarmListState } from '../components/FarmListState';
import FarmActionMenu from '../components/FarmActionMenu';
import FarmCompactFilter from '../components/FarmCompactFilter';
import FarmFormActions from '../components/FarmFormActions';
import FarmModalBackdrop from '../components/FarmModalBackdrop';
import FarmPageHeader, { FarmHeaderButton, farmPageStyles } from '../components/FarmPageHeader';
import DashboardIcon from '../components/icons/DashboardIcon';
import { farmSurfaceColors } from '../../constants/Colors';
import { isInventoryTransfer } from '../../shared/financeIntegrity';
import { getUserErrorMessage } from '../../shared/userError';
import { AppAlert as Alert } from '../../components/alerts/appAlert';
import { useSaveOperation } from '../../shared/useSaveOperation';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { getFunctions, httpsCallable } from 'firebase/functions';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Fragment, memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';
import app, { auth } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { NotificationService } from '../services/notificationService';
import AppDatePicker from '../components/forms/AppDatePicker';
import { useFeedAdditiveStore, type Additive, type Feed } from './../store/feedAdditiveStore';
import { createOfflineOperationId } from '../services/offlineWorkspace';
import { isPondCycleActive, usePondStore } from './../store/pondStore';
import TreatmentMixesScreen from './treatmentMixes';
import { getFarmDateKey } from '../../shared/farmDate';
import { inventoryUsageDateFromPicker } from '../../shared/inventoryUsageDate';
import { canEditInventoryHistory, startInventoryHistoryEdit } from '../../shared/inventoryHistoryEdit';
import { useInventoryHistoryEdit } from '../../shared/useInventoryHistoryEdit';
import { returnableQuantity, useSupplierReturn } from '../../shared/useSupplierReturn';
import { useBulkSupplierReturn } from '../../shared/useBulkSupplierReturn';
import { formatReturnQuantity } from '../../shared/bulkSupplierReturn';
import { buildInventoryProductLabel } from '../../shared/productLabel';
import { useAgentOperations } from '../../orson/useAgentOperations';
import OrsonAgentCards from '../components/OrsonAgentCards';
import { hasFarmPermission } from '../../shared/permissions';
import type { OrsonCommand } from '../../shared/orsonAgentContract';

type FormData = {
  itemName: string;
  brand?: string;
  category: string;
  quantity: string;
  unitPrice: string;
  pondId: string;
  notes: string;
  unit?: string;
  stockDate: string;
  usageDate: string;
  expiry?: string;
  reorderLevel?: string;
  manufacturer: string;
  ingredients: string;
  labelSourceUrl: string;
};

type ModalType = 'add' | 'stockIn' | 'usage' | 'history' | 'editReorder';
type ItemType = 'feed' | 'additive';

const UNITS = ['kg', 'L', 'pack', 'sack'];
const FEED_CATEGORIES = ['Starter', 'Grower', 'Finisher', 'Other'];
const ADDITIVE_CATEGORIES = ['Water Conditioner', 'Probiotic', 'Mineral', 'Vitamin', 'Other'];
const historyQuantityFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 6 });

const getEmptyFormData = (type: ItemType, stockDate: string): FormData => ({
  itemName: '', brand: '', category: type === 'feed' ? 'Grower' : 'Water Conditioner', quantity: '', unitPrice: '', pondId: '', notes: '', unit: 'kg', stockDate, usageDate: stockDate, expiry: '', reorderLevel: '', manufacturer: '', ingredients: '', labelSourceUrl: '',
});

const formatDate = (date: any): string => {
  if (!date) return '';
  const d = date.seconds
    ? new Date(date.seconds * 1000)
    : date instanceof Date
      ? date
      : new Date(typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T00:00:00` : date);
  return d.toLocaleDateString();
};

const formatNumber = (num: number): string => num.toLocaleString('id-ID');

type ItemCardLabels = {
  archiveItem: string;
  restoreItem: string;
  reorder: string;
  stock: string;
  avgPrice: string;
  value: string;
  in: string;
  out: string;
  cost: string;
  stockIn: string;
  use: string;
};

type ItemCardProps = {
  item: Feed | Additive;
  type: ItemType;
  categoryLabel: string;
  unitLabel: string;
  formatCurrency: (amount: number) => string;
  labels: ItemCardLabels;
  onOpenModal: (modalType: ModalType, item: Feed | Additive, type: ItemType) => void;
  onArchive?: (id: string, type: ItemType) => void;
};

const ItemCard = memo(function ItemCard({
  item,
  type,
  categoryLabel,
  unitLabel,
  formatCurrency,
  labels,
  onOpenModal,
  onArchive,
}: ItemCardProps) {
  const name = type === 'feed' ? (item as Feed).feedName : (item as Additive).additiveName;
  const activeStockHistory = item.stockInHistory?.filter(h => !h.voided) || [];
  const totalStockInQty = activeStockHistory.reduce((s, h) => s + (h.quantity || 0), 0);
  const totalStockInCost = activeStockHistory.reduce((s, h) => s + ((h.quantity || 0) * (h.price || 0)), 0);
  const lastPrice = activeStockHistory[activeStockHistory.length - 1]?.price ?? 0;
  const avgPrice = totalStockInQty > 0 ? totalStockInCost / totalStockInQty : lastPrice;
  const returnedQuantity = (item as Feed).supplierReturnHistory?.reduce((total, row) => total + row.quantity, 0) || 0;
  const totalOut = (item.usageHistory?.reduce((s, h) => s + (h.quantity || 0), 0) || 0) + returnedQuantity;

  return (
    <View style={styles.card}>
      <TouchableOpacity onPress={() => onOpenModal('history', item, type)} style={styles.cardHeader}>
        <View style={styles.cardTitle}>
          <View style={styles.cardInfo}>
            <Text style={styles.cardName}>{name}</Text>
            <Text style={styles.cardMeta}>{categoryLabel}</Text>
            <Text style={styles.cardSubMeta}>{unitLabel} · {labels.reorder}: {(item.reorderLevel || 0)}</Text>
          </View>
        </View>
        {onArchive && <TouchableOpacity
          onPress={(event) => { event.stopPropagation(); onArchive(item.id, type); }}
          style={styles.iconButton}
          accessibilityRole="button"
          accessibilityLabel={item.archived ? labels.restoreItem : labels.archiveItem}
        >
          <Ionicons name={item.archived ? 'arrow-undo-outline' : 'archive-outline'} size={20} color={farmSurfaceColors.secondaryText} />
        </TouchableOpacity>}
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>{labels.stock}</Text>
          <Text style={styles.statValue} numberOfLines={1}>{type === 'feed' ? formatNumber(Math.round(item.totalStock)) : item.totalStock.toFixed(1)} {unitLabel}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statLabel}>{labels.avgPrice}</Text>
          <Text style={styles.statValue} numberOfLines={1}>{formatCurrency(Math.round(avgPrice))}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statLabel}>{labels.value}</Text>
          <Text style={styles.statValue} numberOfLines={1}>{formatCurrency(Math.round((item.totalStock || 0) * avgPrice))}</Text>
        </View>
      </View>

      <View style={styles.flowStats}>
        <Text style={styles.flowText}>{labels.in}: {totalStockInQty.toFixed(1)}</Text>
        <Text style={styles.flowSeparator}>·</Text>
        <Text style={styles.flowText}>{labels.out}: {totalOut.toFixed(1)}</Text>
        <Text style={styles.flowSeparator}>·</Text>
        <Text style={styles.flowText}>{labels.cost}: {formatCurrency((item.totalCost || 0))}</Text>
      </View>

      {!item.archived && (
        <View style={styles.actions}>
          {item.inventoryKind !== 'feedMix' && <TouchableOpacity style={styles.actionBtn} onPress={() => onOpenModal('stockIn', item, type)}>
            <Text style={styles.actionText}>{labels.stockIn}</Text>
          </TouchableOpacity>}
          <TouchableOpacity style={[styles.actionBtn, styles.actionBtnSec]} onPress={() => onOpenModal('usage', item, type)}>
            <Text style={[styles.actionText, styles.actionTextSec]}>{labels.use}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, styles.actionBtnSec]} onPress={() => onOpenModal('editReorder', item, type)}>
            <Text style={[styles.actionText, styles.actionTextSec]}>{type === 'additive' ? 'Product' : labels.reorder}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
});

const itemKeyExtractor = (item: { id: string }) => item.id;

export default function FeedAdditivesScreen() {
  const { user, company } = useAuth();
  const identity = `${user?.uid || ''}:${company?.id || ''}`;
  return <FeedAdditivesScreenContent key={identity} />;
}

function FeedAdditivesScreenContent() {
  const router = useRouter();
  const { user, company } = useAuth();
  const {
    feeds,
    additives,
    feedLoad,
    additiveLoad,
    currentCompanyId,
    retryInventory,
    initializeForCompany,
    getMetrics,
    getRecentTransactions,
    getLowStockItems,
    addFeed,
    addAdditive,
    stockInFeed,
    stockInAdditive,
    useFeed,
    useAdditive,
    removeAdditiveUsage,
    setInventoryArchived,
    updateFeed,
    updateAdditive,
  } = useFeedAdditiveStore(
    useShallow((state) => ({
      feeds: state.feeds,
      additives: state.additives,
      feedLoad: state.feedLoad,
      additiveLoad: state.additiveLoad,
      currentCompanyId: state.currentCompanyId,
      retryInventory: state.retryInventory,
      initializeForCompany: state.initializeForCompany,
      getMetrics: state.getMetrics,
      getRecentTransactions: state.getRecentTransactions,
      getLowStockItems: state.getLowStockItems,
      addFeed: state.addFeed,
      addAdditive: state.addAdditive,
      stockInFeed: state.stockInFeed,
      stockInAdditive: state.stockInAdditive,
      useFeed: state.useFeed,
      useAdditive: state.useAdditive,
      removeAdditiveUsage: state.removeAdditiveUsage,
      setInventoryArchived: state.setInventoryArchived,
      updateFeed: state.updateFeed,
      updateAdditive: state.updateAdditive,
    })),
  );
  const ponds = usePondStore((state) => state.ponds);
  const { t, currentLanguage } = useLanguage();
  const { formatCurrency, currencyConfig } = useCurrency();
  const activePonds = useMemo(() => ponds.filter(isPondCycleActive), [ponds]);

  const canEditInventory = hasFarmPermission(user, 'manageFeedInventory', company?.ownerId);
  const canUseOrson = hasFarmPermission(user, 'useOrson', company?.ownerId);

  const agentTransport = useCallback(async (name: string, data: Record<string, unknown>) => {
    const connection = await NetInfo.fetch();
    if (auth.currentUser?.uid !== user?.uid || connection.isConnected === false) {
      throw new Error('Reconnect and sign in to use farm actions.');
    }
    return (await httpsCallable(getFunctions(app), name, { timeout: 150000 })(data)).data;
  }, [user?.uid]);

  const agent = useAgentOperations(
    company?.id || '',
    user?.uid || '',
    agentTransport,
    AsyncStorage,
    false,
  );

  const [activeVoidOpId, setActiveVoidOpId] = useState<string | null>(null);
  const [preparingRecordId, setPreparingRecordId] = useState<string | null>(null);
  const [voidError, setVoidError] = useState<string>('');

  const [activeTab, setActiveTab] = useState<'dashboard' | ItemType | 'mix'>('dashboard');
  const { save, busy: savePending } = useSaveOperation();
  const historyEdit = useInventoryHistoryEdit(app, save);
  const { draft: editDraft, open: openHistoryEdit } = historyEdit;
  const supplierReturn = useSupplierReturn(app, save, company?.timeZone, currencyConfig.decimalPlaces, currentLanguage);
  const { draft: returnDraft, open: openSupplierReturn, copy: returnCopy } = supplierReturn;
  const bulkReturn = useBulkSupplierReturn(app, save, company, currentLanguage);
  const [modalVisible, setModalVisible] = useState(false);
  const [menuModalVisible, setMenuModalVisible] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [lowStockExpanded, setLowStockExpanded] = useState(false);
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [modalType, setModalType] = useState<ModalType>('add');
  const [itemType, setItemType] = useState<ItemType>('feed');
  const [selectedItem, setSelectedItem] = useState<Feed | Additive | null>(null);
  const returnItem = returnDraft && feeds.find(item => item.id === selectedItem?.id);
  const [removingUsageId, setRemovingUsageId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [stockStatusFilter, setStockStatusFilter] = useState<'all' | 'inStock' | 'outOfStock'>('inStock');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [recentActivityFilter, setRecentActivityFilter] = useState<'all' | 'stockIn' | 'usage' | 'audit'>('all');
  const [formData, setFormData] = useState<FormData>(getEmptyFormData('feed', getFarmDateKey(new Date(), company?.timeZone)));

  useEffect(() => {
    if (!company?.id) return;
    return initializeForCompany(company.id, company.timeZone);
  }, [company?.id, company?.timeZone, initializeForCompany]);

  const getCategoryLabel = useCallback((category: string): string => {
    const map: Record<string, string> = { 'Starter': t.inventory.starter, 'Grower': t.inventory.grower, 'Finisher': t.inventory.finisher, 'Water Conditioner': t.inventory.waterConditioner, 'Probiotic': t.inventory.probiotic, 'Mineral': t.inventory.mineral, 'Vitamin': t.inventory.vitamin, 'Other': t.inventory.other };
    return map[category] || category;
  }, [t.inventory]);

  const getUnitLabel = useCallback((unit: string): string => {
    const map: Record<string, string> = { 'kg': t.inventory.kg, 'L': t.inventory.liter, 'pack': t.inventory.pack, 'sack': t.inventory.sack };
    return map[unit] || unit;
  }, [t.inventory]);

  const metrics = useMemo(() => {
    let totalFeedCost = 0;
    feeds.forEach(f => {
      (f.usageHistory || []).forEach(u => {
        if (isInventoryTransfer(u)) return;
        const avgPrice = f.totalStock > 0 ? (f.totalCost || 0) / (f.totalStock + u.quantity) : 0;
        totalFeedCost += u.quantity * avgPrice;
      });
    });
    const totalAdditiveValue = additives.reduce((sum, a) => sum + (a.totalCost || 0), 0);
    const feedStockValue = feeds.reduce((sum, f) => sum + (f.totalCost || 0), 0);
    return { ...getMetrics(), totalFeedCost, totalAdditiveValue, feedStockValue };
  }, [feeds, additives, getMetrics]);

  const activeRecentTransactions = useMemo(() => getRecentTransactions(10), [feeds, additives, getRecentTransactions]);
  const auditRecentTransactions = useMemo(() => {
    const txs: any[] = [];
    [...feeds, ...additives.filter((item) => item.inventoryKind !== 'treatmentMix')].forEach((item) => {
      const name = 'feedName' in item ? item.feedName : item.additiveName;
      const category = 'feedName' in item ? 'Feed' : 'Additive';
      (item.stockInHistory || []).filter((h) => h.voided).forEach((h) => {
        txs.push({
          id: h.id,
          type: 'Stock In',
          item: name,
          category,
          date: h.date,
          quantity: h.quantity,
          price: h.price,
          total: (h.quantity * h.price),
          createdAt: h.createdAt,
          voided: true,
          voidedAt: h.voidedAt,
          voidedBy: h.voidedBy,
        });
      });
    });
    return txs.sort((a, b) => {
      const timeA = a.createdAt?.toMillis?.() || new Date(a.date).getTime();
      const timeB = b.createdAt?.toMillis?.() || new Date(b.date).getTime();
      return timeB - timeA;
    }).slice(0, 10);
  }, [feeds, additives]);

  const displayedRecentTransactions = useMemo(() => {
    if (recentActivityFilter === 'audit') return auditRecentTransactions;
    if (recentActivityFilter === 'stockIn') return activeRecentTransactions.filter(tx => tx.type === 'Stock In');
    if (recentActivityFilter === 'usage') return activeRecentTransactions.filter(tx => tx.type === 'Usage');
    return activeRecentTransactions;
  }, [recentActivityFilter, activeRecentTransactions, auditRecentTransactions]);
  const lowStockItems = useMemo(() => getLowStockItems(50), [feeds, additives, getLowStockItems]);

  const openTabVoidDrafts = useMemo(() => {
    return agent.operations
      .filter((op) => (op.state === 'draft' || op.state === 'partial') &&
        op.rows.some((r) => r.command.type === 'void_inventory_purchase' &&
          (activeTab === 'feed' ? r.command.itemType === 'feed' : r.command.itemType === 'additive')))
      .map((op) => op.id);
  }, [agent.operations, activeTab]);

  const filterItems = useCallback((items: (Feed | Additive)[], categoryKey: 'feedType' | 'category') => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter(item => {
      const categoryMatch = !categoryFilter || (item as any)[categoryKey] === categoryFilter;
      const name = 'feedName' in item ? item.feedName : item.additiveName;
      const brand = 'brand' in item ? item.brand || '' : '';
      const searchMatch = !q || name.toLowerCase().includes(q) || brand.toLowerCase().includes(q);
      const stock = Number(item.totalStock ?? 0);
      const stockMatch =
        stockStatusFilter === 'all'
          ? true
          : stockStatusFilter === 'inStock'
            ? stock > 0
            : stock <= 0;
      return categoryMatch && searchMatch && stockMatch && (showArchived || !item.archived);
    });
  }, [searchQuery, categoryFilter, stockStatusFilter, showArchived]);

  const filteredFeeds = useMemo(() => filterItems(feeds, 'feedType'), [feeds, filterItems]);
  const filteredAdditives = useMemo(
    () => filterItems(additives.filter(item => item.inventoryKind !== 'treatmentMix'), 'category'),
    [additives, filterItems],
  );

  const pondUsageSummary = useMemo(() => {
    const map: Record<string, number> = {};
    [...feeds, ...additives].forEach(item => {
      item.usageHistory?.forEach((u: any) => {
        if (u.pondId) map[u.pondId] = (map[u.pondId] || 0) + (u.quantity || 0);
      });
    });
    return map;
  }, [feeds, additives]);

  const checkAndCreateLowStockNotification = useCallback(async (item: Feed | Additive, type: ItemType) => {
    if (!company?.id) return;
    
    const reorderLevel = item.reorderLevel ?? 0;
    const currentStock = item.totalStock ?? 0;
    
    if (reorderLevel > 0 && currentStock <= reorderLevel) {
      try {
        const itemName = type === 'feed' ? (item as Feed).feedName : (item as Additive).additiveName;
        
        await NotificationService.createLowStockNotification(
          company.id,
          itemName,
          type,
          currentStock,
          reorderLevel,
          item.unit || 'kg',
          item.id
        );
      } catch (error) {
        console.error('Error creating low stock notification:', error);
      }
    }
  }, [company]);

  const resetForm = useCallback(
    () => setFormData(getEmptyFormData(itemType, getFarmDateKey(new Date(), company?.timeZone))),
    [company?.timeZone, itemType],
  );

  const closeModal = useCallback(() => {
    if (save.busy) return;
    resetForm();
    openHistoryEdit(null);
    openSupplierReturn(null);
    setModalVisible(false);
    setSelectedItem(null);
    setModalType('add');
    setVoidError('');
    setActiveVoidOpId(null);
  }, [openHistoryEdit, openSupplierReturn, resetForm, save]);

  const handleAction = useCallback(async (action: () => Promise<void>, successMsg: string) => {
    if (!save.acquire()) return;
    try {
      await action();
      save.complete();
      save.release();
      Alert.alert(t.inventory.success, successMsg);
      closeModal();
      if (modalType === 'add') setActiveTab(itemType);
    } catch (err) {
      console.error('Inventory action failed:', err);
      Alert.alert(t.inventory.error, t.inventory.unknownError);
    }
    finally { save.release(); }
  }, [closeModal, modalType, itemType, t, save]);

  const handleAddItem = useCallback(() => {
    if (!formData.itemName || !formData.quantity || !formData.unitPrice) {
      return Alert.alert(t.inventory.error, t.inventory.requiredFields);
    }
    const qty = Number(formData.quantity);
    const price = Number(formData.unitPrice);
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price <= 0) {
      return Alert.alert(t.inventory.error, t.inventory.invalidQuantityOrPrice);
    }

    const stockInRecord: any = {
      id: save.id(`initial-stock:${itemType}`),
      date: formData.stockDate,
      quantity: qty,
      price,
      notes: formData.notes || '',
      unit: formData.unit || 'kg',
      ...(formData.expiry && { expiry: formData.expiry }),
    };

    const baseObj = { id: save.id(`item:${itemType}`), unit: formData.unit || 'kg', reorderLevel: Number(formData.reorderLevel || 0), stockInHistory: [stockInRecord], usageHistory: [], totalStock: qty, totalCost: qty * price, lastUpdated: new Date() };

    if (itemType === 'feed') {
      handleAction(() => addFeed({ feedName: formData.itemName, brand: formData.brand || '', feedType: (formData.category as any) || 'Grower', ...baseObj }), t.inventory.feedAddedSuccess);
    } else {
      const productLabel = buildInventoryProductLabel({
        manufacturer: formData.manufacturer,
        ingredientsText: formData.ingredients,
        sourceUrl: formData.labelSourceUrl,
        recordedAt: getFarmDateKey(new Date(), company?.timeZone),
      });
      handleAction(() => addAdditive({
        additiveName: formData.itemName,
        category: (formData.category as any) || 'Other',
        ...(productLabel ? { productLabel } : {}),
        ...baseObj,
      }), t.inventory.additiveAddedSuccess);
    }
  }, [formData, itemType, addFeed, addAdditive, handleAction, t, company?.timeZone, save]);

  const handleStockIn = useCallback(() => {
    if (!selectedItem || !formData.quantity || !formData.unitPrice) return Alert.alert(t.inventory.error, t.inventory.quantityAndPriceRequired);
    const qty = Number(formData.quantity);
    const price = Number(formData.unitPrice);
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price <= 0) return Alert.alert(t.inventory.error, t.inventory.invalidValues);

    const method = itemType === 'feed' ? stockInFeed : stockInAdditive;
    handleAction(() => method(selectedItem.id, qty, price, formData.notes || '', { stockDate: formData.stockDate, expiry: formData.expiry, unit: formData.unit || selectedItem.unit || 'kg', operationId: save.id(`stock:${selectedItem.id}`) }), t.inventory.stockAdded);
  }, [selectedItem, formData, itemType, stockInFeed, stockInAdditive, handleAction, t, save]);

  const handleUsage = useCallback(async () => {
    if (!selectedItem || !formData.quantity) return Alert.alert(t.inventory.error, t.inventory.quantityRequired);
    const qty = Number(formData.quantity);
    if (!Number.isFinite(qty) || qty <= 0 || (selectedItem.totalStock || 0) < qty) {
      return Alert.alert(t.inventory.error, `${t.inventory.insufficientStock} (${(selectedItem.totalStock || 0).toFixed(1)} ${selectedItem.unit || 'kg'})`);
    }

    const method = itemType === 'feed' ? useFeed : useAdditive;
    await handleAction(async () => {
      await method(selectedItem.id, qty, formData.pondId?.trim() || null, formData.notes?.trim() || '', save.id(`usage:${selectedItem.id}`), formData.usageDate);
      
      const currentState = useFeedAdditiveStore.getState();
      const updatedItems = itemType === 'feed' ? currentState.feeds : currentState.additives;
      const updatedItem = updatedItems.find(i => i.id === selectedItem.id);
      if (updatedItem) {
        void checkAndCreateLowStockNotification(updatedItem, itemType).catch(error => console.error('Low stock notification failed:', error));
      }
    }, `${t.inventory.usageRecorded} — ${qty} ${t.inventory.removed}`);
  }, [selectedItem, formData, itemType, useFeed, useAdditive, handleAction, checkAndCreateLowStockNotification, t, save]);

  const handleRemoveUsage = (usage: { id: string; quantity: number; date: string }) => {
    if (!canEditInventory || itemType !== 'additive' || !selectedItem || save.busy) return;
    const additiveId = selectedItem.id;
    Alert.alert('Remove usage', `Remove ${usage.quantity} ${selectedItem.unit || 'kg'} used on ${formatDate(usage.date)}? This restores the recorded stock and cost and removes this usage expense.`, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.companyDetails.remove,
        style: 'destructive',
        onPress: async () => {
          if (auth.currentUser?.uid !== user?.uid || useFeedAdditiveStore.getState().currentCompanyId !== company?.id || !save.acquire()) return;
          setRemovingUsageId(usage.id);
          setVoidError('');
          try {
            await removeAdditiveUsage(additiveId, usage.id);
            save.complete();
          } catch (error) {
            setVoidError(getUserErrorMessage(error, 'Could not remove usage. Please try again.'));
          } finally {
            setRemovingUsageId(null);
            save.release();
          }
        },
      },
    ]);
  };

  const handleArchive = useCallback((id: string, type: ItemType) => {
    const state = useFeedAdditiveStore.getState();
    const item = (type === 'feed' ? state.feeds : state.additives).find(row => row.id === id);
    if (!item || !canEditInventory || save.busy) return;
    const archived = !item.archived;
    const action = archived ? t.inventory.archiveItem : t.inventory.restoreItem;
    Alert.alert(action, t.inventory.archiveHistory, [
      { text: t.common.cancel, style: 'cancel' },
      { text: action, onPress: async () => {
        if (auth.currentUser?.uid !== user?.uid || useFeedAdditiveStore.getState().currentCompanyId !== company?.id || !save.acquire()) return;
        try {
          const result = await setInventoryArchived(type, id, archived);
          if (result === 'stock') {
            Alert.alert(t.inventory.error, t.inventory.archiveStock);
            return;
          }
          save.complete();
          Alert.alert(t.inventory.success, archived ? t.inventory.itemArchived : t.inventory.itemRestored);
        } catch (error) {
          console.error('Inventory archive update failed', error);
          Alert.alert(t.inventory.error, t.inventory.archiveFailed);
        } finally {
          save.release();
        }
      } },
    ]);
  }, [canEditInventory, company?.id, save, setInventoryArchived, t, user?.uid]);

  const handlePrepareVoid = async (record: any) => {
    if (!canEditInventory || !canUseOrson) {
      Alert.alert(t.inventory.error, 'You do not have permission to void inventory purchases.');
      return;
    }
    if (!company?.id || !user?.uid || !selectedItem || !record.id || !record.date || agent.busy) {
      return;
    }
    setPreparingRecordId(record.id);
    setVoidError('');
    try {
      const command: OrsonCommand = {
        id: createOfflineOperationId('inventory-void'),
        type: 'void_inventory_purchase',
        date: typeof record.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(record.date)
          ? record.date
          : getFarmDateKey(new Date(record.date), company?.timeZone),
        itemType,
        itemId: selectedItem.id,
        recordId: record.id,
        values: {},
      };
      const op = await agent.prepare([command]);
      if (op) {
        setActiveVoidOpId(op.id);
        const rowErr = op.rows[0]?.error;
        if (rowErr) {
          setVoidError(rowErr);
        }
      } else {
        const fallback = 'Could not prepare removal draft. Check your network connection and permissions, then try again.';
        setVoidError(fallback);
      }
    } catch (err) {
      const msg = getUserErrorMessage(err, 'Could not prepare removal draft.');
      setVoidError(msg);
      Alert.alert(t.inventory.error, msg);
    } finally {
      setPreparingRecordId(null);
    }
  };

  const openModal = useCallback((type: ModalType, item?: Feed | Additive, iType?: ItemType) => {
    if (!save.reset()) return;
    setModalType(type);
    if (type === 'add' && iType) {
      setSelectedItem(null);
      setItemType(iType);
      setFormData(getEmptyFormData(iType, getFarmDateKey(new Date(), company?.timeZone)));
    } else if (item && iType) {
      setSelectedItem(item);
      setItemType(iType);
      const productLabel = iType === 'additive' ? (item as Additive).productLabel : undefined;
      setFormData(prev => ({
        ...prev, 
        unit: (item as any).unit || 'kg', 
        quantity: '', 
        unitPrice: '', 
        pondId: '', 
        notes: '', 
        stockDate: getFarmDateKey(new Date(), company?.timeZone),
        usageDate: getFarmDateKey(new Date(), company?.timeZone),
        expiry: '',
        reorderLevel: String(item.reorderLevel ?? ''),
        manufacturer: productLabel?.manufacturer || '',
        ingredients: productLabel?.ingredients?.join('\n') || '',
        labelSourceUrl: productLabel?.sourceUrl || '',
      }));
    }
    setMenuModalVisible(false);
    setModalVisible(true);
  }, [company?.timeZone, save]);

  const itemCardLabels = useMemo<ItemCardLabels>(() => ({
    archiveItem: t.inventory.archiveItem,
    restoreItem: t.inventory.restoreItem,
    reorder: t.inventory.reorder,
    stock: t.inventory.stock,
    avgPrice: t.inventory.avgPrice,
    value: t.inventory.value,
    in: t.inventory.in,
    out: t.inventory.out,
    cost: t.inventory.cost,
    stockIn: t.inventory.stockIn,
    use: t.inventory.use,
  }), [t.inventory]);

  const activeListType: ItemType = activeTab === 'additive' ? 'additive' : 'feed';

  const renderInventoryItem = useCallback(({ item }: { item: Feed | Additive }) => (
    <ItemCard
      item={item}
      type={activeListType}
      categoryLabel={getCategoryLabel(activeListType === 'feed' ? (item as Feed).feedType : (item as Additive).category)}
      unitLabel={getUnitLabel(item.unit || 'kg')}
      formatCurrency={formatCurrency}
      labels={itemCardLabels}
      onOpenModal={openModal}
      onArchive={canEditInventory ? handleArchive : undefined}
    />
  ), [activeListType, canEditInventory, getCategoryLabel, getUnitLabel, formatCurrency, itemCardLabels, openModal, handleArchive]);

  const renderRecentTransaction = useCallback(({ item: tx }: { item: any }) => (
    <View style={styles.txCard}>
      <View style={styles.txContent}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={styles.txName}>{tx.item}</Text>
          {tx.voided && (
            <View style={{ backgroundColor: '#fde8e8', paddingHorizontal: 4, paddingVertical: 1, borderRadius: 4 }}>
              <Text style={{ color: '#e74c3c', fontSize: 9, fontWeight: '700' }}>VOIDED</Text>
            </View>
          )}
        </View>
        <Text style={styles.txMeta}>{tx.type} • {formatDate(tx.date)}{tx.voided ? ' • Voided' : ''}</Text>
      </View>
      <Text style={[styles.txQty, tx.voided && { textDecorationLine: 'line-through', color: '#95a5a6' }]} numberOfLines={1}>{formatNumber(Math.round(tx.quantity))} kg</Text>
    </View>
  ), []);

  const renderHistoryModal = () => {
    if (!selectedItem) return null;
    const currentItem = (itemType === 'feed' ? feeds : additives).find(i => i.id === selectedItem.id) || selectedItem;
    const returns = (currentItem as Feed).supplierReturnHistory || [];
    const activeStockHistory = (currentItem.stockInHistory || []).filter(h => !h.voided).reverse();
    const voidedStockHistory = (currentItem.stockInHistory || []).filter(h => h.voided).reverse();
    const usageHistory = [...(currentItem.usageHistory || [])].reverse();

    const relevantOperationIds = Array.from(
      new Set(
        agent.operations
          .filter((op) =>
            op.rows.some(
              (r) =>
                r.command.type === 'void_inventory_purchase' &&
                r.command.itemId === currentItem.id &&
                r.command.itemType === itemType,
            ),
          )
          .map((op) => op.id),
      ),
    );
    const modalError = agent.error || voidError;

    const renderHistory = (history: any[], type: 'stock' | 'usage') => (
      <>
        <Text style={styles.historyTitle}>{type === 'stock' ? t.inventory.stockInHistory : t.inventory.usageHistory} ({history.length})</Text>
        {history.map((h: any) => (
          <Fragment key={h.id || `${h.date}_${h.quantity}`}>
          <View style={styles.historyItem}>
            <View style={[styles.historyIcon, { backgroundColor: type === 'stock' ? '#27ae60' : '#e74c3c' }]}>
              <Ionicons name={type === 'stock' ? 'arrow-down' : 'arrow-up'} size={16} color="#fff" />
            </View>
            <View style={styles.historyContent}>
              <Text style={styles.historyQty}>
                {type === 'stock' ? '+' : '-'}{historyQuantityFormat.format(Math.abs(Number(h.quantity) || 0))} {getUnitLabel(h.unit || currentItem.unit || 'kg')}
                {type === 'stock' ? ` @ Rp${(h.price || 0).toFixed(2)}${t.inventory.unitAbbrev}` : ''}
              </Text>
              <Text style={styles.historyDate}>{formatDate(h.date)}{type === 'stock' ? ` • ${t.inventory.total}: Rp${((h.quantity || 0) * (h.price || 0)).toFixed(2)}` : h.pondId ? ` • ${h.pondId}` : ''}</Text>
              {h.expiry && <Text style={styles.historyNotes}>{t.inventory.expiry}: {h.expiry}</Text>}
              {h.notes && <Text style={styles.historyNotes}>{h.notes}</Text>}
            </View>
            {canEditInventory && company?.id && canEditInventoryHistory(type === 'stock' ? 'purchase' : 'usage', h) && (
              <TouchableOpacity
                style={[styles.voidRecordBtn, styles.editRecordBtn]}
                disabled={savePending || agent.busy || preparingRecordId !== null}
                onPress={() => openHistoryEdit(startInventoryHistoryEdit(type === 'stock' ? 'purchase' : 'usage', h, company.timeZone))}
                accessibilityRole="button"
                accessibilityLabel={`${t.actions.edit} ${formatDate(h.date)}`}
                hitSlop={8}
              >
                <Ionicons name="pencil-outline" size={18} color={farmSurfaceColors.secondaryText} />
              </TouchableOpacity>
            )}
            {type === 'stock' && canEditInventory && canUseOrson && h.id && h.date &&
              !returns.some(row => row.purchaseId === h.id) && (
              <TouchableOpacity
                style={styles.voidRecordBtn}
                disabled={savePending || agent.busy || preparingRecordId === h.id}
                onPress={() => void handlePrepareVoid(h)}
                accessibilityRole="button"
                accessibilityLabel={`Void purchase on ${formatDate(h.date)}`}
              >
                {preparingRecordId === h.id ? (
                  <ActivityIndicator size="small" color={farmSurfaceColors.danger} />
                ) : (
                  <Ionicons name="trash-outline" size={16} color={farmSurfaceColors.danger} />
                )}
                <Text style={styles.voidRecordText}>Void</Text>
              </TouchableOpacity>
            )}
            {type === 'usage' && itemType === 'additive' && canEditInventory && h.id && h.quantity > 0 && h.source !== 'treatmentMixProduction' && (
              <TouchableOpacity
                style={styles.voidRecordBtn}
                disabled={savePending || agent.busy || preparingRecordId !== null}
                onPress={() => handleRemoveUsage(h)}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${h.quantity} ${currentItem.unit || 'kg'} usage on ${formatDate(h.date)}`}
              >
                {removingUsageId === h.id ? <ActivityIndicator size="small" color={farmSurfaceColors.danger} /> : <Ionicons name="trash-outline" size={16} color={farmSurfaceColors.danger} />}
                <Text style={styles.voidRecordText}>{t.companyDetails.remove}</Text>
              </TouchableOpacity>
            )}
          </View>
          {type === 'stock' && itemType === 'feed' && canEditInventory && company?.id &&
            currentItem.inventoryKind !== 'feedMix' && !currentItem.archived &&
            returnableQuantity(currentItem.totalStock, h, returns) > 0 && (
              <TouchableOpacity style={styles.supplierReturnAction} accessibilityRole="button"
                disabled={savePending || agent.busy || preparingRecordId !== null}
                onPress={() => openSupplierReturn(h)}>
                <Text style={styles.actionTextSec}>{returnCopy.action}</Text>
              </TouchableOpacity>
          )}
          </Fragment>
        ))}
      </>
    );

    const renderAuditHistory = (history: any[]) => (
      <>
        <Text style={[styles.historyTitle, { color: '#991b1b' }]}>Audit History ({history.length})</Text>
        {history.map((h: any) => (
          <View key={h.id || `${h.date}_${h.quantity}`} style={styles.historyItem}>
            <View style={[styles.historyIcon, { backgroundColor: '#95a5a6' }]}>
              <Ionicons name="close-circle" size={16} color="#fff" />
            </View>
            <View style={styles.historyContent}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={[styles.historyQty, { textDecorationLine: 'line-through', color: '#95a5a6' }]}>
                  +{(h.quantity || 0).toFixed(1)} {getUnitLabel(h.unit || currentItem.unit || 'kg')} @ Rp{(h.price || 0).toFixed(2)}{t.inventory.unitAbbrev}
                </Text>
                <View style={{ backgroundColor: '#fde8e8', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
                  <Text style={{ color: '#e74c3c', fontSize: 10, fontWeight: '700' }}>VOIDED</Text>
                </View>
              </View>
              <Text style={styles.historyDate}>{formatDate(h.date)} • {t.inventory.total}: Rp{((h.quantity || 0) * (h.price || 0)).toFixed(2)}</Text>
              <Text style={[styles.historyNotes, { color: '#e74c3c', fontWeight: '600' }]}>
                Audited effect: Stock & cost reversed ({formatDate(h.voidedAt || h.date)})
              </Text>
              {h.notes && <Text style={styles.historyNotes}>{h.notes}</Text>}
            </View>
          </View>
        ))}
      </>
    );

    return (
      <ScrollView style={styles.historyScroll}>
        {modalError ? (
          <View style={styles.voidErrorBox}>
            <Ionicons name="alert-circle" size={16} color="#b3261e" />
            <Text style={styles.voidErrorText}>{modalError}</Text>
          </View>
        ) : null}
        {relevantOperationIds.length > 0 && (
          <View style={{ marginBottom: 16 }}>
            <OrsonAgentCards
              agent={agent}
              operationIds={relevantOperationIds}
              showStatus={false}
              onDismiss={(id) => {
                if (id === activeVoidOpId) setActiveVoidOpId(null);
                agent.dismiss(id);
              }}
            />
          </View>
        )}
        {renderHistory(activeStockHistory, 'stock')}
        {returns.length > 0 && (
          <>
            <Text style={styles.historyTitle}>{returnCopy.history}</Text>
            {[...returns].reverse().map(row => (
              <View key={row.id} style={styles.historyItem}>
                <View style={styles.historyContent}>
                  <Text style={styles.historyQty}>−{historyQuantityFormat.format(row.quantity)} {getUnitLabel(currentItem.unit || 'kg')} · {formatCurrency(row.amount)}</Text>
                  <Text style={styles.historyDate}>{formatDate(row.date)}</Text>
                  {row.notes ? <Text style={styles.historyNotes}>{row.notes}</Text> : null}
                </View>
              </View>
            ))}
          </>
        )}
        {voidedStockHistory.length > 0 && (
          <>
            <View style={{ marginTop: 20 }} />
            {renderAuditHistory(voidedStockHistory)}
          </>
        )}
        <View style={{ marginTop: 20 }} />
        {renderHistory(usageHistory, 'usage')}
      </ScrollView>
    );
  };

  const sameFarm = !!company?.id && currentCompanyId === company.id;
  const feedKnown = feeds.length > 0 || feedLoad === 'ready';
  const additiveKnown = additives.length > 0 || additiveLoad === 'ready';
  const loads = activeTab === 'feed' ? [feedLoad] : activeTab === 'additive' ? [additiveLoad] : [feedLoad, additiveLoad];
  const rowCount = activeTab === 'feed' ? feeds.length : activeTab === 'additive' ? additives.length : feeds.length + additives.length;
  const list = useFarmListState(activeTab === 'dashboard' ? 'dashboard' : 'stock', sameFarm && rowCount > 0, {
    ready: sameFarm && loads.every(load => load === 'ready'),
    failed: sameFarm && loads.includes('failed'),
    retry: retryInventory,
  });

  const renderFormInput = (label: string, placeholder: string, value: string, onChange: (v: string) => void, options?: { keyboardType?: any; multiline?: boolean; required?: boolean }) => (
    <View style={styles.input}>
      <Text style={styles.label}>{label} {options?.required && t.inventory.required}</Text>
      <TextInput 
        placeholder={placeholder} 
        value={value} 
        onChangeText={onChange} 
        style={[styles.textInput, options?.multiline && styles.textArea]} 
        placeholderTextColor={farmSurfaceColors.mutedText}
        keyboardType={options?.keyboardType}
        multiline={options?.multiline}
        numberOfLines={options?.multiline ? 3 : 1}
      />
    </View>
  );

  const renderChipSelector = (label: string, options: string[], value: string, onChange: (v: string) => void, required?: boolean) => (
    <View style={styles.input}>
      <Text style={styles.label}>{label} {required && t.inventory.required}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {options.map((opt) => (
          <TouchableOpacity key={opt} style={[styles.chip, value === opt && styles.chipActive]} onPress={() => onChange(opt)}>
            <Text style={[styles.chipText, value === opt && styles.chipTextActive]}>{label === t.inventory.unit ? getUnitLabel(opt) : getCategoryLabel(opt)}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderPondUsageSelector = () => (
    <View style={styles.input}>
      <Text style={styles.label}>Apply to pond / cycle</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <TouchableOpacity
          style={[styles.chip, formData.pondId === '' && styles.pondChipActive]}
          onPress={() => setFormData(prev => ({ ...prev, pondId: '' }))}
        >
          <Text style={[styles.chipText, formData.pondId === '' && styles.chipTextActive]}>General</Text>
        </TouchableOpacity>
        {activePonds.map((pond) => (
          <TouchableOpacity
            key={pond.id}
            style={[styles.chip, styles.pondChip, formData.pondId === pond.id && styles.pondChipActive]}
            onPress={() => setFormData(prev => ({ ...prev, pondId: pond.id }))}
          >
            <Text style={[styles.chipText, formData.pondId === pond.id && styles.chipTextActive]}>
              {pond.pondName}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <Text style={styles.helperText}>
        Pick a pond to attach this usage to the active cycle. Use General only for company-level usage.
      </Text>
    </View>
  );

  return (
    <View style={styles.outerContainer}>
      <StatusBar barStyle="dark-content" />
      
      <SafeAreaView style={styles.topSafeArea} edges={['top', 'left', 'right']} onLayout={event => setHeaderHeight(event.nativeEvent.layout.height)}>
        <FarmPageHeader
          title={t.inventory.title}
          onBack={() => router.back()}
          backLabel={t.actions.back}
          right={canEditInventory && <FarmHeaderButton icon="add" label={t.actions.add} expanded={menuModalVisible} onPress={() => setMenuModalVisible(true)} />}
        />
      </SafeAreaView>

      <View style={styles.container}>
        <View style={styles.tabs}>
          <FarmCompactFilter
            value={activeTab}
            onChange={tab => { setActiveTab(tab); setCategoryFilter(null); }}
            options={[
              { value: 'dashboard', label: t.inventory.dashboard },
              { value: 'feed', label: t.inventory.feeds },
              { value: 'additive', label: t.inventory.additives },
              { value: 'mix', label: t.inventory.treatmentMix.tabLabel },
            ]}
          />
        </View>

        {(activeTab === 'feed' || activeTab === 'additive') && (
          <View style={styles.searchContainer}>
            <View style={styles.searchRow}>
              <TextInput
                placeholder={t.inventory.searchPlaceholder}
                placeholderTextColor={farmSurfaceColors.mutedText}
                value={searchQuery}
                onChangeText={setSearchQuery}
                style={[styles.textInput, styles.searchInput]}
              />
              <TouchableOpacity
                style={styles.categorySelector}
                onPress={() => setCategoryModalVisible(true)}
                accessibilityRole="button"
                accessibilityLabel="Select category"
              >
                <Text style={styles.categorySelectorText} numberOfLines={1}>
                  {categoryFilter ? getCategoryLabel(categoryFilter) : t.inventory.allCategories}
                </Text>
                <Ionicons name="chevron-down" size={14} color="#0d2137" />
              </TouchableOpacity>
            </View>

            <View style={styles.statusRow}>
              <View style={styles.statusControls}>
                <FarmCompactFilter
                  value={stockStatusFilter}
                  onChange={setStockStatusFilter}
                  options={[
                    { value: 'all', label: t.inventory.all },
                    { value: 'inStock', label: t.inventory.inStock },
                    { value: 'outOfStock', label: t.inventory.outOfStock },
                  ]}
                />
              </View>
              <TouchableOpacity
                style={[styles.archiveBtn, showArchived && styles.archiveBtnActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: showArchived }}
                onPress={() => setShowArchived((v) => !v)}
              >
                <Text style={[styles.archiveBtnText, showArchived && styles.archiveBtnTextActive]}>
                  {showArchived ? t.inventory.hideArchived : t.inventory.showArchived}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {activeTab !== 'mix' && list.notice}
        {activeTab === 'mix' ? (
          <TreatmentMixesScreen embedded />
        ) : list.blocked ? list.placeholder : activeTab === 'dashboard' ? (
          <FlatList
            data={displayedRecentTransactions}
            keyExtractor={itemKeyExtractor}
            renderItem={renderRecentTransaction}
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={(
              <>
                <View style={styles.metricsGrid}>
                  {[
                    { label: t.inventory.feedStock, value: feedKnown ? `${formatNumber(Math.round(metrics.totalFeedStock))} kg` : '…' },
                    { label: t.inventory.additiveValue, value: additiveKnown ? formatCurrency(Math.round(metrics.totalAdditiveValue)) : '…' },
                    { label: t.inventory.feedCost, value: feedKnown ? formatCurrency(Math.round(metrics.totalFeedCost)) : '…' },
                    { label: t.inventory.feedStockValue, value: feedKnown ? formatCurrency(Math.round(metrics.feedStockValue)) : '…' },
                  ].map((m, i) => (
                    <View key={i} style={styles.metricCard}>
                      <Text style={styles.metricLabel}>{m.label}</Text>
                      <Text style={styles.metricValue} numberOfLines={1}>{m.value}</Text>
                    </View>
                  ))}
                </View>

                {lowStockItems.length > 0 && (
                  <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                      <Text style={styles.sectionTitle}>{t.inventory.lowStockAlert} ({lowStockItems.length})</Text>
                    </View>
                    {lowStockItems.slice(0, lowStockExpanded ? lowStockItems.length : 2).map((item) => (
                      <View key={item.id} style={styles.alertCard}>
                        <View style={styles.alertContent}>
                          <Text style={styles.alertText}>{item.name}</Text>
                          <Text style={styles.alertSub}>{item.stock.toFixed(1)} {getUnitLabel(item.unit || 'kg')} {t.inventory.remaining}</Text>
                        </View>
                      </View>
                    ))}
                    {lowStockItems.length > 2 && (
                      <TouchableOpacity
                        style={styles.lowStockToggle}
                        onPress={() => setLowStockExpanded((expanded) => !expanded)}
                        accessibilityRole="button"
                      >
                        <Text style={styles.lowStockToggleText}>
                          {lowStockExpanded ? t.inventory.showLess : t.inventory.showAllLowStock}
                        </Text>
                        <Ionicons name={lowStockExpanded ? 'chevron-up' : 'chevron-down'} size={16} color={farmSurfaceColors.text} />
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>{t.inventory.recentActivity}</Text>
                  <View style={styles.activityToggle}>
                    {(['all', 'stockIn', 'usage', 'audit'] as const).map(filter => (
                      <TouchableOpacity key={filter} onPress={() => setRecentActivityFilter(filter)} style={[styles.toggleBtn, recentActivityFilter === filter && styles.toggleBtnActive]}>
                        <Text style={[styles.toggleText, recentActivityFilter === filter && styles.toggleTextActive]}>
                          {filter === 'all' ? t.inventory.all : filter === 'stockIn' ? t.inventory.stockInFilter : filter === 'usage' ? t.inventory.usageFilter : 'Audit'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </>
            )}
            ListFooterComponent={(
              <View style={[styles.section, { marginTop: Platform.OS === 'android' ? 12 : 16 }]}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>{t.inventory.pondUsageSummary}</Text>
                </View>
                {Object.keys(pondUsageSummary).length === 0 ? (
                  <Text style={{ color: '#6b7280' }}>{t.inventory.noPondUsage}</Text>
                ) : (
                  Object.entries(pondUsageSummary).map(([pondId, qty]) => (
                    <View key={pondId} style={styles.txCard}>
                      <View style={styles.txContent}>
                        <Text style={styles.txName}>{pondId}</Text>
                        <Text style={styles.txMeta}>{t.inventory.totalUsed}</Text>
                      </View>
                      <Text style={styles.txQty}>{qty.toFixed(1)} kg</Text>
                    </View>
                  ))
                )}
              </View>
            )}
          />
        ) : (
          <FlatList<Feed | Additive>
            data={activeTab === 'feed' ? filteredFeeds : filteredAdditives}
            keyExtractor={itemKeyExtractor}
            renderItem={renderInventoryItem}
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            initialNumToRender={10}
            maxToRenderPerBatch={10}
            windowSize={7}
            removeClippedSubviews={Platform.OS === 'android'}
            ListHeaderComponent={openTabVoidDrafts.length > 0 ? (
              <View style={{ marginBottom: 12 }}>
                <OrsonAgentCards
                  agent={agent}
                  operationIds={openTabVoidDrafts}
                  onDismiss={(id) => agent.dismiss(id)}
                />
              </View>
            ) : undefined}
            ListEmptyComponent={(
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>
                  {activeTab === 'feed' ? t.inventory.noFeedItems : t.inventory.noAdditives}
                </Text>
                <Text style={styles.emptySub}>
                  {activeTab === 'feed' ? t.inventory.addFeedToStart : t.inventory.addAdditivesToStart}
                </Text>
              </View>
            )}
          />
        )}
      </View>

      <FarmActionMenu
        visible={menuModalVisible && canEditInventory}
        top={headerHeight - 4}
        closeLabel={t.actions.cancel}
        onClose={() => setMenuModalVisible(false)}
        actions={[
          { label: t.inventory.addFeed, onPress: () => openModal('add', undefined, 'feed') },
          { label: t.inventory.addAdditive, onPress: () => openModal('add', undefined, 'additive') },
          { label: bulkReturn.copy.action, onPress: () => { setMenuModalVisible(false); bulkReturn.open(feeds); } },
        ]}
      />

      <Modal visible={bulkReturn.rows !== null} animationType="fade" transparent onRequestClose={bulkReturn.close}>
        {bulkReturn.rows && (
          <SafeAreaView style={styles.modalContainer}>
            <FarmModalBackdrop />
            <View style={styles.bulkReturnSheet} accessibilityViewIsModal>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{bulkReturn.copy.action}</Text>
                <FarmHeaderButton icon="close" label={t.actions.cancel} disabled={savePending} onPress={bulkReturn.close} />
              </View>
              {bulkReturn.rows.length > 0 ? <>
                <View style={styles.bulkReturnIntro}>
                  <Text style={styles.historyNotes}>{bulkReturn.copy.instructions}</Text>
                  <Text style={styles.historyDate}>{returnCopy.date} · {formatDate(bulkReturn.date)}</Text>
                  <TouchableOpacity onPress={bulkReturn.toggleAll} disabled={savePending} accessibilityRole="button"
                    style={styles.bulkReturnSelectAll}>
                    <Text style={styles.actionTextSec}>{bulkReturn.allSelected ? bulkReturn.copy.deselectAll : bulkReturn.copy.selectAll}</Text>
                  </TouchableOpacity>
                </View>
                <ScrollView style={styles.bulkReturnList}>
                  {bulkReturn.rows.map(row => {
                    const checked = bulkReturn.selected.includes(row.id);
                    return (
                      <TouchableOpacity key={row.id} style={styles.bulkReturnRow} onPress={() => bulkReturn.toggle(row.id)}
                        accessibilityRole="checkbox" accessibilityState={{ checked, disabled: savePending }} disabled={savePending}>
                        <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={22} color={farmSurfaceColors.text} />
                        <View style={styles.historyContent}>
                          <Text style={styles.historyQty}>{row.name}</Text>
                          <Text style={styles.historyDate}>{formatReturnQuantity(row.quantity)} {getUnitLabel(row.unit)} · {bulkReturn.formatCurrency(row.amount)}</Text>
                          {row.stock - row.quantity > 0.000001 && <Text style={styles.historyDate}>{bulkReturn.copy.stock} · {formatReturnQuantity(row.stock)} {getUnitLabel(row.unit)}</Text>}
                          {checked && row.allocations.map(line => (
                            <Text key={line.purchaseId} style={styles.historyNotes}>
                              {bulkReturn.copy.purchase} {formatDate(line.purchaseDate)} · {formatReturnQuantity(line.quantity)} {getUnitLabel(row.unit)} · {bulkReturn.formatCurrency(line.amount)}
                            </Text>
                          ))}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
                <View style={styles.bulkReturnFooter}>
                  <Text style={styles.historyQty}>{bulkReturn.copy.total} · {bulkReturn.formatCurrency(bulkReturn.total)}</Text>
                  {bulkReturn.error ? <Text accessibilityRole="alert" style={styles.voidErrorText}>{bulkReturn.error}</Text> : null}
                  <TouchableOpacity style={[styles.btnSubmit, styles.bulkReturnSubmit, (!bulkReturn.canSubmit || savePending) && styles.bulkReturnDisabled]} disabled={!bulkReturn.canSubmit || savePending}
                    accessibilityRole="button" accessibilityState={{ disabled: !bulkReturn.canSubmit || savePending }}
                    onPress={async () => {
                      if (canEditInventory && await bulkReturn.submit()) Alert.alert(bulkReturn.copy.action, bulkReturn.copy.saved);
                    }}>
                    {savePending ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnSubmitText}>{bulkReturn.copy.submit}</Text>}
                  </TouchableOpacity>
                </View>
              </> : <Text style={styles.bulkReturnIntro}>{bulkReturn.copy.empty}</Text>}
            </View>
          </SafeAreaView>
        )}
      </Modal>

      <Modal visible={categoryModalVisible} animationType="fade" transparent onRequestClose={() => setCategoryModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <FarmModalBackdrop />
          <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={() => setCategoryModalVisible(false)} />
          <View style={[farmPageStyles.card, styles.menuModal]} accessibilityViewIsModal>
            <Text accessibilityRole="header" style={styles.menuTitle}>{t.inventory.category}</Text>
            <TouchableOpacity
              style={[styles.categoryOption, categoryFilter === null && styles.categoryOptionActive]}
              onPress={() => {
                setCategoryFilter(null);
                setCategoryModalVisible(false);
              }}
            >
              <Text style={[styles.categoryOptionText, categoryFilter === null && styles.categoryOptionTextActive]}>
                {t.inventory.allCategories}
              </Text>
              {categoryFilter === null && <Ionicons name="checkmark" size={18} color={farmSurfaceColors.secondaryText} />}
            </TouchableOpacity>
            {(activeTab === 'feed' ? FEED_CATEGORIES : ADDITIVE_CATEGORIES).map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[styles.categoryOption, categoryFilter === cat && styles.categoryOptionActive]}
                onPress={() => {
                  setCategoryFilter(cat);
                  setCategoryModalVisible(false);
                }}
              >
                <Text style={[styles.categoryOptionText, categoryFilter === cat && styles.categoryOptionTextActive]}>
                  {getCategoryLabel(cat)}
                </Text>
                {categoryFilter === cat && <Ionicons name="checkmark" size={18} color={farmSurfaceColors.secondaryText} />}
              </TouchableOpacity>
            ))}
            <TouchableOpacity accessibilityRole="button" style={farmPageStyles.secondaryButton} onPress={() => setCategoryModalVisible(false)}>
              <Text style={farmPageStyles.secondaryButtonText}>{t.actions.cancel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={closeModal}>
        <SafeAreaView style={styles.modalContainer}>
          <FarmModalBackdrop />
          <View style={styles.modalContent} pointerEvents={savePending ? 'none' : 'auto'}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {returnDraft ? returnCopy.action : editDraft ? `${t.actions.edit} · ${editDraft.kind === 'purchase' ? t.inventory.stockIn : t.inventory.recordUsage}` :
                  modalType === 'add' ? `${itemType === 'feed' ? t.inventory.addFeed : t.inventory.addAdditive}` :
                  modalType === 'stockIn' ? t.inventory.stockIn :
                    modalType === 'usage' ? t.inventory.recordUsage :
                      modalType === 'history' ? t.inventory.transactionHistory : itemType === 'additive' ? 'Product label and reorder level' : t.inventory.editReorderLevel}
              </Text>
              <FarmHeaderButton icon="close" label={t.actions.cancel} disabled={savePending} onPress={closeModal} />
            </View>

            {returnDraft && selectedItem ? (
              <ScrollView style={styles.form} keyboardShouldPersistTaps="handled">
                <Text style={styles.historyQty}>{(selectedItem as Feed).feedName}</Text>
                <Text style={styles.historyDate}>{returnCopy.purchase} · {formatDate(returnDraft.purchase.date)}</Text>
                <Text style={styles.historyDate}>
                  {returnCopy.available} · {historyQuantityFormat.format(returnableQuantity(
                    (returnItem || selectedItem).totalStock,
                    returnDraft.purchase,
                    returnItem ? returnItem.supplierReturnHistory : undefined,
                  ))} {getUnitLabel(selectedItem.unit || 'kg')}
                </Text>
                {renderFormInput(`${t.inventory.quantity} (${getUnitLabel(selectedItem.unit || 'kg')})`, t.inventory.quantityPlaceholder,
                  returnDraft.quantity, quantity => supplierReturn.change({ quantity }), { keyboardType: 'decimal-pad', required: true })}
                {renderFormInput(`${returnCopy.amount} (${currencyConfig.symbol})`, t.inventory.unitPricePlaceholder,
                  supplierReturn.amountText, amount => supplierReturn.change({ amount }), { keyboardType: 'decimal-pad', required: true })}
                <View style={styles.input}>
                  <AppDatePicker label={returnCopy.date} value={returnDraft.date}
                    minimumDate={supplierReturn.purchaseDate ? new Date(`${supplierReturn.purchaseDate}T00:00:00`) : undefined}
                    maximumDate={new Date(`${supplierReturn.today}T23:59:59`)}
                    onChange={date => supplierReturn.change({ date: inventoryUsageDateFromPicker(date) })}
                    cancelLabel={t.actions.cancel} confirmLabel={t.actions.confirm} />
                </View>
                {renderFormInput(t.inventory.notesOptional, t.inventory.notesPlaceholder, returnDraft.notes,
                  notes => supplierReturn.change({ notes: notes.slice(0, 500) }), { multiline: true })}
                <View style={styles.supplierRefundOption}>
                  <Text style={[styles.historyQty, styles.supplierRefundLabel]}>{returnCopy.refund}</Text>
                  <Switch value={returnDraft.refundReceived} accessibilityLabel={returnCopy.refund}
                    onValueChange={refundReceived => supplierReturn.change({ refundReceived })} disabled={savePending} />
                </View>
                {supplierReturn.error ? <Text accessibilityRole="alert" style={styles.voidErrorText}>{supplierReturn.error}</Text> : null}
                <View style={styles.buttons}>
                  <TouchableOpacity style={styles.btnCancel} disabled={savePending} onPress={() => openSupplierReturn(null)}>
                    <Text style={styles.btnCancelText}>{t.actions.cancel}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.btnSubmit} disabled={savePending} onPress={async () => {
                    if (canEditInventory && company?.id && await supplierReturn.submit(company.id, selectedItem.id)) {
                      Alert.alert(returnCopy.action, returnCopy.saved);
                    }
                  }}>
                    <Text style={styles.btnSubmitText}>{returnCopy.save}</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            ) : editDraft && selectedItem ? (
              <ScrollView style={styles.form} keyboardShouldPersistTaps="handled">
                {renderFormInput(`${t.inventory.quantity} (${getUnitLabel(selectedItem.unit || 'kg')})`, t.inventory.quantityPlaceholder,
                  editDraft.fields.quantity, value => historyEdit.change('quantity', value), { keyboardType: 'decimal-pad', required: true })}
                <View style={styles.input}>
                  <AppDatePicker
                    label={editDraft.kind === 'purchase' ? t.inventory.stockDate : 'Usage date'}
                    value={editDraft.fields.date}
                    maximumDate={new Date(`${getFarmDateKey(new Date(), company?.timeZone)}T23:59:59`)}
                    onChange={date => historyEdit.change('date', inventoryUsageDateFromPicker(date))}
                    cancelLabel={t.actions.cancel}
                    confirmLabel={t.actions.confirm}
                  />
                </View>
                {editDraft.kind === 'purchase' && <>
                  {renderFormInput(t.inventory.unitPrice, t.inventory.unitPricePlaceholder, editDraft.fields.price,
                    value => historyEdit.change('price', value), { keyboardType: 'decimal-pad', required: true })}
                  {renderFormInput(t.inventory.expiryOptional, t.inventory.expiryPlaceholder, editDraft.fields.expiry,
                    value => historyEdit.change('expiry', value))}
                </>}
                {renderFormInput(t.inventory.notesOptional, t.inventory.notesPlaceholder, editDraft.fields.notes,
                  value => historyEdit.change('notes', value), { multiline: true })}
                {historyEdit.error ? <Text accessibilityRole="alert" style={{ color: '#b42318' }}>{historyEdit.error}</Text> : null}
                <View style={styles.buttons}>
                  <TouchableOpacity style={styles.btnCancel} disabled={savePending} onPress={() => openHistoryEdit(null)}>
                    <Text style={styles.btnCancelText}>{t.actions.cancel}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.btnSubmit} disabled={savePending} onPress={() => {
                    if (canEditInventory && company?.id) void historyEdit.submit(company.id, selectedItem.id, itemType);
                  }}>
                    <Text style={styles.btnSubmitText}>{t.actions.save}</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            ) : modalType === 'history' ? (
              renderHistoryModal()
            ) : (
              <ScrollView style={styles.form} keyboardShouldPersistTaps="handled">
                {modalType === 'add' && (
                  <>
                    {renderFormInput(t.inventory.itemName, itemType === 'feed' ? t.inventory.itemNamePlaceholder : t.inventory.additivePlaceholder, formData.itemName, (v) => setFormData(prev => ({ ...prev, itemName: v })), { required: true })}
                    {itemType === 'feed' && renderFormInput(t.inventory.brandOptional, t.inventory.brandPlaceholder, formData.brand || '', (v) => setFormData(prev => ({ ...prev, brand: v })))}
                    {itemType === 'additive' && (
                      <>
                        {renderFormInput('Manufacturer', 'Company shown on the product label', formData.manufacturer, (v) => setFormData(prev => ({ ...prev, manufacturer: v })))}
                        {renderFormInput('Ingredients / strains (one per line)', 'Example: Bacillus subtilis 1×10⁹ CFU/g', formData.ingredients, (v) => setFormData(prev => ({ ...prev, ingredients: v })), { multiline: true })}
                        {renderFormInput('Official label URL', 'https://manufacturer.com/product-label.pdf', formData.labelSourceUrl, (v) => setFormData(prev => ({ ...prev, labelSourceUrl: v })))}
                      </>
                    )}
                    {renderChipSelector(t.inventory.category, itemType === 'feed' ? FEED_CATEGORIES : ADDITIVE_CATEGORIES, formData.category, (v) => setFormData(prev => ({ ...prev, category: v })), true)}
                    {renderChipSelector(t.inventory.unit, UNITS, formData.unit || 'kg', (v) => setFormData(prev => ({ ...prev, unit: v })))}
                    {renderFormInput(`${t.inventory.initialQuantity} (${getUnitLabel(formData.unit || 'kg')})`, t.inventory.quantityPlaceholder, formData.quantity, (v) => setFormData(prev => ({ ...prev, quantity: v })), { keyboardType: 'numeric', required: true })}
                    {renderFormInput(`${t.inventory.unitPrice} (Rp/unit)`, t.inventory.unitPricePlaceholder, formData.unitPrice, (v) => setFormData(prev => ({ ...prev, unitPrice: v })), { keyboardType: 'decimal-pad', required: true })}
                    <View style={styles.input}>
                      <AppDatePicker
                        label={t.inventory.stockDate}
                        value={formData.stockDate}
                        maximumDate={new Date()}
                        onChange={(date) => setFormData(prev => ({ ...prev, stockDate: getFarmDateKey(date, company?.timeZone) }))}
                        cancelLabel={t.actions.cancel}
                        confirmLabel={t.actions.confirm}
                      />
                    </View>
                    {renderFormInput(t.inventory.expiryOptional, t.inventory.expiryPlaceholder, formData.expiry || '', (v) => setFormData(prev => ({ ...prev, expiry: v })))}
                    {renderFormInput(t.inventory.reorderLevelOptional, t.inventory.reorderLevelPlaceholder, formData.reorderLevel || '', (v) => setFormData(prev => ({ ...prev, reorderLevel: v })), { keyboardType: 'numeric' })}
                    {renderFormInput(t.inventory.notesOptional, t.inventory.notesPlaceholder, formData.notes, (v) => setFormData(prev => ({ ...prev, notes: v })), { multiline: true })}
                  </>
                )}

                {(modalType === 'stockIn' || modalType === 'usage' || modalType === 'editReorder') && selectedItem && (
                  <>
                    <View style={styles.banner}>
                      {itemType === 'feed' ? (
                        <DashboardIcon name="feed" size={20} color={farmSurfaceColors.secondaryText} />
                      ) : (
                        <Ionicons name="flask" size={20} color={farmSurfaceColors.secondaryText} />
                      )}
                      <Text style={styles.bannerText}>{itemType === 'feed' ? (selectedItem as Feed).feedName : (selectedItem as Additive).additiveName}</Text>
                    </View>

                    {modalType === 'usage' && (
                      <View style={styles.stockBanner}>
                        <Text style={styles.stockLabel}>{t.inventory.currentStock}</Text>
                        <Text style={styles.stockValue}>{(selectedItem.totalStock || 0).toFixed(1)} {getUnitLabel(selectedItem.unit || 'kg')}</Text>
                      </View>
                    )}

                    {modalType !== 'editReorder' && renderFormInput(`${t.inventory.quantity} (${getUnitLabel(selectedItem.unit || formData.unit || 'kg')})`, t.inventory.quantityPlaceholder, formData.quantity, (v) => setFormData(prev => ({ ...prev, quantity: v })), { keyboardType: 'numeric', required: true })}

                    {modalType === 'stockIn' && (
                      <>
                        {renderFormInput(`${t.inventory.unitPrice} (Rp/unit)`, t.inventory.unitPricePlaceholder, formData.unitPrice, (v) => setFormData(prev => ({ ...prev, unitPrice: v })), { keyboardType: 'decimal-pad', required: true })}
                        <View style={styles.input}>
                          <AppDatePicker
                            label={t.inventory.stockDate}
                            value={formData.stockDate}
                            maximumDate={new Date()}
                            onChange={(date) => setFormData(prev => ({ ...prev, stockDate: getFarmDateKey(date, company?.timeZone) }))}
                            cancelLabel={t.actions.cancel}
                            confirmLabel={t.actions.confirm}
                          />
                        </View>
                        {renderFormInput(t.inventory.expiryOptional, t.inventory.expiryPlaceholder, formData.expiry || '', (v) => setFormData(prev => ({ ...prev, expiry: v })))}
                      </>
                    )}

                    {modalType === 'usage' && (
                      <View style={styles.input}>
                        <AppDatePicker
                          label="Usage date"
                          value={formData.usageDate}
                          maximumDate={new Date(`${getFarmDateKey(new Date(), company?.timeZone)}T23:59:59`)}
                          onChange={date => setFormData(previous => ({ ...previous, usageDate: inventoryUsageDateFromPicker(date) }))}
                          disabled={savePending}
                          cancelLabel={t.actions.cancel}
                          confirmLabel={t.actions.confirm}
                        />
                      </View>
                    )}
                    {modalType === 'usage' && renderPondUsageSelector()}

                    {modalType === 'editReorder' && (
                      <>
                        {renderFormInput(t.inventory.reorderLevel, t.inventory.reorderLevelPlaceholder, formData.reorderLevel || '', (v) => setFormData(prev => ({ ...prev, reorderLevel: v })), { keyboardType: 'numeric' })}
                        {itemType === 'additive' && (
                          <>
                            {renderFormInput('Manufacturer', 'Company shown on the product label', formData.manufacturer, (v) => setFormData(prev => ({ ...prev, manufacturer: v })))}
                            {renderFormInput('Ingredients / strains (one per line)', 'Example: Bacillus subtilis 1×10⁹ CFU/g', formData.ingredients, (v) => setFormData(prev => ({ ...prev, ingredients: v })), { multiline: true })}
                            {renderFormInput('Official label URL', 'https://manufacturer.com/product-label.pdf', formData.labelSourceUrl, (v) => setFormData(prev => ({ ...prev, labelSourceUrl: v })))}
                          </>
                        )}
                        <View style={styles.buttons}>
                          <TouchableOpacity style={styles.btnCancel} disabled={savePending} onPress={closeModal}>
                            <Text style={styles.btnCancelText}>Cancel</Text>
                          </TouchableOpacity>
                          <TouchableOpacity style={styles.btnSubmit} onPress={async () => {
                            const newLevel = Number(formData.reorderLevel);
                            if (isNaN(newLevel)) return Alert.alert(t.inventory.error, t.inventory.reorderMustBeNumber);
                            
                            try {
                              const fn = itemType === 'feed' ? updateFeed : updateAdditive;
                              const productLabel = itemType === 'additive' ? buildInventoryProductLabel({
                                manufacturer: formData.manufacturer,
                                ingredientsText: formData.ingredients,
                                sourceUrl: formData.labelSourceUrl,
                                recordedAt: getFarmDateKey(new Date(), company?.timeZone),
                              }) : undefined;
                              await fn(selectedItem.id, {
                                reorderLevel: newLevel,
                                ...(itemType === 'additive' ? { productLabel: productLabel || null } : {}),
                              });
                              Alert.alert(t.inventory.success, t.inventory.reorderLevelSaved);
                              closeModal();
                            } catch (e) {
                              console.error('Update reorder error:', e);
                              Alert.alert(t.inventory.error, t.inventory.unknownError);
                            }
                          }}>
                            <Text style={styles.btnSubmitText}>Save</Text>
                          </TouchableOpacity>
                        </View>
                      </>
                    )}

                    {modalType !== 'editReorder' && renderFormInput(t.inventory.notesOptional, t.inventory.notesPlaceholder, formData.notes, (v) => setFormData(prev => ({ ...prev, notes: v })), { multiline: true })}
                  </>
                )}

                {modalType !== 'editReorder' && (
                  <View style={styles.formFooter}>
                    <FarmFormActions
                      onCancel={closeModal}
                      onSave={modalType === 'add' ? handleAddItem : modalType === 'stockIn' ? handleStockIn : handleUsage}
                      saving={savePending}
                    />
                  </View>
                )}
              </ScrollView>
            )}
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  bulkReturnSheet: { maxHeight: '85%', backgroundColor: farmSurfaceColors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, overflow: 'hidden' },
  bulkReturnIntro: { padding: 16, gap: 4 },
  bulkReturnSelectAll: { minHeight: 44, alignSelf: 'flex-start', paddingVertical: 10, paddingRight: 12 },
  bulkReturnList: { flexShrink: 1, paddingHorizontal: 16 },
  bulkReturnRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 12, borderTopWidth: 1, borderTopColor: farmSurfaceColors.border },
  bulkReturnFooter: { padding: 16, gap: 8, borderTopWidth: 1, borderTopColor: farmSurfaceColors.border },
  bulkReturnSubmit: { flex: 0 },
  bulkReturnDisabled: { opacity: 0.5 },
  supplierReturnAction: { minHeight: 44, alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 9, marginBottom: 12, borderRadius: 8, backgroundColor: farmSurfaceColors.control },
  supplierRefundOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 12, gap: 12 },
  supplierRefundLabel: { flexShrink: 1 },
  outerContainer: { flex: 1, backgroundColor: farmSurfaceColors.background },
  topSafeArea: { backgroundColor: farmSurfaceColors.background, zIndex: 1 },
  container: { flex: 1, backgroundColor: farmSurfaceColors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { fontSize: 16, color: farmSurfaceColors.text, fontWeight: '500' },
  tabs: { paddingTop: 16, marginHorizontal: 16, marginBottom: 4 },
  searchContainer: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  searchInput: { flex: 1, minWidth: 0, minHeight: 44, backgroundColor: farmSurfaceColors.inset, borderColor: farmSurfaceColors.border },
  categorySelector: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: farmSurfaceColors.inset,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'android' ? 10 : 12,
    gap: 6,
    maxWidth: '48%',
  },
  categorySelectorText: {
    fontSize: Platform.OS === 'android' ? 13 : 14,
    color: farmSurfaceColors.text,
    fontWeight: '500',
    flexShrink: 1,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  statusControls: { flex: 1, minWidth: 180 },
  archiveBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: farmSurfaceColors.control,
  },
  archiveBtnActive: {
    backgroundColor: farmSurfaceColors.selected,
  },
  archiveBtnText: {
    fontSize: 12,
    color: farmSurfaceColors.secondaryText,
    fontWeight: '500',
  },
  archiveBtnTextActive: {
    color: farmSurfaceColors.text,
    fontWeight: '600',
  },
  categoryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: farmSurfaceColors.control,
    marginBottom: 8,
  },
  categoryOptionActive: {
    backgroundColor: farmSurfaceColors.selected,
  },
  categoryOptionText: {
    fontSize: 15,
    color: farmSurfaceColors.text,
    fontWeight: '500',
  },
  categoryOptionTextActive: {
    color: farmSurfaceColors.text,
    fontWeight: '700',
  },
  scroll: { padding: Platform.OS === 'android' ? 14 : 16, paddingBottom: 32 },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Platform.OS === 'android' ? 10 : 12, marginBottom: Platform.OS === 'android' ? 18 : 20 },
  metricCard: { 
    backgroundColor: farmSurfaceColors.card,
    padding: Platform.OS === 'android' ? 14 : 16, 
    borderRadius: 12, 
    flex: 1, 
    minWidth: '47%', 
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
  },
  metricLabel: { fontSize: 12, color: farmSurfaceColors.secondaryText, marginBottom: 4, fontWeight: '500' },
  metricValue: { fontSize: Platform.OS === 'android' ? 14 : 15, fontWeight: 'bold', color: farmSurfaceColors.text },
  section: { marginBottom: Platform.OS === 'android' ? 20 : 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: Platform.OS === 'android' ? 10 : 12 },
  sectionTitle: { fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: 'bold', color: farmSurfaceColors.text, flex: 1 },
  alertCard: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: farmSurfaceColors.card,
    padding: Platform.OS === 'android' ? 12 : 14, 
    borderRadius: 12, 
    marginBottom: 8, 
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
  },
  alertContent: { flex: 1 },
  alertText: { fontSize: Platform.OS === 'android' ? 14 : 15, fontWeight: '600', color: farmSurfaceColors.text },
  alertSub: { fontSize: Platform.OS === 'android' ? 12 : 13, color: farmSurfaceColors.secondaryText, marginTop: 2 },
  lowStockToggle: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10 },
  lowStockToggleText: { color: farmSurfaceColors.secondaryText, fontSize: 13, fontWeight: '600' },
  txCard: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between',
    backgroundColor: farmSurfaceColors.card,
    padding: Platform.OS === 'android' ? 12 : 14, 
    borderRadius: 12, 
    marginBottom: 8, 
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
  },
  txContent: { flex: 1, marginRight: 12 },
  txName: { fontSize: Platform.OS === 'android' ? 14 : 15, fontWeight: '600', color: farmSurfaceColors.text },
  txMeta: { fontSize: 12, color: farmSurfaceColors.secondaryText, marginTop: 2 },
  txQty: { fontSize: Platform.OS === 'android' ? 12 : 13, fontWeight: 'bold', color: farmSurfaceColors.text },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 42 },
  emptyTitle: { color: farmSurfaceColors.text, fontSize: Platform.OS === 'android' ? 19 : 20, fontWeight: 'bold', marginTop: Platform.OS === 'android' ? 14 : 16, marginBottom: 8 },
  emptySub: { color: farmSurfaceColors.secondaryText, fontSize: Platform.OS === 'android' ? 13 : 14 },
  card: { 
    backgroundColor: farmSurfaceColors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    marginBottom: Platform.OS === 'android' ? 10 : 12,
    overflow: 'hidden',
  },
  cardHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    padding: Platform.OS === 'android' ? 14 : 16,
    borderBottomWidth: 1,
    borderBottomColor: farmSurfaceColors.border,
  },
  cardTitle: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  cardInfo: { flex: 1 },
  cardName: { fontSize: Platform.OS === 'android' ? 16 : 17, fontWeight: '700', color: farmSurfaceColors.text, marginBottom: 2 },
  cardMeta: { fontSize: 12, color: farmSurfaceColors.text, fontWeight: '600' },
  cardSubMeta: { fontSize: 11, color: farmSurfaceColors.secondaryText, marginTop: 3 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: farmSurfaceColors.control, borderRadius: 12 },
  statsGrid: { 
    flexDirection: 'row', 
    paddingVertical: Platform.OS === 'android' ? 12 : 14,
    paddingHorizontal: Platform.OS === 'android' ? 12 : 14,
    backgroundColor: farmSurfaceColors.card,
  },
  stat: { flex: 1, alignItems: 'flex-start', minWidth: 0 },
  statDivider: { width: 1, backgroundColor: farmSurfaceColors.inset, marginHorizontal: 8 },
  statLabel: { fontSize: 10, color: farmSurfaceColors.secondaryText, marginBottom: 4, fontWeight: '600' },
  statValue: { fontSize: Platform.OS === 'android' ? 12 : 13, fontWeight: '700', color: farmSurfaceColors.text },
  flowStats: { 
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 10,
    backgroundColor: farmSurfaceColors.inset,
  },
  flowText: { flexShrink: 1, fontSize: 10, color: farmSurfaceColors.secondaryText, fontWeight: '500', textAlign: 'center' },
  flowSeparator: { color: farmSurfaceColors.secondaryText, fontSize: 12, marginHorizontal: 6 },
  actions: { flexDirection: 'row', padding: Platform.OS === 'android' ? 10 : 12, gap: 8 },
  actionBtn: { 
    flex: 1, 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    backgroundColor: farmSurfaceColors.primary,
    paddingVertical: Platform.OS === 'android' ? 9 : 10,
    borderRadius: 9,
    gap: 6 
  },
  actionBtnSec: { backgroundColor: farmSurfaceColors.control, borderWidth: 1, borderColor: farmSurfaceColors.border },
  actionText: { color: farmSurfaceColors.onPrimary, fontSize: 12, fontWeight: '700' },
  actionTextSec: { color: farmSurfaceColors.text },
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  menuModal: { width: '100%', maxWidth: 400, padding: 16, gap: 6 },
  menuTitle: { fontSize: 19, fontWeight: '700', color: farmSurfaceColors.text, marginBottom: 6 },
  modalContainer: { flex: 1, justifyContent: 'flex-end' },
  modalContent: { 
    backgroundColor: farmSurfaceColors.card,
    borderTopLeftRadius: 24, 
    borderTopRightRadius: 24, 
    maxHeight: '90%', 
    shadowColor: '#dce8f2', 
    shadowOffset: { width: 0, height: -4 }, 
    shadowOpacity: 0.2, 
    shadowRadius: 12, 
    elevation: 8 
  },
  modalHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    padding: Platform.OS === 'android' ? 18 : 20, 
    borderBottomWidth: 1, 
    borderBottomColor: farmSurfaceColors.border
  },
  modalTitle: { flex: 1, minWidth: 0, fontSize: 19, fontWeight: '700', color: farmSurfaceColors.text },
  form: { padding: Platform.OS === 'android' ? 18 : 20 },
  banner: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: farmSurfaceColors.inset,
    padding: Platform.OS === 'android' ? 12 : 14, 
    borderRadius: 12, 
    marginBottom: Platform.OS === 'android' ? 18 : 20 
  },
  bannerText: { fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '600', color: farmSurfaceColors.text, marginLeft: 12 },
  stockBanner: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    backgroundColor: farmSurfaceColors.inset,
    padding: Platform.OS === 'android' ? 12 : 14, 
    borderRadius: 12, 
    marginBottom: Platform.OS === 'android' ? 18 : 20 
  },
  stockLabel: { fontSize: Platform.OS === 'android' ? 14 : 15, color: farmSurfaceColors.text, fontWeight: '500' },
  stockValue: { fontSize: Platform.OS === 'android' ? 17 : 18, fontWeight: 'bold', color: farmSurfaceColors.text },
  input: { marginBottom: Platform.OS === 'android' ? 16 : 18 },
  label: { color: farmSurfaceColors.text, fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '600', marginBottom: 8 },
  helperText: { color: farmSurfaceColors.secondaryText, fontSize: 12, fontWeight: '500', marginTop: 8, lineHeight: 17 },
  textInput: { 
    borderWidth: 1, 
    borderColor: farmSurfaceColors.border,
    padding: Platform.OS === 'android' ? 12 : 14, 
    borderRadius: 12, 
    backgroundColor: farmSurfaceColors.card,
    color: farmSurfaceColors.text,
    fontSize: Platform.OS === 'android' ? 14 : 15 
  },
  textArea: { minHeight: Platform.OS === 'android' ? 80 : 90, textAlignVertical: 'top', paddingTop: Platform.OS === 'android' ? 12 : 14 },
  chip: { 
    paddingHorizontal: Platform.OS === 'android' ? 16 : 18, 
    paddingVertical: Platform.OS === 'android' ? 8 : 10, 
    marginRight: 8, 
    backgroundColor: farmSurfaceColors.control,
    borderRadius: 20, 
    borderWidth: 1, 
    borderColor: farmSurfaceColors.border
  },
  chipActive: { backgroundColor: farmSurfaceColors.selected, borderColor: farmSurfaceColors.selected },
  pondChip: { backgroundColor: farmSurfaceColors.selected },
  pondChipActive: { backgroundColor: farmSurfaceColors.pondSelected, borderColor: farmSurfaceColors.pondSelected },
  chipText: { color: farmSurfaceColors.text, fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '600' },
  chipTextActive: { color: farmSurfaceColors.text },
  buttons: { flexDirection: 'row', gap: 12, marginTop: Platform.OS === 'android' ? 20 : 24, marginBottom: Platform.OS === 'android' ? 18 : 20 },
  formFooter: { marginTop: 16, marginBottom: 12 },
  btnCancel: { 
    flex: 1, 
    backgroundColor: farmSurfaceColors.control,
    paddingVertical: Platform.OS === 'android' ? 14 : 16, 
    borderRadius: 12, 
    alignItems: 'center', 
    borderWidth: 1, 
    borderColor: farmSurfaceColors.border
  },
  btnCancelText: { color: farmSurfaceColors.text, fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '600' },
  btnSubmit: { 
    flex: 1, 
    backgroundColor: farmSurfaceColors.primary,
    paddingVertical: Platform.OS === 'android' ? 14 : 16, 
    borderRadius: 12, 
    alignItems: 'center', 
    shadowColor: '#315f57', 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.3, 
    shadowRadius: 8, 
    elevation: 6 
  },
  btnSubmitText: { color: farmSurfaceColors.onPrimary, fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '600' },
  activityToggle: { flexDirection: 'row', gap: 6, marginLeft: 'auto' },
  toggleBtn: { 
    paddingHorizontal: Platform.OS === 'android' ? 8 : 10, 
    paddingVertical: Platform.OS === 'android' ? 5 : 6, 
    borderRadius: 16, 
    backgroundColor: farmSurfaceColors.control,
    borderWidth: 1, 
    borderColor: farmSurfaceColors.border
  },
  toggleBtnActive: { backgroundColor: farmSurfaceColors.selected, borderColor: farmSurfaceColors.selected },
  toggleText: { fontSize: 12, fontWeight: '600', color: farmSurfaceColors.text },
  toggleTextActive: { color: farmSurfaceColors.text },
  historyScroll: { padding: Platform.OS === 'android' ? 18 : 20 },
  historyTitle: { fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: 'bold', color: farmSurfaceColors.text, marginBottom: Platform.OS === 'android' ? 10 : 12 },
  historyItem: { 
    flexDirection: 'row', 
    backgroundColor: farmSurfaceColors.inset,
    padding: Platform.OS === 'android' ? 10 : 12, 
    borderRadius: 12, 
    marginBottom: 8 
  },
  historyIcon: { width: Platform.OS === 'android' ? 32 : 36, height: Platform.OS === 'android' ? 32 : 36, borderRadius: Platform.OS === 'android' ? 16 : 18, alignItems: 'center', justifyContent: 'center', marginRight: Platform.OS === 'android' ? 10 : 12 },
  historyContent: { flex: 1 },
  historyQty: { fontSize: Platform.OS === 'android' ? 14 : 15, fontWeight: '600', color: farmSurfaceColors.text, marginBottom: 2 },
  historyDate: { fontSize: 12, color: farmSurfaceColors.secondaryText },
  historyNotes: { fontSize: Platform.OS === 'android' ? 12 : 13, color: farmSurfaceColors.text, marginTop: 4, fontStyle: 'italic' },
  voidRecordBtn: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'center',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#f2c7c7',
    backgroundColor: farmSurfaceColors.card,
    marginLeft: 8,
  },
  voidRecordText: {
    color: '#b42318',
    fontSize: 12,
    fontWeight: '600',
  },
  editRecordBtn: {
    borderColor: farmSurfaceColors.border,
  },
  voidErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  voidErrorText: {
    color: '#b3261e',
    fontSize: 13,
    flex: 1,
  },
});
