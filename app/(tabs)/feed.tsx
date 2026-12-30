import { useFarmListState } from '../components/FarmListState';
import { isFeedSupplementMix } from '../../shared/treatmentMix';
import { useShallow } from 'zustand/react/shallow';
import { AppAlert as Alert } from '../../components/alerts/appAlert';
import { filterPondRecordsForUser } from '../../shared/pondAssignments';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useNavigation, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useRef, useState } from "react";
import { FlatList, ScrollView, StatusBar, StyleSheet, Platform, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { usePondStore, isPondCycleActive, type FeedData, type FeedingResponse, type Pond } from "../store/pondStore";
import { useFeedAdditiveStore } from "../store/feedAdditiveStore";
import {
  DAILY_FEED_ERROR_CODES,
  formatFeedQuantityForDisplay,
  normalizeFeedAllocations,
  sumFeedAllocations,
} from '../../shared/feedInventoryUsage';
import { getFarmDateKey, normalizeFarmDateKey } from '../../shared/farmDate';
import { isEnterpriseOwner } from '../../shared/enterpriseBlocks';
import EnterprisePondGrid from '../components/enterprise/EnterprisePondGrid';
import { useEnterpriseBlocks } from '../hooks/useEnterpriseBlocks';
import AppDatePicker from '../components/forms/AppDatePicker';
import { hasFarmPermission } from '../../shared/permissions';
import { farmSurfaceColors } from '../../constants/Colors';
import { FarmHeaderButton } from '../components/FarmPageHeader';
import FarmFormActions from '../components/FarmFormActions';
import FarmModal from '../components/FarmModal';
import FarmModalBackdrop from '../components/FarmModalBackdrop';
import { FARM_HEADER_OVERLAP, farmEdgeStyles } from '../components/FarmEdgeGradient';
import { useFarmTabBarSpace } from '../hooks/useFarmTabBarSpace';
import { FeedTrendChart } from '../components/FeedTrendChart';
import { recordFeedDayForPlayReview } from '../services/playReview';

interface FeedAllocationInput {
  inventoryFeedId: string;
  quantityKg: string;
}

interface FeedRecordCardProps {
  pondId: string;
  pondName: string;
  date?: string;
  totalDailyFeed?: string;
  responseLabel: string;
  samplings: Pond['samplings'];
  shortDailyLabel: string;
  shortResponseLabel: string;
  trendTitle: string;
  noTrendLabel: string;
  onPress: (pondId: string, pondName: string) => void;
}

const FeedRecordCard = React.memo(function FeedRecordCard({
  pondId,
  pondName,
  date,
  totalDailyFeed,
  responseLabel,
  samplings,
  shortDailyLabel,
  shortResponseLabel,
  trendTitle,
  noTrendLabel,
  onPress,
}: FeedRecordCardProps) {
  return (
    <TouchableOpacity
      style={styles.recordCard}
      accessibilityRole="link"
      onPress={() => onPress(pondId, pondName)}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.pondName}>{pondName}</Text>
        <Text style={styles.dateText}>
          {date ? new Date(date).toLocaleDateString() : "N/A"}
        </Text>
      </View>
      <View style={styles.cardBodyRow}>
        <View style={styles.cardMetricsColumn}>
          <View style={styles.cardMetric}>
            <Text style={styles.cardMetricLabel}>{shortDailyLabel}</Text>
            <Text style={styles.cardMetricValue}>{`${totalDailyFeed || "N/A"} kg`}</Text>
          </View>
          <View style={styles.cardMetric}>
            <Text style={styles.cardMetricLabel}>{shortResponseLabel}</Text>
            <Text style={styles.cardMetricValue}>{responseLabel}</Text>
          </View>
        </View>
        <FeedTrendChart
          samplings={samplings}
          title={trendTitle}
          noTrendLabel={noTrendLabel}
        />
      </View>
    </TouchableOpacity>
  );
});

const dateKeyToLocalDate = (dateKey: string): Date => {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
};

