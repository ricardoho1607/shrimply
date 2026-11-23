import { isFeedSupplementMix } from '../shared/treatmentMix';
import { FARM_HEADER_OVERLAP, farmEdgeStyles } from './components/FarmEdgeGradient';
import { farmSurfaceColors } from '../constants/Colors';
import { useShallow } from 'zustand/react/shallow';
import { AppAlert as Alert } from '../components/alerts/appAlert';
import FarmMessageDialog from '../components/alerts/FarmMessageDialog';
import { filterPondRecordsForUser } from '../shared/pondAssignments';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Modal, Platform, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Swipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { usePondStore, FeedData, Pond, Sampling, type FeedingResponse } from './store/pondStore';
import { Feed, useFeedAdditiveStore } from './store/feedAdditiveStore';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '@/config/firebase';
import {
  DAILY_FEED_ERROR_CODES,
  getDailyFeedUsageTotal,
  normalizeFeedAllocations,
  sumFeedAllocations,
} from '../shared/feedInventoryUsage';

import { useEnterpriseBlocks } from './hooks/useEnterpriseBlocks';
import { hasFarmPermission } from '../shared/permissions';
import FarmFormActions from './components/FarmFormActions';
import FarmModalBackdrop from './components/FarmModalBackdrop';

type FeedHistoryRecord = FeedData & { date: string; id: string };
type FeedAllocationInput = { inventoryFeedId: string; quantityKg: string };

