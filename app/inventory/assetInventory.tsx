import { useFarmListState } from '../components/FarmListState';
import FarmCompactFilter from '../components/FarmCompactFilter';
import FarmFormActions from '../components/FarmFormActions';
import FarmModalBackdrop from '../components/FarmModalBackdrop';
import FarmPageHeader, { FarmHeaderButton, farmPageStyles } from '../components/FarmPageHeader';
import { farmSurfaceColors } from '../../constants/Colors';
import { AppAlert as Alert } from '../../components/alerts/appAlert';
import { useSaveOperation } from '../../shared/useSaveOperation';
import Ionicons from '@expo/vector-icons/Ionicons';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Image, Modal, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';
import { CameraView, Camera } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import QRCode from 'react-native-qrcode-svg';
import { getFarmDateKey } from '../../shared/farmDate';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from 'expo-router';
import { useAssetStore, type Asset, type MaintenanceType } from '../store/assetStore';
import { useLanguage } from '../../context/LanguageContext';
import AppDatePicker from '../components/forms/AppDatePicker';
import { hasFarmPermission } from '../../shared/permissions';

type ModalType = 'add' | 'transfer' | 'maintenance' | 'history' | 'return' | 'qr-view' | 'qr-scan';

const CATEGORIES = ['Equipment', 'Infrastructure', 'Vehicles', 'Tools', 'Technology'];
const CONDITIONS = ['Excellent', 'Good', 'Fair', 'Poor', 'Needs Repair'];
const SEVERITIES = ['Low', 'Medium', 'High'];
const MAINTENANCE_TYPES: MaintenanceType[] = ['Preventive', 'Corrective', 'Inspection', 'Repair', 'Upgrade'];

const MAINTENANCE_TYPE_COLORS: Record<MaintenanceType, string> = {
  Preventive: '#27ae60', Corrective: '#f39c12', Inspection: '#315f57', Repair: '#e74c3c', Upgrade: '#9b59b6'
};

const assetManagementPermissionMessage = 'Only owners, co-owners, and technicians can change asset ownership or master records.';
const assetMaintenancePermissionMessage = 'Only owners, co-owners, technicians, and mechanics can log maintenance.';
const assetDeletePermissionMessage = 'Only owners, co-owners, and technicians can delete assets.';

type AssetCardLabels = {
  maintCost: string;
  assetQRCode: string;
  deleteAsset: string;
  inStorage: string;
  overdue: string;
  util: string;
  transfer: string;
  return: string;
  log: string;
};

type AssetCardProps = {
  asset: Asset;
  utilization: number;
  canManageAssets: boolean;
  labels: AssetCardLabels;
  onOpenModal: (type: ModalType, asset?: Asset) => void;
  onDelete: (id: string) => void;
};