const localDateToDateKey = (date: Date): string => (
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
);

const Input = React.memo(({ label, value, onChange, placeholder = "", disabled = false }: any) => (
  <View style={styles.inputContainer}>
    <Text style={styles.inputLabel}>{label}</Text>
    <TextInput style={[styles.input, disabled && styles.inputDisabled]} keyboardType="numeric" value={value}
      onChangeText={onChange} placeholder={placeholder} placeholderTextColor="#6b8aa0" editable={!disabled} />
  </View>
));
Input.displayName = 'Input';

export default function FeedManagementScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const bottomTabSpace = useFarmTabBarSpace();
  const addButtonBottom = Math.max(bottomTabSpace + 12, 30);
  const { t, currentLanguage } = useLanguage();
  const isId = currentLanguage === 'id';
  const shortDailyLabel = isId ? 'Harian' : 'Daily';
  const shortResponseLabel = isId ? 'Respons' : 'Response';
  const trendTitle = isId ? '7h' : '7d';
  const noTrendLabel = isId ? 'Belum ada tren' : 'No trend yet';
  const { user, company } = useAuth();
  const cycles = usePondStore((state) => state.cycles);
  const { ponds, addFeedData } = usePondStore(useShallow((state) => ({
    ponds: state.ponds,
    addFeedData: state.addFeedData,
  })));
  const { inventoryFeeds, initializeForCompany, reconcileDailyFeedAllocations } = useFeedAdditiveStore(useShallow((state) => ({
    inventoryFeeds: state.feeds,
    initializeForCompany: state.initializeForCompany,
    reconcileDailyFeedAllocations: state.reconcileDailyFeedAllocations,
  })));
  const rationFeeds = useMemo(() => inventoryFeeds.filter(feed => !feed.archived && !isFeedSupplementMix(feed)), [inventoryFeeds]);
  const canEditPonds = hasFarmPermission(user, 'manageFeedInventory', company?.ownerId);
  const enterpriseOwnerView = isEnterpriseOwner(company?.businessSize, user?.role);
  const enterpriseBlocks = useEnterpriseBlocks(
    company?.businessSize === 'enterprise' ? company?.id : undefined,
    user?.uid,
  );
  const accessiblePonds = useMemo(() => filterPondRecordsForUser(ponds, {
    businessSize: company?.businessSize,
    role: user?.role,
    userId: user?.uid,
    blocks: enterpriseBlocks.blocks,
    cycles, companyOwnerId: company?.ownerId,
  }), [cycles, company?.ownerId, company?.businessSize, enterpriseBlocks.blocks, ponds, user?.role, user?.uid]);
  const activePonds = useMemo(() => accessiblePonds.filter(isPondCycleActive), [accessiblePonds]);

  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedPondId, setSelectedPondId] = useState<string | null>(null);
  const [feedAllocations, setFeedAllocations] = useState<FeedAllocationInput[]>([]);
  const [feedingResponse, setFeedingResponse] = useState<FeedingResponse | null>(null);
  const farmToday = getFarmDateKey(new Date(), company?.timeZone);
  const [feedDate, setFeedDate] = useState(farmToday);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const reviewOpportunity = useRef(0);

  useFocusEffect(React.useCallback(() => () => {
    reviewOpportunity.current++;
  }, []));

  React.useEffect(() => {
    if (!canEditPonds || !user?.companyId) return undefined;
    return initializeForCompany(user.companyId, company?.timeZone);
  }, [canEditPonds, company?.timeZone, initializeForCompany, user?.companyId]);

  const getFeedRecordForDate = React.useCallback((pond: Pond, date: string) => (
    Array.isArray(pond?.samplings)
      ? pond.samplings.find((sampling) => sampling.feedData && sampling.date === date)
      : undefined
  ), []);

  const selectedPondRecord = useMemo(
    () => activePonds.find((pond) => pond.id === selectedPondId),
    [activePonds, selectedPondId],
  );
  const selectedPondStartDate = normalizeFarmDateKey(
    selectedPondRecord?.cycleStartedAt || selectedPondRecord?.docStart,
    company?.timeZone,
  );
  const minimumFeedDate = selectedPondStartDate && selectedPondStartDate <= farmToday
    ? selectedPondStartDate
    : farmToday;

  const loadFeedAllocations = React.useCallback((pondId: string | null, date: string) => {
    const pond = activePonds.find((item) => item.id === pondId);
    const feedRecord = pond ? getFeedRecordForDate(pond, date) : undefined;
    setFeedAllocations(feedRecord?.feedData
      ? normalizeFeedAllocations(feedRecord.feedData).map((allocation) => ({
        inventoryFeedId: allocation.inventoryFeedId,
        quantityKg: String(allocation.quantityKg),
      }))
      : []);
    setFeedingResponse(feedRecord?.feedData?.feedingResponse || null);
  }, [activePonds, getFeedRecordForDate]);

  const feedingResponseLabels = useMemo<Record<FeedingResponse, string>>(() => ({
    strong: t.feed.feedingResponseStrong,
    normal: t.feed.feedingResponseNormal,
    weak: t.feed.feedingResponseWeak,
  }), [t.feed.feedingResponseNormal, t.feed.feedingResponseStrong, t.feed.feedingResponseWeak]);
  const getFeedingResponseLabel = useCallback((response: unknown): string | null => (
    response === 'strong' || response === 'normal' || response === 'weak'
      ? feedingResponseLabels[response]
      : null
  ), [feedingResponseLabels]);

  const { allFeedRecords, feedByPondId, totalKg } = useMemo(() => {
    let totalKg = 0;
    const feedByPondId = new Map<string, FeedData>();
    const allFeedRecords = [];
    for (const pond of activePonds) {
      const feedData = getFeedRecordForDate(pond, farmToday)?.feedData;
      if (feedData) feedByPondId.set(pond.id, feedData);
      const amount = Number(feedData?.totalDailyFeed);
      if (Number.isFinite(amount) && amount > 0) totalKg += amount;
      allFeedRecords.push({
        ...feedData,
        pondId: pond.id,
        pondName: pond.pondName,
        date: farmToday,
        samplings: pond.samplings,
      });
    }
    return { allFeedRecords, feedByPondId, totalKg };
  }, [activePonds, farmToday, getFeedRecordForDate]);

  const todayFeedSummaryValue = totalKg > 0
    ? `${totalKg.toLocaleString(undefined, { maximumFractionDigits: 2 })} kg`
    : t.feed.notLoggedYet;

  const handleSave = async () => {
    if (submitLockRef.current) return;
    submitLockRef.current = true;
    setIsSubmitting(true);

    if (!canEditPonds) {
      Alert.alert(t.feed.permissionDenied, t.feed.permissionMessage);
      submitLockRef.current = false;
      setIsSubmitting(false);
      return;
    }
    if (!selectedPondId) {
      submitLockRef.current = false;
      setIsSubmitting(false);
      return;
    }
    
    const pond = selectedPondRecord;
    if (!pond) {
      submitLockRef.current = false;
      setIsSubmitting(false);
      return;
    }

    const allocationInputs = feedAllocations.map((allocation) => ({
      inventoryFeedId: allocation.inventoryFeedId,
      quantityKg: Number(allocation.quantityKg),
    }));
    if (allocationInputs.length === 0) {
      Alert.alert(t.feed.inventoryRequired, rationFeeds.length === 0 ? t.feed.noFeedsAvailable : t.feed.selectFeedFirst);
      submitLockRef.current = false;
      setIsSubmitting(false);
      return;
    }
    if (allocationInputs.some((allocation) => !rationFeeds.some((feed) => feed.id === allocation.inventoryFeedId))) {
      Alert.alert(t.messages?.error || 'Error', t.feed.inventoryNotFound);
      submitLockRef.current = false;
      setIsSubmitting(false);
      return;
    }
    if (allocationInputs.some((allocation) => !Number.isFinite(allocation.quantityKg) || allocation.quantityKg <= 0)) {
      Alert.alert(t.messages?.error || 'Error', t.feed.invalidAllocation);
      submitLockRef.current = false;
      setIsSubmitting(false);
      return;
    }
    const parsedAllocations = normalizeFeedAllocations({ feedAllocations: allocationInputs });

    const totalDailyFeed = sumFeedAllocations(parsedAllocations);
    if (!Number.isFinite(totalDailyFeed) || totalDailyFeed <= 0) {
      Alert.alert(t.messages?.error || 'Error', t.feed.invalidAmount);
      submitLockRef.current = false;
      setIsSubmitting(false);
      return;
    }
    const selectedDateRecord = getFeedRecordForDate(pond, feedDate);
    const previousAllocations = normalizeFeedAllocations(selectedDateRecord?.feedData);

    const feedData = {
      totalDailyFeed: totalDailyFeed.toFixed(2),
      feedingResponse,
      inventoryFeedId: parsedAllocations.length === 1 ? parsedAllocations[0].inventoryFeedId : null,
      feedAllocations: parsedAllocations,
    };

    try {
      await reconcileDailyFeedAllocations(
        previousAllocations,
        parsedAllocations,
        pond.id,
        feedDate,
        feedingResponse,
      );

      addFeedData(pond.id, feedData, feedDate, true);
      setSelectedPondId(null);
      setFeedAllocations([]);
      setFeedingResponse(null);
      setFeedDate(farmToday);
      setIsModalVisible(false);
      if (Platform.OS === 'android') {
        const generation = ++reviewOpportunity.current;
        const day = getFarmDateKey(new Date(), company?.timeZone);
        const canPrompt = () => reviewOpportunity.current === generation && navigation.isFocused();
        // Let the feed editor finish closing before opening Google's card.
        setTimeout(() => { void recordFeedDayForPlayReview(day, canPrompt); }, 700);
      }
    } catch (error: any) {
      console.error('Failed to save feed data:', error);
      const errorMessages: Record<string, string> = {
        [DAILY_FEED_ERROR_CODES.companyUnavailable]: t.feed.companyUnavailable,
        [DAILY_FEED_ERROR_CODES.feedSelectionRequired]: t.feed.selectFeedFirst,
        [DAILY_FEED_ERROR_CODES.invalidAmount]: t.feed.invalidAmount,
        [DAILY_FEED_ERROR_CODES.invalidAllocation]: t.feed.invalidAllocation,
        [DAILY_FEED_ERROR_CODES.inventoryNotFound]: t.feed.inventoryNotFound,
        [DAILY_FEED_ERROR_CODES.insufficientStock]: t.feed.insufficientStock,
        [DAILY_FEED_ERROR_CODES.missingCost]: t.feed.missingFeedCost,
      };
      Alert.alert(t.messages?.error || 'Error', errorMessages[error?.message] || t.feed.saveFailed);
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handlePondSelection = (pondId: string) => {
    setSelectedPondId(pondId);
    const pond = activePonds.find((item) => item.id === pondId);
    const startDate = normalizeFarmDateKey(pond?.cycleStartedAt || pond?.docStart, company?.timeZone);
    const nextDate = startDate && feedDate < startDate ? farmToday : feedDate;
    setFeedDate(nextDate);
    loadFeedAllocations(pondId, nextDate);
  };

  const applyFeedDate = (date: Date) => {
    const nextDate = localDateToDateKey(date);
    setFeedDate(nextDate);
    loadFeedAllocations(selectedPondId, nextDate);
  };

  const openModal = () => {
    reviewOpportunity.current++;
    submitLockRef.current = false;
    setIsSubmitting(false);
    const today = getFarmDateKey(new Date(), company?.timeZone);
    setFeedDate(today);
    setIsModalVisible(true);
  };

  const closeModal = () => {
    setSelectedPondId(null);
    setFeedAllocations([]);
    setFeedingResponse(null);
    setFeedDate(farmToday);
    submitLockRef.current = false;
    setIsSubmitting(false);
    setIsModalVisible(false);
  };

  const feedSummary = useMemo(() => (
    <View
      style={styles.dailyFeedSummary}
      accessible
      accessibilityLabel={`${t.feed.dailyFeedUsed}: ${todayFeedSummaryValue}`}
    >
      <Text style={styles.dailyFeedSummaryLabel}>{t.feed.dailyFeedUsed}</Text>
      <Text style={styles.dailyFeedSummaryValue}>{todayFeedSummaryValue}</Text>
    </View>
  ), [t.feed.dailyFeedUsed, todayFeedSummaryValue]);

  const getEnterprisePondTone = useCallback(
    (pond: Pond) => (feedByPondId.has(pond.id) ? 'stable' : 'neutral'),
    [feedByPondId],
  );

  const getEnterprisePondSubtitle = useCallback((pond: Pond) => {
    const feedData = feedByPondId.get(pond.id);
    if (!feedData?.totalDailyFeed) return undefined;
    const response = getFeedingResponseLabel(feedData.feedingResponse);
    return `${feedData.totalDailyFeed} kg${response ? ` · ${response}` : ''}`;
  }, [feedByPondId, getFeedingResponseLabel]);

  const handleEnterprisePondPress = useCallback(
    (pond: Pond) => router.push({ pathname: '/feed-history', params: { pondId: pond.id, pondName: pond.pondName } }),
    [router],
  );

  const feedKeyExtractor = useCallback((item: { pondId: string }) => item.pondId, []);
  const handleFeedCardPress = useCallback((pondId: string, pondName: string) => {
    router.navigate({
      pathname: '/feed-history',
      params: { pondId, pondName },
    });
  }, [router]);
  const renderFeedRecordItem = useCallback(
    ({ item: rec }: { item: (typeof allFeedRecords)[number] }) => (
      <FeedRecordCard
        pondId={rec.pondId}
        pondName={rec.pondName}
        date={rec.date}
        totalDailyFeed={rec.totalDailyFeed}
        responseLabel={getFeedingResponseLabel(rec.feedingResponse) || "—"}
        samplings={rec.samplings}
        shortDailyLabel={shortDailyLabel}
        shortResponseLabel={shortResponseLabel}
        trendTitle={trendTitle}
        noTrendLabel={noTrendLabel}
        onPress={handleFeedCardPress}
      />
    ),
    [getFeedingResponseLabel, handleFeedCardPress, noTrendLabel, shortDailyLabel, shortResponseLabel, trendTitle],
  );

  const list = useFarmListState('feed', activePonds.length > 0);
  if (list.blocked) {
    return (
      <View style={styles.container}>
        {list.notice}
        {list.placeholder}
      </View>
    );
  }

  return (
    <>
      <StatusBar barStyle="dark-content" />
      <View style={styles.container}>
        {list.notice}
        {enterpriseOwnerView ? (
          <EnterprisePondGrid
            blocks={enterpriseBlocks.blocks}
            technicians={enterpriseBlocks.technicians}
            ponds={activePonds}
            header={feedSummary}
            emptyMessage={t.feed.noData}
            contentBottomPadding={canEditPonds ? addButtonBottom + 70 : bottomTabSpace + 16}
            getTone={getEnterprisePondTone}
            getSubtitle={getEnterprisePondSubtitle}
            onPress={handleEnterprisePondPress}
          />
        ) : (
        <FlatList
          style={farmEdgeStyles.underHeaderScroll}
          ListHeaderComponent={feedSummary}
          ListHeaderComponentStyle={styles.listHeader}
          data={allFeedRecords}
          keyExtractor={feedKeyExtractor}
          initialNumToRender={8}
          maxToRenderPerBatch={6}
          windowSize={5}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: canEditPonds ? addButtonBottom + 70 : bottomTabSpace + 16 }]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>{t.feed.noData}</Text>
              <Text style={styles.emptySubtitle}>
                {canEditPonds ? t.feed.addFirst : t.feed.noDataAvailable}
              </Text>
            </View>
          }
          renderItem={renderFeedRecordItem}
        />
        )}

        {canEditPonds && (
          <TouchableOpacity
            style={[styles.floatingButton, { bottom: addButtonBottom }]}
            onPress={openModal}
            accessibilityRole="button"
            accessibilityLabel={t.feed.addFeedData}
          >
            <Ionicons name="add" size={28} color="#fff" />
          </TouchableOpacity>
        )}

        <FarmModal visible={isModalVisible} animationType="slide" transparent onRequestClose={closeModal}>{() => (
          <View style={styles.modalContainer}>
            <FarmModalBackdrop />
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{t.feed.addFeedData}</Text>
                <FarmHeaderButton icon="close" label={t.actions.cancel} onPress={closeModal} />
              </View>

              <ScrollView showsVerticalScrollIndicator={false} style={styles.modalScrollView} keyboardShouldPersistTaps="handled">
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>{t.forms.selectPond}</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pondSelector}>
                    {activePonds.map((p: any) => (
                      <TouchableOpacity key={p.id}
                        style={[styles.pondOption, styles.namedPondOption, selectedPondId === p.id && styles.pondOptionSelected]}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selectedPondId === p.id }}
                        aria-checked={selectedPondId === p.id}
                        onPress={() => handlePondSelection(p.id)}>
                        <Text style={[styles.pondOptionText, 
                          selectedPondId === p.id && styles.pondOptionTextSelected]}>
                          {p.pondName}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                <View style={styles.inputContainer}>
                  <AppDatePicker
                    label={t.forms.date}
                    value={feedDate}
                    minimumDate={dateKeyToLocalDate(minimumFeedDate)}
                    maximumDate={dateKeyToLocalDate(farmToday)}
                    disabled={!selectedPondId}
                    onChange={applyFeedDate}
                    cancelLabel={t.actions.cancel}
                    confirmLabel={t.actions.confirm}
                  />
                </View>

                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>{t.feed.feedMix}</Text>
                  <Text style={styles.inputHint}>{t.feed.feedMixHint}</Text>
                  {feedAllocations.length === 0 && (
                    <View style={styles.feedWarning}>
                      <Ionicons name="warning-outline" size={20} color="#b45309" />
                      <View style={styles.feedWarningTextContainer}>
                        <Text style={styles.feedWarningTitle}>{t.feed.inventoryRequired}</Text>
                        <Text style={styles.feedWarningText}>
                          {rationFeeds.length === 0 ? t.feed.noFeedsAvailable : t.feed.selectFeedFirst}
                        </Text>
                      </View>
                    </View>
                  )}
                  {feedAllocations.map((allocation) => {
                    const feed = inventoryFeeds.find((item) => item.id === allocation.inventoryFeedId);
                    return (
                      <View key={allocation.inventoryFeedId} style={styles.allocationRow}>
                        <View style={styles.allocationNameContainer}>
                          <Text style={styles.allocationName} numberOfLines={1}>{feed?.feedName || t.feed.feedUnavailable}</Text>
                          <Text style={styles.allocationStock}>{formatFeedQuantityForDisplay(feed?.totalStock)} {feed?.unit || 'kg'}</Text>
                        </View>
                        <TextInput
                          style={styles.allocationInput}
                          keyboardType="numeric"
                          value={allocation.quantityKg}
                          onChangeText={(quantityKg) => setFeedAllocations((current) => current.map((item) => (
                            item.inventoryFeedId === allocation.inventoryFeedId ? { ...item, quantityKg } : item
                          )))}
                          placeholder={t.feed.feedAmountKg}
                          placeholderTextColor="#6b8aa0"
                        />
                        <TouchableOpacity
                          style={styles.removeAllocationButton}
                          onPress={() => setFeedAllocations((current) => current.filter((item) => item.inventoryFeedId !== allocation.inventoryFeedId))}
                          accessibilityRole="button"
                          accessibilityLabel={t.feed.removeFeed}
                        >
                          <Ionicons name="close" size={18} color="#e74c3c" />
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                  {rationFeeds.some((feed) => !feedAllocations.some((allocation) => allocation.inventoryFeedId === feed.id)) && (
                    <>
                      <Text style={styles.addFeedLabel}>{t.feed.addFeedType}</Text>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pondSelector}>
                        {rationFeeds
                          .filter((feed) => !feedAllocations.some((allocation) => allocation.inventoryFeedId === feed.id))
                          .map((feed) => (
                            <TouchableOpacity key={feed.id}
                              style={styles.pondOption}
                              onPress={() => setFeedAllocations((current) => [...current, { inventoryFeedId: feed.id, quantityKg: '' }])}>
                              <Text style={styles.pondOptionText}>
                                + {feed.feedName} ({formatFeedQuantityForDisplay(feed.totalStock)} {feed.unit || 'kg'})
                              </Text>
                            </TouchableOpacity>
                          ))}
                      </ScrollView>
                    </>
                  )}
                </View>

                <Input label={t.feed.calculatedTotal}
                  value={sumFeedAllocations(feedAllocations.map((allocation) => ({
                    inventoryFeedId: allocation.inventoryFeedId,
                    quantityKg: Number(allocation.quantityKg) || 0,
                  }))).toFixed(2)}
                  onChange={() => undefined}
                  placeholder={t.feed.feedPlaceholder}
                  disabled />

                <View style={styles.inputContainer}>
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
                  <FarmFormActions onCancel={closeModal} onSave={handleSave} saving={isSubmitting} />
                </View>
              </ScrollView>

            </View>
          </View>
        )}</FarmModal>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: farmSurfaceColors.background },
  dailyFeedSummary: {
    minHeight: 48,
    marginHorizontal: Platform.OS === 'android' ? 16 : 20,
    marginBottom: Platform.OS === 'android' ? 12 : 16,
    paddingHorizontal: Platform.OS === 'android' ? 14 : 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#dce8f2',
    backgroundColor: farmSurfaceColors.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  dailyFeedSummaryLabel: { flex: 1, color: '#315f57', fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '600' },
  dailyFeedSummaryValue: { color: '#0d2137', fontSize: Platform.OS === 'android' ? 16 : 17, fontWeight: '800', textAlign: 'right' },
  scrollContent: { padding: Platform.OS === 'android' ? 16 : 20, paddingTop: FARM_HEADER_OVERLAP },
  listHeader: { marginHorizontal: Platform.OS === 'android' ? -16 : -20 },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: Platform.OS === 'android' ? 60 : 80 },
  emptyTitle: { color: '#0d2137', fontSize: Platform.OS === 'android' ? 22 : 24, fontWeight: 'bold' },
  emptySubtitle: { color: '#0d2137', fontSize: Platform.OS === 'android' ? 15 : 16, marginTop: 8, textAlign: 'center', lineHeight: Platform.OS === 'android' ? 20 : 22 },
  recordCard: { backgroundColor: farmSurfaceColors.card, padding: 12, borderRadius: 15, marginBottom: 10, borderWidth: 1, borderColor: farmSurfaceColors.border },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  pondName: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, overflow: 'hidden', backgroundColor: farmSurfaceColors.selected, fontSize: 14, fontWeight: '800', color: farmSurfaceColors.text },
  dateText: { color: '#0d2137', fontSize: Platform.OS === 'android' ? 11 : 12 },
  cardBodyRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardMetricsColumn: { flex: 1, gap: 8, minWidth: 0 },
  cardMetric: { minWidth: 0 },
  cardMetricLabel: { color: '#6B8AA0', fontSize: Platform.OS === 'android' ? 10 : 11, fontWeight: '600', textTransform: 'uppercase' },
  cardMetricValue: { color: '#0D2137', fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: '800', marginTop: 2 },
  floatingButton: { position: 'absolute', right: 30, backgroundColor: '#0d2137', width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', shadowColor: '#315f57', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 8 },
  modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { backgroundColor: farmSurfaceColors.card, borderRadius: 20, width: '100%', maxWidth: 480, maxHeight: '85%', borderWidth: 1, borderColor: farmSurfaceColors.border, overflow: 'hidden' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Platform.OS === 'android' ? 20 : 24, paddingBottom: 0 },
  modalTitle: { fontSize: Platform.OS === 'android' ? 22 : 24, fontWeight: 'bold', color: '#0d2137' },
  modalScrollView: { padding: Platform.OS === 'android' ? 20 : 24, paddingTop: 0 },
  inputContainer: { marginBottom: Platform.OS === 'android' ? 16 : 20 },
  inputLabel: { color: '#0d2137', fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '600', marginBottom: 8 },
  input: { borderWidth: 1, borderColor: farmSurfaceColors.border, padding: Platform.OS === 'android' ? 14 : 16, borderRadius: 12, backgroundColor: farmSurfaceColors.inset, color: '#0d2137', fontSize: Platform.OS === 'android' ? 15 : 16, includeFontPadding: false, textAlignVertical: 'center' },
  inputDisabled: { backgroundColor: '#edf3f8', color: '#315f57' },
  inputHint: { color: '#6b8aa0', fontSize: 12, lineHeight: 17, marginBottom: 10 },
  feedingResponseOptions: { flexDirection: 'row', gap: 8 },
  feedingResponseOption: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: '#d9e8f2', backgroundColor: farmSurfaceColors.card },
  feedingResponseOptionSelected: { borderColor: farmSurfaceColors.border, backgroundColor: farmSurfaceColors.selected },
  feedingResponseOptionText: { color: '#0F4C75', fontSize: 13, fontWeight: '700' },
  feedingResponseOptionTextSelected: { color: '#0d2137' },
  feedWarning: { flexDirection: 'row', gap: 10, padding: 12, marginBottom: 12, borderRadius: 12, borderWidth: 1, borderColor: '#f6c453', backgroundColor: '#fff8e6' },
  feedWarningTextContainer: { flex: 1 },
  feedWarningTitle: { color: '#92400e', fontSize: 13, fontWeight: '700', marginBottom: 2 },
  feedWarningText: { color: '#92400e', fontSize: 12, lineHeight: 17 },
  allocationRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#e8f2f9' },
  allocationNameContainer: { flex: 1, minWidth: 0 },
  allocationName: { color: '#0d2137', fontSize: 14, fontWeight: '600' },
  allocationStock: { color: '#6b8aa0', fontSize: 11, marginTop: 2 },
  allocationInput: { width: 92, borderWidth: 1, borderColor: '#d9e8f2', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 9, color: '#0d2137', backgroundColor: farmSurfaceColors.inset, fontSize: 13 },
  removeAllocationButton: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  addFeedLabel: { color: '#315f57', fontSize: 12, fontWeight: '600', marginTop: 12, marginBottom: 8 },
  pondSelector: { maxHeight: 50 },
  pondOption: { paddingHorizontal: Platform.OS === 'android' ? 14 : 16, paddingVertical: Platform.OS === 'android' ? 7 : 8, marginRight: 8, backgroundColor: farmSurfaceColors.card, borderRadius: 20, borderWidth: 1, borderColor: farmSurfaceColors.border },
  namedPondOption: { backgroundColor: farmSurfaceColors.selected },
  pondOptionSelected: { backgroundColor: farmSurfaceColors.pondSelected, borderColor: farmSurfaceColors.pondSelected },
  pondOptionText: { color: '#0d2137', fontSize: Platform.OS === 'android' ? 13 : 14, fontWeight: '600' },
  pondOptionTextSelected: { color: '#0d2137' },
  buttonContainer: { marginTop: 14, marginBottom: 20 },
});
