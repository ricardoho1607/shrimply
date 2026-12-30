import { FARM_HEADER_OVERLAP, farmEdgeStyles } from './components/FarmEdgeGradient';
import { farmSurfaceColors } from '../constants/Colors';
import FarmModal from './components/FarmModal';
import FarmModalBackdrop from './components/FarmModalBackdrop';
import FarmPageHeader, { FarmHeaderButton, farmPageStyles } from './components/FarmPageHeader';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppAlert as Alert } from '../components/alerts/appAlert';
import { usePondAlerts } from './hooks/usePondAlerts';
import { mergePondInbox, pondAppRoute } from '../shared/pondInbox';
import { getOrsonAlertCaption } from '../shared/orsonNotification';
import { hasFarmPermission } from '../shared/permissions';
import { buildOrsonMobileRoute } from '../orson/phase1Helpers';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useState, useEffect, useMemo, useRef } from 'react';
import { View, Text, Pressable, TouchableOpacity, StyleSheet, StatusBar, ActivityIndicator, FlatList, RefreshControl, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { db } from '../config/firebase';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  orderBy,
  getDocs,
  limit,
  startAfter,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { areCollectionsEqual } from '../shared/incrementalSync';
import {
  createOfflineOperationId,
  loadOfflineCollectionWithMutations,
  overlayOfflineMutations,
  persistOfflineCollection,
  requestOfflineMutationFlush,
  saveDurableMutation,
  saveDurableMutations,
} from './services/offlineWorkspace';

interface Notification {
  id: string;
  type: 'disease_alert' | 'system' | 'team' | 'buyer' | 'feed_low_stock' | 'asset_overdue' | 'orson_risk' | 'orson_daily_brief' | 'inventory_forecast' | 'orson_biosecurity';
  title: string;
  message: string;
  timestamp?: Date | string | number | { toDate?: () => Date; seconds?: number } | null;
  read: boolean;
  priority: 'high' | 'medium' | 'low';
  data?: any;
}

const NOTIFICATION_PAGE_SIZE = 50;

const formatTimestamp = (timestamp: Notification['timestamp']) => {
  if (timestamp == null) return '';
  const date = typeof timestamp !== 'object' || timestamp instanceof Date
    ? new Date(timestamp)
    : timestamp.toDate?.() ?? new Date((timestamp.seconds ?? NaN) * 1000);
  return Number.isFinite(date.getTime()) ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
};

export default function NotificationsScreen() {
  const router = useRouter();
  const { company, user } = useAuth();
  const companyId = company?.id;
  const userId = user?.uid;
  const { t, currentLanguage } = useLanguage();
  const isIndonesian = currentLanguage === 'id';
  const canUseOrson = hasFarmPermission(user, 'useOrson', company?.ownerId);
  const inbox = usePondAlerts();
  
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(Boolean(company?.id && user?.uid));
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [selectedNotificationId, setSelectedNotificationId] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const cursorRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const olderNotificationsRef = useRef<Notification[]>([]);
  const lastPersistedNotificationsRef = useRef<Notification[] | null>(null);

  const notificationScope = `${user?.uid ?? ''}:${company?.id ?? ''}`;
  const [previousNotificationScope, setPreviousNotificationScope] = useState(notificationScope);
  if (previousNotificationScope !== notificationScope) {
    setPreviousNotificationScope(notificationScope);
    setNotifications([]);
    setSelectedNotificationId(null);
    setLoading(Boolean(company?.id && user?.uid));
    setHasMore(false);
    setLoadingMore(false);
    setRefreshing(false);
  }

  useEffect(() => {
    if (!company?.id || !user?.uid) {
      return;
    }

    const notificationsRef = collection(db, 'notifications');
    const q = query(
      notificationsRef,
      where('companyId', '==', company.id),
      orderBy('timestamp', 'desc'),
      limit(NOTIFICATION_PAGE_SIZE),
    );

    let active = true;
    let snapshotVersion = 0;
    cursorRef.current = null;
    olderNotificationsRef.current = [];
    lastPersistedNotificationsRef.current = null;
    void loadOfflineCollectionWithMutations<Notification>(
      user.uid,
      company.id,
      'notifications',
      ['notifications'],
    ).then((cached) => {
      if (active && cached.length > 0 && snapshotVersion === 0) {
        lastPersistedNotificationsRef.current = cached;
        setNotifications(cached);
        setLoading(false);
      }
    });

    const unsubscribe = onSnapshot(q, { includeMetadataChanges: true }, (snapshot) => {
      const notificationsData: Notification[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        notificationsData.push({
          id: doc.id,
          type: data.type || 'system',
          title: data.title || '',
          message: data.message || '',
          timestamp: data.timestamp,
          read: data.read || false,
          priority: data.priority || 'medium',
          data: data.data || {},
        });
      });
      if (snapshot.metadata.fromCache && notificationsData.length === 0) return;
      if (olderNotificationsRef.current.length === 0) {
        cursorRef.current = snapshot.docs.at(-1) || null;
        setHasMore(snapshot.size === NOTIFICATION_PAGE_SIZE);
      }
      const combinedNotifications = [
        ...notificationsData,
        ...olderNotificationsRef.current.filter((item) => !notificationsData.some((firstPageItem) => firstPageItem.id === item.id)),
      ];
      const version = ++snapshotVersion;
      void overlayOfflineMutations(combinedNotifications, user.uid, company.id, ['notifications']).then(async (next) => {
        if (!active || version !== snapshotVersion) return;
        const changed = !lastPersistedNotificationsRef.current
          || !areCollectionsEqual(lastPersistedNotificationsRef.current, next);
        if (changed) {
          lastPersistedNotificationsRef.current = next;
          setNotifications(next);
        }
        setLoading(false);
        setRefreshing(false);
        if (changed) {
          await persistOfflineCollection(user.uid, company.id, 'notifications', next);
        }
      }).catch((cacheError) => {
        console.error('Error applying pending notifications:', cacheError);
        if (active && version === snapshotVersion) {
          setNotifications(notificationsData);
          setLoading(false);
        }
      });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [company?.id, user?.uid]);

  const loadMore = useCallback(async () => {
    if (!companyId || !userId || !cursorRef.current || !hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const pageQuery = query(
        collection(db, 'notifications'),
        where('companyId', '==', companyId),
        orderBy('timestamp', 'desc'),
        startAfter(cursorRef.current),
        limit(NOTIFICATION_PAGE_SIZE),
      );
      const snapshot = await getDocs(pageQuery);
      const page = snapshot.docs.map((document) => {
        const data = document.data();
        return {
          id: document.id,
          type: data.type || 'system',
          title: data.title || '',
          message: data.message || '',
          timestamp: data.timestamp,
          read: data.read || false,
          priority: data.priority || 'medium',
          data: data.data || {},
        } as Notification;
      });
      const nextPage = await overlayOfflineMutations(page, userId, companyId, ['notifications']);
      const existingIds = new Set(notifications.map((item) => item.id));
      const uniquePage = nextPage.filter((item) => !existingIds.has(item.id));
      olderNotificationsRef.current = [...olderNotificationsRef.current, ...uniquePage];
      const next = [...notifications, ...uniquePage];
      setNotifications(next);
      cursorRef.current = snapshot.docs.at(-1) || cursorRef.current;
      setHasMore(snapshot.size === NOTIFICATION_PAGE_SIZE);
      await persistOfflineCollection(userId, companyId, 'notifications', next);
    } catch (error) {
      console.error('Error loading older notifications:', error);
    } finally {
      setLoadingMore(false);
    }
  }, [companyId, hasMore, loadingMore, notifications, userId]);

  const visibleNotifications = useMemo(() => mergePondInbox(notifications, inbox.alerts), [notifications, inbox.alerts]);
  const markAllAsRead = async () => {
    if (!company?.id || !user?.uid) return;
    try {
      void inbox.save('read').catch(() => console.warn('Could not update pond alert receipts.'));
      let unreadNotifications = notifications.filter((notification) => !notification.read).map(({ id }) => ({ id }));
      try {
        const unreadSnapshot = await getDocs(query(
          collection(db, 'notifications'),
          where('companyId', '==', company.id),
          where('read', '==', false),
        ));
        unreadNotifications = unreadSnapshot.docs.map((document) => ({ id: document.id }));
      } catch (lookupError) {
        console.log('Using loaded notifications while offline:', lookupError);
      }
      const createdAt = Date.now();
      await saveDurableMutations(unreadNotifications.map((notification) => ({
        id: createOfflineOperationId(`notification-read-${notification.id}`),
        userId: user.uid,
        companyId: company.id,
        createdAt,
        kind: 'set' as const,
        path: ['notifications', notification.id],
        data: { read: true },
        merge: true,
      })), { deferFlush: true });
      const next = notifications.map((notification) => ({ ...notification, read: true }));
      olderNotificationsRef.current = olderNotificationsRef.current.map((notification) => ({ ...notification, read: true }));
      lastPersistedNotificationsRef.current = next;
      setNotifications(next);
      await persistOfflineCollection(user.uid, company.id, 'notifications', next);
      requestOfflineMutationFlush(user.uid, company.id);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const markNotificationAsRead = useCallback(async (notification: Pick<Notification, 'id' | 'read'>) => {
    if (notification.read) return;
    if (!company?.id || !user?.uid) return;
    try {
      await saveDurableMutation({
        id: createOfflineOperationId(`notification-read-${notification.id}`),
        userId: user.uid,
        companyId: company.id,
        createdAt: Date.now(),
        kind: 'set',
        path: ['notifications', notification.id],
        data: { read: true },
        merge: true,
      }, { deferFlush: true });
      const next = notifications.map((item) => item.id === notification.id ? { ...item, read: true } : item);
      olderNotificationsRef.current = olderNotificationsRef.current.map((item) => item.id === notification.id ? { ...item, read: true } : item);
      setNotifications(next);
      await persistOfflineCollection(user.uid, company.id, 'notifications', next);
      requestOfflineMutationFlush(user.uid, company.id);
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }, [company, user, notifications]);

  // NEW: CLEAR ALL FUNCTION
  const confirmClearAll = () => {
    if (visibleNotifications.length === 0) return;
    
    Alert.alert(
      t.notifications?.clearAllTitle || "Clear All",
      t.notifications?.clearAllMessage || "Are you sure you want to delete all notifications?",
      [
        { text: t.common?.cancel || "Cancel", style: "cancel" },
        { 
          text: t.common?.delete || "Delete", 
          style: "destructive", 
          onPress: deleteAllNotifications 
        }
      ]
    );
  };

  const deleteAllNotifications = async () => {
    if (!company?.id || !user?.uid) return;
    try {
      setLoading(true);
      void inbox.save('dismissed').catch(() => console.warn('Could not update pond alert receipts.'));
      let notificationIds = notifications.map(({ id }) => id);
      try {
        const snapshot = await getDocs(query(
          collection(db, 'notifications'),
          where('companyId', '==', company.id),
        ));
        notificationIds = snapshot.docs.map((notification) => notification.id);
      } catch (lookupError) {
        console.log('Clearing loaded notifications while offline:', lookupError);
      }
      const createdAt = Date.now();
      await saveDurableMutations(notificationIds.map((notificationId) => ({
        id: createOfflineOperationId(`notification-delete-${notificationId}`),
        userId: user.uid,
        companyId: company.id,
        createdAt,
        kind: 'delete' as const,
        path: ['notifications', notificationId],
      })), { deferFlush: true });
      lastPersistedNotificationsRef.current = [];
      setNotifications([]);
      olderNotificationsRef.current = [];
      setHasMore(false);
      await persistOfflineCollection(user.uid, company.id, 'notifications', []);
      requestOfflineMutationFlush(user.uid, company.id);
    } catch {
      Alert.alert("Error", "Could not delete notifications");
    } finally {
      setLoading(false);
    }
  };

  const filteredNotifications = filter === 'all'
    ? visibleNotifications
    : visibleNotifications.filter(n => !n.read);

  const unreadCount = visibleNotifications.filter(n => !n.read).length;
  const selectedNotification = selectedNotificationId
    ? notifications.find(notification => notification.id === selectedNotificationId)
    : undefined;
  const selectedTime = selectedNotification ? formatTimestamp(selectedNotification.timestamp) : '';
  const selectedCaption = selectedNotification ? getOrsonAlertCaption(selectedNotification, selectedTime) ?? selectedTime : '';
  const closeNotification = () => setSelectedNotificationId(null);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      <SafeAreaView style={styles.topSafeArea} edges={['top', 'left', 'right']}>
        <FarmPageHeader
          title={t.notifications?.title || 'Notifications'}
          onBack={() => router.back()}
          backLabel={t.actions.back}
          right={(
            <View style={styles.headerRightActions}>
              {unreadCount > 0 && (
                <FarmHeaderButton
                  icon="checkmark-done-outline"
                  label={t.notifications?.markAllRead || 'Mark all as read'}
                  onPress={markAllAsRead}
                />
              )}
              {visibleNotifications.length > 0 && (
                <FarmHeaderButton
                  icon="trash-outline"
                  label={t.notifications?.clearAllTitle || 'Clear all notifications'}
                  onPress={confirmClearAll}
                  color={farmSurfaceColors.danger}
                />
              )}
            </View>
          )}
        />
      </SafeAreaView>

      <View style={[styles.scrollView, farmEdgeStyles.underHeaderScroll]}>
        <FlatList
          style={styles.scrollView}
          data={loading ? [] : filteredNotifications}
          keyExtractor={(item) => item.id}
          renderItem={({ item: notification }) => {
            const pondAlert = inbox.byId.get(notification.id);
            const notifPondId = pondAlert?.pondId
              || ('data' in notification && typeof notification.data?.pondId === 'string' ? notification.data.pondId : undefined);
            const showAskOrson = canUseOrson && Boolean(
              pondAlert ||
              notifPondId ||
              ['orson_risk', 'orson_daily_brief', 'orson_biosecurity', 'disease_alert'].includes(notification.type),
            );
            return (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={pondAlert ? notification.title + '. ' + notification.message : notification.title || t.notifications.title}
              style={[styles.notificationCard, !notification.read && styles.unreadCard]}
              onPress={() => {
                if (pondAlert) {
                  void inbox.save('read', notification.id).catch(() => console.warn('Could not mark pond alert read.'));
                  router.push(pondAppRoute(pondAlert));
                  return;
                }
                setSelectedNotificationId(notification.id);
                void markNotificationAsRead(notification);
              }}
            >
              <Text style={[styles.notificationTitle, notification.priority === 'high' && pondAlert && styles.criticalTitle]} numberOfLines={pondAlert ? 2 : 1}>{notification.title || t.notifications.title}</Text>
              <Text style={styles.notificationMessage} numberOfLines={pondAlert ? undefined : 1}>{notification.message}</Text>
              {(pondAlert || showAskOrson) && (
                <View style={styles.cardActionRow}>
                  {pondAlert && <Text style={styles.pondAction}>{t.enterprise.openPondDetails} ›</Text>}
                  {showAskOrson && (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={isIndonesian ? 'Tanya Orson' : 'Ask Orson'}
                      style={styles.askOrsonChip}
                      onPress={(event) => {
                        event.stopPropagation?.();
                        if (pondAlert) {
                          void inbox.save('read', notification.id).catch(() => console.warn('Could not mark pond alert read.'));
                        } else {
                          void markNotificationAsRead(notification);
                        }
                        router.push(buildOrsonMobileRoute({
                          pondId: notifPondId,
                          prompt: isIndonesian
                            ? `Jelaskan peringatan ini dan apa yang harus saya periksa selanjutnya: "${notification.title}. ${notification.message}"`
                            : `Explain this farm alert and what I should check next: "${notification.title}. ${notification.message}"`,
                        }));
                      }}
                    >
                      <Ionicons name="chatbubble-ellipses-outline" size={13} color={farmSurfaceColors.primary} />
                      <Text style={styles.askOrsonChipText}>{isIndonesian ? 'Tanya Orson' : 'Ask Orson'}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </TouchableOpacity>
            );
          }}
          contentContainerStyle={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => setRefreshing(true)} />}
          onEndReached={() => void loadMore()}
          onEndReachedThreshold={0.4}
          ListFooterComponent={loadingMore ? (
            <ActivityIndicator size="small" color="#0d2137" style={{ marginVertical: 20 }} />
          ) : undefined}
          ListHeaderComponent={(
            <>
              <View style={styles.filterContainer} accessibilityRole="tablist">
                <TouchableOpacity
                  accessibilityRole="tab"
                  accessibilityState={{ selected: filter === 'all' }}
                  style={[styles.filterTab, filter === 'all' && styles.filterTabActive]}
                  onPress={() => setFilter('all')}
                >
                  <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>
                    {t.notifications?.all || 'All'} ({visibleNotifications.length})
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="tab"
                  accessibilityState={{ selected: filter === 'unread' }}
                  style={[styles.filterTab, filter === 'unread' && styles.filterTabActive]}
                  onPress={() => setFilter('unread')}
                >
                  <Text style={[styles.filterText, filter === 'unread' && styles.filterTextActive]}>
                    {t.notifications?.unread || 'Unread'} ({unreadCount})
                  </Text>
                </TouchableOpacity>
              </View>
              {loading && <ActivityIndicator size="large" color="#0d2137" style={{ marginTop: 50 }} />}
            </>
          )}
          ListEmptyComponent={!loading ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyTitle}>{t.notifications?.noNotifications || 'Clear skies!'}</Text>
            </View>
          ) : undefined}
        />
      </View>
      <FarmModal visible={Boolean(selectedNotification)} transparent animationType="fade" onRequestClose={closeNotification} accessibilityLabel={selectedNotification?.title || t.notifications.title}>{() => selectedNotification ? (
        <SafeAreaView style={styles.detailOverlay}>
          <FarmModalBackdrop />
          <Pressable accessible={false} importantForAccessibility="no" style={StyleSheet.absoluteFill} onPress={closeNotification} />
          <View style={[farmPageStyles.card, styles.detailCard]} accessibilityViewIsModal>
            <ScrollView style={styles.detailScroll} contentContainerStyle={styles.detailContent}>
              <Text accessibilityRole="header" style={styles.detailTitle}>{selectedNotification.title || t.notifications.title}</Text>
              {selectedCaption ? <Text style={styles.timestamp}>{selectedCaption}</Text> : null}
              <Text selectable style={styles.detailMessage}>{selectedNotification.message}</Text>
            </ScrollView>
            <View style={styles.detailActions}>
              {canUseOrson && (
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => {
                    const notifPondId = typeof selectedNotification.data?.pondId === 'string'
                      ? selectedNotification.data.pondId
                      : undefined;
                    closeNotification();
                    router.push(buildOrsonMobileRoute({
                      pondId: notifPondId,
                      prompt: isIndonesian
                        ? `Jelaskan peringatan ini dan langkah cek berikutnya: "${selectedNotification.title}. ${selectedNotification.message}"`
                        : `Explain this alert and what I should check next: "${selectedNotification.title}. ${selectedNotification.message}"`,
                    }));
                  }}
                  style={[farmPageStyles.primaryButton, styles.detailActionButton]}
                >
                  <Text style={farmPageStyles.primaryButtonText}>{isIndonesian ? 'Tanya Orson' : 'Ask Orson'}</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity accessibilityRole="button" onPress={closeNotification} style={[farmPageStyles.secondaryButton, styles.detailActionButton]}>
                <Text style={farmPageStyles.secondaryButtonText}>{t.harvest.close}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      ) : null}</FarmModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: farmSurfaceColors.background },
  topSafeArea: { zIndex: 1 },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingBottom: 12,
    backgroundColor: farmSurfaceColors.background,
    gap: 12,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    minHeight: 44,
    backgroundColor: farmSurfaceColors.control,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterTabActive: { backgroundColor: farmSurfaceColors.selected },
  filterText: { fontSize: 13, fontWeight: '600', color: farmSurfaceColors.mutedText },
  filterTextActive: { color: farmSurfaceColors.text },
  scrollView: { flex: 1 },
  scrollContent: { padding: 16, paddingTop: FARM_HEADER_OVERLAP + 16 },
  notificationCard: {
    backgroundColor: farmSurfaceColors.card,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 8,
    gap: 3,
  },
  unreadCard: { backgroundColor: farmSurfaceColors.selected },
  notificationTitle: { fontSize: 15, fontWeight: '600', color: farmSurfaceColors.text },
  criticalTitle: { color: '#AD3429' },
  pondAction: { color: '#145983', fontSize: 13, fontWeight: '600' },
  cardActionRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 6 },
  askOrsonChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: farmSurfaceColors.ice,
    borderWidth: 1,
    borderColor: '#c8dfee',
  },
  askOrsonChipText: { color: farmSurfaceColors.primary, fontSize: 12, fontWeight: '600' },
  detailActions: { flexDirection: 'row', gap: 10 },
  detailActionButton: { flex: 1 },
  notificationMessage: { fontSize: 13, color: farmSurfaceColors.mutedText, lineHeight: 18 },
  emptyContainer: { alignItems: 'center', marginTop: 60 },
  emptyTitle: { fontSize: 16, color: farmSurfaceColors.mutedText, textAlign: 'center' },
  detailOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 18 },
  detailCard: { width: '100%', maxWidth: 440, maxHeight: '85%', padding: 16, gap: 12 },
  detailScroll: { flexGrow: 0, flexShrink: 1 },
  detailContent: { gap: 8 },
  detailTitle: { fontSize: 19, fontWeight: '700', color: farmSurfaceColors.text },
  timestamp: { fontSize: 12, color: farmSurfaceColors.mutedText },
  detailMessage: { fontSize: 15, lineHeight: 23, color: farmSurfaceColors.text },
});
