import FarmEdgeGradient, { farmEdgeStyles } from './components/FarmEdgeGradient';
import { AppAlert as Alert } from '../components/alerts/appAlert';
// app/companysearch.tsx - Clean & Optimized with Logo Support
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, ActivityIndicator, StatusBar, Image, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  collection, 
  query, 
  where, 
  onSnapshot
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import OnboardingProgress from './components/onboarding/OnboardingProgress';
import { farmSurfaceColors } from '../constants/Colors';
import { farmPageStyles } from './components/FarmPageHeader';

interface Company {
  id: string;
  companyName: string;
  region?: string;
  country?: string;
  farmType?: string;
  businessSize?: string;
  memberCount?: number;
  logo?: string;
  logoUrl?: string;
}

type Role = 'co-owner' | 'manager' | 'technician' | 'admin' | 'mechanic';

const ROLES = [
  { id: 'co-owner', title: 'Co-owner', icon: 'shield-checkmark' },
  { id: 'technician', title: 'Aquaculture Technician', icon: 'flask' },
  { id: 'mechanic', title: 'Mechanic', icon: 'construct' },
  { id: 'manager', title: 'Farm Manager', icon: 'people' },
  { id: 'admin', title: 'System Administrator', icon: 'settings' },
] as const;

export default function CompanySearchScreen() {
  const router = useRouter();
  const { searchCompanies, requestToJoinCompany, user, signOut } = useAuth();
  const { t } = useLanguage();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [roleChoice, setSelectedRole] = useState<Role | null>(null);
  const selectedRole = roleChoice ?? (user?.role && ['co-owner', 'manager', 'technician', 'admin', 'mechanic'].includes(user.role) ? user.role as Role : 'technician');
  const [requestMessage, setRequestMessage] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [pendingRequestData, setPendingRequest] = useState<any>(null);
  const pendingRequest = pendingRequestData?.userId === user?.uid ? pendingRequestData : null;

  React.useEffect(() => {
    if (!user?.uid) return;
    const pendingQuery = query(collection(db, 'joinRequests'),
      where('userId', '==', user.uid), where('status', '==', 'pending'));
    return onSnapshot(pendingQuery, snapshot => {
      setPendingRequest(snapshot.empty ? null : snapshot.docs[0].data());
    }, error => {
      console.error('Could not refresh join request:', error);
      Alert.alert('Connection problem', 'Could not refresh your request. Please reconnect and try again.');
    });
  }, [user?.uid]);



  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      Alert.alert('Error', 'Please enter a company name to search');
      return;
    }

    setLoading(true);
    try {
      const results = await searchCompanies(searchQuery);
      setCompanies(results);
      
      if (results.length === 0) {
        Alert.alert('No Results', 'No companies found matching your search');
      }
    } catch (error: any) {
      console.error('Search failed:', error);
      Alert.alert('Error', 'Failed to search companies. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const submitJoinRequest = async () => {
    if (!selectedCompany) return;

    setLoading(true);
    try {
      const requestData: any = {
        companyId: selectedCompany.id,
        requestedRole: selectedRole,
      };

      // Only add message if it has content
      if (requestMessage.trim()) {
        requestData.message = requestMessage.trim();
      }

      await requestToJoinCompany(requestData);

      Alert.alert(
        'Request Sent!',
        `Your request to join ${selectedCompany.companyName} has been sent. The company owner will review your request.`,
        [{ text: 'OK', onPress: () => {
          setShowModal(false);
          setPendingRequest({
            ...requestData,
            requestedAt: new Date().toISOString(),
          });
        } }]
      );
    } catch (error: any) {
      console.error('Request failed:', error);
      Alert.alert('Error', 'Failed to send your join request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const openRequestModal = (company: Company) => {
    setSelectedCompany(company);
    setRequestMessage('');
    setSelectedRole(user?.role && ['co-owner', 'manager', 'technician', 'admin', 'mechanic'].includes(user.role) ? user.role as Role : 'technician');
    setShowModal(true);
  };

  return (
    <View style={styles.outerContainer}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.topSafeArea} edges={['top', 'left', 'right']}>
        <FarmEdgeGradient direction="down" style={farmEdgeStyles.belowHeader} />
        <View style={styles.header}>
          <Text accessibilityRole="header" style={farmPageStyles.title}>Find Company</Text>
        </View>
      </SafeAreaView>

      <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
        <View style={styles.content}>
          <OnboardingProgress
            percent={pendingRequest ? 75 : 50}
            title={pendingRequest ? t.onboardingProgress.pendingApproval : t.onboardingProgress.join}
            detail={pendingRequest ? t.onboardingProgress.pendingDetail : t.onboardingProgress.joinDetail}
          />
          {user?.role === 'technician' && (
            <TouchableOpacity accessibilityRole="button" style={[farmPageStyles.secondaryButton, { marginVertical: 10 }]} onPress={() => router.push('/referrals')}>
              <Text style={farmPageStyles.secondaryButtonText}>{t.referrals.inviteOwner}</Text>
            </TouchableOpacity>
          )}
          <View style={styles.searchRow}>
            <View style={styles.searchInput}>
              <Ionicons name="search" size={20} color={farmSurfaceColors.secondaryText} />
              <TextInput
                style={styles.input}
                placeholder="Search by company name..."
                accessibilityLabel="Search by company name"
                returnKeyType="search"
                value={searchQuery}
                onChangeText={setSearchQuery}
                onSubmitEditing={handleSearch}
                placeholderTextColor={farmSurfaceColors.mutedText}
              />
            </View>
            <TouchableOpacity style={styles.searchBtn} accessibilityRole="button" onPress={handleSearch} disabled={loading}>
              {loading ? <ActivityIndicator color={farmSurfaceColors.onPrimary} size="small" /> : <Text style={styles.searchBtnText}>Search</Text>}
            </TouchableOpacity>
          </View>

          <TouchableOpacity 
            style={styles.logoutBtn} 
            onPress={async () => {
              try {
                await signOut();
                router.replace('/auth');
              } catch (e) {
                Alert.alert('Error', 'Failed to logout');
              }
            }}
          >
            <Ionicons name="log-out-outline" size={18} color={farmSurfaceColors.danger} />
            <Text style={styles.logoutBtnText}>Logout</Text>
          </TouchableOpacity>

          {pendingRequest ? (
            <View style={[styles.card, { marginTop: 20, alignItems: 'center' }]}>
              <Ionicons name="time-outline" size={48} color="#f39c12" />
              <Text style={[styles.name, { marginTop: 10 }]}>Request Pending</Text>
              <Text style={[styles.locationText, { textAlign: 'center', marginTop: 5 }]}>
                You have sent a request to join a company. Please wait for the owner to approve your request.
              </Text>
              <View style={[styles.details, { width: '100%', marginTop: 15 }]}>
                <View style={styles.detail}>
                  <Text style={styles.detailLabel}>Requested Role</Text>
                  <Text style={styles.detailValue}>{pendingRequest.requestedRole}</Text>
                </View>
                <View style={styles.detail}>
                  <Text style={styles.detailLabel}>Sent On</Text>
                  <Text style={styles.detailValue}>{(pendingRequest.requestedAt?.toDate?.() ?? new Date(pendingRequest.requestedAt)).toLocaleDateString()}</Text>
                </View>
              </View>
            </View>
          ) : (
            <ScrollView style={styles.results} showsVerticalScrollIndicator={false}>
              {companies.length === 0 && !loading && searchQuery && (
                <View style={styles.empty}>
                  <Ionicons name="business-outline" size={64} color={farmSurfaceColors.mutedText} />
                  <Text style={styles.emptyText}>No companies found</Text>
                  <Text style={styles.emptySubtext}>Try adjusting your search terms</Text>
                </View>
              )}

              {companies.map((company) => (
                <View key={company.id} style={styles.card}>
                  <View style={styles.cardHeader}>
                    <View style={styles.icon}>
                      {company.logo || company.logoUrl ? (
                        <Image 
                          source={{ uri: company.logo || company.logoUrl }} 
                          style={styles.companyLogo}
                          resizeMode="cover"
                        />
                      ) : (
                        <Ionicons name="business" size={24} color={farmSurfaceColors.text} />
                      )}
                    </View>
                    <View style={styles.info}>
                      <Text style={styles.name}>{company.companyName}</Text>
                      {(company.region || company.country) && (
                        <View style={styles.location}>
                          <Ionicons name="location-outline" size={14} color={farmSurfaceColors.secondaryText} />
                          <Text style={styles.locationText}>
                            {[company.region, company.country].filter(Boolean).join(', ')}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {(company.farmType || company.businessSize || company.memberCount) && (
                    <View style={styles.details}>
                      {company.farmType && (
                        <View style={styles.detail}>
                          <Text style={styles.detailLabel}>Farm Type</Text>
                          <Text style={styles.detailValue}>{company.farmType}</Text>
                        </View>
                      )}
                      {company.businessSize && (
                        <View style={styles.detail}>
                          <Text style={styles.detailLabel}>Size</Text>
                          <Text style={styles.detailValue}>
                            {company.businessSize.charAt(0).toUpperCase() + company.businessSize.slice(1)}
                          </Text>
                        </View>
                      )}
                      {company.memberCount !== undefined && (
                        <View style={styles.detail}>
                          <Text style={styles.detailLabel}>Team</Text>
                          <Text style={styles.detailValue}>{company.memberCount} members</Text>
                        </View>
                      )}
                    </View>
                  )}

                  <TouchableOpacity style={styles.applyBtn} accessibilityRole="button" onPress={() => openRequestModal(company)}>
                    <Ionicons name="send-outline" size={16} color={farmSurfaceColors.onPrimary} />
                    <Text style={styles.applyBtnText}>Request to Join</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      </SafeAreaView>

      {showModal && selectedCompany && (
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Join Request</Text>
              <TouchableOpacity onPress={() => setShowModal(false)} accessibilityRole="button" accessibilityLabel="Close join request" hitSlop={10}>
                <Ionicons name="close" size={24} color={farmSurfaceColors.secondaryText} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
              <Text style={styles.companyName}>{selectedCompany.companyName}</Text>
              <Text style={styles.label}>Select Your Role *</Text>
              
              {ROLES.map((role) => (
                <TouchableOpacity
                  key={role.id}
                  style={[styles.role, selectedRole === role.id && styles.roleSelected]}
                  onPress={() => setSelectedRole(role.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selectedRole === role.id }}
                >
                  <Ionicons name={role.icon as any} size={20} color={farmSurfaceColors.secondaryText} />
                  <Text style={[styles.roleText, selectedRole === role.id && styles.roleTextSelected]}>
                    {role.title}
                  </Text>
                  {selectedRole === role.id && <Ionicons name="checkmark-circle" size={20} color={farmSurfaceColors.text} />}
                </TouchableOpacity>
              ))}

              <Text style={styles.label}>Message (Optional)</Text>
              <TextInput
                style={styles.messageInput}
                placeholder="Introduce yourself to the company owner..."
                accessibilityLabel="Message"
                value={requestMessage}
                onChangeText={setRequestMessage}
                multiline
                numberOfLines={4}
                placeholderTextColor={farmSurfaceColors.mutedText}
              />
            </ScrollView>

            <View style={styles.footer}>
              <TouchableOpacity style={styles.cancelBtn} accessibilityRole="button" onPress={() => setShowModal(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.submitBtn} accessibilityRole="button" onPress={submitJoinRequest} disabled={loading}>
                {loading ? <ActivityIndicator color={farmSurfaceColors.onPrimary} size="small" /> : <Text style={styles.submitBtnText}>Send Request</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: { flex: 1, backgroundColor: farmSurfaceColors.background },
  topSafeArea: { backgroundColor: farmSurfaceColors.background, zIndex: 1 },
  container: { flex: 1, backgroundColor: farmSurfaceColors.background },
  header: { ...farmPageStyles.header, minHeight: 68, justifyContent: 'center' },
  content: { flex: 1, padding: Platform.OS === 'android' ? 18 : 20 },
  
  searchRow: { flexDirection: 'row', marginBottom: Platform.OS === 'android' ? 18 : 20, gap: Platform.OS === 'android' ? 10 : 12 },
  searchInput: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: farmSurfaceColors.card, borderRadius: Platform.OS === 'android' ? 10 : 12, paddingHorizontal: Platform.OS === 'android' ? 14 : 16, borderWidth: 1, borderColor: farmSurfaceColors.border },
  input: { flex: 1, fontSize: Platform.OS === 'android' ? 15 : 16, color: farmSurfaceColors.text, marginLeft: Platform.OS === 'android' ? 7 : 8, paddingVertical: Platform.OS === 'android' ? 10 : 12 },
  searchBtn: { ...farmPageStyles.primaryButton, paddingHorizontal: Platform.OS === 'android' ? 22 : 24, minWidth: Platform.OS === 'android' ? 90 : 100 },
  searchBtnText: { color: farmSurfaceColors.onPrimary, fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '600' },

  results: { flex: 1 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingTop: Platform.OS === 'android' ? 54 : 60 },
  emptyText: { fontSize: Platform.OS === 'android' ? 17 : 18, fontWeight: '600', color: farmSurfaceColors.text, marginTop: Platform.OS === 'android' ? 14 : 16 },
  emptySubtext: { fontSize: Platform.OS === 'android' ? 13 : 14, color: farmSurfaceColors.secondaryText, marginTop: Platform.OS === 'android' ? 7 : 8 },

  card: { ...farmPageStyles.card, padding: Platform.OS === 'android' ? 18 : 20, marginBottom: Platform.OS === 'android' ? 14 : 16 },
  cardHeader: { flexDirection: 'row', marginBottom: Platform.OS === 'android' ? 14 : 16 },
  icon: { width: Platform.OS === 'android' ? 44 : 48, height: Platform.OS === 'android' ? 44 : 48, borderRadius: Platform.OS === 'android' ? 22 : 24, backgroundColor: farmSurfaceColors.inset, justifyContent: 'center', alignItems: 'center', marginRight: Platform.OS === 'android' ? 10 : 12, overflow: 'hidden' },
  companyLogo: { width: Platform.OS === 'android' ? 44 : 48, height: Platform.OS === 'android' ? 44 : 48, borderRadius: Platform.OS === 'android' ? 22 : 24 },
  info: { flex: 1 },
  name: { fontSize: Platform.OS === 'android' ? 17 : 18, fontWeight: 'bold', color: farmSurfaceColors.text, marginBottom: 4 },
  location: { flexDirection: 'row', alignItems: 'center' },
  locationText: { fontSize: Platform.OS === 'android' ? 13 : 14, color: farmSurfaceColors.secondaryText, marginLeft: 4 },
  
  details: { flexDirection: 'row', paddingVertical: Platform.OS === 'android' ? 10 : 12, marginBottom: Platform.OS === 'android' ? 14 : 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: farmSurfaceColors.border },
  detail: { flex: 1 },
  detailLabel: { fontSize: Platform.OS === 'android' ? 11 : 12, color: farmSurfaceColors.secondaryText, marginBottom: 4 },
  detailValue: { fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '600', color: farmSurfaceColors.text },

  applyBtn: { ...farmPageStyles.primaryButton, flexDirection: 'row', paddingVertical: Platform.OS === 'android' ? 10 : 12 },
  applyBtnText: { color: farmSurfaceColors.onPrimary, fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '600', marginLeft: Platform.OS === 'android' ? 7 : 8 },

  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: farmSurfaceColors.modalBackdrop, justifyContent: 'center', padding: Platform.OS === 'android' ? 18 : 20 },
  modal: { backgroundColor: farmSurfaceColors.card, borderRadius: Platform.OS === 'android' ? 18 : 20, maxHeight: '80%', overflow: 'hidden' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Platform.OS === 'android' ? 18 : 20, borderBottomWidth: 1, borderBottomColor: farmSurfaceColors.border },
  modalTitle: { fontSize: Platform.OS === 'android' ? 18 : 20, fontWeight: 'bold', color: farmSurfaceColors.text },
  modalBody: { padding: Platform.OS === 'android' ? 18 : 20 },
  companyName: { fontSize: Platform.OS === 'android' ? 17 : 18, fontWeight: 'bold', color: farmSurfaceColors.text, marginBottom: Platform.OS === 'android' ? 18 : 20 },
  label: { fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '600', color: farmSurfaceColors.text, marginBottom: Platform.OS === 'android' ? 10 : 12 },

  role: { flexDirection: 'row', alignItems: 'center', padding: Platform.OS === 'android' ? 14 : 16, borderRadius: Platform.OS === 'android' ? 10 : 12, backgroundColor: farmSurfaceColors.background, borderWidth: 1, borderColor: farmSurfaceColors.border, marginBottom: Platform.OS === 'android' ? 10 : 12 },
  roleSelected: { backgroundColor: farmSurfaceColors.selected, borderColor: farmSurfaceColors.primary },
  roleText: { flex: 1, fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '600', color: farmSurfaceColors.text, marginLeft: Platform.OS === 'android' ? 10 : 12 },
  roleTextSelected: { color: farmSurfaceColors.text },

  messageInput: { borderWidth: 1, borderColor: farmSurfaceColors.border, borderRadius: Platform.OS === 'android' ? 10 : 12, padding: Platform.OS === 'android' ? 14 : 16, fontSize: Platform.OS === 'android' ? 15 : 16, color: farmSurfaceColors.text, height: Platform.OS === 'android' ? 90 : 100, textAlignVertical: 'top', marginBottom: Platform.OS === 'android' ? 18 : 20 },

  footer: { flexDirection: 'row', padding: Platform.OS === 'android' ? 18 : 20, borderTopWidth: 1, borderTopColor: farmSurfaceColors.border, gap: Platform.OS === 'android' ? 10 : 12 },
  cancelBtn: { ...farmPageStyles.secondaryButton, flex: 1, paddingVertical: Platform.OS === 'android' ? 12 : 14, backgroundColor: 'transparent', borderWidth: 1, borderColor: farmSurfaceColors.border },
  cancelBtnText: { color: farmSurfaceColors.text, fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '600' },
  submitBtn: { ...farmPageStyles.primaryButton, flex: 1, paddingVertical: Platform.OS === 'android' ? 12 : 14 },
  submitBtnText: { color: farmSurfaceColors.onPrimary, fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '600' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 12, marginTop: 10, borderBottomWidth: 1, borderBottomColor: farmSurfaceColors.border, marginBottom: 10 },
  logoutBtnText: { color: farmSurfaceColors.danger, fontSize: 14, fontWeight: '600', marginLeft: 8 },
});