export default function FeedHistoryScreen() {
  const { pondId, pondName } = useLocalSearchParams();
  const cycles = usePondStore((state) => state.cycles);
  const { ponds, updateSampling } = usePondStore(useShallow((state) => ({
    ponds: state.ponds,
    updateSampling: state.updateSampling,
  })));
  const { user, company } = useAuth();
  const { setCurrentCompanyId, reconcileDailyFeedAllocations, deleteDailyFeedRecord } = useFeedAdditiveStore();
  const { t } = useLanguage();
  const [inventoryFeeds, setInventoryFeeds] = useState<Feed[]>([]);
  const rationFeeds = useMemo(() => inventoryFeeds.filter(feed => !feed.archived && !isFeedSupplementMix(feed)), [inventoryFeeds]);
  const [editingRecord, setEditingRecord] = useState<FeedHistoryRecord | null>(null);
  const [deletingRecord, setDeletingRecord] = useState<FeedHistoryRecord | null>(null);
  const [revealedRecordId, setRevealedRecordId] = useState<string | null>(null);
  const [feedAllocations, setFeedAllocations] = useState<FeedAllocationInput[]>([]);
  const [feedingResponse, setFeedingResponse] = useState<FeedingResponse | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const submitLockRef = useRef(false);
  const swipeRows = useRef(new Map<string, SwipeableMethods>());
  const openSwipeRowId = useRef<string | null>(null);
  const pressedRow = useRef<{ id: string; x: number } | null>(null);

  const revealDelete = (recordId: string) => {
    const previous = openSwipeRowId.current;
    openSwipeRowId.current = recordId;
    if (previous && previous !== recordId) swipeRows.current.get(previous)?.close();
    setRevealedRecordId(recordId);
  };

  const hideDelete = (recordId: string) => {
    if (openSwipeRowId.current !== recordId) return;
    openSwipeRowId.current = null;
    setRevealedRecordId(null);
  };

  const resolvedPondId = Array.isArray(pondId) ? pondId[0] : pondId;
  const enterpriseBlocks = useEnterpriseBlocks(
    company?.businessSize === 'enterprise' ? company.id : undefined,
    user?.uid,
  );
  const accessiblePonds = useMemo(() => filterPondRecordsForUser(ponds, {
    businessSize: company?.businessSize,
    role: user?.role,
    userId: user?.uid,
    blocks: enterpriseBlocks.blocks,
    cycles, companyOwnerId: company?.ownerId,
  }), [cycles, company?.ownerId, company?.businessSize, enterpriseBlocks.blocks, ponds, user?.role, user?.uid]);
  const pond: Pond | undefined = accessiblePonds.find((p: Pond) => p.id === resolvedPondId);
  const displayPondName = Array.isArray(pondName) ? pondName[0] : pondName;
  const canEditFeed = hasFarmPermission(user, 'manageFeedInventory', company?.ownerId);
  const feedingResponseLabels: Record<FeedingResponse, string> = {
    strong: t.feed.feedingResponseStrong,
    normal: t.feed.feedingResponseNormal,
    weak: t.feed.feedingResponseWeak,
  };

  const [inventoryCompanyId, setInventoryCompanyId] = useState(user?.companyId);
  if (inventoryCompanyId !== user?.companyId) {
    setInventoryCompanyId(user?.companyId);
    setInventoryFeeds([]);
  }

  useEffect(() => {
    if (!user?.companyId) {
      setCurrentCompanyId(null, company?.timeZone);
      return undefined;
    }

    setCurrentCompanyId(user.companyId, company?.timeZone);
    const feedsQuery = query(
      collection(db, 'companies', user.companyId, 'feeds'),
      orderBy('feedName', 'asc'),
    );
    return onSnapshot(feedsQuery, (snapshot) => {
      setInventoryFeeds(snapshot.docs.map((feedDoc) => ({
        id: feedDoc.id,
        ...feedDoc.data(),
      } as Feed)));
    });
  }, [company?.timeZone, setCurrentCompanyId, user?.companyId]);

  const feedHistory = useMemo<FeedHistoryRecord[]>(() => (pond?.samplings || [])
    .filter((sampling: Sampling): sampling is Sampling & { feedData: FeedData } => Boolean(sampling.feedData))
    .map((sampling) => ({ ...sampling.feedData, date: sampling.date, id: sampling.id }))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [pond?.samplings]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-AU', {
      weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
    });
  };

  const openEditor = (record: FeedHistoryRecord) => {
    if (!canEditFeed) return;
    setEditingRecord(record);
    setFeedAllocations(normalizeFeedAllocations(record).map((allocation) => ({
      inventoryFeedId: allocation.inventoryFeedId,
      quantityKg: String(allocation.quantityKg),
    })));
    setFeedingResponse(record.feedingResponse || null);
    submitLockRef.current = false;
    setIsSubmitting(false);
  };

  const closeEditor = () => {
    setEditingRecord(null);
    setFeedAllocations([]);
    setFeedingResponse(null);
    submitLockRef.current = false;
    setIsSubmitting(false);
  };

  const handleUpdate = async () => {
    if (submitLockRef.current || !editingRecord || !pond || !canEditFeed) return;
    submitLockRef.current = true;
    setIsSubmitting(true);

    const allocationInputs = feedAllocations.map((allocation) => ({
      inventoryFeedId: allocation.inventoryFeedId,
      quantityKg: Number(allocation.quantityKg),
    }));
    const errorTitle = t.messages?.error || 'Error';

    if (allocationInputs.length === 0) {
      Alert.alert(t.feed.inventoryRequired, rationFeeds.length === 0 ? t.feed.noFeedsAvailable : t.feed.selectFeedFirst);
      submitLockRef.current = false;
      setIsSubmitting(false);
      return;
    }
    if (allocationInputs.some((allocation) => !inventoryFeeds.some((feed) => feed.id === allocation.inventoryFeedId))) {
      Alert.alert(errorTitle, t.feed.inventoryNotFound);
      submitLockRef.current = false;
      setIsSubmitting(false);
      return;
    }
    if (allocationInputs.some((allocation) => !Number.isFinite(allocation.quantityKg) || allocation.quantityKg <= 0)) {
      Alert.alert(errorTitle, t.feed.invalidAllocation);
      submitLockRef.current = false;
      setIsSubmitting(false);
      return;
    }

    const nextAllocations = normalizeFeedAllocations({ feedAllocations: allocationInputs });
    const totalDailyFeed = sumFeedAllocations(nextAllocations);
    if (!Number.isFinite(totalDailyFeed) || totalDailyFeed <= 0) {
      Alert.alert(errorTitle, t.feed.invalidAmount);
      submitLockRef.current = false;
      setIsSubmitting(false);
      return;
    }

    try {
      await reconcileDailyFeedAllocations(
        normalizeFeedAllocations(editingRecord),
        nextAllocations,
        pond.id,
        editingRecord.date,
      );
      updateSampling(pond.id, editingRecord.id, {
        feedData: {
          totalDailyFeed: totalDailyFeed.toFixed(2),
          feedingResponse,
          inventoryFeedId: nextAllocations.length === 1 ? nextAllocations[0].inventoryFeedId : null,
          feedAllocations: nextAllocations,
          cycleId: editingRecord.cycleId || pond.cycleId,
          cycleName: editingRecord.cycleName || pond.cycleName,
          pondCycleId: editingRecord.pondCycleId || pond.pondCycleId || pond.id,
        },
      });
      closeEditor();
      Alert.alert(t.messages?.success || 'Success', t.feedHistory.updateSuccess);
    } catch (error: any) {
      console.error('Failed to update historical feed data:', error);
      const errorMessages: Record<string, string> = {
        [DAILY_FEED_ERROR_CODES.companyUnavailable]: t.feed.companyUnavailable,
        [DAILY_FEED_ERROR_CODES.feedSelectionRequired]: t.feed.selectFeedFirst,
        [DAILY_FEED_ERROR_CODES.invalidAmount]: t.feed.invalidAmount,
        [DAILY_FEED_ERROR_CODES.invalidAllocation]: t.feed.invalidAllocation,
        [DAILY_FEED_ERROR_CODES.inventoryNotFound]: t.feed.inventoryNotFound,
        [DAILY_FEED_ERROR_CODES.insufficientStock]: t.feed.insufficientStock,
        [DAILY_FEED_ERROR_CODES.missingCost]: t.feed.missingFeedCost,
      };
      Alert.alert(errorTitle, errorMessages[error?.message] || t.feed.saveFailed);
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingRecord || !pond || !user?.uid || !canEditFeed || isDeleting) return;
    setIsDeleting(true);
    const errorTitle = t.messages?.error || 'Error';

    try {
      const matchingInventoryFeedIds = inventoryFeeds
        .filter((feed) => getDailyFeedUsageTotal(feed.usageHistory, pond.id, deletingRecord.date) > 0)
        .map((feed) => feed.id);
      const result = await deleteDailyFeedRecord(
        pond.id,
        deletingRecord.id,
        deletingRecord.date,
        user.uid,
        matchingInventoryFeedIds,
      );
      setDeletingRecord(null);
      Alert.alert(
        t.messages?.success || 'Success',
        result.missingInventory
          ? t.feedHistory.deleteSuccessWithoutInventory
          : t.feedHistory.deleteSuccess,
      );
    } catch (error: any) {
      console.error('Failed to delete historical feed data:', error);
      const errorMessages: Record<string, string> = {
        [DAILY_FEED_ERROR_CODES.companyUnavailable]: t.feed.companyUnavailable,
        [DAILY_FEED_ERROR_CODES.feedRecordMissingInventory]: t.feedHistory.deleteInventoryMissing,
        [DAILY_FEED_ERROR_CODES.inventoryNotFound]: t.feed.inventoryNotFound,
        [DAILY_FEED_ERROR_CODES.missingCost]: t.feed.missingFeedCost,
      };
      Alert.alert(errorTitle, errorMessages[error?.message] || t.feedHistory.deleteFailed);
    } finally {
      setIsDeleting(false);
    }
  };

  const deleteMessage = deletingRecord
    ? t.feedHistory.deleteMessage
      .replace('{amount}', String(deletingRecord.totalDailyFeed))
      .replace('{date}', formatDate(deletingRecord.date))
    : '';
  const deletionHasMissingInventory = deletingRecord
    ? inventoryFeeds.reduce(
      (total, feed) => total + getDailyFeedUsageTotal(feed.usageHistory, pond?.id || '', deletingRecord.date),
      0,
    ) + 0.000001 < sumFeedAllocations(normalizeFeedAllocations(deletingRecord))
    : false;

  const allocationTotal = sumFeedAllocations(feedAllocations.map((allocation) => ({
    inventoryFeedId: allocation.inventoryFeedId,
    quantityKg: Number(allocation.quantityKg) || 0,
  })));

  return (
    <>
      <Stack.Screen options={{
          title: `${displayPondName || ''} ${t.feedHistory.title}`.trim(),
          headerBackTitle: t.feedHistory.backButton,
        }} />
      <StatusBar barStyle="dark-content" />
      <GestureHandlerRootView style={styles.container}>
        <FlatList
          style={farmEdgeStyles.underHeaderScroll}
          contentContainerStyle={styles.historyContent}
          data={feedHistory}
          keyExtractor={(item) => item.id || item.date}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={canEditFeed && feedHistory.length > 0 ? (
            <View style={styles.editHint}>
              <Ionicons name="create-outline" size={18} color={farmSurfaceColors.text} />
              <Text style={styles.editHintText}>{t.feedHistory.editHint}</Text>
            </View>
          ) : undefined}
          ListEmptyComponent={(
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>{t.feedHistory.noHistory}</Text>
              <Text style={styles.emptySubtitle}>{t.feedHistory.noHistorySubtitle}</Text>
            </View>
          )}
          renderItem={({ item: record, index }) => (
            <View style={[
              styles.historyCardRow,
              index === 0 && styles.firstHistoryCardRow,
              index === feedHistory.length - 1 ? styles.lastHistoryCardRow : styles.historySeparator,
            ]}>
              {canEditFeed ? (
                <Swipeable
                  ref={(row) => {
                    if (row) swipeRows.current.set(record.id, row);
                    else swipeRows.current.delete(record.id);
                  }}
                  overshootRight={false}
                  rightThreshold={40}
                  onSwipeableWillOpen={() => revealDelete(record.id)}
                  onSwipeableWillClose={() => hideDelete(record.id)}
                  renderRightActions={(_progress, _translation, swipeable) => (
                    <View
                      style={styles.swipeDeleteArea}
                      accessibilityElementsHidden={revealedRecordId !== record.id}
                      importantForAccessibility={revealedRecordId === record.id ? 'auto' : 'no-hide-descendants'}
                      aria-hidden={revealedRecordId !== record.id}
                    >
                      <TouchableOpacity
                        style={styles.swipeDeleteButton}
                        disabled={revealedRecordId !== record.id}
                        onPress={() => {
                          swipeable.close();
                          setDeletingRecord(record);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`${t.feedHistory.deleteAction}: ${formatDate(record.date)}`}
                      >
                        <Ionicons name="trash-outline" size={20} color={farmSurfaceColors.danger} />
                        <Text style={styles.swipeDeleteText}>{t.feedHistory.deleteAction}</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                >
                  <TouchableOpacity
                    style={styles.historyRow}
                    activeOpacity={1}
                    onPressIn={({ nativeEvent }) => {
                      pressedRow.current = { id: record.id, x: nativeEvent.pageX };
                    }}
                    onPress={({ nativeEvent }) => {
                      const start = pressedRow.current;
                      pressedRow.current = null;
                      if (start?.id === record.id && Math.abs(nativeEvent.pageX - start.x) > 12) return;
                      if (openSwipeRowId.current === record.id) {
                        swipeRows.current.get(record.id)?.close();
                        return;
                      }
                      openEditor(record);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${formatDate(record.date)}, ${record.totalDailyFeed} kg, ${t.feedHistory.editTitle}`}
                    accessibilityActions={[{ name: 'delete', label: t.feedHistory.deleteAction }]}
                    onAccessibilityAction={({ nativeEvent }) => {
                      if (nativeEvent.actionName === 'delete') setDeletingRecord(record);
                    }}
                  >
                    <Text style={styles.dateText}>{formatDate(record.date)}</Text>
                    <View style={styles.feedAmountContainer}>
                      <Text style={styles.feedAmount}>{record.totalDailyFeed} kg</Text>
                      <Ionicons name="chevron-forward" size={18} color={farmSurfaceColors.mutedText} />
                    </View>
                  </TouchableOpacity>
                </Swipeable>
              ) : (
                <View style={styles.historyRow}>
                  <Text style={styles.dateText}>{formatDate(record.date)}</Text>
                  <Text style={styles.feedAmount}>{record.totalDailyFeed} kg</Text>
                </View>
              )}
            </View>
          )}
        />

        <Modal visible={Boolean(editingRecord)} animationType="slide" transparent onRequestClose={closeEditor}>
          <View style={styles.modalContainer}>
            <FarmModalBackdrop />
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <View style={styles.modalHeaderText}>
                  <Text style={styles.modalTitle}>{t.feedHistory.editTitle}</Text>
                  <Text style={styles.modalSubtitle}>{t.feedHistory.editSubtitle}</Text>
                </View>
                <TouchableOpacity onPress={closeEditor} style={styles.closeButton} accessibilityRole="button" accessibilityLabel={t.actions.cancel}>
                  <Ionicons name="close" size={24} color={farmSurfaceColors.text} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalScrollView} keyboardShouldPersistTaps="handled">
                <View style={styles.readOnlyField}>
                  <Text style={styles.inputLabel}>{t.forms.date}</Text>
                  <Text style={styles.readOnlyValue}>{editingRecord ? formatDate(editingRecord.date) : ''}</Text>
                </View>

                <Text style={styles.inputLabel}>{t.feed.feedMix}</Text>
                <Text style={styles.inputHint}>{t.feed.feedMixHint}</Text>

                {feedAllocations.length === 0 && (
                  <View style={styles.feedWarning}>
                    <Ionicons name="warning-outline" size={20} color="#B45309" />
                    <Text style={styles.feedWarningText}>
                      {rationFeeds.length === 0 ? t.feed.noFeedsAvailable : t.feed.selectFeedFirst}
                    </Text>
                  </View>
                )}

                {feedAllocations.map((allocation) => {
                  const feed = inventoryFeeds.find((item) => item.id === allocation.inventoryFeedId);
                  return (
                    <View key={allocation.inventoryFeedId} style={styles.allocationRow}>
                      <View style={styles.allocationNameContainer}>
                        <Text style={styles.allocationName} numberOfLines={1}>
                          {feed?.feedName || t.feed.feedUnavailable}
                        </Text>
                        <Text style={styles.allocationStock}>{feed?.totalStock ?? 0} {feed?.unit || 'kg'}</Text>
                      </View>
                      <TextInput
                        style={styles.allocationInput}
                        keyboardType="numeric"
                        value={allocation.quantityKg}
                        onChangeText={(quantityKg) => setFeedAllocations((current) => current.map((item) => (
                          item.inventoryFeedId === allocation.inventoryFeedId ? { ...item, quantityKg } : item
                        )))}
                        placeholder={t.feed.feedAmountKg}
                        placeholderTextColor={farmSurfaceColors.mutedText}
                      />
                      <TouchableOpacity
                        style={styles.removeAllocationButton}
                        onPress={() => setFeedAllocations((current) => current.filter((item) => item.inventoryFeedId !== allocation.inventoryFeedId))}
                        accessibilityRole="button"
                        accessibilityLabel={t.feed.removeFeed}
                      >
                        <Ionicons name="close" size={18} color={farmSurfaceColors.danger} />
                      </TouchableOpacity>
                    </View>
                  );
                })}

                {rationFeeds.some((feed) => !feedAllocations.some((allocation) => allocation.inventoryFeedId === feed.id)) && (
                  <>
                    <Text style={styles.addFeedLabel}>{t.feed.addFeedType}</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.feedSelector}>
                      {rationFeeds
                        .filter((feed) => !feedAllocations.some((allocation) => allocation.inventoryFeedId === feed.id))
                        .map((feed) => (
                          <TouchableOpacity
                            key={feed.id}
                            style={styles.feedOption}
                            onPress={() => setFeedAllocations((current) => [
                              ...current,
                              { inventoryFeedId: feed.id, quantityKg: '' },
                            ])}
                          >
                            <Text style={styles.feedOptionText}>
                              + {feed.feedName} ({feed.totalStock} {feed.unit || 'kg'})
                            </Text>
                          </TouchableOpacity>
                        ))}
                    </ScrollView>
                  </>
                )}

                <View style={styles.totalField}>
                  <Text style={styles.inputLabel}>{t.feed.calculatedTotal}</Text>
                  <Text style={styles.totalValue}>{allocationTotal.toFixed(2)} kg</Text>
                </View>

                <View style={styles.feedingResponseField}>
                  <Text style={styles.inputLabel}>{t.feed.feedingResponseOptional}</Text>
                  <Text style={styles.inputHint}>{t.feed.feedingResponseHint}</Text>
                  <View style={styles.feedingResponseOptions}>
                    {(['strong', 'normal', 'weak'] as FeedingResponse[]).map((response) => {
                      const selected = feedingResponse === response;
                      return (
                        <TouchableOpacity
                          key={response}
                          style={[styles.feedingResponseOption, selected && styles.feedingResponseOptionSelected]}
                          onPress={() => setFeedingResponse(selected ? null : response)}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: selected }}
                        >
                          <Text style={[styles.feedingResponseOptionText, selected && styles.feedingResponseOptionTextSelected]}>
                            {feedingResponseLabels[response]}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.buttonContainer}>
                  <FarmFormActions onCancel={closeEditor} onSave={handleUpdate} saving={isSubmitting} />
                </View>
              </ScrollView>
            </View>
          </View>
        </Modal>

        <Modal
          visible={Boolean(deletingRecord)}
          animationType="fade"
          transparent
          onRequestClose={() => {
            if (!isDeleting) setDeletingRecord(null);
          }}
        >
          <FarmMessageDialog
            title={t.feedHistory.deleteTitle}
            message={deleteMessage}
            actions={[
              { label: t.actions.cancel, style: 'cancel', onPress: () => setDeletingRecord(null), disabled: isDeleting },
              { label: isDeleting ? t.feedHistory.deleting : t.feedHistory.confirmDelete, style: 'destructive', onPress: handleDelete, disabled: isDeleting },
            ]}
          >
            <View style={[styles.inventoryRestoreNote, deletionHasMissingInventory && styles.inventoryRestoreWarning]}>
              <Text style={[styles.inventoryRestoreText, deletionHasMissingInventory && styles.inventoryRestoreWarningText]}>
                {deletionHasMissingInventory ? t.feedHistory.deleteMissingInventoryNote : t.feedHistory.deleteInventoryNote}
              </Text>
            </View>
          </FarmMessageDialog>
        </Modal>
      </GestureHandlerRootView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: farmSurfaceColors.background },
  historyContent: { paddingHorizontal: 20, paddingTop: FARM_HEADER_OVERLAP + 16, paddingBottom: 20 },
  editHint: { marginBottom: 20, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: farmSurfaceColors.border, backgroundColor: farmSurfaceColors.inset, flexDirection: 'row', alignItems: 'center', gap: 9 },
  editHintText: { flex: 1, color: farmSurfaceColors.secondaryText, fontSize: 13, fontWeight: '600', lineHeight: 18 },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: Platform.OS === 'android' ? 60 : 80 },
  emptyTitle: { color: farmSurfaceColors.text, fontSize: Platform.OS === 'android' ? 22 : 24, fontWeight: 'bold' },
  emptySubtitle: { color: farmSurfaceColors.secondaryText, fontSize: Platform.OS === 'android' ? 15 : 16, marginTop: 8, textAlign: 'center', lineHeight: Platform.OS === 'android' ? 20 : 22 },
  historyCardRow: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: farmSurfaceColors.border, overflow: 'hidden' },
  firstHistoryCardRow: { borderTopWidth: 1, borderTopLeftRadius: 14, borderTopRightRadius: 14 },
  lastHistoryCardRow: { borderBottomWidth: 1, borderBottomLeftRadius: 14, borderBottomRightRadius: 14 },
  historySeparator: { borderBottomWidth: StyleSheet.hairlineWidth },
  historyRow: { minHeight: 58, paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, backgroundColor: farmSurfaceColors.card },
  swipeDeleteArea: { width: 96, backgroundColor: '#fdecec' },
  swipeDeleteButton: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  swipeDeleteText: { color: farmSurfaceColors.danger, fontSize: 12, fontWeight: '800' },
  dateText: { color: farmSurfaceColors.secondaryText, fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '600', flexShrink: 1 },
  feedAmount: { color: farmSurfaceColors.text, fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '800' },
  feedAmountContainer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', maxWidth: 480, maxHeight: '86%', borderRadius: 20, backgroundColor: farmSurfaceColors.card, overflow: 'hidden' },
  modalHeader: { padding: 22, borderBottomWidth: 1, borderBottomColor: farmSurfaceColors.border, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 },
  modalHeaderText: { flex: 1 },
  modalTitle: { color: farmSurfaceColors.text, fontSize: 22, fontWeight: '800' },
  modalSubtitle: { color: farmSurfaceColors.secondaryText, fontSize: 13, lineHeight: 18, marginTop: 5 },
  closeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: farmSurfaceColors.control },
  modalScrollView: { padding: 22 },
  readOnlyField: { marginBottom: 20 },
  inputLabel: { color: farmSurfaceColors.text, fontSize: 13, fontWeight: '700', marginBottom: 8 },
  readOnlyValue: { padding: 14, borderRadius: 12, backgroundColor: farmSurfaceColors.inset, color: farmSurfaceColors.secondaryText, fontSize: 15, fontWeight: '700' },
  inputHint: { color: farmSurfaceColors.secondaryText, fontSize: 12, lineHeight: 17, marginBottom: 10 },
  feedWarning: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 12, marginBottom: 12, borderRadius: 12, borderWidth: 1, borderColor: '#F6C453', backgroundColor: '#FFF8E6' },
  feedWarningText: { flex: 1, color: '#92400E', fontSize: 12, lineHeight: 17, fontWeight: '600' },
  allocationRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: farmSurfaceColors.border },
  allocationNameContainer: { flex: 1, minWidth: 0 },
  allocationName: { color: farmSurfaceColors.text, fontSize: 14, fontWeight: '600' },
  allocationStock: { color: farmSurfaceColors.secondaryText, fontSize: 11, marginTop: 2 },
  allocationInput: { width: 92, borderWidth: 1, borderColor: farmSurfaceColors.border, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 9, color: farmSurfaceColors.text, backgroundColor: farmSurfaceColors.inset, fontSize: 13 },
  removeAllocationButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  addFeedLabel: { color: farmSurfaceColors.secondaryText, fontSize: 12, fontWeight: '600', marginTop: 12, marginBottom: 8 },
  feedSelector: { maxHeight: 50 },
  feedOption: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 8, marginRight: 8, backgroundColor: farmSurfaceColors.control, borderRadius: 20, borderWidth: 1, borderColor: farmSurfaceColors.border },
  feedOptionText: { color: farmSurfaceColors.text, fontSize: 13, fontWeight: '600' },
  totalField: { marginTop: 22 },
  totalValue: { padding: 14, borderRadius: 12, backgroundColor: farmSurfaceColors.inset, color: farmSurfaceColors.text, fontSize: 16, fontWeight: '800' },
  feedingResponseField: { marginTop: 20 },
  feedingResponseOptions: { flexDirection: 'row', gap: 8 },
  feedingResponseOption: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: farmSurfaceColors.border, backgroundColor: farmSurfaceColors.control },
  feedingResponseOptionSelected: { borderColor: farmSurfaceColors.selected, backgroundColor: farmSurfaceColors.selected },
  feedingResponseOptionText: { color: farmSurfaceColors.secondaryText, fontSize: 13, fontWeight: '700' },
  feedingResponseOptionTextSelected: { color: farmSurfaceColors.text },
  buttonContainer: { marginTop: 24, marginBottom: 24 },
  disabledButton: { opacity: 0.6 },
  inventoryRestoreNote: { padding: 10, borderRadius: 10, backgroundColor: farmSurfaceColors.inset },
  inventoryRestoreWarning: { backgroundColor: farmSurfaceColors.warningInset },
  inventoryRestoreWarningText: { color: farmSurfaceColors.warningText },
  inventoryRestoreText: { flex: 1, color: farmSurfaceColors.secondaryText, fontSize: 13, lineHeight: 18, fontWeight: '700' },
});
