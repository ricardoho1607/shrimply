import { FARM_HEADER_OVERLAP, farmEdgeStyles } from './components/FarmEdgeGradient';
import { getUserErrorMessage } from '../shared/userError';
import { AppAlert as Alert } from '../components/alerts/appAlert';
import { useCurrentTime } from './hooks/useCurrentTime';
// app/companydetails.tsx - Android Optimized with Safe Area
// app/companydetails.tsx - Android Optimized with Safe Area
import React, { useState, useCallback, useMemo, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Modal, ActivityIndicator, RefreshControl, StatusBar, Platform, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { hasFarmPermission } from '../shared/permissions';
import { farmSurfaceColors } from '../constants/Colors';
import FarmPageHeader, { FarmHeaderButton, farmPageStyles } from './components/FarmPageHeader';

const { width } = Dimensions.get('window');

interface TeamMember {
  id: string;
  email: string;
  name: string;
  role: 'owner' | 'co-owner' | 'manager' | 'technician' | 'admin' | 'buyer' | 'mechanic' | 'consultant';
  status: 'active' | 'pending' | 'inactive';
  joinedDate: string;
  lastActive?: string;
}

interface JoinRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  requestedRole: 'co-owner' | 'manager' | 'technician' | 'admin' | 'mechanic';
  message?: string;
  requestedAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

type RoleKey = 'owner' | 'co-owner' | 'manager' | 'technician' | 'admin' | 'buyer' | 'mechanic' | 'consultant';

export default function CompanyDetailsScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { user, company, getTeamMembers, getCompanyLocationString, getJoinRequests, approveJoinRequest, rejectJoinRequest, removeMember, requestCompanyDeletion, approveCompanyDeletion, cancelCompanyDeletion } = useAuth();
  const canEditCompany = hasFarmPermission(user, 'editCompanySettings', company?.ownerId);
  const canManageTeam = hasFarmPermission(user, 'manageTeam', company?.ownerId);
  const canManageCompanyDeletion = hasFarmPermission(user, 'manageCompanyDeletion', company?.ownerId);
  
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [joinRequests, setJoinRequests] = useState<JoinRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<JoinRequest | null>(null);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showRequestsTab, setShowRequestsTab] = useState(false);

  // Role definitions with translations
  const ROLE_DEFINITIONS = useMemo(() => ({
    owner: {
      title: t.companyDetails.farmOwner,
      description: t.companyDetails.fullAccess,
      permissions: [t.companyDetails.allPermissions, t.companyDetails.inviteMembers, t.companyDetails.manageFinances, t.companyDetails.exportData],
      color: farmSurfaceColors.text,
      icon: 'business' as const,
      maxCount: 1
    },
    'co-owner': {
      title: t.companyDetails.coOwner || 'Co-owner',
      description: t.companyDetails.coOwnerAccess || 'Full access except removing owners and co-owners',
      permissions: [t.companyDetails.allPermissions, t.companyDetails.inviteMembers, t.companyDetails.manageFinances, t.companyDetails.exportData],
      color: farmSurfaceColors.text,
      icon: 'shield-checkmark' as const,
      maxCount: 10
    },
    manager: {
      title: t.companyDetails.farmManager,
      description: t.companyDetails.overseeOperations,
      permissions: [t.companyDetails.managePonds, t.companyDetails.viewReports, t.companyDetails.manageHarvest, t.companyDetails.superviseTeam],
      color: farmSurfaceColors.secondaryText,
      icon: 'people' as const,
      maxCount: 3
    },
    technician: {
      title: t.companyDetails.aquacultureTechnician,
      description: t.companyDetails.handsOnManagement,
      permissions: [t.companyDetails.addSamplingData, t.companyDetails.monitorWaterQuality, t.companyDetails.recordFeeding, t.companyDetails.basicReports],
      color: farmSurfaceColors.secondaryText,
      icon: 'flask' as const,
      maxCount: 10
    },
    mechanic: {
      title: t.companyDetails.mechanic || 'Mechanic',
      description: t.companyDetails.assetMaintenance || 'Maintains farm assets and equipment without editing pond operations.',
      permissions: [
        t.companyDetails.viewPonds || 'View ponds',
        t.companyDetails.viewAssetInventory || 'View asset inventory',
        t.companyDetails.logMaintenance || 'Log maintenance',
        t.companyDetails.updateServiceRecords || 'Update service records',
      ],
      color: farmSurfaceColors.secondaryText,
      icon: 'construct' as const,
      maxCount: 8
    },
    admin: {
      title: t.companyDetails.systemAdministrator,
      description: t.companyDetails.technicalSupport,
      permissions: [t.companyDetails.userManagement, t.companyDetails.systemSettings, t.companyDetails.troubleshoot, t.companyDetails.dataBackup],
      color: farmSurfaceColors.secondaryText,
      icon: 'settings' as const,
      maxCount: 2
    },
    buyer: {
      title: 'Buyer',
      description: 'Purchasing and procurement',
      permissions: ['View harvests'],
      color: '#176747',
      icon: 'cart' as const,
      maxCount: 5
    }
  }), [t]);

  const filledRoles = useMemo(() => 
    teamMembers.reduce((acc, member) => {
      acc[member.role] = (acc[member.role] || 0) + 1;
      return acc;
    }, {} as Record<string, number>),
    [teamMembers]
  );

  const lastFetchedRef = useRef<{ companyId?: string; timestamp: number }>({ timestamp: 0 });

  const loadData = useCallback(async (force = false) => {
    const now = Date.now();
    if (
      !force &&
      lastFetchedRef.current.companyId === company?.id &&
      now - lastFetchedRef.current.timestamp < 30_000
    ) {
      return;
    }
    try {
      const membersPromise = getTeamMembers
        ? getTeamMembers().catch((memberError: any) => {
            console.error('Error loading team members:', memberError);
            return [] as TeamMember[];
          })
        : Promise.resolve([] as TeamMember[]);

      const requestsPromise = canManageTeam && getJoinRequests
        ? getJoinRequests()
            .then((requests) => requests.filter((r) => r.status === 'pending'))
            .catch((requestError: any) => {
              console.error('Error loading join requests:', requestError);
              return [] as JoinRequest[];
            })
        : Promise.resolve<JoinRequest[] | null>(null);

      const [members, pendingRequests] = await Promise.all([membersPromise, requestsPromise]);
      setTeamMembers(members);
      if (pendingRequests !== null) {
        setJoinRequests(pendingRequests);
      }
      lastFetchedRef.current = { companyId: company?.id, timestamp: Date.now() };
    } catch (error: any) {
      console.error('Failed to load data:', error);
    }
  }, [canManageTeam, company?.id, company?.teamMembers, getTeamMembers, getJoinRequests]);

  useFocusEffect(
    useCallback(() => {
      void loadData(false);
    }, [loadData])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData(true);
    setRefreshing(false);
  }, [loadData]);

  const handleApproveRequest = useCallback(async (request: JoinRequest) => {
    const currentCount = filledRoles[request.requestedRole] || 0;
    const maxCount = ROLE_DEFINITIONS[request.requestedRole].maxCount;
    
    if (currentCount >= maxCount) {
      Alert.alert(
        t.companyDetails.roleLimit,
        `${t.companyDetails.roleLimitReached} ${ROLE_DEFINITIONS[request.requestedRole].title}s (${maxCount}) ${t.companyDetails.maxReached}`
      );
      return;
    }

    Alert.alert(
      t.companyDetails.approveRequest,
      `${t.companyDetails.approve} ${request.userName} as ${ROLE_DEFINITIONS[request.requestedRole].title}?`,
      [
        { text: t.actions.cancel, style: 'cancel' },
        {
          text: t.companyDetails.approve,
          onPress: async () => {
            try {
              setLoading(true);
              
              if (approveJoinRequest) {
                await approveJoinRequest(request.id);
              }
              
              await loadData(true);
              
              Alert.alert(t.messages.success, `${request.userName} ${t.companyDetails.hasBeenAdded}`);
              setShowRequestModal(false);
            } catch (error: any) {
              console.error('Failed to approve request:', error);
              Alert.alert(t.messages.error, 'Failed to approve request. Please try again.');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  }, [approveJoinRequest, loadData, filledRoles, ROLE_DEFINITIONS, t]);

  const handleRejectRequest = useCallback(async (request: JoinRequest) => {
    Alert.alert(
      t.companyDetails.rejectRequest,
      `${t.companyDetails.reject} ${request.userName}'s request?`,
      [
        { text: t.actions.cancel, style: 'cancel' },
        {
          text: t.companyDetails.reject,
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              if (rejectJoinRequest) await rejectJoinRequest(request.id);
              
              await loadData(true);
              
              Alert.alert(t.companyDetails.reject, t.companyDetails.requestRejected);
              setShowRequestModal(false);
            } catch (error: any) {
              console.error('Failed to reject request:', error);
              Alert.alert(t.messages.error, 'Failed to reject request. Please try again.');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  }, [rejectJoinRequest, loadData, t]);

  const handleRemoveMember = useCallback(async (member: TeamMember) => {
    if (member.role === 'owner' || member.role === 'co-owner') {
      Alert.alert(t.messages.error, t.companyDetails.cannotRemoveOwner);
      return;
    }

    Alert.alert(
      t.companyDetails.removeMember,
      `${t.companyDetails.remove} ${member.name}?`,
      [
        { text: t.actions.cancel, style: 'cancel' },
        {
          text: t.companyDetails.remove,
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              
              if (removeMember) {
                await removeMember(member.id);
              }
              
              await loadData(true);
              
              Alert.alert(t.messages.success, `${member.name} ${t.companyDetails.removed}`);
            } catch (error: any) {
              console.error('Failed to remove member:', error);
              Alert.alert(t.messages.error, 'Failed to remove member. Please try again.');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  }, [removeMember, loadData, t]);

  const handleRequestCompanyDeletion = useCallback(async () => {
    Alert.alert(
      'Delete Company',
      'Deleting this company requires approval from all owners and co-owners. Once all approve, the company and all its data will be permanently deleted.\n\nDo you want to initiate a deletion request?',
      [
        { text: t.actions.cancel, style: 'cancel' },
        {
          text: 'Request Deletion',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              if (requestCompanyDeletion) {
                const res = await requestCompanyDeletion();
                if (res.status === 'deleted') {
                  Alert.alert('Company Deleted', 'The company has been permanently deleted.');
                  router.replace('/roleselection');
                } else {
                  Alert.alert('Deletion Requested', 'A deletion request has been created. All owners and co-owners must approve before the company is deleted.');
                  await loadData(true);
                }
              }
            } catch (error: any) {
              console.error('Failed to request deletion:', error);
              Alert.alert(t.messages.error, getUserErrorMessage(error, 'Failed to request company deletion.'));
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  }, [requestCompanyDeletion, loadData, router, t]);

  const handleApproveCompanyDeletion = useCallback(async () => {
    Alert.alert(
      'Approve Company Deletion',
      'Are you sure you want to approve deleting this company? This action cannot be undone once all owners and co-owners approve.',
      [
        { text: t.actions.cancel, style: 'cancel' },
        {
          text: 'Approve Deletion',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              if (approveCompanyDeletion) {
                const res = await approveCompanyDeletion();
                if (res.status === 'deleted') {
                  Alert.alert('Company Deleted', 'All owners approved and the company has been permanently deleted.');
                  router.replace('/roleselection');
                } else {
                  Alert.alert('Approval Recorded', `Your approval has been recorded (${res.approvedCount || 0}/${res.totalRequired || 0} approved).`);
                  await loadData(true);
                }
              }
            } catch (error: any) {
              console.error('Failed to approve deletion:', error);
              Alert.alert(t.messages.error, getUserErrorMessage(error, 'Failed to approve company deletion.'));
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  }, [approveCompanyDeletion, loadData, router, t]);

  const handleCancelCompanyDeletion = useCallback(async () => {
    Alert.alert(
      'Cancel Deletion Request',
      'Are you sure you want to cancel the pending company deletion request?',
      [
        { text: t.actions.cancel, style: 'cancel' },
        {
          text: 'Cancel Request',
          onPress: async () => {
            try {
              setLoading(true);
              if (cancelCompanyDeletion) {
                await cancelCompanyDeletion();
                Alert.alert('Cancelled', 'Company deletion request has been cancelled.');
                await loadData(true);
              }
            } catch (error: any) {
              console.error('Failed to cancel deletion:', error);
              Alert.alert(t.messages.error, getUserErrorMessage(error, 'Failed to cancel deletion request.'));
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  }, [cancelCompanyDeletion, loadData, t]);

  return (
    <View style={styles.outerContainer}>
      <StatusBar barStyle="dark-content" />
      
      <SafeAreaView style={styles.topSafeArea} edges={['top', 'left', 'right']}>
        <FarmPageHeader
          title={t.companyDetails.title}
          onBack={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/settings');
          }}
          backLabel={t.actions.back}
          right={refreshing ? (
            <View style={styles.refreshing} accessibilityLabel="Refreshing company details" accessibilityState={{ busy: true }}>
              <ActivityIndicator size="small" color={farmSurfaceColors.primary} />
            </View>
          ) : (
            <FarmHeaderButton icon="refresh" label={t.actions.refresh} onPress={onRefresh} />
          )}
         />
      </SafeAreaView>

      <ScrollView 
        style={[styles.scrollView, farmEdgeStyles.underHeaderScroll]}
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#0d2137']} />
        }
      >
        {/* Company Info Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="business" size={Platform.OS === 'android' ? 20 : 24} color={farmSurfaceColors.text} />
            <Text style={styles.cardTitle}>{t.companyDetails.companyInformation}</Text>
            {canEditCompany && <FarmHeaderButton icon="pencil-outline" label={t.actions.edit} onPress={() => router.push('/company-setup2?edit=true' as any)} />}
          </View>
          
          <View style={styles.infoGrid}>
            <InfoItem label={t.companyDetails.companyName} value={company?.companyName || t.companyDetails.notSet} />
            <InfoItem label={t.companyDetails.location} value={getCompanyLocationString() || t.companyDetails.notSet} />
            <InfoItem label={t.companyDetails.farmType} value={company?.farmType || t.companyDetails.notSpecified} />
          </View>
          
          {company?.description && (
            <View style={styles.descriptionContainer}>
              <Text style={styles.infoLabel}>{t.companyDetails.description}</Text>
              <Text style={styles.description}>{company.description}</Text>
            </View>
          )}
        </View>

        {/* Join Requests Section */}
        {canManageTeam && joinRequests.length > 0 && (
          <View style={styles.requestsSection}>
            <TouchableOpacity style={styles.requestsHeader} onPress={() => setShowRequestsTab(!showRequestsTab)} accessibilityRole="button" accessibilityState={{ expanded: showRequestsTab }}>
              <View style={styles.requestsHeaderLeft}>
                <Ionicons name="mail" size={Platform.OS === 'android' ? 18 : 20} color={farmSurfaceColors.text} />
                <Text style={styles.requestsHeaderText}>{t.companyDetails.joinRequests} ({joinRequests.length})</Text>
              </View>
              <View style={styles.requestsBadge}>
                <Text style={styles.requestsBadgeText}>{joinRequests.length}</Text>
              </View>
              <Ionicons name={showRequestsTab ? 'chevron-up' : 'chevron-down'} size={Platform.OS === 'android' ? 18 : 20} color={farmSurfaceColors.secondaryText} />
            </TouchableOpacity>

            {showRequestsTab && (
              <View style={styles.requestsList}>
                {joinRequests.map((request) => (
                  <TouchableOpacity
                    key={request.id}
                    style={styles.requestCard}
                    onPress={() => {
                      setSelectedRequest(request);
                      setShowRequestModal(true);
                    }}
                  >
                    <View style={styles.requestHeader}>
                      <View style={styles.requestUserInfo}>
                        <Text style={styles.requestUserName}>{request.userName}</Text>
                        <Text style={styles.requestUserEmail}>{request.userEmail}</Text>
                      </View>
                      <View style={[styles.requestRoleBadge, { backgroundColor: ROLE_DEFINITIONS[request.requestedRole].color }]}>
                        <Text style={styles.requestRoleBadgeText}>{ROLE_DEFINITIONS[request.requestedRole].title}</Text>
                      </View>
                    </View>
                    {request.message && <Text style={styles.requestMessage} numberOfLines={2}>{request.message}</Text>}
                    <Text style={styles.requestTime}>{new Date(request.requestedAt).toLocaleDateString()}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Organization Chart */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="people" size={Platform.OS === 'android' ? 20 : 24} color={farmSurfaceColors.text} />
            <Text style={styles.cardTitle}>{t.companyDetails.organizationStructure}</Text>
            <View style={styles.teamStats}>
              <Text style={styles.teamCount}>{teamMembers.length} {t.companyDetails.members}</Text>
            </View>
          </View>

          {loading && teamMembers.length === 0 ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={farmSurfaceColors.text} />
              <Text style={styles.loadingText}>{t.companyDetails.loadingTeam}</Text>
            </View>
          ) : (
            <>
              {Object.entries(ROLE_DEFINITIONS).map(([roleKey, role]) => {
                const filled = filledRoles[roleKey] || 0;
                const roleMembers = teamMembers.filter(member => member.role === roleKey);
                
                return (
                  <RoleCard
                    key={roleKey}
                    roleKey={roleKey as RoleKey}
                    role={role}
                    filled={filled}
                    members={roleMembers}
                    onRemoveMember={handleRemoveMember}
                    isOwner={canManageTeam}
                    t={t}
                  />
                );
              })}
            </>
          )}
        </View>

        {/* Deletion Request Banner / Card */}
        {company?.deletionRequest?.status === 'pending' && (
          <View style={styles.deletionBanner}>
            <View style={styles.deletionBannerHeader}>
              <Ionicons name="warning" size={22} color={farmSurfaceColors.danger} />
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Text style={styles.deletionBannerTitle}>Company Deletion Requested</Text>
                <Text style={styles.deletionBannerSubtitle}>
                  Requested by {company.deletionRequest.requestedByName || 'an owner'}. All owners and co-owners must approve before the company is deleted.
                </Text>
              </View>
            </View>

            <View style={styles.deletionProgressContainer}>
              <Text style={styles.deletionProgressText}>
                Approvals: {company.deletionRequest.approvedByIds?.length || 0} / {company.deletionRequest.requiredApproverIds?.length || 0} owners & co-owners
              </Text>
            </View>

            <View style={styles.deletionActionsRow}>
              {canManageCompanyDeletion && !company.deletionRequest.approvedByIds?.includes(user?.uid || '') && (
                <TouchableOpacity
                  style={styles.deletionApproveBtn}
                  onPress={handleApproveCompanyDeletion}
                  disabled={loading}
                >
                  <Ionicons name="checkmark-circle" size={16} color={farmSurfaceColors.onPrimary} />
                  <Text style={styles.deletionApproveBtnText}>Approve Deletion</Text>
                </TouchableOpacity>
              )}
              {canManageCompanyDeletion && (
                <TouchableOpacity
                  style={styles.deletionCancelBtn}
                  onPress={handleCancelCompanyDeletion}
                  disabled={loading}
                >
                  <Text style={styles.deletionCancelBtnText}>Cancel Request</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* Danger Zone: Delete Company for Owners & Co-owners */}
        {canManageCompanyDeletion && company?.deletionRequest?.status !== 'pending' && (
          <View style={styles.dangerZoneCard}>
            <View style={styles.dangerZoneHeader}>
              <Ionicons name="alert-circle-outline" size={20} color={farmSurfaceColors.danger} />
              <Text style={styles.dangerZoneTitle}>Danger Zone</Text>
            </View>
            <Text style={styles.dangerZoneDesc}>
              Permanently delete this company and all associated records. Requires approval from all owners and co-owners.
            </Text>
            <TouchableOpacity
              style={styles.dangerZoneDeleteBtn}
              onPress={handleRequestCompanyDeletion}
              disabled={loading}
            >
              <Ionicons name="trash-outline" size={16} color={farmSurfaceColors.danger} />
              <Text style={styles.dangerZoneDeleteBtnText}>Delete Company</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Request Modal */}
      {selectedRequest && (
        <Modal visible={showRequestModal} animationType="slide" transparent>
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{t.companyDetails.joinRequestDetails}</Text>
                <TouchableOpacity onPress={() => setShowRequestModal(false)}>
                  <Ionicons name="close" size={Platform.OS === 'android' ? 22 : 24} color={farmSurfaceColors.mutedText} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                <View style={styles.requestDetailCard}>
                  <Text style={styles.requestDetailLabel}>{t.companyDetails.applicant}</Text>
                  <Text style={styles.requestDetailName}>{selectedRequest.userName}</Text>
                  <Text style={styles.requestDetailEmail}>{selectedRequest.userEmail}</Text>
                </View>

                <View style={styles.requestDetailCard}>
                  <Text style={styles.requestDetailLabel}>{t.companyDetails.requestedRole}</Text>
                  <View style={styles.requestDetailRole}>
                    <Ionicons name={ROLE_DEFINITIONS[selectedRequest.requestedRole].icon} size={Platform.OS === 'android' ? 18 : 20} color={ROLE_DEFINITIONS[selectedRequest.requestedRole].color} />
                    <Text style={styles.requestDetailRoleText}>{ROLE_DEFINITIONS[selectedRequest.requestedRole].title}</Text>
                  </View>
                  <Text style={styles.requestDetailDescription}>{ROLE_DEFINITIONS[selectedRequest.requestedRole].description}</Text>
                </View>

                {selectedRequest.message && (
                  <View style={styles.requestDetailCard}>
                    <Text style={styles.requestDetailLabel}>{t.companyDetails.message}</Text>
                    <Text style={styles.requestDetailMessage}>{selectedRequest.message}</Text>
                  </View>
                )}

                <View style={styles.requestDetailCard}>
                  <Text style={styles.requestDetailLabel}>{t.companyDetails.permissions}</Text>
                  {ROLE_DEFINITIONS[selectedRequest.requestedRole].permissions.map((permission, index) => (
                    <View key={index} style={styles.permissionItemModal}>
                      <Ionicons name="checkmark-circle" size={Platform.OS === 'android' ? 14 : 16} color="#27ae60" />
                      <Text style={styles.permissionText}>{permission}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.requestDetailCard}>
                  <Text style={styles.requestDetailLabel}>{t.companyDetails.currentTeamStatus}</Text>
                  <Text style={styles.teamStatusText}>
                    {filledRoles[selectedRequest.requestedRole] || 0} / {ROLE_DEFINITIONS[selectedRequest.requestedRole].maxCount} {ROLE_DEFINITIONS[selectedRequest.requestedRole].title}s
                  </Text>
                </View>
              </ScrollView>

              <View style={styles.modalFooter}>
                <TouchableOpacity style={styles.rejectButton} onPress={() => handleRejectRequest(selectedRequest)} disabled={loading}>
                  {loading ? <ActivityIndicator color={farmSurfaceColors.danger} size="small" /> : (
                    <>
                      <Ionicons name="close-circle-outline" size={Platform.OS === 'android' ? 16 : 18} color={farmSurfaceColors.danger} />
                      <Text style={styles.rejectButtonText}>{t.companyDetails.reject}</Text>
                    </>
                  )}
                </TouchableOpacity>
                <TouchableOpacity style={styles.approveButton} onPress={() => handleApproveRequest(selectedRequest)} disabled={loading}>
                  {loading ? <ActivityIndicator color={farmSurfaceColors.onPrimary} size="small" /> : (
                    <>
                      <Ionicons name="checkmark-circle-outline" size={Platform.OS === 'android' ? 16 : 18} color={farmSurfaceColors.onPrimary} />
                      <Text style={styles.approveButtonText}>{t.companyDetails.approve}</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

// Helper Components
const InfoItem = React.memo(({ label, value }: { label: string; value: string }) => (
  <View style={styles.infoItem}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value}</Text>
  </View>
));
InfoItem.displayName = 'InfoItem';

const MemberItem = React.memo(({ member, onRemove, isOwner, t }: { member: TeamMember; onRemove: (member: TeamMember) => void; isOwner: boolean; t: any }) => {
  const nowMs = useCurrentTime();
  const formatLastActive = (lastActive?: string | any) => {
    if (!lastActive) return t.companyDetails.recentlyActive;
    
    try {
      if (typeof lastActive === 'object' && lastActive.toDate) {
        const date = lastActive.toDate();
        const diffMs = nowMs - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        
        if (diffMins < 1) return t.companyDetails.justNow;
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
        return date.toLocaleDateString();
      }
      
      if (typeof lastActive === 'string') {
        if (lastActive.includes('Timestamp')) return t.companyDetails.recentlyActive;
        
        const date = new Date(lastActive);
        if (isNaN(date.getTime())) return t.companyDetails.recentlyActive;
        
        const diffMs = nowMs - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        
        if (diffMins < 1) return t.companyDetails.justNow;
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
        return date.toLocaleDateString();
      }
      
      return t.companyDetails.recentlyActive;
    } catch {
      return t.companyDetails.recentlyActive;
    }
  };

  return (
    <View style={styles.memberItem}>
      <View style={styles.memberInfo}>
        <View style={[styles.memberStatus, { backgroundColor: member.status === 'active' ? '#27ae60' : member.status === 'pending' ? '#f39c12' : '#e74c3c' }]} />
        <View style={styles.memberDetails}>
          <Text style={styles.memberName}>{member.name}</Text>
          <Text style={styles.memberEmail}>{member.email}</Text>
        </View>
      </View>
      <View style={styles.memberActions}>
        <Text style={styles.memberJoinDate}>
          {member.status === 'pending' ? t.companyDetails.invited : formatLastActive(member.lastActive) || `${t.companyDetails.joined} ${new Date(member.joinedDate).toLocaleDateString()}`}
        </Text>
        {isOwner && member.role !== 'owner' && member.role !== 'co-owner' && (
          <TouchableOpacity style={styles.removeMemberButton} onPress={() => onRemove(member)}>
            <Ionicons name="trash-outline" size={Platform.OS === 'android' ? 14 : 16} color={farmSurfaceColors.danger} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
});
MemberItem.displayName = 'MemberItem';

const RoleCard = React.memo(({ roleKey, role, filled, members, onRemoveMember, isOwner, t }: { roleKey: RoleKey; role: any; filled: number; members: TeamMember[]; onRemoveMember: (member: TeamMember) => void; isOwner: boolean; t: any }) => (
  <View style={styles.roleCard}>
    <View style={styles.roleHeader}>
      <View style={styles.roleIconContainer}>
        <Ionicons name={role.icon} size={Platform.OS === 'android' ? 18 : 20} color={role.color} />
      </View>
      <View style={styles.roleInfo}>
        <Text style={styles.roleTitle}>{role.title}</Text>
        <Text style={styles.roleDescription}>{role.description}</Text>
      </View>
      <View style={styles.roleStatus}>
        <Text style={[styles.roleCount, { color: filled > 0 ? '#176747' : farmSurfaceColors.mutedText }]}>{filled}/{role.maxCount}</Text>
      </View>
    </View>

    {members.length > 0 ? (
      members.map(member => <MemberItem key={member.id} member={member} onRemove={onRemoveMember} isOwner={isOwner} t={t} />)
    ) : (
      <View style={styles.emptyRole}>
        <Text style={styles.emptyRoleText}>{t.companyDetails.noMembersYet.replace('{role}', role.title)}</Text>
      </View>
    )}

    <View style={styles.permissionsContainer}>
      <Text style={styles.permissionsTitle}>{t.companyDetails.keyResponsibilities}</Text>
      <View style={styles.permissionsList}>
        {role.permissions.map((permission: string, index: number) => (
          <Text key={index} style={styles.permissionItem}>• {permission}</Text>
        ))}
      </View>
    </View>
  </View>
));
RoleCard.displayName = 'RoleCard';

const styles = StyleSheet.create({
  outerContainer: { flex: 1, backgroundColor: farmSurfaceColors.background },
  refreshing: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  topSafeArea: { zIndex: 1 },
  scrollView: { flex: 1 },
  scrollContent: { padding: Platform.OS === 'android' ? 16 : 20, paddingTop: FARM_HEADER_OVERLAP + (Platform.OS === 'android' ? 16 : 20), paddingBottom: Platform.OS === 'android' ? 32 : 40 },
  loadingContainer: { padding: Platform.OS === 'android' ? 32 : 40, alignItems: 'center', justifyContent: 'center' },
  loadingText: { marginTop: Platform.OS === 'android' ? 10 : 12, fontSize: Platform.OS === 'android' ? 13 : 14, color: farmSurfaceColors.secondaryText },
  card: { ...farmPageStyles.card, padding: Platform.OS === 'android' ? 16 : 20, marginBottom: Platform.OS === 'android' ? 16 : 20 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: Platform.OS === 'android' ? 16 : 20 },
  cardTitle: { fontSize: Platform.OS === 'android' ? 16 : 18, fontWeight: 'bold', color: farmSurfaceColors.text, marginLeft: Platform.OS === 'android' ? 8 : 10, flex: 1 },
  infoGrid: { marginBottom: Platform.OS === 'android' ? 14 : 16 },
  infoItem: { marginBottom: Platform.OS === 'android' ? 14 : 16 },
  infoLabel: { fontSize: Platform.OS === 'android' ? 11 : 12, fontWeight: '600', color: farmSurfaceColors.secondaryText, marginBottom: 4, textTransform: 'uppercase' },
  infoValue: { fontSize: Platform.OS === 'android' ? 14 : 16, color: farmSurfaceColors.text, fontWeight: '500' },
  descriptionContainer: { marginTop: Platform.OS === 'android' ? 6 : 8, paddingTop: Platform.OS === 'android' ? 14 : 16, borderTopWidth: 1, borderTopColor: farmSurfaceColors.border },
  description: { fontSize: Platform.OS === 'android' ? 13 : 14, color: farmSurfaceColors.text, lineHeight: Platform.OS === 'android' ? 18 : 20 },
  teamStats: { backgroundColor: farmSurfaceColors.inset, paddingHorizontal: Platform.OS === 'android' ? 10 : 12, paddingVertical: Platform.OS === 'android' ? 5 : 6, borderRadius: Platform.OS === 'android' ? 10 : 12 },
  teamCount: { fontSize: Platform.OS === 'android' ? 11 : 12, fontWeight: '600', color: farmSurfaceColors.text },
  requestsSection: { backgroundColor: farmSurfaceColors.card, borderRadius: Platform.OS === 'android' ? 14 : 16, marginBottom: Platform.OS === 'android' ? 16 : 20, borderWidth: 1, borderColor: farmSurfaceColors.border, overflow: 'hidden' },
  requestsHeader: { flexDirection: 'row', alignItems: 'center', padding: Platform.OS === 'android' ? 14 : 16 },
  requestsHeaderLeft: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  requestsHeaderText: { fontSize: Platform.OS === 'android' ? 14 : 16, fontWeight: 'bold', color: farmSurfaceColors.text, marginLeft: Platform.OS === 'android' ? 6 : 8 },
  requestsBadge: { backgroundColor: farmSurfaceColors.inset, borderRadius: Platform.OS === 'android' ? 10 : 12, paddingHorizontal: Platform.OS === 'android' ? 7 : 8, paddingVertical: 4, marginRight: Platform.OS === 'android' ? 6 : 8 },
  requestsBadgeText: { color: farmSurfaceColors.text, fontSize: Platform.OS === 'android' ? 11 : 12, fontWeight: 'bold' },
  requestsList: { padding: Platform.OS === 'android' ? 14 : 16, paddingTop: 0 },
  requestCard: { backgroundColor: farmSurfaceColors.card, borderRadius: Platform.OS === 'android' ? 10 : 12, padding: Platform.OS === 'android' ? 14 : 16, marginBottom: Platform.OS === 'android' ? 10 : 12, borderWidth: 1, borderColor: farmSurfaceColors.border },
  requestHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: Platform.OS === 'android' ? 6 : 8 },
  requestUserInfo: { flex: 1 },
  requestUserName: { fontSize: Platform.OS === 'android' ? 14 : 16, fontWeight: 'bold', color: farmSurfaceColors.text, marginBottom: 2 },
  requestUserEmail: { fontSize: Platform.OS === 'android' ? 12 : 14, color: farmSurfaceColors.secondaryText },
  requestRoleBadge: { paddingHorizontal: Platform.OS === 'android' ? 10 : 12, paddingVertical: Platform.OS === 'android' ? 5 : 6, borderRadius: Platform.OS === 'android' ? 6 : 8 },
  requestRoleBadgeText: { color: farmSurfaceColors.onPrimary, fontSize: Platform.OS === 'android' ? 11 : 12, fontWeight: '600' },
  requestMessage: { fontSize: Platform.OS === 'android' ? 12 : 14, color: farmSurfaceColors.text, marginTop: Platform.OS === 'android' ? 6 : 8, fontStyle: 'italic' },
  requestTime: { fontSize: Platform.OS === 'android' ? 11 : 12, color: farmSurfaceColors.secondaryText, marginTop: Platform.OS === 'android' ? 6 : 8 },
  roleCard: { backgroundColor: farmSurfaceColors.background, borderRadius: Platform.OS === 'android' ? 10 : 12, padding: Platform.OS === 'android' ? 14 : 16, marginBottom: Platform.OS === 'android' ? 14 : 16, borderWidth: 1, borderColor: farmSurfaceColors.border },
  roleHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: Platform.OS === 'android' ? 10 : 12 },
  roleIconContainer: { width: Platform.OS === 'android' ? 32 : 36, height: Platform.OS === 'android' ? 32 : 36, borderRadius: Platform.OS === 'android' ? 16 : 18, backgroundColor: farmSurfaceColors.card, justifyContent: 'center', alignItems: 'center', marginRight: Platform.OS === 'android' ? 10 : 12, borderWidth: 1, borderColor: farmSurfaceColors.border },
  roleInfo: { flex: 1 },
  roleTitle: { fontSize: Platform.OS === 'android' ? 14 : 16, fontWeight: 'bold', color: farmSurfaceColors.text, marginBottom: 2 },
  roleDescription: { fontSize: Platform.OS === 'android' ? 11 : 12, color: farmSurfaceColors.secondaryText },
  roleStatus: { alignItems: 'center' },
  roleCount: { fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: 'bold' },
  emptyRole: { padding: Platform.OS === 'android' ? 10 : 12, backgroundColor: farmSurfaceColors.card, borderRadius: Platform.OS === 'android' ? 6 : 8, marginBottom: Platform.OS === 'android' ? 6 : 8, alignItems: 'center', borderWidth: 1, borderColor: farmSurfaceColors.border, borderStyle: 'dashed' },
  emptyRoleText: { fontSize: Platform.OS === 'android' ? 11 : 12, color: farmSurfaceColors.mutedText, fontStyle: 'italic' },
  memberItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: farmSurfaceColors.card, padding: Platform.OS === 'android' ? 10 : 12, borderRadius: Platform.OS === 'android' ? 6 : 8, marginBottom: Platform.OS === 'android' ? 6 : 8, borderWidth: 1, borderColor: farmSurfaceColors.border },
  memberInfo: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  memberStatus: { width: Platform.OS === 'android' ? 7 : 8, height: Platform.OS === 'android' ? 7 : 8, borderRadius: 4, marginRight: Platform.OS === 'android' ? 10 : 12 },
  memberDetails: { flex: 1 },
  memberName: { fontSize: Platform.OS === 'android' ? 13 : 14, color: farmSurfaceColors.text, fontWeight: '600', marginBottom: 2 },
  memberEmail: { fontSize: Platform.OS === 'android' ? 11 : 12, color: farmSurfaceColors.secondaryText },
  memberActions: { flexDirection: 'row', alignItems: 'center', gap: Platform.OS === 'android' ? 10 : 12 },
  memberJoinDate: { fontSize: Platform.OS === 'android' ? 11 : 12, color: farmSurfaceColors.secondaryText },
  removeMemberButton: { padding: Platform.OS === 'android' ? 5 : 6, backgroundColor: 'rgba(231, 76, 60, 0.1)', borderRadius: Platform.OS === 'android' ? 5 : 6 },
  permissionsContainer: { marginTop: Platform.OS === 'android' ? 6 : 8, paddingTop: Platform.OS === 'android' ? 10 : 12, borderTopWidth: 1, borderTopColor: farmSurfaceColors.border },
  permissionsTitle: { fontSize: Platform.OS === 'android' ? 11 : 12, fontWeight: '600', color: farmSurfaceColors.secondaryText, marginBottom: Platform.OS === 'android' ? 5 : 6, textTransform: 'uppercase' },
  permissionsList: { marginLeft: Platform.OS === 'android' ? 6 : 8 },
  permissionItem: { fontSize: Platform.OS === 'android' ? 11 : 12, color: farmSurfaceColors.text, marginBottom: 2 },
  modalContainer: { flex: 1, backgroundColor: farmSurfaceColors.modalBackdrop, justifyContent: 'center', padding: Platform.OS === 'android' ? 16 : 20 },
  modalContent: { backgroundColor: farmSurfaceColors.card, borderRadius: Platform.OS === 'android' ? 18 : 20, maxHeight: '90%', overflow: 'hidden' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Platform.OS === 'android' ? 16 : 20, borderBottomWidth: 1, borderBottomColor: farmSurfaceColors.border },
  modalTitle: { fontSize: Platform.OS === 'android' ? 18 : 20, fontWeight: 'bold', color: farmSurfaceColors.text },
  modalBody: { maxHeight: Platform.OS === 'android' ? 450 : 500, padding: Platform.OS === 'android' ? 16 : 20 },
  requestDetailCard: { marginBottom: Platform.OS === 'android' ? 16 : 20, padding: Platform.OS === 'android' ? 14 : 16, backgroundColor: farmSurfaceColors.background, borderRadius: Platform.OS === 'android' ? 10 : 12, borderWidth: 1, borderColor: farmSurfaceColors.border },
  requestDetailLabel: { fontSize: Platform.OS === 'android' ? 11 : 12, fontWeight: '600', color: farmSurfaceColors.secondaryText, marginBottom: Platform.OS === 'android' ? 6 : 8, textTransform: 'uppercase' },
  requestDetailName: { fontSize: Platform.OS === 'android' ? 16 : 18, fontWeight: 'bold', color: farmSurfaceColors.text, marginBottom: 4 },
  requestDetailEmail: { fontSize: Platform.OS === 'android' ? 12 : 14, color: farmSurfaceColors.secondaryText },
  requestDetailRole: { flexDirection: 'row', alignItems: 'center', marginBottom: Platform.OS === 'android' ? 6 : 8 },
  requestDetailRoleText: { fontSize: Platform.OS === 'android' ? 14 : 16, fontWeight: 'bold', color: farmSurfaceColors.text, marginLeft: Platform.OS === 'android' ? 6 : 8 },
  requestDetailDescription: { fontSize: Platform.OS === 'android' ? 12 : 14, color: farmSurfaceColors.secondaryText },
  requestDetailMessage: { fontSize: Platform.OS === 'android' ? 12 : 14, color: farmSurfaceColors.text, lineHeight: Platform.OS === 'android' ? 18 : 20 },
  teamStatusText: { fontSize: Platform.OS === 'android' ? 14 : 16, fontWeight: '600', color: farmSurfaceColors.text },
  permissionItemModal: { flexDirection: 'row', alignItems: 'center', marginBottom: Platform.OS === 'android' ? 6 : 8 },
  permissionText: { fontSize: Platform.OS === 'android' ? 12 : 14, color: farmSurfaceColors.text, marginLeft: Platform.OS === 'android' ? 6 : 8, flex: 1 },
  modalFooter: { flexDirection: 'row', padding: Platform.OS === 'android' ? 16 : 20, borderTopWidth: 1, borderTopColor: farmSurfaceColors.border, gap: Platform.OS === 'android' ? 10 : 12 },
  rejectButton: { ...farmPageStyles.secondaryButton, flex: 1, flexDirection: 'row', paddingVertical: Platform.OS === 'android' ? 12 : 14, backgroundColor: 'transparent', borderWidth: 2, borderColor: farmSurfaceColors.danger, gap: Platform.OS === 'android' ? 5 : 6 },
  rejectButtonText: { color: farmSurfaceColors.danger, fontSize: Platform.OS === 'android' ? 14 : 16, fontWeight: '600' },
  approveButton: { ...farmPageStyles.primaryButton, flex: 1, flexDirection: 'row', paddingVertical: Platform.OS === 'android' ? 12 : 14, gap: Platform.OS === 'android' ? 5 : 6 },
  approveButtonText: { color: farmSurfaceColors.onPrimary, fontSize: Platform.OS === 'android' ? 14 : 16, fontWeight: '600' },
  deletionBanner: { backgroundColor: '#FFF5F5', borderRadius: Platform.OS === 'android' ? 14 : 16, padding: Platform.OS === 'android' ? 14 : 16, marginBottom: Platform.OS === 'android' ? 16 : 20, borderWidth: 2, borderColor: farmSurfaceColors.danger },
  deletionBannerHeader: { flexDirection: 'row', alignItems: 'flex-start' },
  deletionBannerTitle: { fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: 'bold', color: farmSurfaceColors.danger },
  deletionBannerSubtitle: { fontSize: Platform.OS === 'android' ? 12 : 13, color: farmSurfaceColors.text, marginTop: 3, lineHeight: 18 },
  deletionProgressContainer: { backgroundColor: '#FFEAEA', borderRadius: 8, padding: 8, marginTop: 10, alignItems: 'center' },
  deletionProgressText: { fontSize: Platform.OS === 'android' ? 12 : 13, fontWeight: '600', color: farmSurfaceColors.danger },
  deletionActionsRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  deletionApproveBtn: { ...farmPageStyles.primaryButton, flex: 1, flexDirection: 'row', backgroundColor: farmSurfaceColors.danger, paddingVertical: 10, gap: 6 },
  deletionApproveBtnText: { color: farmSurfaceColors.onPrimary, fontSize: 13, fontWeight: '600' },
  deletionCancelBtn: { ...farmPageStyles.secondaryButton, flex: 1, backgroundColor: farmSurfaceColors.card, borderWidth: 1, borderColor: farmSurfaceColors.border, paddingVertical: 10 },
  deletionCancelBtnText: { color: farmSurfaceColors.mutedText, fontSize: 13, fontWeight: '600' },
  dangerZoneCard: { backgroundColor: farmSurfaceColors.card, borderRadius: Platform.OS === 'android' ? 14 : 16, padding: Platform.OS === 'android' ? 16 : 18, marginBottom: Platform.OS === 'android' ? 16 : 20, borderWidth: 1, borderColor: '#FECDCA' },
  dangerZoneHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  dangerZoneTitle: { fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: 'bold', color: farmSurfaceColors.danger },
  dangerZoneDesc: { fontSize: Platform.OS === 'android' ? 12 : 13, color: farmSurfaceColors.mutedText, lineHeight: 18, marginBottom: 12 },
  dangerZoneDeleteBtn: { ...farmPageStyles.secondaryButton, flexDirection: 'row', gap: 6, borderWidth: 1.5, borderColor: farmSurfaceColors.danger, paddingVertical: 11, backgroundColor: '#FFF5F5' },
  dangerZoneDeleteBtnText: { color: farmSurfaceColors.danger, fontSize: 14, fontWeight: '600' },
});
