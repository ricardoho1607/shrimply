// app/(tabs)/indexbuyer.tsx - Buyer home page for monitoring suppliers
import Ionicons from '@expo/vector-icons/Ionicons';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Modal,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { useShallow } from 'zustand/react/shallow';
import { AppAlert as Alert } from '../../components/alerts/appAlert';
import FarmMessageDialog from '../../components/alerts/FarmMessageDialog';
import { db } from '../../config/firebase';
import { farmSurfaceColors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';
import { useBuyerStore, type MonitoredCompany } from '../store/buyerStore';

interface CompanyMetrics {
  id: string;
  companyName: string;
  location: string;
  distance?: number;
  totalPonds?: number;
  averageDOC?: number;
  averageSize?: number;
  averageBiomass?: number;
  farmType?: string;
  businessSize?: string;
  contactPhone?: string;
}

const asFiniteNumber = (value: unknown, fallback = 0): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const formatBusinessSize = (value: unknown): string | undefined => {
  if (typeof value !== 'string' || !value) return undefined;
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
};

const buildPublicCompanyMetrics = (companyId: string, data: Record<string, any>): CompanyMetrics => ({
  id: companyId,
  companyName: data.companyName || 'Unknown Company',
  location: typeof data.primaryLocation === 'string'
    ? data.primaryLocation
    : data.primaryLocation?.address || data.location || 'Unknown Location',
  farmType: data.farmType,
  businessSize: formatBusinessSize(data.businessSize),
  contactPhone: typeof data.contactPhone === 'string' ? data.contactPhone : undefined,
  totalPonds: asFiniteNumber(data.publicPondCount ?? data.pondCount),
  averageDOC: asFiniteNumber(data.publicAverageDOC ?? data.averageDOC ?? data.avgDOC),
  averageSize: asFiniteNumber(data.publicAverageSize ?? data.averageSize ?? data.avgSize),
  averageBiomass: asFiniteNumber(data.publicAverageBiomass ?? data.averageBiomass ?? data.totalBiomass),
  distance: 0,
});

const getDOCColor = (doc: number): string => {
  if (doc < 30) return '#0d2137';
  if (doc < 60) return '#315f57';
  if (doc < 90) return '#dbe7df';
  return '#0d2137';
};

const DetailItem = memo(function DetailItem({
  iconName,
  label,
  value
}: {
  iconName?: string;
  label?: string;
  value?: string;
}) {
  if (!iconName && !label && !value) return <View style={styles.detailItem} />;
  return (
    <View style={styles.detailItem}>
      {iconName ? (
        <Ionicons name={iconName as any} size={16} color={farmSurfaceColors.mutedText} />
      ) : (
        <View style={{ width: 16 }} />
      )}
      <Text style={styles.detailLabel}>{label || ''}</Text>
      <Text style={styles.detailValue}>{value || ''}</Text>
    </View>
  );
});

const CompanyCard = memo(function CompanyCard({
  company,
  metrics,
  onDelete,
  onContact,
}: {
  company: MonitoredCompany;
  metrics?: CompanyMetrics;
  onDelete: (company: MonitoredCompany) => void;
  onContact: (phone: string) => void;
}) {
  const contactPhone = metrics?.contactPhone || company.contactPhone;
  const dialablePhone = typeof contactPhone === 'string' ? contactPhone.replace(/[\s().-]/g, '') : '';

  return (
    <View style={styles.companyCard}>
      <View style={styles.companyHeader}>
        <View style={styles.companyNameContainer}>
          <Text style={styles.companyName}>{company.companyName}</Text>
          <View style={styles.locationContainer}>
            <Ionicons name="location-outline" size={12} color={farmSurfaceColors.secondaryText} />
            <Text style={styles.locationText}>{company.location}</Text>
          </View>
          {company.farmType && (
            <Text style={styles.farmTypeText}>{company.farmType}</Text>
          )}
        </View>
        <View style={styles.headerRight}>
          {metrics && metrics.averageDOC !== undefined && metrics.averageDOC > 0 && (
            <View style={[styles.docBadge, { backgroundColor: getDOCColor(metrics.averageDOC) }]}>
              <Text style={[styles.docText, metrics.averageDOC >= 60 && metrics.averageDOC < 90 && styles.docTextOnLight]}>
                AVG DOC {metrics.averageDOC}
              </Text>
            </View>
          )}
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => onDelete(company)}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${company.companyName}`}
          >
            <Ionicons name="trash-outline" size={18} color={farmSurfaceColors.danger} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.companyDetails}>
        <View style={styles.detailRow}>
          <DetailItem
            iconName="water-outline"
            label="Ponds"
            value={metrics?.totalPonds?.toString() || '0'}
          />
          <DetailItem
            iconName="resize-outline"
            label="Avg Size"
            value={metrics && metrics.averageSize && metrics.averageSize > 0 ? `${metrics.averageSize} pcs/kg` : 'N/A'}
          />
        </View>
        <View style={styles.detailRow}>
          <DetailItem
            iconName="scale-outline"
            label="Avg Biomass"
            value={metrics && metrics.averageBiomass && metrics.averageBiomass > 0 ? `${metrics.averageBiomass.toFixed(1)} kg` : 'N/A'}
          />
          <DetailItem
            iconName="calendar-outline"
            label="Avg DOC"
            value={metrics && metrics.averageDOC && metrics.averageDOC > 0 ? metrics.averageDOC.toString() : 'N/A'}
          />
        </View>
        <View style={styles.detailRow}>
          <DetailItem
            iconName="business-outline"
            label="Size"
            value={company.businessSize || 'N/A'}
          />
          <DetailItem
            iconName="call-outline"
            label="Phone"
            value={contactPhone || 'N/A'}
          />
        </View>
      </View>

      {dialablePhone && /^\+?\d+$/.test(dialablePhone) && (
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => onContact(dialablePhone)}
            accessibilityRole="button"
            accessibilityLabel={`Contact ${company.companyName}`}
          >
            <Ionicons name="call-outline" size={16} color={farmSurfaceColors.onPrimary} />
            <Text style={styles.actionButtonText}>Contact</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
});

const SearchResultCard = memo(function SearchResultCard({
  company,
  onAdd,
}: {
  company: CompanyMetrics;
  onAdd: (company: MonitoredCompany) => void;
}) {
  return (
    <View style={styles.searchResultCard}>
      <View style={styles.searchResultHeader}>
        <View style={styles.searchResultInfo}>
          <Text style={styles.searchResultName}>{company.companyName}</Text>
          <View style={styles.locationContainer}>
            <Ionicons name="location-outline" size={12} color={farmSurfaceColors.secondaryText} />
            <Text style={styles.locationText}>{company.location}</Text>
          </View>
          {company.farmType && (
            <Text style={styles.farmTypeText}>{company.farmType}</Text>
          )}
        </View>
        <TouchableOpacity
          style={styles.addButton}
          accessibilityRole="button"
          accessibilityLabel={`Add ${company.companyName}`}
          onPress={() => {
            const monitoredCompany: MonitoredCompany = {
              id: company.id,
              companyName: company.companyName,
              location: company.location,
              farmType: company.farmType,
              businessSize: company.businessSize,
              contactPhone: company.contactPhone,
              dateAdded: new Date().toISOString()
            };
            onAdd(monitoredCompany);
          }}
        >
          <Ionicons name="add-circle" size={32} color={farmSurfaceColors.secondaryText} />
        </TouchableOpacity>
      </View>
      <View style={styles.searchResultStats}>
        <Text style={styles.searchResultStat}>
          {company.totalPonds} pond{company.totalPonds !== 1 ? 's' : ''}
        </Text>
        {company.averageDOC !== undefined && company.averageDOC > 0 && (
          <>
            <Text style={styles.searchResultStat}>•</Text>
            <Text style={styles.searchResultStat}>DOC {company.averageDOC}</Text>
          </>
        )}
        {company.averageSize !== undefined && company.averageSize > 0 && (
          <>
            <Text style={styles.searchResultStat}>•</Text>
            <Text style={styles.searchResultStat}>{company.averageSize} pcs/kg</Text>
          </>
        )}
      </View>
    </View>
  );
});

const idKeyExtractor = (item: { id: string }) => item.id;

export default function BuyerHomeScreen() {
  const { user, company } = useAuth();
  
  const {
    monitoredCompanies,
    addMonitoredCompany,
    removeMonitoredCompany,
    switchUser
  } = useBuyerStore(
    useShallow((state) => ({
      monitoredCompanies: state.monitoredCompanies,
      addMonitoredCompany: state.addMonitoredCompany,
      removeMonitoredCompany: state.removeMonitoredCompany,
      switchUser: state.switchUser,
    })),
  );
  
  const [availableCompanies, setAvailableCompanies] = useState<CompanyMetrics[]>([]);
  const [searchModalVisible, setSearchModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [companyToDelete, setCompanyToDelete] = useState<MonitoredCompany | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoadingCompanies, setIsLoadingCompanies] = useState(false);
  const [companyMetrics, setCompanyMetrics] = useState<Map<string, CompanyMetrics>>(new Map());

  // Initialize and load monitored companies when component mounts or user changes
  useEffect(() => {
    if (user?.uid) {
      console.log('Initializing buyer for user:', user.uid);
      switchUser(user.uid);
    }
  }, [user?.uid, switchUser]);

  // Fetch metrics for monitored companies
  const fetchCompanyMetrics = useCallback(async (companyId: string): Promise<CompanyMetrics | null> => {
    try {
      const companyDoc = await getDocs(query(collection(db, 'publicCompanyProfiles'), where('companyId', '==', companyId)));
      if (companyDoc.empty) return null;
      
      return buildPublicCompanyMetrics(companyId, companyDoc.docs[0].data());
    } catch (error) {
      console.error('Error fetching company metrics:', error);
      return null;
    }
  }, []);

  // Load metrics for all monitored companies in parallel when they change
  useEffect(() => {
    if (monitoredCompanies.length === 0) {
      setCompanyMetrics(new Map());
      return;
    }
    let active = true;
    const loadAllMetrics = async () => {
      const results = await Promise.all(
        monitoredCompanies.map(async (monitored) => {
          const metrics = await fetchCompanyMetrics(monitored.id);
          return [monitored.id, metrics] as const;
        }),
      );
      if (!active) return;
      const metricsMap = new Map<string, CompanyMetrics>();
      for (const [id, metrics] of results) {
        if (metrics) metricsMap.set(id, metrics);
      }
      setCompanyMetrics(metricsMap);
    };
    void loadAllMetrics();
    return () => { active = false; };
  }, [monitoredCompanies, fetchCompanyMetrics]);

  // Fetch public companies from Firebase with their pond data
  const fetchPublicCompanies = useCallback(async () => {
    setIsLoadingCompanies(true);
    try {
      const companiesRef = collection(db, 'publicCompanyProfiles');
      const q = query(companiesRef, where('isPublicProfile', '==', true), limit(50));
      const querySnapshot = await getDocs(q);
      
      const companies: CompanyMetrics[] = [];
      
      for (const doc of querySnapshot.docs) {
        const data = doc.data();
        const companyId = doc.id;
        
        companies.push(buildPublicCompanyMetrics(companyId, data));
      }
      
      setAvailableCompanies(companies);
    } catch (error) {
      console.error('Error fetching public companies:', error);
    } finally {
      setIsLoadingCompanies(false);
    }
  }, []);

  // Load companies when search modal opens
  useEffect(() => {
    if (!searchModalVisible) return;
    let cancelled = false;
    queueMicrotask(() => { if (!cancelled) void fetchPublicCompanies(); });
    return () => { cancelled = true; };
  }, [searchModalVisible, fetchPublicCompanies]);

  // Filter search results based on query
  const monitoredIds = useMemo(
    () => new Set(monitoredCompanies.map((m) => m.id)),
    [monitoredCompanies],
  );
  const searchResults = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return availableCompanies.filter(c => {
      const matchesQuery = c.companyName.toLowerCase().includes(q) ||
                          c.location.toLowerCase().includes(q);
      return matchesQuery && !monitoredIds.has(c.id);
    });
  }, [searchQuery, availableCompanies, monitoredIds]);

  const handleAddCompany = useCallback(async (monitoredCompany: MonitoredCompany) => {
    if (!user?.uid) {
      console.error('No user logged in');
      return;
    }
    
    try {
      await addMonitoredCompany(monitoredCompany, user.uid);
      setSearchModalVisible(false);
      setSearchQuery('');
      console.log('Company added successfully');
    } catch (error) {
      console.error('Failed to add company:', error);
    }
  }, [addMonitoredCompany, user]);

  const handleDeleteCompany = useCallback((company: MonitoredCompany) => {
    setCompanyToDelete(company);
    setDeleteModalVisible(true);
  }, []);

  const confirmDeleteCompany = useCallback(async () => {
    if (companyToDelete && user?.uid) {
      await removeMonitoredCompany(companyToDelete.id, user.uid);
      setDeleteModalVisible(false);
      setCompanyToDelete(null);
    }
  }, [companyToDelete, removeMonitoredCompany, user]);

  const cancelDeleteCompany = useCallback(() => {
    setDeleteModalVisible(false);
    setCompanyToDelete(null);
  }, []);

  const contactSupplier = useCallback(async (phone: string) => {
    try {
      await Linking.openURL(`tel:${phone}`);
    } catch {
      Alert.alert('Unable to open the phone dialer', phone);
    }
  }, []);

  const renderCompanyCard = useCallback(({ item }: { item: MonitoredCompany }) => (
    <CompanyCard
      company={item}
      metrics={companyMetrics.get(item.id)}
      onDelete={handleDeleteCompany}
      onContact={(phone) => { void contactSupplier(phone); }}
    />
  ), [companyMetrics, handleDeleteCompany, contactSupplier]);

  const renderSearchResultCard = useCallback(({ item }: { item: CompanyMetrics }) => (
    <SearchResultCard company={item} onAdd={handleAddCompany} />
  ), [handleAddCompany]);

  return (
    <>
      <StatusBar barStyle="dark-content" />
      <View style={styles.container}>
        <FlatList
          data={monitoredCompanies}
          keyExtractor={idKeyExtractor}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <>
              <View style={styles.headerSection}>
                <Text style={styles.welcomeText}>
                  Welcome, {company?.companyName || 'Buyer'}
                </Text>
                <Text style={styles.subtitleText}>Monitor your suppliers in real-time</Text>
              </View>
              {monitoredCompanies.length > 0 && (
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Monitored Suppliers</Text>
                  <Text style={styles.sectionCount}>{monitoredCompanies.length}</Text>
                </View>
              )}
            </>
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="search-outline" size={80} color={farmSurfaceColors.secondaryText} />
              <Text style={styles.emptyTitle}>No suppliers monitored yet</Text>
              <Text style={styles.emptySubtitle}>
                Search for companies in your area to start monitoring their farms
              </Text>
            </View>
          }
          renderItem={renderCompanyCard}
        />

        <TouchableOpacity 
          style={styles.floatingButton} 
          onPress={() => setSearchModalVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Find suppliers"
        >
          <Ionicons name="search" size={28} color={farmSurfaceColors.onPrimary} />
        </TouchableOpacity>

        <Modal visible={deleteModalVisible} animationType="fade" transparent onRequestClose={cancelDeleteCompany}>
          <FarmMessageDialog
            title="Remove Supplier"
            message={`Are you sure you want to stop monitoring ${companyToDelete?.companyName}?\n\nYou can add them back anytime from the search.`}
            actions={[
              { label: 'Cancel', style: 'cancel', onPress: cancelDeleteCompany },
              { label: 'Remove', style: 'destructive', onPress: confirmDeleteCompany },
            ]}
          />
        </Modal>

        <Modal visible={searchModalVisible} animationType="slide" transparent onRequestClose={() => setSearchModalVisible(false)}>
          <View style={styles.searchModalContainer}>
            <View style={styles.searchModalContent}>
              <View style={styles.searchModalHeader}>
                <Text style={styles.searchModalTitle}>Find Suppliers</Text>
                <TouchableOpacity 
                  onPress={() => setSearchModalVisible(false)}
                  style={styles.closeButton}
                  accessibilityRole="button"
                  accessibilityLabel="Close supplier search"
                >
                  <Ionicons name="close" size={24} color={farmSurfaceColors.mutedText} />
                </TouchableOpacity>
              </View>

              <View style={styles.searchInputContainer}>
                <Ionicons name="search-outline" size={20} color={farmSurfaceColors.secondaryText} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search by company name or location"
                  placeholderTextColor={farmSurfaceColors.mutedText}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>

              <View style={styles.searchResultsHeader}>
                <Text style={styles.searchResultsTitle}>
                  {isLoadingCompanies ? 'Loading...' : `${searchResults.length} companies found`}
                </Text>
              </View>

              {isLoadingCompanies ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color="#0d2137" />
                  <Text style={styles.loadingText}>Searching for suppliers...</Text>
                </View>
              ) : (
                <FlatList
                  data={searchResults}
                  keyExtractor={idKeyExtractor}
                  renderItem={renderSearchResultCard}
                  style={styles.searchResultsList}
                  showsVerticalScrollIndicator={false}
                  ListEmptyComponent={
                    <View style={styles.noResultsContainer}>
                      <Ionicons name="business-outline" size={48} color={farmSurfaceColors.mutedText} />
                      <Text style={styles.noResultsText}>
                        {searchQuery ? 'No companies match your search' : 'No public companies available'}
                      </Text>
                      <Text style={styles.noResultsSubtext}>
                        Companies must enable Public Profile to appear here
                      </Text>
                    </View>
                  }
                />
              )}
            </View>
          </View>
        </Modal>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: farmSurfaceColors.background },
  scrollContent: { padding: Platform.OS === 'android' ? 16 : 20, paddingTop: Platform.OS === 'android' ? 8 : 10, paddingBottom: 100 },
  headerSection: { marginBottom: Platform.OS === 'android' ? 20 : 24, paddingBottom: Platform.OS === 'android' ? 14 : 16, borderBottomWidth: 1, borderBottomColor: farmSurfaceColors.border },
  welcomeText: { fontSize: Platform.OS === 'android' ? 22 : 24, fontWeight: 'bold', color: farmSurfaceColors.text, marginBottom: 4 },
  subtitleText: { fontSize: Platform.OS === 'android' ? 13 : 14, color: farmSurfaceColors.secondaryText },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Platform.OS === 'android' ? 14 : 16 },
  sectionTitle: { fontSize: Platform.OS === 'android' ? 17 : 18, fontWeight: 'bold', color: farmSurfaceColors.text },
  sectionCount: { fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '600', color: farmSurfaceColors.secondaryText, backgroundColor: farmSurfaceColors.inset, paddingHorizontal: Platform.OS === 'android' ? 10 : 12, paddingVertical: 4, borderRadius: 12 },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: Platform.OS === 'android' ? 60 : 80 },
  emptyTitle: { color: farmSurfaceColors.text, fontSize: Platform.OS === 'android' ? 22 : 24, fontWeight: 'bold', marginTop: Platform.OS === 'android' ? 16 : 20 },
  emptySubtitle: { color: farmSurfaceColors.secondaryText, fontSize: Platform.OS === 'android' ? 15 : 16, marginTop: 8, textAlign: 'center', paddingHorizontal: 40 },
  companyCard: { backgroundColor: farmSurfaceColors.card, padding: Platform.OS === 'android' ? 16 : 20, borderRadius: 16, marginBottom: Platform.OS === 'android' ? 12 : 16, borderWidth: 1, borderColor: farmSurfaceColors.border },
  companyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: Platform.OS === 'android' ? 12 : 16 },
  companyNameContainer: { flex: 1, minWidth: 0 },
  companyName: { fontSize: Platform.OS === 'android' ? 17 : 18, fontWeight: 'bold', color: farmSurfaceColors.text, marginBottom: 4 },
  locationContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  locationText: { flexShrink: 1, fontSize: Platform.OS === 'android' ? 11 : 12, color: farmSurfaceColors.secondaryText, marginLeft: 4 },
  farmTypeText: { fontSize: Platform.OS === 'android' ? 10 : 11, color: farmSurfaceColors.text, fontStyle: 'italic' },
  headerRight: { flexDirection: 'row', alignItems: 'center' },
  docBadge: { paddingHorizontal: Platform.OS === 'android' ? 10 : 12, paddingVertical: Platform.OS === 'android' ? 5 : 6, borderRadius: 12, marginLeft: Platform.OS === 'android' ? 10 : 12 },
  docText: { color: farmSurfaceColors.onPrimary, fontSize: Platform.OS === 'android' ? 10 : 11, fontWeight: 'bold' },
  docTextOnLight: { color: farmSurfaceColors.text },
  deleteButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: 8, backgroundColor: 'rgba(231, 76, 60, 0.1)', borderRadius: 8, borderWidth: 1, borderColor: 'rgba(231, 76, 60, 0.3)' },
  companyDetails: { marginBottom: Platform.OS === 'android' ? 10 : 12 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: Platform.OS === 'android' ? 10 : 12 },
  detailItem: { flex: 1, flexDirection: 'row', alignItems: 'center', marginHorizontal: 4, minWidth: 0 },
  detailLabel: { color: farmSurfaceColors.text, fontSize: Platform.OS === 'android' ? 11 : 12, marginLeft: 6, flex: 1 },
  detailValue: { color: farmSurfaceColors.text, fontSize: Platform.OS === 'android' ? 11 : 12, fontWeight: '600', textAlign: 'right', flex: 1, marginLeft: 4 },
  actionsContainer: { flexDirection: 'row', gap: 8, paddingTop: Platform.OS === 'android' ? 10 : 12, borderTopWidth: 1, borderTopColor: farmSurfaceColors.border },
  actionButton: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: Platform.OS === 'android' ? 9 : 10, borderRadius: 12, backgroundColor: farmSurfaceColors.primary },
  actionButtonText: { color: farmSurfaceColors.onPrimary, fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '600', marginLeft: 6 },
  floatingButton: { position: 'absolute', bottom: 30, right: 30, backgroundColor: farmSurfaceColors.primary, width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', shadowColor: '#dce8f2', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 8 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 60 },
  loadingText: { marginTop: 16, fontSize: 14, color: farmSurfaceColors.secondaryText },
  searchModalContainer: { flex: 1, backgroundColor: farmSurfaceColors.modalBackdrop, justifyContent: 'flex-end' },
  searchModalContent: { backgroundColor: farmSurfaceColors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, height: '90%', borderWidth: 1, borderColor: farmSurfaceColors.border },
  searchModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Platform.OS === 'android' ? 20 : 24, paddingBottom: Platform.OS === 'android' ? 14 : 16, borderBottomWidth: 1, borderBottomColor: farmSurfaceColors.border },
  searchModalTitle: { fontSize: Platform.OS === 'android' ? 22 : 24, fontWeight: 'bold', color: farmSurfaceColors.text },
  closeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: farmSurfaceColors.control },
  searchInputContainer: { flexDirection: 'row', alignItems: 'center', marginHorizontal: Platform.OS === 'android' ? 20 : 24, marginTop: Platform.OS === 'android' ? 14 : 16, marginBottom: Platform.OS === 'android' ? 10 : 12, paddingHorizontal: Platform.OS === 'android' ? 14 : 16, paddingVertical: Platform.OS === 'android' ? 10 : 12, backgroundColor: farmSurfaceColors.inset, borderRadius: 12, borderWidth: 1, borderColor: farmSurfaceColors.border },
  searchInput: { flex: 1, marginLeft: 12, fontSize: Platform.OS === 'android' ? 15 : 16, color: farmSurfaceColors.text },
  searchResultsHeader: { paddingHorizontal: Platform.OS === 'android' ? 20 : 24, paddingVertical: Platform.OS === 'android' ? 10 : 12, backgroundColor: farmSurfaceColors.inset, borderTopWidth: 1, borderBottomWidth: 1, borderColor: farmSurfaceColors.border },
  searchResultsTitle: { fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '600', color: farmSurfaceColors.text },
  searchResultsList: { flex: 1 },
  searchResultCard: { padding: Platform.OS === 'android' ? 14 : 16, marginHorizontal: Platform.OS === 'android' ? 20 : 24, marginVertical: Platform.OS === 'android' ? 6 : 8, backgroundColor: farmSurfaceColors.card, borderRadius: 12, borderWidth: 1, borderColor: farmSurfaceColors.border },
  searchResultHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Platform.OS === 'android' ? 6 : 8 },
  searchResultInfo: { flex: 1 },
  searchResultName: { fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: 'bold', color: farmSurfaceColors.text, marginBottom: 4 },
  addButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: 12 },
  searchResultStats: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchResultStat: { fontSize: Platform.OS === 'android' ? 11 : 12, color: farmSurfaceColors.secondaryText },
  noResultsContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: Platform.OS === 'android' ? 50 : 60, paddingHorizontal: 40 },
  noResultsText: { fontSize: Platform.OS === 'android' ? 13 : 14, color: farmSurfaceColors.secondaryText, marginTop: 12, textAlign: 'center' },
  noResultsSubtext: { fontSize: Platform.OS === 'android' ? 11 : 12, color: farmSurfaceColors.secondaryText, marginTop: 8, textAlign: 'center' },
});