const AssetCard = memo(function AssetCard({
  asset,
  utilization,
  canManageAssets,
  labels,
  onOpenModal,
  onDelete,
}: AssetCardProps) {
  const isOverdue = asset.transferHistory.some(t =>
    t.expectedReturn && !t.returned && new Date(t.expectedReturn) < new Date()
  );

  return (
    <View style={styles.card}>
      <TouchableOpacity onPress={() => onOpenModal('history', asset)} style={styles.cardHeader}>
        <View style={styles.cardTitle}>
          {asset.photos[0] && <Image source={{ uri: asset.photos[0] }} style={styles.assetImage} />}
          <View style={styles.cardInfo}>
            <Text style={styles.cardName}>{asset.name}</Text>
            <Text style={styles.cardMeta}>{asset.category} {asset.serialNumber && `• SN: ${asset.serialNumber}`}</Text>
            <Text style={styles.conditionText}>{asset.condition}</Text>
            {asset.totalMaintenanceCost > 0 && (
              <Text style={styles.costText}>{labels.maintCost}: ${asset.totalMaintenanceCost.toFixed(2)}</Text>
            )}
          </View>
        </View>
        <View style={styles.cardActions}>
          <TouchableOpacity
            onPress={(event) => { event.stopPropagation(); onOpenModal('qr-view', asset); }}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel={labels.assetQRCode}
          >
            <Ionicons name="qr-code-outline" size={20} color={farmSurfaceColors.secondaryText} />
          </TouchableOpacity>
          {canManageAssets && (
            <TouchableOpacity
              onPress={(event) => { event.stopPropagation(); onDelete(asset.id); }}
              style={styles.iconButton}
              accessibilityRole="button"
              accessibilityLabel={labels.deleteAsset}
            >
              <Ionicons name="trash-outline" size={20} color={farmSurfaceColors.danger} />
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>

      <View style={styles.holderSection}>
        <Text style={styles.holderText}>{asset.currentHolder || labels.inStorage}</Text>
        {isOverdue && <View style={styles.overdueTag}><Text style={styles.overdueText}>{labels.overdue}</Text></View>}
        {utilization > 0 && (
          <View style={styles.utilizationTag}>
            <Text style={styles.utilizationText}>{utilization}% {labels.util}</Text>
          </View>
        )}
      </View>

      <View style={styles.actions}>
        {canManageAssets && (
          <TouchableOpacity style={styles.actionBtn} onPress={() => onOpenModal('transfer', asset)}>
            <Text style={styles.actionText}>{labels.transfer}</Text>
          </TouchableOpacity>
        )}
        {canManageAssets && asset.currentHolder && (
          <TouchableOpacity style={styles.actionBtn} onPress={() => onOpenModal('return', asset)}>
            <Text style={styles.actionText}>{labels.return}</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={[styles.actionBtn, styles.actionBtnSec]} onPress={() => onOpenModal('maintenance', asset)}>
          <Text style={[styles.actionText, styles.actionTextSec]}>{labels.log}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});

type DashboardListItem =
  | { kind: 'header'; id: string; title: string }
  | { kind: 'asset'; id: string; asset: Asset }
  | { kind: 'maintenanceToggle'; id: string };

const assetKeyExtractor = (item: { id: string }) => item.id;

export default function AssetInventoryScreen() {
  const router = useRouter();
  const { company, user } = useAuth();
  const { t } = useLanguage();
  const {
    assets,
    loading,
    currentCompanyId,
    error,
    retryAssets,
    initializeForCompany,
    cleanup,
    addAsset,
    transferAsset,
    returnAsset,
    addMaintenance,
    deleteAsset,
    scanQRCode,
    getMaintenanceDue,
    getAssetUtilization,
    getMaintenanceFrequency,
    getTotalMaintenanceCost,
  } = useAssetStore(
    useShallow((state) => ({
      assets: state.assets,
      loading: state.loading,
      currentCompanyId: state.currentCompanyId,
      error: state.error,
      retryAssets: state.retryAssets,
      initializeForCompany: state.initializeForCompany,
      cleanup: state.cleanup,
      addAsset: state.addAsset,
      transferAsset: state.transferAsset,
      returnAsset: state.returnAsset,
      addMaintenance: state.addMaintenance,
      deleteAsset: state.deleteAsset,
      scanQRCode: state.scanQRCode,
      getMaintenanceDue: state.getMaintenanceDue,
      getAssetUtilization: state.getAssetUtilization,
      getMaintenanceFrequency: state.getMaintenanceFrequency,
      getTotalMaintenanceCost: state.getTotalMaintenanceCost,
    })),
  );
  const canManageAssets = hasFarmPermission(user, 'manageAssets', company?.ownerId);
  const canLogMaintenance = hasFarmPermission(user, 'logAssetMaintenance', company?.ownerId);
  const isMaintenanceOnly = canLogMaintenance && !canManageAssets;
  
  const [activeTab, setActiveTab] = useState<'dashboard' | 'all'>('dashboard');
  const { save, busy: savePending } = useSaveOperation();
  const [modalVisible, setModalVisible] = useState(false);
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [maintenanceListExpanded, setMaintenanceListExpanded] = useState(false);
  const [modalType, setModalType] = useState<ModalType>('add');
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [formData, setFormData] = useState({ 
    name: '', description: '', category: 'Equipment', purchaseDate: '', condition: 'Excellent',
    purchaseCost: '', serialNumber: '', manufacturer: '', model: '',
    to: '', purpose: '', expectedReturn: '', description2: '', technician: '', 
    severity: 'Medium', maintenanceType: 'Preventive' as MaintenanceType, nextMaintenance: '', 
    notes: '', cost: '', laborHours: '', partsUsed: '', conditionBefore: 'Good', conditionAfter: 'Good'
  });
  const [photos, setPhotos] = useState<string[]>([]);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [scanned, setScanned] = useState(false);

  useEffect(() => {
    if (!company?.id) return;
    void initializeForCompany(company.id).catch(() => { /* Store exposes the error and retry action. */ });
    return () => {
      cleanup();
    };
  }, [company?.id, initializeForCompany, cleanup]);

  useEffect(() => {
    if (modalType === 'qr-scan' && modalVisible) {
      (async () => {
        const { status } = await Camera.requestCameraPermissionsAsync();
        setHasPermission(status === 'granted');
      })();
    }
  }, [modalType, modalVisible]);

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assets.filter(a => 
      (!categoryFilter || a.category === categoryFilter) && 
      (!q || a.name.toLowerCase().includes(q) || a.description.toLowerCase().includes(q) || a.serialNumber?.toLowerCase().includes(q))
    );
  }, [assets, searchQuery, categoryFilter]);

  const needsMaintenance = useMemo(() => getMaintenanceDue(), [assets, getMaintenanceDue]);
  const checkedOut = useMemo(() => assets.filter(a => a.currentHolder), [assets]);
  const totalMaintenanceCost = useMemo(() => getTotalMaintenanceCost(), [assets, getTotalMaintenanceCost]);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert(
        t.asset?.permissionDenied || 'Permission Denied',
        t.asset?.enablePhotoAccess || 'Please allow photo access to add asset photos.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({ 
      mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsMultipleSelection: true, quality: 0.5 
    });
    if (!result.canceled) setPhotos(prev => [...prev, ...result.assets.map(a => a.uri)]);
  };

  const resetForm = () => {
    setFormData({ 
      name: '', description: '', category: 'Equipment', purchaseDate: '', condition: 'Excellent',
      purchaseCost: '', serialNumber: '', manufacturer: '', model: '',
      to: '', purpose: '', expectedReturn: '', description2: '', technician: '', 
      severity: 'Medium', maintenanceType: 'Preventive', nextMaintenance: '', 
      notes: '', cost: '', laborHours: '', partsUsed: '', conditionBefore: 'Good', conditionAfter: 'Good'
    });
    setPhotos([]);
  };

  const closeModal = () => { 
    if (save.busy) return;
    resetForm(); 
    setModalVisible(false); 
    setSelectedAsset(null);
    setScanned(false);
    setHasPermission(null);
  };

  const formatDateValue = (date: Date) => getFarmDateKey(date, company?.timeZone);

  const renderDateField = (
    label: string,
    value: string,
    field: 'purchaseDate' | 'expectedReturn' | 'nextMaintenance'
  ) => (
    <View style={styles.input}>
      <AppDatePicker
        label={label}
        value={value}
        onChange={(date) => setFormData((prev) => ({ ...prev, [field]: formatDateValue(date) }))}
        cancelLabel={t.actions.cancel}
        confirmLabel={t.actions.confirm}
      />
    </View>
  );

  const handleAddAsset = async () => {
    if (!canManageAssets) return Alert.alert(t.asset?.error || 'Error', assetManagementPermissionMessage);
    if (!formData.name) return Alert.alert(t.asset?.error || 'Error', t.asset?.assetNameRequired || 'Asset name is required');
    
    if (!save.acquire()) return;
    try {
      await addAsset({
        name: formData.name, description: formData.description, category: formData.category as any,
        purchaseDate: formData.purchaseDate ? new Date(formData.purchaseDate) : new Date(),
        purchaseCost: formData.purchaseCost ? parseFloat(formData.purchaseCost) : undefined,
        serialNumber: formData.serialNumber || undefined, manufacturer: formData.manufacturer || undefined,
        model: formData.model || undefined, condition: formData.condition as any, currentHolder: null,
        photos: photos, nextMaintenanceDue: formData.nextMaintenance ? new Date(formData.nextMaintenance) : undefined,
      });
      
      Alert.alert(t.asset?.success || 'Success', t.asset?.assetAdded || 'Asset added successfully with QR code generated!');
      save.complete();
      save.release();
      closeModal();
      setActiveTab('all');
    } catch (error) {
      console.error('Failed to add asset:', error);
      Alert.alert(t.asset?.error || 'Error', t.asset?.failedToAdd || 'Failed to add asset');
    }
    finally { save.release(); }
  };

  const handleTransfer = async () => {
    if (!canManageAssets) return Alert.alert(t.asset?.error || 'Error', assetManagementPermissionMessage);
    if (!selectedAsset || !formData.to) return Alert.alert(t.asset?.error || 'Error', t.asset?.recipientRequired || 'Recipient is required');
    
    if (!save.acquire()) return;
    try {
      await transferAsset(selectedAsset.id, {
        from: selectedAsset.currentHolder || t.asset?.storage || 'Storage', to: formData.to,
        purpose: formData.purpose, expectedReturn: formData.expectedReturn ? new Date(formData.expectedReturn) : undefined,
        notes: formData.notes,
      }, save.id(`transfer:${selectedAsset.id}`));
      
      Alert.alert(t.asset?.success || 'Success', `${t.asset?.assetTransferred || 'Asset transferred to'} ${formData.to}`);
      save.complete();
      save.release();
      closeModal();
    } catch (error) {
      console.error('Failed to transfer asset:', error);
      Alert.alert(t.asset?.error || 'Error', t.asset?.failedToTransfer || 'Failed to transfer asset');
    }
    finally { save.release(); }
  };

  const handleReturn = async () => {
    if (!canManageAssets) return Alert.alert(t.asset?.error || 'Error', assetManagementPermissionMessage);
    if (!selectedAsset) return;
    
    if (!save.acquire()) return;
    try {
      await returnAsset(selectedAsset.id);
      Alert.alert(t.asset?.success || 'Success', t.asset?.returnToStorage || 'Asset returned to storage');
      save.complete();
      save.release();
      closeModal();
    } catch (error) {
      console.error('Failed to return asset:', error);
      Alert.alert(t.asset?.error || 'Error', t.asset?.failedToReturn || 'Failed to return asset');
    }
    finally { save.release(); }
  };

  const handleMaintenance = async () => {
    if (!canLogMaintenance) return Alert.alert(t.asset?.error || 'Error', assetMaintenancePermissionMessage);
    if (!selectedAsset || !formData.description2) return Alert.alert(t.asset?.error || 'Error', t.asset?.descriptionRequired || 'Description is required');
    
    if (!save.acquire()) return;
    try {
      const maintenanceRecord: any = {
        description: formData.description2, technician: formData.technician || user?.name || 'Unknown',
        photos: photos, severity: formData.severity as any, type: formData.maintenanceType,
        conditionBefore: formData.conditionBefore as any, conditionAfter: formData.conditionAfter as any,
        notes: formData.notes || '',
        skipCycleLink: isMaintenanceOnly,
      };

      if (formData.cost?.trim()) {
        const costValue = parseFloat(formData.cost);
        if (!isNaN(costValue)) maintenanceRecord.cost = costValue;
      }
      
      if (formData.laborHours?.trim()) {
        const hoursValue = parseFloat(formData.laborHours);
        if (!isNaN(hoursValue)) maintenanceRecord.laborHours = hoursValue;
      }
      
      if (formData.partsUsed?.trim()) {
        const parts = formData.partsUsed.split(',').map(p => p.trim()).filter(p => p.length > 0);
        if (parts.length > 0) maintenanceRecord.partsUsed = parts;
      }
      
      if (formData.nextMaintenance?.trim()) {
        try {
          const nextDate = new Date(formData.nextMaintenance);
          if (!isNaN(nextDate.getTime())) maintenanceRecord.nextMaintenanceDue = nextDate;
        } catch {}
      }

      await addMaintenance(selectedAsset.id, maintenanceRecord, save.id(`maintenance:${selectedAsset.id}`));
      Alert.alert(t.asset?.success || 'Success', t.asset?.maintenanceAdded || 'Maintenance record added successfully');
      save.complete();
      save.release();
      closeModal();
    } catch (error) {
      console.error('Failed to add maintenance:', error);
      Alert.alert(t.asset?.error || 'Error', t.asset?.failedToAddMaintenance || 'Failed to add maintenance');
    }
    finally { save.release(); }
  };

  const handleDelete = useCallback((id: string) => {
    if (!canManageAssets) return Alert.alert(t.asset?.error || 'Error', assetDeletePermissionMessage);
    Alert.alert(t.asset?.deleteAsset || 'Delete Asset', t.asset?.deleteConfirmation || 'Are you sure? This cannot be undone.', [
      { text: t.asset?.cancel || 'Cancel', style: 'cancel' },
      { 
        text: t.asset?.delete || 'Delete', style: 'destructive', 
        onPress: async () => {
          try {
            await deleteAsset(id);
            Alert.alert(t.asset?.success || 'Success', t.asset?.assetDeleted || 'Asset deleted');
          } catch (error) {
            console.error('Failed to delete asset:', error);
            Alert.alert(t.asset?.error || 'Error', t.asset?.failedToDelete || 'Failed to delete asset');
          }
        }
      }
    ]);
  }, [canManageAssets, deleteAsset, t.asset]);

  const openModal = useCallback((type: ModalType, asset?: Asset) => {
    if (!save.reset()) return;
    if (!canManageAssets && ['add', 'transfer', 'return'].includes(type)) {
      Alert.alert(t.asset?.error || 'Error', assetManagementPermissionMessage);
      return;
    }
    if (!canLogMaintenance && type === 'maintenance') {
      Alert.alert(t.asset?.error || 'Error', assetMaintenancePermissionMessage);
      return;
    }
    setModalType(type);
    if (asset) {
      setSelectedAsset(asset);
      if (type === 'maintenance') {
        setFormData(prev => ({ ...prev, conditionBefore: asset.condition, conditionAfter: asset.condition }));
      }
    }
    setModalVisible(true);
  }, [save, canManageAssets, canLogMaintenance, t.asset]);

  const handleBarCodeScanned = ({ data }: { data: string }) => {
    if (scanned) return;
    setScanned(true);
    
    const asset = scanQRCode(data);
    if (asset) {
      closeModal();
      setTimeout(() => {
        setSelectedAsset(asset);
        openModal('history', asset);
      }, 300);
    } else {
      Alert.alert(t.asset?.notFound || 'Not Found', t.asset?.assetNotFound || 'Asset not found for this QR code', [
        { text: t.asset?.scanAgain || 'Scan Again', onPress: () => setScanned(false) },
        { text: t.asset?.cancel || 'Cancel', onPress: closeModal, style: 'cancel' }
      ]);
    }
  };

  const assetCardLabels = useMemo<AssetCardLabels>(() => ({
    maintCost: t.asset?.maintCost || 'Maint. Cost',
    assetQRCode: t.asset?.assetQRCode || 'Asset QR code',
    deleteAsset: t.asset?.deleteAsset || t.actions.delete,
    inStorage: t.asset?.inStorage || 'In Storage',
    overdue: t.asset?.overdue || 'OVERDUE',
    util: t.asset?.util || 'util',
    transfer: t.asset?.transfer || 'Transfer',
    return: t.asset?.return || 'Return',
    log: t.asset?.log || 'Log',
  }), [t.asset, t.actions.delete]);

  const renderAssetItem = useCallback(({ item }: { item: Asset }) => (
    <AssetCard
      asset={item}
      utilization={getAssetUtilization(item.id)}
      canManageAssets={canManageAssets}
      labels={assetCardLabels}
      onOpenModal={openModal}
      onDelete={handleDelete}
    />
  ), [getAssetUtilization, canManageAssets, assetCardLabels, openModal, handleDelete]);

  const dashboardItems = useMemo<DashboardListItem[]>(() => {
    const items: DashboardListItem[] = [];
    if (needsMaintenance.length > 0) {
      items.push({
        kind: 'header',
        id: 'header:maintenance',
        title: `${t.asset?.needsAttention || 'Needs Attention'} (${needsMaintenance.length})`,
      });
      const visibleMaintenance = needsMaintenance.slice(0, maintenanceListExpanded ? needsMaintenance.length : 2);
      visibleMaintenance.forEach((asset) => {
        items.push({ kind: 'asset', id: `maintenance:${asset.id}`, asset });
      });
      if (needsMaintenance.length > 2) {
        items.push({ kind: 'maintenanceToggle', id: 'toggle:maintenance' });
      }
    }
    if (checkedOut.length > 0) {
      items.push({
        kind: 'header',
        id: 'header:checkedOut',
        title: `${t.asset?.currentlyCheckedOut || 'Currently Checked Out'} (${checkedOut.length})`,
      });
      checkedOut.forEach((asset) => {
        items.push({ kind: 'asset', id: `checkedOut:${asset.id}`, asset });
      });
    }
    return items;
  }, [needsMaintenance, maintenanceListExpanded, checkedOut, t.asset?.needsAttention, t.asset?.currentlyCheckedOut]);

  const renderDashboardItem = useCallback(({ item }: { item: DashboardListItem }) => {
    if (item.kind === 'header') {
      return (
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{item.title}</Text>
        </View>
      );
    }
    if (item.kind === 'maintenanceToggle') {
      return (
        <TouchableOpacity
          style={[styles.maintenanceListToggle, { marginBottom: 12 }]}
          onPress={() => setMaintenanceListExpanded((expanded) => !expanded)}
          accessibilityRole="button"
        >
          <Text style={styles.maintenanceListToggleText}>
            {maintenanceListExpanded ? t.inventory.showLess : t.inventory.showAllLowStock}
          </Text>
          <Ionicons name={maintenanceListExpanded ? 'chevron-up' : 'chevron-down'} size={16} color={farmSurfaceColors.text} />
        </TouchableOpacity>
      );
    }
    return (
      <AssetCard
        asset={item.asset}
        utilization={getAssetUtilization(item.asset.id)}
        canManageAssets={canManageAssets}
        labels={assetCardLabels}
        onOpenModal={openModal}
        onDelete={handleDelete}
      />
    );
  }, [maintenanceListExpanded, t.inventory.showLess, t.inventory.showAllLowStock, getAssetUtilization, canManageAssets, assetCardLabels, openModal, handleDelete]);

  const renderQRViewModal = () => {
    if (!selectedAsset) return null;
    return (
      <View style={styles.qrViewContainer}>
        <Text style={styles.qrTitle}>{selectedAsset.name}</Text>
        <Text style={styles.qrSubtitle}>{t.asset?.scanToView || 'Scan to view asset details'}</Text>
        <View style={styles.qrCodeWrapper}>
          <QRCode value={`ASSET:${selectedAsset.id}`} size={250} backgroundColor="white" />
        </View>
        <View style={styles.qrInfo}>
          <Text style={styles.qrInfoLabel}>{t.asset?.assetId || 'Asset ID'}</Text>
          <Text style={styles.qrInfoValue}>{selectedAsset.id}</Text>
        </View>
        {selectedAsset.serialNumber && (
          <View style={styles.qrInfo}>
            <Text style={styles.qrInfoLabel}>{t.asset?.serialNumber || 'Serial Number'}</Text>
            <Text style={styles.qrInfoValue}>{selectedAsset.serialNumber}</Text>
          </View>
        )}
      </View>
    );
  };

  const renderQRScanModal = () => {
    if (hasPermission === null) {
      return (
        <View style={styles.cameraPlaceholder}>
          <Text style={styles.cameraText}>{t.asset?.requestingPermission || 'Requesting camera permission...'}</Text>
        </View>
      );
    }
    if (hasPermission === false) {
      return (
        <View style={styles.cameraPlaceholder}>
          <Ionicons name="camera-outline" size={48} color={farmSurfaceColors.danger} />
          <Text style={[styles.cameraText, { color: '#FFF', marginTop: 16 }]}>{t.asset?.permissionDenied || 'Camera permission denied'}</Text>
          <Text style={[styles.cameraText, { fontSize: Platform.OS === 'android' ? 13 : 14, color: '#dce8f2', marginTop: 8 }]}>
            {t.asset?.enableCameraAccess || 'Please enable camera access in your device settings'}
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.cameraContainer}>
        <CameraView style={styles.camera} onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }} />
        <View style={styles.scanOverlay}>
          <View style={styles.scanFrame} />
          <Text style={styles.scanText}>
            {scanned ? t.asset?.processing || 'Processing...' : t.asset?.pointCamera || 'Point camera at asset QR code'}
          </Text>
          {scanned && (
            <TouchableOpacity style={styles.rescanBtn} onPress={() => setScanned(false)}>
              <Text style={styles.rescanText}>{t.asset?.scanAgain || 'Scan Again'}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  const renderHistoryModal = () => {
    if (!selectedAsset) return null;
    const totalCost = selectedAsset.totalMaintenanceCost;
    const frequency = getMaintenanceFrequency(selectedAsset.id);
    
    return (
      <ScrollView style={styles.historyScroll} contentContainerStyle={styles.historyScrollContent}>
        {selectedAsset.photos.length > 0 && (
          <ScrollView horizontal style={{ marginBottom: 16 }}>
            {selectedAsset.photos.map((uri, i) => 
              <Image key={i} source={{ uri }} style={styles.historyImage} />
            )}
          </ScrollView>
        )}

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>{t.asset?.totalMaintenanceCost || 'Total Maint. Cost'}</Text>
            <Text style={styles.statValue}>${totalCost.toFixed(2)}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>{t.asset?.records || 'Records'}</Text>
            <Text style={styles.statValue}>{selectedAsset.maintenanceHistory.length}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>{t.asset?.frequency || 'Frequency'}</Text>
            <Text style={styles.statValue}>{frequency}/mo</Text>
          </View>
        </View>

        <Text style={styles.historyTitle}>{t.asset?.transferHistory || 'Transfer History'} ({selectedAsset.transferHistory.length})</Text>
        {selectedAsset.transferHistory.length === 0 ? (
          <Text style={styles.emptyHistory}>{t.asset?.noTransfersYet || 'No transfers yet'}</Text>
        ) : (
          selectedAsset.transferHistory.slice().reverse().map(trans => (
            <View key={trans.id} style={styles.historyItem}>
              <View style={[styles.historyIcon, { backgroundColor: '#315f57' }]}>
                <Ionicons name="swap-horizontal" size={16} color="#fff" />
              </View>
              <View style={styles.historyContent}>
                <Text style={styles.historyQty}>{trans.from} → {trans.to}</Text>
                <Text style={styles.historyDate}>{new Date(trans.date).toLocaleString()}</Text>
                {trans.purpose && <Text style={styles.historyNotes}>{t.asset?.purpose || 'Purpose'}: {trans.purpose}</Text>}
                {trans.returned && <Text style={[styles.historyNotes, { color: '#27ae60' }]}>
                  {t.asset?.returned || 'Returned'}: {new Date(trans.returned).toLocaleString()}
                </Text>}
                {trans.expectedReturn && !trans.returned && <Text style={styles.historyNotes}>
                  {t.asset?.expected || 'Expected'}: {new Date(trans.expectedReturn).toLocaleDateString()}
                </Text>}
              </View>
            </View>
          ))
        )}

        <Text style={[styles.historyTitle, { marginTop: 20 }]}>
          {t.asset?.maintenanceHistory || 'Maintenance History'} ({selectedAsset.maintenanceHistory.length})
        </Text>
        {selectedAsset.maintenanceHistory.length === 0 ? (
          <Text style={styles.emptyHistory}>{t.asset?.noMaintenanceYet || 'No maintenance records yet'}</Text>
        ) : (
          selectedAsset.maintenanceHistory.slice().reverse().map(m => (
            <View key={m.id} style={styles.historyItem}>
              <View style={[styles.historyIcon, { backgroundColor: '#f39c12' }]}>
                <Ionicons name="construct" size={16} color="#fff" />
              </View>
              <View style={styles.historyContent}>
                <View style={styles.maintenanceHeader}>
                  <Text style={[styles.historyQty, styles.maintenanceDescription]}>{m.description}</Text>
                  <View style={[styles.typeTag, { backgroundColor: MAINTENANCE_TYPE_COLORS[m.type] + '20' }]}>
                    <Text style={styles.typeText}>{m.type}</Text>
                  </View>
                </View>
                <Text style={styles.historyDate}>{new Date(m.date).toLocaleString()} • {m.technician}</Text>
                {m.cost && <Text style={styles.historyNotes}>{t.asset?.cost || 'Cost'}: ${m.cost.toFixed(2)}</Text>}
                {m.laborHours && <Text style={styles.historyNotes}>{t.asset?.laborHours || 'Labor'}: {m.laborHours}h</Text>}
                {m.partsUsed && m.partsUsed.length > 0 && (
                  <Text style={styles.historyNotes}>{t.asset?.partsUsed || 'Parts'}: {m.partsUsed.join(', ')}</Text>
                )}
                {m.conditionBefore && m.conditionAfter && (
                  <Text style={styles.historyNotes}>
                    {t.asset?.condition || 'Condition'}: {m.conditionBefore} → {m.conditionAfter}
                  </Text>
                )}
                {m.severity && <Text style={[styles.historyNotes, { 
                  color: m.severity === 'High' ? '#e74c3c' : m.severity === 'Medium' ? '#f39c12' : '#27ae60' 
                }]}>{t.asset?.severity || 'Severity'}: {m.severity}</Text>}
                {m.photos.length > 0 && (
                  <ScrollView horizontal style={{ marginTop: 8 }}>
                    {m.photos.map((uri, i) => 
                      <Image key={i} source={{ uri }} style={{ width: 80, height: 80, borderRadius: 8, marginRight: 8 }} />
                    )}
                  </ScrollView>
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    );
  };

  const getModalTitle = () => {
    const titles = {
      add: t.asset?.addAsset || 'Add Asset',
      transfer: t.asset?.transferAsset || 'Transfer Asset',
      maintenance: t.asset?.logMaintenance || 'Log Maintenance',
      return: t.asset?.returnAsset || 'Return Asset',
      'qr-view': t.asset?.assetQRCode || 'Asset QR Code',
      history: t.asset?.assetHistory || 'Asset History'
    };
    if (modalType === 'qr-scan') return '';
    return titles[modalType as keyof typeof titles] || '';
  };

  const renderFormField = (label: string, placeholder: string, value: string, onChange: (v: string) => void, props?: any) => (
    <View style={styles.input}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholder={placeholder} value={value} onChangeText={onChange} 
        style={[styles.textInput, props?.multiline && styles.textArea]} {...props}
        placeholderTextColor={farmSurfaceColors.mutedText} />
    </View>
  );

  const sameFarm = !!company?.id && currentCompanyId === company.id;
  const list = useFarmListState(activeTab === 'dashboard' ? 'dashboard' : 'assets', sameFarm && assets.length > 0, {
    ready: sameFarm && !loading && !error && !!retryAssets,
    failed: sameFarm && !!error,
    retry: retryAssets ?? (() => {
      if (company?.id) void initializeForCompany(company.id).catch(() => {});
    }),
  });

  return (
    <View style={styles.outerContainer}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.topSafeArea} edges={['top', 'left', 'right']}>
        <FarmPageHeader
          title={t.asset?.title || 'Asset Management'}
          onBack={() => router.back()}
          backLabel={t.actions.back}
          right={(
            <View style={styles.headerActions}>
              <FarmHeaderButton icon="qr-code" label={t.asset?.scanToView || 'Scan asset QR code'} onPress={() => openModal('qr-scan')} />
              {canManageAssets && (
                <FarmHeaderButton
                  icon="add"
                  label={t.asset?.addAsset || 'Add asset'}
                  onPress={() => { resetForm(); openModal('add'); }}
                />
              )}
            </View>
          )}
        />
      </SafeAreaView>

      <View style={styles.container}>
        <View style={styles.tabs}>
          <FarmCompactFilter
            value={activeTab}
            onChange={setActiveTab}
            options={[
              { value: 'dashboard', label: t.asset?.dashboard || 'Dashboard' },
              { value: 'all', label: t.asset?.allAssets || 'All Assets' },
            ]}
          />
        </View>

        {activeTab === 'all' && (
          <View style={styles.searchContainer}>
            <View style={styles.searchRow}>
              <TextInput placeholder={t.asset?.searchPlaceholder || "Search assets or serial numbers..."}
                value={searchQuery} onChangeText={setSearchQuery} style={[styles.textInput, styles.searchInput]}
                placeholderTextColor={farmSurfaceColors.mutedText} />
              <TouchableOpacity
                style={styles.categorySelector}
                onPress={() => setCategoryModalVisible(true)}
                accessibilityRole="button"
                accessibilityLabel={t.asset?.category || 'Select category'}
              >
                <Text style={styles.categorySelectorText} numberOfLines={1}>
                  {categoryFilter || t.inventory.allCategories}
                </Text>
                <Ionicons name="chevron-down" size={14} color="#0d2137" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {list.notice}
        {list.blocked ? list.placeholder : activeTab === 'dashboard' ? (
          <FlatList<DashboardListItem>
            data={dashboardItems}
            keyExtractor={assetKeyExtractor}
            renderItem={renderDashboardItem}
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={(
              <View style={styles.metricsGrid}>
                {[
                  { label: t.asset?.totalAssets || 'Total Assets', value: assets.length },
                  { label: t.asset?.needsMaintenance || 'Needs Maintenance', value: needsMaintenance.length },
                  { label: t.asset?.checkedOut || 'Checked Out', value: checkedOut.length },
                  { label: t.asset?.totalMaintenanceCost || 'Total Maint. Cost', value: `${totalMaintenanceCost.toFixed(0)}` },
                ].map((m, i) => (
                  <View key={i} style={styles.metricCard}>
                    <Text style={styles.metricLabel}>{m.label}</Text>
                    <Text style={styles.metricValue}>{m.value}</Text>
                  </View>
                ))}
              </View>
            )}
          />
        ) : (
          <FlatList<Asset>
            data={filteredAssets}
            keyExtractor={assetKeyExtractor}
            renderItem={renderAssetItem}
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            initialNumToRender={10}
            maxToRenderPerBatch={10}
            windowSize={7}
            removeClippedSubviews={Platform.OS === 'android'}
            ListEmptyComponent={(
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>{t.asset?.noAssets || 'No Assets'}</Text>
                <Text style={styles.emptySub}>
                  {searchQuery || categoryFilter ? t.asset?.noMatchingAssets || 'No assets match your filters' : t.asset?.addAssetsToStart || 'Add assets to start tracking'}
                </Text>
              </View>
            )}
          />
        )}
      </View>

      <Modal visible={categoryModalVisible} animationType="fade" transparent onRequestClose={() => setCategoryModalVisible(false)}>
        <View style={styles.categoryOverlay}>
          <FarmModalBackdrop />
          <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={() => setCategoryModalVisible(false)} />
          <View style={[farmPageStyles.card, styles.categoryModal]} accessibilityViewIsModal>
            <Text accessibilityRole="header" style={styles.categoryModalTitle}>{t.asset?.category || 'Category'}</Text>
            <TouchableOpacity
              style={[styles.categoryOption, categoryFilter === null && styles.categoryOptionActive]}
              onPress={() => {
                setCategoryFilter(null);
                setCategoryModalVisible(false);
              }}
            >
              <Text style={[styles.categoryOptionText, categoryFilter === null && styles.categoryOptionTextActive]}>{t.inventory.allCategories}</Text>
              {categoryFilter === null && <Ionicons name="checkmark" size={18} color={farmSurfaceColors.text} />}
            </TouchableOpacity>
            {CATEGORIES.map((category) => (
              <TouchableOpacity
                key={category}
                style={[styles.categoryOption, categoryFilter === category && styles.categoryOptionActive]}
                onPress={() => {
                  setCategoryFilter(category);
                  setCategoryModalVisible(false);
                }}
              >
                <Text style={[styles.categoryOptionText, categoryFilter === category && styles.categoryOptionTextActive]}>{category}</Text>
                {categoryFilter === category && <Ionicons name="checkmark" size={18} color={farmSurfaceColors.text} />}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      <Modal visible={modalVisible && modalType !== 'qr-scan'} animationType="slide" transparent onRequestClose={closeModal}>
        <View style={styles.modalContainer}>
          <FarmModalBackdrop />
          <View style={styles.modalContent} pointerEvents={savePending ? 'none' : 'auto'}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{getModalTitle()}</Text>
              <FarmHeaderButton icon="close" label={t.actions.cancel} disabled={savePending} onPress={closeModal} />
            </View>

            {modalType === 'history' ? renderHistoryModal() : modalType === 'qr-view' ? renderQRViewModal() : (
              <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
                {modalType === 'add' && (
                  <>
                    {renderFormField(t.asset?.assetName || 'Asset Name' + ' *', t.asset?.assetNamePlaceholder || "e.g., Aerator #1", 
                      formData.name, v => setFormData(p => ({ ...p, name: v })))}
                    {renderFormField(t.asset?.description || 'Description', t.asset?.descriptionPlaceholder || "Details about the asset", 
                      formData.description, v => setFormData(p => ({ ...p, description: v })), { multiline: true, numberOfLines: 3 })}
                    <Text style={styles.helperNote}>Asset costs stay in the asset register. Record the matching Equipment or Repairs transaction in Finance once; costs are not posted automatically.</Text>
                    <View style={styles.row}>
                      <View style={styles.rowField}>
                        {renderFormField(t.asset?.serialNumber || 'Serial Number', "SN123456",
                          formData.serialNumber, v => setFormData(p => ({ ...p, serialNumber: v })))}
                      </View>
                      <View style={{ width: 8 }} />
                      <View style={styles.rowField}>
                        {renderFormField(t.asset?.purchaseCost || 'Purchase Cost' + ' ($)', "5000",
                          formData.purchaseCost, v => setFormData(p => ({ ...p, purchaseCost: v })), { keyboardType: 'numeric' })}
                      </View>
                    </View>
                    <View style={styles.row}>
                      <View style={styles.rowField}>
                        {renderFormField(t.asset?.manufacturer || 'Manufacturer', t.asset?.manufacturerPlaceholder || "Brand name",
                          formData.manufacturer, v => setFormData(p => ({ ...p, manufacturer: v })))}
                      </View>
                      <View style={{ width: 8 }} />
                      <View style={styles.rowField}>
                        {renderFormField(t.asset?.model || 'Model', t.asset?.modelPlaceholder || "Model #",
                          formData.model, v => setFormData(p => ({ ...p, model: v })))}
                      </View>
                    </View>
                    <View style={styles.input}>
                      <Text style={styles.label}>{t.asset?.category || 'Category'} *</Text>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        {CATEGORIES.map(cat => (
                          <TouchableOpacity key={cat} style={[styles.chip, formData.category === cat && styles.chipActive]} 
                            onPress={() => setFormData(p => ({ ...p, category: cat }))}>
                            <Text style={[styles.chipText, formData.category === cat && styles.chipTextActive]}>{cat}</Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                    <View style={styles.input}>
                      <Text style={styles.label}>{t.asset?.condition || 'Condition'} *</Text>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        {CONDITIONS.map(cond => (
                          <TouchableOpacity key={cond} style={[styles.chip, formData.condition === cond && styles.chipActive]} 
                            onPress={() => setFormData(p => ({ ...p, condition: cond }))}>
                            <Text style={[styles.chipText, formData.condition === cond && styles.chipTextActive]}>{cond}</Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                    {renderDateField(t.asset?.purchaseDate || 'Purchase Date', formData.purchaseDate, 'purchaseDate')}
                    {renderDateField(t.asset?.nextMaintenanceDue || 'Next Maintenance Due', formData.nextMaintenance, 'nextMaintenance')}
                    <TouchableOpacity style={styles.photoBtn} onPress={pickImage}>
                      <Ionicons name="camera" size={20} color={farmSurfaceColors.secondaryText} />
                      <Text style={styles.photoBtnText}>{t.asset?.addPhotos || 'Add Photos'} ({photos.length})</Text>
                    </TouchableOpacity>
                    {photos.length > 0 && (
                      <ScrollView horizontal style={{ marginTop: 8 }}>
                        {photos.map((uri, i) => 
                          <Image key={i} source={{ uri }} style={{ width: 80, height: 80, borderRadius: 8, marginRight: 8 }} />
                        )}
                      </ScrollView>
                    )}
                  </>
                )}

                {modalType === 'transfer' && selectedAsset && (
                  <>
                    <View style={styles.banner}>
                      <Ionicons name="cube" size={20} color={farmSurfaceColors.secondaryText} />
                      <Text style={styles.bannerText}>{selectedAsset.name}</Text>
                    </View>
                    {renderFormField(t.asset?.transferTo || 'Transfer To (Person Name)' + ' *', t.asset?.transferToPlaceholder || "e.g., John Doe", 
                      formData.to, v => setFormData(p => ({ ...p, to: v })))}
                    {renderFormField(t.asset?.purpose || 'Purpose', t.asset?.purposePlaceholder || "Why is this asset being transferred?", 
                      formData.purpose, v => setFormData(p => ({ ...p, purpose: v })))}
                    {renderDateField(t.asset?.expectedReturnDate || 'Expected Return Date', formData.expectedReturn, 'expectedReturn')}
                    {renderFormField(t.asset?.notes || 'Notes', t.asset?.notesPlaceholder || "Additional notes", 
                      formData.notes, v => setFormData(p => ({ ...p, notes: v })), { multiline: true, numberOfLines: 3 })}
                  </>
                )}

                {modalType === 'maintenance' && selectedAsset && (
                  <>
                    <View style={styles.banner}>
                      <Ionicons name="cube" size={20} color={farmSurfaceColors.secondaryText} />
                      <Text style={styles.bannerText}>{selectedAsset.name}</Text>
                    </View>
                    <View style={styles.input}>
                      <Text style={styles.label}>{t.asset?.maintenanceType || 'Maintenance Type'} *</Text>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        {MAINTENANCE_TYPES.map(type => (
                          <TouchableOpacity key={type} style={[styles.chip, formData.maintenanceType === type && styles.chipActive]} 
                            onPress={() => setFormData(p => ({ ...p, maintenanceType: type }))}>
                            <Text style={[styles.chipText, formData.maintenanceType === type && styles.chipTextActive]}>{type}</Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                    {renderFormField(t.asset?.description || 'Description' + ' *', t.asset?.maintenanceDescriptionPlaceholder || "What maintenance was performed?", 
                      formData.description2, v => setFormData(p => ({ ...p, description2: v })), { multiline: true, numberOfLines: 3 })}
                    <Text style={styles.helperNote}>Record this maintenance cost once in Finance under Repairs. Saving here updates the asset record only.</Text>
                    <View style={styles.row}>
                      <View style={styles.rowField}>
                        {renderFormField(t.asset?.cost || 'Cost' + ' ($)', "150.00",
                          formData.cost, v => setFormData(p => ({ ...p, cost: v })), { keyboardType: 'numeric' })}
                      </View>
                      <View style={{ width: 8 }} />
                      <View style={styles.rowField}>
                        {renderFormField(t.asset?.laborHours || 'Labor Hours', "2.5",
                          formData.laborHours, v => setFormData(p => ({ ...p, laborHours: v })), { keyboardType: 'numeric' })}
                      </View>
                    </View>
                    {renderFormField(t.asset?.partsUsed || 'Parts Used' + ' (comma separated)', "Filter, Oil, Gasket", 
                      formData.partsUsed, v => setFormData(p => ({ ...p, partsUsed: v })))}
                    {renderFormField(t.asset?.technician || 'Technician/Person', user?.name || 'Your name', 
                      formData.technician, v => setFormData(p => ({ ...p, technician: v })))}
                    <View style={styles.row}>
                      <View style={[styles.input, { flex: 1, marginRight: 8 }]}>
                        <Text style={styles.label}>{t.asset?.conditionBefore || 'Condition Before'}</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                          {CONDITIONS.slice(0, 3).map(cond => (
                            <TouchableOpacity key={cond} style={[styles.chipSmall, formData.conditionBefore === cond && styles.chipActive]} 
                              onPress={() => setFormData(p => ({ ...p, conditionBefore: cond }))}>
                              <Text style={[styles.chipTextSmall, formData.conditionBefore === cond && styles.chipTextActive]}>{cond}</Text>
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                      </View>
                      <View style={[styles.input, { flex: 1 }]}>
                        <Text style={styles.label}>{t.asset?.conditionAfter || 'Condition After'}</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                          {CONDITIONS.slice(0, 3).map(cond => (
                            <TouchableOpacity key={cond} style={[styles.chipSmall, formData.conditionAfter === cond && styles.chipActive]} 
                              onPress={() => setFormData(p => ({ ...p, conditionAfter: cond }))}>
                              <Text style={[styles.chipTextSmall, formData.conditionAfter === cond && styles.chipTextActive]}>{cond}</Text>
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                      </View>
                    </View>
                    <View style={styles.input}>
                      <Text style={styles.label}>{t.asset?.severity || 'Severity'}</Text>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        {SEVERITIES.map(sev => (
                          <TouchableOpacity key={sev} style={[styles.chip, formData.severity === sev && styles.chipActive]} 
                            onPress={() => setFormData(p => ({ ...p, severity: sev }))}>
                            <Text style={[styles.chipText, formData.severity === sev && styles.chipTextActive]}>{sev}</Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                    {renderDateField(t.asset?.nextMaintenanceDue || 'Next Maintenance Due', formData.nextMaintenance, 'nextMaintenance')}
                    {renderFormField(t.asset?.additionalNotes || 'Additional Notes', t.asset?.additionalNotesPlaceholder || "Any other details...", 
                      formData.notes, v => setFormData(p => ({ ...p, notes: v })), { multiline: true, numberOfLines: 2 })}
                    <TouchableOpacity style={styles.photoBtn} onPress={pickImage}>
                      <Ionicons name="camera" size={20} color={farmSurfaceColors.secondaryText} />
                      <Text style={styles.photoBtnText}>{t.asset?.addPhotos || 'Add Photos'} ({photos.length})</Text>
                    </TouchableOpacity>
                    {photos.length > 0 && (
                      <ScrollView horizontal style={{ marginTop: 8 }}>
                        {photos.map((uri, i) => 
                          <Image key={i} source={{ uri }} style={{ width: 80, height: 80, borderRadius: 8, marginRight: 8 }} />
                        )}
                      </ScrollView>
                    )}
                  </>
                )}

                {modalType === 'return' && selectedAsset && (
                  <View style={styles.banner}>
                    <Ionicons name="checkmark-circle" size={20} color="#27ae60" />
                    <Text style={styles.bannerText}>{t.asset?.return || 'Return'} {selectedAsset.name} {t.asset?.storage || 'to storage'}?</Text>
                  </View>
                )}

                <View style={styles.formFooter}>
                  <FarmFormActions
                    onCancel={closeModal}
                    saving={savePending}
                    onSave={modalType === 'add' ? handleAddAsset : modalType === 'transfer' ? handleTransfer :
                      modalType === 'maintenance' ? handleMaintenance : handleReturn}
                    saveLabel={modalType === 'transfer' ? (t.asset?.transfer || 'Transfer') :
                      modalType === 'return' ? (t.asset?.confirmReturn || 'Confirm Return') : undefined}
                  />
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={modalVisible && modalType === 'qr-scan'} animationType="fade" onRequestClose={closeModal}>
        <View style={{ flex: 1, backgroundColor: 'black' }}>
          {renderQRScanModal()}
          <TouchableOpacity disabled={savePending} onPress={closeModal} accessibilityRole="button" accessibilityLabel={t.actions.cancel}
            style={{ position: 'absolute', top: 40, right: 20, backgroundColor: 'rgba(0,0,0,0.6)', 
              padding: 12, borderRadius: 50, zIndex: 10 }}>
            <Ionicons name="close" size={30} color="white" />
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: { flex: 1, backgroundColor: farmSurfaceColors.background },
  topSafeArea: { backgroundColor: farmSurfaceColors.background, zIndex: 1 },
  headerActions: { flexDirection: 'row', gap: 8 },
  container: { flex: 1, backgroundColor: farmSurfaceColors.background },
  tabs: { marginHorizontal: 16, paddingTop: 16, marginBottom: 4 },
  searchContainer: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: 12, paddingVertical: 8 },
  categorySelector: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '48%', backgroundColor: farmSurfaceColors.card, borderWidth: 1, borderColor: farmSurfaceColors.border, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8 },
  categorySelectorText: { flexShrink: 1, fontSize: 13, fontWeight: '500', color: farmSurfaceColors.text },
  textInput: { backgroundColor: farmSurfaceColors.card, borderRadius: Platform.OS === 'android' ? 10 : 12, padding: Platform.OS === 'android' ? 12 : 14, color: farmSurfaceColors.text, fontSize: Platform.OS === 'android' ? 14 : 15, borderWidth: 1, borderColor: farmSurfaceColors.border },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: Platform.OS === 'android' ? 14 : 16, paddingVertical: Platform.OS === 'android' ? 7 : 8, borderRadius: Platform.OS === 'android' ? 18 : 20, backgroundColor: farmSurfaceColors.control, marginRight: Platform.OS === 'android' ? 7 : 8, borderWidth: 1, borderColor: farmSurfaceColors.border },
  chipActive: { backgroundColor: farmSurfaceColors.selected, borderColor: farmSurfaceColors.selected },
  chipText: { fontSize: Platform.OS === 'android' ? 12 : 13, fontWeight: '600', color: farmSurfaceColors.text },
  chipTextActive: { color: farmSurfaceColors.text },
  chipSmall: { minHeight: 44, justifyContent: 'center', paddingHorizontal: Platform.OS === 'android' ? 10 : 12, paddingVertical: Platform.OS === 'android' ? 5 : 6, borderRadius: Platform.OS === 'android' ? 14 : 16, backgroundColor: farmSurfaceColors.control, marginRight: Platform.OS === 'android' ? 5 : 6, borderWidth: 1, borderColor: farmSurfaceColors.border },
  chipTextSmall: { fontSize: Platform.OS === 'android' ? 10 : 11, fontWeight: '600', color: farmSurfaceColors.text },
  scroll: { padding: Platform.OS === 'android' ? 14 : 16 },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Platform.OS === 'android' ? 10 : 12, marginBottom: Platform.OS === 'android' ? 18 : 20 },
  metricCard: { flex: 1, minWidth: '47%', backgroundColor: farmSurfaceColors.card, borderRadius: 12, padding: Platform.OS === 'android' ? 14 : 16, borderWidth: 1, borderColor: farmSurfaceColors.border },
  metricLabel: { fontSize: 12, color: farmSurfaceColors.secondaryText, marginBottom: 4, fontWeight: '500' },
  metricValue: { fontSize: Platform.OS === 'android' ? 16 : 18, fontWeight: '700', color: farmSurfaceColors.text },
  section: { marginBottom: Platform.OS === 'android' ? 18 : 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: Platform.OS === 'android' ? 7 : 8, marginBottom: Platform.OS === 'android' ? 10 : 12 },
  sectionTitle: { flex: 1, fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: 'bold', color: farmSurfaceColors.text },
  maintenanceListToggle: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10 },
  maintenanceListToggleText: { color: farmSurfaceColors.secondaryText, fontSize: 13, fontWeight: '600' },
  card: { backgroundColor: farmSurfaceColors.card, borderRadius: 12, padding: Platform.OS === 'android' ? 14 : 16, marginBottom: Platform.OS === 'android' ? 10 : 12, borderWidth: 1, borderColor: farmSurfaceColors.border },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: Platform.OS === 'android' ? 10 : 12 },
  cardTitle: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: Platform.OS === 'android' ? 10 : 12 },
  assetImage: { width: Platform.OS === 'android' ? 44 : 48, height: Platform.OS === 'android' ? 44 : 48, borderRadius: Platform.OS === 'android' ? 10 : 12 },
  cardInfo: { flex: 1 },
  cardName: { fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: 'bold', color: farmSurfaceColors.text, marginBottom: 4 },
  cardMeta: { fontSize: Platform.OS === 'android' ? 12 : 13, color: farmSurfaceColors.text, fontWeight: '600', marginBottom: 4 },
  conditionText: { fontSize: Platform.OS === 'android' ? 11 : 12, color: farmSurfaceColors.secondaryText, fontWeight: '600', marginBottom: 2 },
  costText: { fontSize: Platform.OS === 'android' ? 11 : 12, color: farmSurfaceColors.text },
  cardActions: { flexDirection: 'row', gap: Platform.OS === 'android' ? 7 : 8 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: farmSurfaceColors.control, borderRadius: 12 },
  holderSection: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Platform.OS === 'android' ? 7 : 8, paddingVertical: Platform.OS === 'android' ? 9 : 10, borderTopWidth: 1, borderTopColor: farmSurfaceColors.border, marginBottom: Platform.OS === 'android' ? 7 : 8 },
  holderText: { flex: 1, minWidth: 0, fontSize: Platform.OS === 'android' ? 12 : 13, color: farmSurfaceColors.text },
  overdueTag: { backgroundColor: farmSurfaceColors.warningInset, paddingHorizontal: Platform.OS === 'android' ? 7 : 8, paddingVertical: 4, borderRadius: Platform.OS === 'android' ? 7 : 8 },
  overdueText: { fontSize: Platform.OS === 'android' ? 9 : 10, fontWeight: '700', color: farmSurfaceColors.warningText },
  utilizationTag: { flexShrink: 0, backgroundColor: farmSurfaceColors.inset, paddingHorizontal: Platform.OS === 'android' ? 7 : 8, paddingVertical: 4, borderRadius: Platform.OS === 'android' ? 7 : 8 },
  utilizationText: { flexShrink: 1, fontSize: Platform.OS === 'android' ? 9 : 10, fontWeight: '700', color: farmSurfaceColors.secondaryText },
  actions: { flexDirection: 'row', gap: Platform.OS === 'android' ? 7 : 8 },
  actionBtn: { minHeight: 44, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: Platform.OS === 'android' ? 9 : 10, borderRadius: 9, backgroundColor: farmSurfaceColors.primary },
  actionBtnSec: { backgroundColor: farmSurfaceColors.control, borderWidth: 1, borderColor: farmSurfaceColors.border },
  actionText: { fontSize: 12, fontWeight: '700', color: farmSurfaceColors.onPrimary },
  actionTextSec: { color: farmSurfaceColors.text },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: Platform.OS === 'android' ? 50 : 60 },
  emptyTitle: { fontSize: Platform.OS === 'android' ? 18 : 20, fontWeight: 'bold', color: farmSurfaceColors.text, marginTop: Platform.OS === 'android' ? 14 : 16 },
  emptySub: { fontSize: Platform.OS === 'android' ? 13 : 14, color: farmSurfaceColors.secondaryText, marginTop: Platform.OS === 'android' ? 7 : 8, textAlign: 'center', paddingHorizontal: Platform.OS === 'android' ? 28 : 32 },
  categoryOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  categoryModal: { width: '100%', maxWidth: 400, padding: 16, gap: 6 },
  categoryModalTitle: { fontSize: 19, fontWeight: '700', color: farmSurfaceColors.text, marginBottom: 6 },
  categoryOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 13, paddingHorizontal: 14, borderRadius: 10, backgroundColor: farmSurfaceColors.control, borderWidth: 1, borderColor: farmSurfaceColors.border, marginBottom: 8 },
  categoryOptionActive: { backgroundColor: farmSurfaceColors.selected, borderColor: farmSurfaceColors.selected },
  categoryOptionText: { fontSize: 14, color: farmSurfaceColors.text, fontWeight: '500' },
  categoryOptionTextActive: { color: farmSurfaceColors.text, fontWeight: '700' },
  formFooter: { marginTop: 16, marginBottom: 12 },
  modalContainer: { flex: 1, justifyContent: 'flex-end' },
  modalContent: { backgroundColor: farmSurfaceColors.card, borderTopLeftRadius: Platform.OS === 'android' ? 20 : 24, borderTopRightRadius: Platform.OS === 'android' ? 20 : 24, maxHeight: '90%', shadowColor: '#dce8f2', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.2, shadowRadius: 12, elevation: 8 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Platform.OS === 'android' ? 10 : 12, padding: Platform.OS === 'android' ? 18 : 20, borderBottomWidth: 1, borderBottomColor: farmSurfaceColors.border },
  modalTitle: { flex: 1, minWidth: 0, fontSize: Platform.OS === 'android' ? 16 : 18, fontWeight: 'bold', color: farmSurfaceColors.text },
  form: { maxHeight: Platform.OS === 'android' ? 450 : 500 },
  formContent: { padding: Platform.OS === 'android' ? 18 : 20 },
  input: { marginBottom: Platform.OS === 'android' ? 14 : 16 },
  label: { flexShrink: 1, fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '600', color: farmSurfaceColors.text, marginBottom: Platform.OS === 'android' ? 7 : 8 },
  textArea: { height: Platform.OS === 'android' ? 72 : 80, textAlignVertical: 'top' },
  row: { flexDirection: 'row', width: '100%' },
  rowField: { flex: 1, minWidth: 0 },
  helperNote: { color: farmSurfaceColors.secondaryText, fontSize: 12, lineHeight: 17, marginBottom: 12, flexShrink: 1 },
  photoBtn: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Platform.OS === 'android' ? 7 : 8, paddingVertical: Platform.OS === 'android' ? 10 : 12, borderRadius: Platform.OS === 'android' ? 10 : 12, backgroundColor: farmSurfaceColors.control, borderWidth: 1, borderColor: farmSurfaceColors.border, borderStyle: 'dashed' },
  photoBtnText: { fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '600', color: farmSurfaceColors.secondaryText },
  banner: { flexDirection: 'row', alignItems: 'center', gap: Platform.OS === 'android' ? 10 : 12, padding: Platform.OS === 'android' ? 14 : 16, borderRadius: Platform.OS === 'android' ? 10 : 12, backgroundColor: farmSurfaceColors.inset, marginBottom: Platform.OS === 'android' ? 14 : 16 },
  bannerText: { flex: 1, fontSize: Platform.OS === 'android' ? 14 : 15, fontWeight: '600', color: farmSurfaceColors.text },
  qrViewContainer: { padding: Platform.OS === 'android' ? 18 : 20, alignItems: 'center' },
  qrTitle: { fontSize: Platform.OS === 'android' ? 18 : 20, fontWeight: 'bold', color: farmSurfaceColors.text, marginBottom: Platform.OS === 'android' ? 7 : 8 },
  qrSubtitle: { fontSize: Platform.OS === 'android' ? 13 : 14, color: farmSurfaceColors.secondaryText, marginBottom: Platform.OS === 'android' ? 20 : 24 },
  qrCodeWrapper: { backgroundColor: farmSurfaceColors.card, padding: Platform.OS === 'android' ? 18 : 20, borderRadius: Platform.OS === 'android' ? 14 : 16, marginBottom: Platform.OS === 'android' ? 20 : 24 },
  qrInfo: { width: '100%', backgroundColor: farmSurfaceColors.inset, padding: Platform.OS === 'android' ? 14 : 16, borderRadius: Platform.OS === 'android' ? 10 : 12, marginBottom: Platform.OS === 'android' ? 10 : 12 },
  qrInfoLabel: { fontSize: Platform.OS === 'android' ? 11 : 12, color: farmSurfaceColors.text, marginBottom: 4 },
  qrInfoValue: { fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '600', color: farmSurfaceColors.text },
  cameraContainer: { flex: 1, position: 'relative' },
  camera: { flex: 1 },
  cameraPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000', padding: Platform.OS === 'android' ? 18 : 20 },
  cameraText: { fontSize: Platform.OS === 'android' ? 15 : 16, color: farmSurfaceColors.secondaryText, textAlign: 'center' },
  scanOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  scanFrame: { width: Platform.OS === 'android' ? 230 : 250, height: Platform.OS === 'android' ? 230 : 250, borderWidth: 3, borderColor: '#315f57', borderRadius: Platform.OS === 'android' ? 18 : 20, backgroundColor: 'transparent' },
  scanText: { fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '600', color: farmSurfaceColors.onPrimary, marginTop: Platform.OS === 'android' ? 20 : 24, textAlign: 'center', paddingHorizontal: Platform.OS === 'android' ? 36 : 40 },
  rescanBtn: { minHeight: 44, justifyContent: 'center', marginTop: Platform.OS === 'android' ? 18 : 20, paddingHorizontal: Platform.OS === 'android' ? 20 : 24, paddingVertical: Platform.OS === 'android' ? 10 : 12, borderRadius: Platform.OS === 'android' ? 10 : 12, backgroundColor: farmSurfaceColors.primary },
  rescanText: { fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '600', color: farmSurfaceColors.onPrimary },
  historyScroll: { maxHeight: Platform.OS === 'android' ? 450 : 500 },
  historyScrollContent: { paddingHorizontal: Platform.OS === 'android' ? 18 : 20, paddingTop: Platform.OS === 'android' ? 16 : 18, paddingBottom: 60 },
  historyImage: { width: Platform.OS === 'android' ? 110 : 120, height: Platform.OS === 'android' ? 110 : 120, borderRadius: Platform.OS === 'android' ? 10 : 12, marginRight: Platform.OS === 'android' ? 7 : 8 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Platform.OS === 'android' ? 10 : 12, marginBottom: Platform.OS === 'android' ? 18 : 20 },
  statCard: { flexGrow: 1, flexBasis: '28%', minWidth: 84, backgroundColor: farmSurfaceColors.inset, borderRadius: Platform.OS === 'android' ? 10 : 12, padding: Platform.OS === 'android' ? 10 : 12, alignItems: 'center' },
  statLabel: { flexShrink: 1, fontSize: Platform.OS === 'android' ? 10 : 11, color: farmSurfaceColors.text, marginBottom: 4, textAlign: 'center', fontWeight: '500' },
  statValue: { flexShrink: 1, fontSize: Platform.OS === 'android' ? 16 : 18, fontWeight: 'bold', color: farmSurfaceColors.text, textAlign: 'center' },
  historyTitle: { flexShrink: 1, fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: 'bold', color: farmSurfaceColors.text, marginBottom: Platform.OS === 'android' ? 10 : 12 },
  emptyHistory: { fontSize: Platform.OS === 'android' ? 13 : 14, color: farmSurfaceColors.secondaryText, fontStyle: 'italic', textAlign: 'center', paddingVertical: Platform.OS === 'android' ? 18 : 20 },
  historyItem: { width: '100%', flexDirection: 'row', alignItems: 'flex-start', gap: Platform.OS === 'android' ? 10 : 12, marginBottom: Platform.OS === 'android' ? 14 : 16, backgroundColor: farmSurfaceColors.inset, padding: Platform.OS === 'android' ? 10 : 12, borderRadius: Platform.OS === 'android' ? 10 : 12 },
  historyIcon: { width: Platform.OS === 'android' ? 34 : 36, height: Platform.OS === 'android' ? 34 : 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  historyContent: { flex: 1, minWidth: 0 },
  historyQty: { flexShrink: 1, fontSize: Platform.OS === 'android' ? 14 : 15, fontWeight: '600', color: farmSurfaceColors.text, marginBottom: 4 },
  historyDate: { flexShrink: 1, fontSize: Platform.OS === 'android' ? 11 : 12, color: farmSurfaceColors.secondaryText, marginBottom: Platform.OS === 'android' ? 5 : 6 },
  historyNotes: { flexShrink: 1, fontSize: Platform.OS === 'android' ? 12 : 13, color: farmSurfaceColors.text, marginTop: 2 },
  maintenanceHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: Platform.OS === 'android' ? 7 : 8, marginBottom: 4 },
  maintenanceDescription: { flex: 1, minWidth: 0, marginBottom: 0 },
  typeTag: { flexShrink: 0, paddingHorizontal: Platform.OS === 'android' ? 9 : 10, paddingVertical: 4, borderRadius: Platform.OS === 'android' ? 7 : 8 },
  typeText: { flexShrink: 1, fontSize: Platform.OS === 'android' ? 10 : 11, fontWeight: '700', color: farmSurfaceColors.text },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { fontSize: Platform.OS === 'android' ? 15 : 16, color: farmSurfaceColors.text, fontWeight: '500' },
});
