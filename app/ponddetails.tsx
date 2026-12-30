import { FARM_HEADER_OVERLAP, farmEdgeStyles } from './components/FarmEdgeGradient';
import { farmSurfaceColors } from '../constants/Colors';
import { useShallow } from 'zustand/react/shallow';
import { getUserErrorMessage } from '../shared/userError';
import { AppAlert as Alert } from '../components/alerts/appAlert';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { Modal, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View, Platform, Keyboard, TouchableWithoutFeedback, KeyboardAvoidingView } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { usePondStore, type Pond, type Sampling, type MortalityRecord, getActiveFarmCycle, getPhysicalPondKey, getPondCurrentDoc, getPondCycleStatus, getPondPlSupplier, getPondTotalFeedConsumed, isBaselineSampling, isPondCycleActive } from './store/pondStore';
import { useFeedAdditiveStore } from './store/feedAdditiveStore';
import { useLanguage } from './../context/LanguageContext';
import { useAuth } from './../context/AuthContext';
import { calculateAverageSamplingAdg, calculatePondMortalityForDate, detectFeedBiomassMismatchInsight, getSamplingMbw, type MortalityObservationType } from '../shared/pondCalculations';
import { FARM_OPERATIONAL_DAY_ROLLOVER_HOUR, getFarmDateKey } from '../shared/farmDate';
import { getAssignedEnterpriseBlockIds } from '../shared/enterpriseBlocks';
import { useEnterpriseBlocks } from './hooks/useEnterpriseBlocks';
import AppDatePicker from './components/forms/AppDatePicker';
import FarmFormActions from './components/FarmFormActions';
import FarmModalBackdrop from './components/FarmModalBackdrop';
import { FarmHeaderButton } from './components/FarmPageHeader';
import { hasFarmPermission } from '../shared/permissions';
import { useFarmDateKey } from './hooks/useFarmDateKey';
import { PondGrowthChart } from '../features/pond-management/PondGrowthChart';
import { pondDetailTranslations } from '../shared/pondDetailI18n';
import { buildOrsonMobileRoute } from '../orson/phase1Helpers';

const InputField = React.memo(({ 
  label, 
  value, 
  onChangeText, 
  placeholder, 
  keyboardType = 'default', 
  hint 
}: {
  label: string; 
  value: string; 
  onChangeText: (text: string) => void; 
  placeholder: string;
  keyboardType?: 'default' | 'numeric' | 'email-address' | 'phone-pad'; 
  hint?: string;
}) => (
  <View style={styles.inputContainer}>
    <Text style={styles.inputLabel}>{label}</Text>
    <TextInput 
      placeholder={placeholder} 
      value={value} 
      onChangeText={onChangeText} 
      keyboardType={keyboardType}
      style={styles.input} 
      placeholderTextColor={farmSurfaceColors.mutedText}
    />
    {hint && <Text style={styles.inputHint}>{hint}</Text>}
  </View>
));
InputField.displayName = 'InputField';

const DataRow = React.memo(({ label, value, unit, summary = false }: {
  label: string;
  value: string | number;
  unit?: string;
  summary?: boolean;
}) => (
  <View style={summary ? styles.summaryItem : styles.dataRow}>
    <Text style={styles.dataLabel}>{label}</Text>
    <Text style={[styles.dataValue, summary && styles.summaryValue]}>
      {value}{unit ? <Text style={styles.dataUnit}> {unit}</Text> : null}
    </Text>
  </View>
));
DataRow.displayName = 'DataRow';

type PondLabStatus = NonNullable<Pond['latestLabStatus']>;

const getLabStatusStyle = (
  status: PondLabStatus['status'] | undefined,
  labels: { critical: string; warning: string; watch: string; good: string },
) => {
  if (status === 'critical') return { label: labels.critical, bg: '#fee2e2', color: '#991b1b', icon: 'warning-outline' as const };
  if (status === 'warning') return { label: labels.warning, bg: farmSurfaceColors.warningSurface, color: farmSurfaceColors.warningText, icon: 'alert-circle-outline' as const };
  if (status === 'watch') return { label: labels.watch, bg: '#e0f2fe', color: '#0F4C75', icon: 'eye-outline' as const };
  return { label: labels.good, bg: '#dcfce7', color: '#166534', icon: 'checkmark-circle-outline' as const };
};

const EditInputField = React.memo(({ 
  label, 
  value, 
  onChangeText, 
  keyboardType = "default" 
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  keyboardType?: "default" | "numeric";
}) => (
  <View style={styles.editInputContainer}>
    <Text style={styles.editInputLabel}>{label}</Text>
    <TextInput
      accessibilityLabel={label}
      style={styles.editInput}
      value={value}
      onChangeText={onChangeText}
      keyboardType={keyboardType}
      placeholderTextColor={farmSurfaceColors.mutedText}
      blurOnSubmit={false}
      returnKeyType="next"
      autoCorrect={false}
      autoCapitalize="none"
    />
  </View>
));
EditInputField.displayName = 'EditInputField';

type SamplingEdits = Pick<Sampling, 'mbw' | 'mortality' | 'feed'>;

function EditSamplingModal({ sample, title, onClose, onSave }: {
  sample: Sampling;
  title: string;
  onClose: () => void;
  onSave: (id: string, data: SamplingEdits) => boolean;
}) {
  const { t } = useLanguage();
  const [mbw, setMbw] = useState(() => String(getSamplingMbw(sample)));
  const [mortality, setMortality] = useState(() => String(sample.mortality ?? 0));
  const [feed, setFeed] = useState(() => String(sample.feed ?? 0));

  const parseInput = (value: string) => value.trim() ? Number(value.trim().replace(',', '.')) : NaN;
  const data = { mbw: parseInput(mbw), mortality: parseInput(mortality), feed: parseInput(feed) };
  const canSave = Object.values(data).every((value) => Number.isFinite(value) && value >= 0)
    && Number.isInteger(data.mortality);

  const handleSave = () => {
    if (canSave && onSave(sample.id, data)) onClose();
  };

  return (
    <Modal animationType="none" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
        style={styles.samplingModalContainer}
      >
        <FarmModalBackdrop />
        <View style={[styles.editModalContent, styles.samplingModalContent]}>
          <View style={[styles.editModalHeader, styles.samplingModalHeader]}>
            <Text style={styles.editModalTitle}>{title}</Text>
            <FarmHeaderButton icon="close" label={t.actions.cancel} onPress={onClose} />
          </View>
          <EditInputField label={t.shrimp.meanBodyWeight} value={mbw} onChangeText={setMbw} keyboardType="numeric" />
          <View style={styles.samplingInputRow}>
            <View style={styles.samplingInputColumn}>
              <EditInputField label={t.shrimp.mortality} value={mortality} onChangeText={setMortality} keyboardType="numeric" />
            </View>
            <View style={styles.samplingInputColumn}>
              <EditInputField label={t.shrimp.feedAmount} value={feed} onChangeText={setFeed} keyboardType="numeric" />
            </View>
          </View>
          <FarmFormActions onCancel={onClose} onSave={handleSave} disabled={!canSave} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const EditMortalityModal = ({
  visible,
  record,
  onClose,
  onSave,
}: {
  visible: boolean;
  record: MortalityRecord | null;
  onClose: () => void;
  onSave: (id: string, data: {
    count: number;
    observationType: MortalityObservationType;
    siponShift?: 'morning' | 'evening';
    siphonedCount?: number;
    mortalCount?: number;
    notes?: string;
  }) => void;
}) => {
  const { t } = useLanguage();
  const [count, setCount] = useState('');
  const [observationType, setObservationType] = useState<MortalityObservationType>('estimated_total');
  const [siponShift, setSiponShift] = useState<'morning' | 'evening'>('morning');
  const [siphonedCount, setSiphonedCount] = useState('');
  const [mortalCount, setMortalCount] = useState('');
  const [notes, setNotes] = useState('');

  const [draftInputs3, setDraftInputs3] = useState<readonly unknown[] | null>(null);
  const nextDraftInputs3 = [record, visible];
  if (!draftInputs3 || nextDraftInputs3.some((value, index) => !Object.is(value, draftInputs3[index]))) {
    setDraftInputs3(nextDraftInputs3);
    (() => {
    if (record && visible) {
      setCount(record.observationType === 'none_observed' ? '0' : (record.count !== undefined ? String(record.count) : '0'));
      setObservationType(record.observationType || 'estimated_total');
      setSiponShift(record.siponShift || 'morning');
      setSiphonedCount(record.siphonedCount !== undefined ? String(record.siphonedCount) : '');
      setMortalCount(record.mortalCount !== undefined ? String(record.mortalCount) : '');
      setNotes(record.notes || '');
    }

    })();
  }

  const [draftInputs4, setDraftInputs4] = useState<readonly unknown[] | null>(null);
  const nextDraftInputs4 = [visible];
  if (!draftInputs4 || nextDraftInputs4.some((value, index) => !Object.is(value, draftInputs4[index]))) {
    setDraftInputs4(nextDraftInputs4);
    (() => {
    if (!visible) {
      setCount('');
      setObservationType('estimated_total');
      setSiponShift('morning');
      setSiphonedCount('');
      setMortalCount('');
      setNotes('');
    }

    })();
  }

  const handleSave = () => {
    if (!record) return;
    const isNone = observationType === 'none_observed';
    const componentTotal = Number(siphonedCount || 0) + Number(mortalCount || 0);
    const countNum = isNone ? 0 : observationType === 'observed_recovered' && componentTotal > 0 ? componentTotal : Number(count);
    if (!isNone && (isNaN(countNum) || countNum < 0)) return;

    onSave(record.id, {
      count: countNum,
      observationType,
      ...(observationType === 'observed_recovered' && componentTotal > 0 ? {
        siponShift,
        siphonedCount: Number(siphonedCount || 0),
        mortalCount: Number(mortalCount || 0),
      } : {}),
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="none" transparent onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.editModalContainer}>
          <KeyboardAvoidingView 
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={{ width: '100%', alignItems: 'center' }}
          >
            <View style={styles.editModalContent}>
              <View style={styles.editModalHeader}>
                <Text style={styles.editModalTitle}>
                  {t.actions.edit} {t.home.mortalityHistory}
                </Text>
                <TouchableOpacity
                  onPress={onClose}
                  style={styles.closeButton}
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                >
                  <Ionicons name="close" size={24} color={farmSurfaceColors.secondaryText} />
                </TouchableOpacity>
              </View>

              <ScrollView 
                style={styles.editModalScrollView}
                contentContainerStyle={styles.editModalScrollContent}
                keyboardShouldPersistTaps="handled" 
                showsVerticalScrollIndicator={false}
                nestedScrollEnabled={true}
                bounces={false}
              >
                {/* Observation Type Selector */}
                <View style={styles.editInputContainer}>
                  <Text style={styles.editInputLabel}>{t.home.mortalityObservationType}</Text>
                  <View style={styles.obsTypeSelector}>
                    <TouchableOpacity
                      style={[
                        styles.obsTypePill,
                        observationType === 'estimated_total' && styles.obsTypePillActive,
                      ]}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: observationType === 'estimated_total' }}
                      onPress={() => setObservationType('estimated_total')}
                    >
                      <Text
                        style={[
                          styles.obsTypePillText,
                          observationType === 'estimated_total' && styles.obsTypePillTextActive,
                        ]}
                      >
                        {t.home.mortalityEstimatedShort || 'Estimated Total'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.obsTypePill,
                        observationType === 'observed_recovered' && styles.obsTypePillActive,
                      ]}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: observationType === 'observed_recovered' }}
                      onPress={() => setObservationType('observed_recovered')}
                    >
                      <Text
                        style={[
                          styles.obsTypePillText,
                          observationType === 'observed_recovered' && styles.obsTypePillTextActive,
                        ]}
                      >
                        {t.home.mortalityObservedShort || 'Observed'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.obsTypePill,
                        observationType === 'none_observed' && styles.obsTypePillActive,
                      ]}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: observationType === 'none_observed' }}
                      onPress={() => {
                        setObservationType('none_observed');
                        setCount('0');
                      }}
                    >
                      <Text
                        style={[
                          styles.obsTypePillText,
                          observationType === 'none_observed' && styles.obsTypePillTextActive,
                        ]}
                      >
                        {t.home.mortalityNoneShort || 'None'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {observationType === 'estimated_total' && (
                  <EditInputField
                    label={`${t.home.mortalityCount} (pcs)`}
                    value={count}
                    onChangeText={setCount}
                    keyboardType="numeric"
                  />
                )}

                {observationType === 'observed_recovered' && (
                  <>
                    <View style={styles.editInputContainer}>
                      <Text style={styles.editInputLabel}>{t.dailyOperationsReports.siponShift}</Text>
                      <View style={styles.obsTypeSelector}>
                        {(['morning', 'evening'] as const).map((shift) => (
                          <TouchableOpacity
                            key={shift}
                            style={[styles.obsTypePill, siponShift === shift && styles.obsTypePillActive]}
                            onPress={() => setSiponShift(shift)}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: siponShift === shift }}
                          >
                            <Text style={[styles.obsTypePillText, siponShift === shift && styles.obsTypePillTextActive]}>
                              {shift === 'morning' ? t.dailyOperationsReports.morning : t.dailyOperationsReports.evening}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                    <EditInputField label={t.dailyOperationsReports.siphoned} value={siphonedCount} onChangeText={setSiphonedCount} keyboardType="numeric" />
                    <EditInputField label={t.dailyOperationsReports.mortal} value={mortalCount} onChangeText={setMortalCount} keyboardType="numeric" />
                  </>
                )}

                <View style={styles.editInputContainer}>
                  <Text style={styles.editInputLabel}>{t.home.mortalityNotes}</Text>
                  <TextInput
                    style={[styles.editInput, styles.editInputMultiline]}
                    value={notes}
                    onChangeText={setNotes}
                    placeholder={t.home.mortalityNotesHint || 'Notes (optional)'}
                    placeholderTextColor={farmSurfaceColors.mutedText}
                    multiline
                    numberOfLines={3}
                  />
                </View>
              </ScrollView>

              <View style={styles.editButtonContainer}>
                <TouchableOpacity 
                  style={styles.editCancelButton} 
                  onPress={onClose}
                >
                  <Text style={styles.editCancelText}>
                    {t.actions.cancel}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.editSaveButton} 
                  onPress={handleSave}
                >
                  <Text style={styles.editSaveText}>
                    {t.actions.save}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const HISTORY_PAGE_SIZE = 30;

type MortalityRowProps = {
  record: MortalityRecord;
  formattedDate: string;
  weightKg: number | null;
  isLast: boolean;
  canEdit: boolean;
  editAccessibilityLabel: string;
  deleteLabel: string;
  onEdit: (record: MortalityRecord) => void;
  onDelete: (record: MortalityRecord) => void;
};

const MortalityHistoryRow = React.memo(function MortalityHistoryRow({
  record,
  formattedDate,
  weightKg,
  isLast,
  canEdit,
  editAccessibilityLabel,
  deleteLabel,
  onEdit,
  onDelete,
}: MortalityRowProps) {
  const isNone = record.observationType === 'none_observed';
  const countNum = Number(record.count) || 0;

  const rowContent = (
    <TouchableOpacity
      activeOpacity={canEdit ? 0.7 : 1}
      onPress={() => {
        if (canEdit) onEdit(record);
      }}
      style={[styles.mortalityItemRow, !isLast && styles.mortalityItemBorder]}
    >
      <View style={styles.mortalityItemLeft}>
        <Text style={styles.mortalityItemDate}>{formattedDate}</Text>
        {record.notes && !record.notes.toLowerCase().includes('projection testing') ? (
          <Text style={styles.mortalityItemNote} numberOfLines={2}>
            {record.notes}
          </Text>
        ) : null}
      </View>

      <View style={styles.mortalityItemRight}>
        <Text style={[styles.mortalityCountBig, isNone ? styles.countNone : styles.countLoss]}>
          {isNone ? '0 pcs' : `${countNum.toLocaleString()} pcs`}
        </Text>
        {weightKg !== null && !isNone && (
          <Text style={styles.mortalityWeightSub}>
            {weightKg.toFixed(2)} kg
          </Text>
        )}
      </View>

      {canEdit && (
        <TouchableOpacity
          style={styles.samplingEditBtn}
          onPress={(event) => { event.stopPropagation(); onEdit(record); }}
          accessibilityRole="button"
          accessibilityLabel={editAccessibilityLabel}
        >
          <Ionicons name="pencil-outline" size={15} color={farmSurfaceColors.text} />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );

  if (!canEdit) return <View>{rowContent}</View>;

  return (
    <Swipeable
      overshootRight={false}
      rightThreshold={40}
      renderRightActions={() => (
        <TouchableOpacity
          style={styles.swipeDeleteButton}
          onPress={() => onDelete(record)}
          accessibilityRole="button"
          accessibilityLabel={`${deleteLabel}: ${record.date}`}
        >
          <Ionicons name="trash-outline" size={18} color={farmSurfaceColors.onPrimary} />
          <Text style={styles.swipeDeleteText}>{deleteLabel}</Text>
        </TouchableOpacity>
      )}
    >
      {rowContent}
    </Swipeable>
  );
});

type SamplingRowProps = {
  sample: Sampling;
  formattedDate: string;
  feedName: string | null;
  isLast: boolean;
  canEdit: boolean;
  editAccessibilityLabel: string;
  deleteLabel: string;
  onEdit: (sample: Sampling) => void;
  onDelete: (sample: Sampling) => void;
};

const SamplingHistoryRow = React.memo(function SamplingHistoryRow({
  sample,
  formattedDate,
  feedName,
  isLast,
  canEdit,
  editAccessibilityLabel,
  deleteLabel,
  onEdit,
  onDelete,
}: SamplingRowProps) {
  const rowContent = (
    <TouchableOpacity
      activeOpacity={canEdit ? 0.7 : 1}
      onPress={() => {
        if (canEdit) onEdit(sample);
      }}
      style={[styles.samplingItemRow, !isLast && styles.mortalityItemBorder]}
    >
      <View style={styles.samplingItemLeft}>
        <Text style={styles.samplingItemDate}>{formattedDate}</Text>
        <View style={styles.samplingMetricsRow}>
          <Text style={styles.samplingMetricTag}>MBW <Text style={styles.samplingMetricBold}>{sample.mbw}g</Text></Text>
          <Text style={styles.samplingMetricDivider}>•</Text>
          <Text style={styles.samplingMetricTag}>Feed <Text style={styles.samplingMetricBold}>{sample.feed}kg</Text></Text>
          {Number(sample.mortality) > 0 && (
            <>
              <Text style={styles.samplingMetricDivider}>•</Text>
              <Text style={styles.samplingMetricTagLoss}>Mort. {sample.mortality}</Text>
            </>
          )}
        </View>
        {feedName && <Text style={styles.samplingFeedName}>{feedName}</Text>}
      </View>

      {canEdit && (
        <TouchableOpacity
          style={styles.samplingEditBtn}
          onPress={(event) => { event.stopPropagation(); onEdit(sample); }}
          accessibilityRole="button"
          accessibilityLabel={editAccessibilityLabel}
        >
          <Ionicons name="pencil-outline" size={15} color={farmSurfaceColors.text} />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );

  if (!canEdit) return <View>{rowContent}</View>;

  return (
    <Swipeable
      overshootRight={false}
      rightThreshold={40}
      renderRightActions={() => (
        <TouchableOpacity
          style={styles.swipeDeleteButton}
          onPress={() => onDelete(sample)}
          accessibilityRole="button"
          accessibilityLabel={`${deleteLabel}: ${sample.date}`}
        >
          <Ionicons name="trash-outline" size={18} color={farmSurfaceColors.onPrimary} />
          <Text style={styles.swipeDeleteText}>{deleteLabel}</Text>
        </TouchableOpacity>
      )}
    >
      {rowContent}
    </Swipeable>
  );
});

export default function PondDetails() {
  const router = useRouter();
  const { pondId } = useLocalSearchParams();
  const { currentLanguage, t } = useLanguage();
  const copy = pondDetailTranslations[currentLanguage];
  const { user, company } = useAuth();
  const calendarToday = useFarmDateKey(company?.timeZone);
  const farmToday = useFarmDateKey(company?.timeZone, FARM_OPERATIONAL_DAY_ROLLOVER_HOUR);
  const insets = useSafeAreaInsets();
  
  const canManagePonds = hasFarmPermission(user, 'managePonds', company?.ownerId);
  const canRecordPondData = hasFarmPermission(user, 'recordPondData', company?.ownerId);
  const canManageCycles = hasFarmPermission(user, 'manageCycles', company?.ownerId);
  const isEnterpriseTechnician = company?.businessSize === 'enterprise' && user?.role === 'technician';
  const enterpriseBlocks = useEnterpriseBlocks(
    company?.businessSize === 'enterprise' ? company?.id : undefined,
    user?.uid,
  );
  const assignedBlockIds = useMemo(
    () => getAssignedEnterpriseBlockIds(enterpriseBlocks.blocks, user?.uid),
    [enterpriseBlocks.blocks, user?.uid],
  );
  
  const { 
    getPondById, 
    addPond,
    updateSampling, 
    deleteSampling,
    updateMortalityRecord,
    deleteMortalityRecord,
    calculatePondMetricsWithHarvest,
    ponds,
    cycles,
  } = usePondStore(useShallow((state) => ({
    getPondById: state.getPondById,
    addPond: state.addPond,
    updateSampling: state.updateSampling,
    deleteSampling: state.deleteSampling,
    updateMortalityRecord: state.updateMortalityRecord,
    deleteMortalityRecord: state.deleteMortalityRecord,
    calculatePondMetricsWithHarvest: state.calculatePondMetricsWithHarvest,
    currentTimeZone: state.currentTimeZone,
    harvestRecords: state.harvestRecords,
    ponds: state.ponds,
    cycles: state.cycles,
  })));
  const activeFarmCycle = useMemo(() => getActiveFarmCycle(cycles), [cycles]);
  
  const {
    feeds: inventoryFeeds,
    setCurrentCompanyId: setInventoryCompanyId,
    initializeForCompany: initializeInventory,
  } = useFeedAdditiveStore(
    useShallow((state) => ({
      feeds: state.feeds,
      setCurrentCompanyId: state.setCurrentCompanyId,
      initializeForCompany: state.initializeForCompany,
    })),
  );
  const [pond, setPond] = useState<Pond | null>(null);
  const [activeHistoryTab, setActiveHistoryTab] = useState<'sampling' | 'mortality'>('sampling');
  const [visibleSamplingCount, setVisibleSamplingCount] = useState(HISTORY_PAGE_SIZE);
  const [visibleMortalityCount, setVisibleMortalityCount] = useState(HISTORY_PAGE_SIZE);
  const [selectedSample, setSelectedSample] = useState<Sampling | null>(null);
  const [editMortalityModalVisible, setEditMortalityModalVisible] = useState(false);
  const [selectedMortalityRecord, setSelectedMortalityRecord] = useState<MortalityRecord | null>(null);
  const [startCycleVisible, setStartCycleVisible] = useState(false);
  const [newCycleForm, setNewCycleForm] = useState({
    density: '',
    docStart: getFarmDateKey(new Date(), company?.timeZone),
    plValue: '',
    plSupplier: '',
  });

  const nextPondSource = pondId ? getPondById(pondId as string) : undefined;
  const canAccessCurrentPond = !isEnterpriseTechnician || (!enterpriseBlocks.loading
    && typeof nextPondSource?.blockId === 'string' && assignedBlockIds.has(nextPondSource.blockId));
  const accessiblePondSource = canAccessCurrentPond ? nextPondSource ?? null : null;
  const [previousPondSource, setPreviousPondSource] = useState<typeof accessiblePondSource | undefined>(undefined);
  if (previousPondSource !== accessiblePondSource) {
    setPreviousPondSource(accessiblePondSource);
    setPond(accessiblePondSource);
  }

  useEffect(() => {
    setVisibleSamplingCount(HISTORY_PAGE_SIZE);
    setVisibleMortalityCount(HISTORY_PAGE_SIZE);
  }, [pond?.id]);

  useEffect(() => {
    if (!company?.id) return;
    setInventoryCompanyId(company.id, company.timeZone);
    return initializeInventory(company.id, company.timeZone);
  }, [company?.id, company?.timeZone, setInventoryCompanyId, initializeInventory]);

  const feedNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const feed of inventoryFeeds) {
      map.set(feed.id, `${feed.feedName} (${feed.brand || ''})`);
    }
    return map;
  }, [inventoryFeeds]);

  const calculations = useMemo(() => {
    if (!pond) return null;

    const getPondSamplingData = () => pond?.samplings || [];

    const getLatestSamplingData = () => 
      getPondSamplingData()
        .filter((s: Sampling) => 
          (getSamplingMbw(s) > 0 || Number(s.mortality) > 0 || Number(s.feed) > 0)
        )
        .sort((a: Sampling, b: Sampling) => 
          new Date(b.date).getTime() - new Date(a.date).getTime()
        )[0] || null;

    const harvestAdjustedMetrics = calculatePondMetricsWithHarvest(pond);
    const feedBiomassInsight = detectFeedBiomassMismatchInsight(pond);

    const calculateSize = (mbw: number) => (1000 / mbw).toFixed(0);

    const getTotalFeedData = () => getPondTotalFeedConsumed(pond);

    const latestSampling = getLatestSamplingData();
    const doc = getPondCurrentDoc(pond, company?.timeZone, farmToday);
    const totalMortality = harvestAdjustedMetrics.totalMortality;
    const todayMortality = calculatePondMortalityForDate(
      pond,
      calendarToday,
      company?.timeZone,
    );
    
    const currentPopulation = harvestAdjustedMetrics.currentPopulation;
    const estBiomass = harvestAdjustedMetrics.currentBiomass;
    const sr = harvestAdjustedMetrics.adjustedSR.toFixed(1);
    const size = harvestAdjustedMetrics.latestMbw > 0 ? calculateSize(harvestAdjustedMetrics.latestMbw) : '0';
    const avgADG = calculateAverageSamplingAdg(pond, company?.timeZone);
    const lastADG = harvestAdjustedMetrics.adg;

    const totalFeed = harvestAdjustedMetrics.totalFeedConsumed || getTotalFeedData();
    
    const fcr = latestSampling 
      ? harvestAdjustedMetrics.adjustedFCR.toFixed(2) 
      : (harvestAdjustedMetrics.adjustedFCR > 0 
          ? harvestAdjustedMetrics.adjustedFCR.toFixed(2) 
          : '0.00'
        );
    
    const mortalityPieces = todayMortality.totalMortality;
    const mortalityWeight = todayMortality.totalMortalityWeight;
      
    const totalMortalityWeight = harvestAdjustedMetrics.totalMortalityWeight;

    const pondSamplingData = getPondSamplingData()
      .filter((s: Sampling) => 
        (getSamplingMbw(s) > 0 || Number(s.mortality) > 0 || Number(s.feed) > 0)
      )
      .sort((a: Sampling, b: Sampling) => 
        new Date(b.date).getTime() - new Date(a.date).getTime()
      );

    return {
      latestSampling,
      doc,
      totalMortality,
      currentPopulation,
      estBiomass,
      sr,
      size,
      lastADG,
      avgADG,
      totalFeed,
      fcr,
      mortalityPieces,
      mortalityWeight,
        totalMortalityWeight,
      pondSamplingData,
      feedBiomassInsight
    };
  }, [calendarToday, company?.timeZone, farmToday, pond, calculatePondMetricsWithHarvest]);

  const mbwLookup = useMemo(() => {
    if (!pond) return { sorted: [] as { date: string; mbw: number }[], fallback: 0 };
    const samplings = pond.samplings || [];
    const sorted = samplings
      .filter((s) => !isBaselineSampling(s) && getSamplingMbw(s) > 0)
      .map((s) => ({ date: s.date, mbw: getSamplingMbw(s) }))
      .sort((a, b) => a.date.localeCompare(b.date));
    const baseline = samplings.find(isBaselineSampling);
    const fallback = (baseline && getSamplingMbw(baseline) > 0)
      ? getSamplingMbw(baseline)
      : (pond.initialWeight || 0.5);
    return { sorted, fallback };
  }, [pond]);

  const currentCycleMortalityRecords = useMemo(() => {
    if (!pond) return [];
    const records = Array.isArray(pond.mortalityRecords) ? pond.mortalityRecords : [];
    const { sorted, fallback } = mbwLookup;
    const lookupMbwAtDate = (dateStr: string) => {
      let lo = 0;
      let hi = sorted.length - 1;
      let matched = -1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (sorted[mid].date <= dateStr) {
          matched = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }
      return matched >= 0 ? sorted[matched].mbw : fallback;
    };

    return records
      .filter((r) => !r.pondCycleId || r.pondCycleId === pond.pondCycleId || r.pondCycleId === pond.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .map((record) => {
        const mbw = record.mbwAtRecord || lookupMbwAtDate(record.date);
        const countNum = Number(record.count) || 0;
        const weightKg = mbw > 0 && countNum > 0 ? (countNum * mbw) / 1000 : null;
        const formattedDate = new Date(record.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
        return { record, weightKg, formattedDate };
      });
  }, [pond, mbwLookup]);

  const enrichedSamplingRows = useMemo(() => {
    const list = calculations?.pondSamplingData || [];
    return list.map((sample) => ({
      sample,
      formattedDate: new Date(sample.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
      feedName: sample.feedData?.inventoryFeedId ? (feedNameById.get(sample.feedData.inventoryFeedId) ?? 'Unknown Feed') : null,
    }));
  }, [calculations?.pondSamplingData, feedNameById]);

  const openEditModal = useCallback((sample: Sampling) => {
    if (!canRecordPondData || !pond || !isPondCycleActive(pond)) {
      Alert.alert(
        t.home.permissionDenied,
        !pond || !isPondCycleActive(pond) ? 'Ended cycles are read-only. Start a new cycle before adding or editing sampling data.' : t.home.onlyTechniciansCanEdit,
        [{ text: t.actions.confirm }]
      );
      return;
    }
    
    setSelectedSample(sample);
  }, [canRecordPondData, pond, t]);

  const handleStartNewCycle = useCallback(async () => {
    try {
      if (!pond || !canManagePonds || !canManageCycles) return;
      if (isEnterpriseTechnician && !activeFarmCycle) {
        Alert.alert(t.farmCycle.noActiveCycle, t.enterprise.ownerMustStartCycle);
        return;
      }
      const { density, docStart, plValue, plSupplier } = newCycleForm;

      if (!density || !docStart || !plValue || !plSupplier) {
        Alert.alert(t.messages.error, t.home.fillAllFields);
        return;
      }

      const initialPopulation = pond.pondArea * Number(density);
      const initialWeight = (parseFloat(plValue) || 0) / 10;
      const hasActiveCycleForPond = ponds.some((existingPond) =>
        existingPond.id !== pond.id &&
        isPondCycleActive(existingPond) &&
        getPhysicalPondKey(existingPond.pondName) === getPhysicalPondKey(pond.pondName)
      );

      if (hasActiveCycleForPond) {
        Alert.alert(t.messages.error, `${pond.pondName} already has an active cycle. End that pond first before starting another cycle for it.`);
        return;
      }

      const added = await addPond({
        id: Date.now().toString(),
        pondName: pond.pondName,
        pondArea: pond.pondArea,
        blockId: pond.blockId,
        blockName: pond.blockName,
        density: Number(density),
        initialPopulation,
        docStart,
        supplier: plSupplier,
        plSupplier,
        initialWeight,
        samplings: [],
        totalHarvestedBiomass: 0,
        totalHarvestedPopulation: 0,
        totalHarvestedFeed: 0,
        cycleStatus: 'active',
        cycleStartedAt: docStart,
        previousCyclePondId: pond.id,
        physicalPondId: pond.physicalPondId,
      });

      if (!added) {
        Alert.alert(t.messages.error, 'Could not start this pond. Sync the farm and check its physical pond link before trying again.');
        return;
      }

      setStartCycleVisible(false);
      setNewCycleForm({
        density: '',
        docStart: getFarmDateKey(new Date(), company?.timeZone),
        plValue: '',
        plSupplier: '',
      });
      router.push('/(tabs)' as any);
      Alert.alert(t.messages.success, `${pond.pondName} new cycle started.`);

    } catch (error) {
      Alert.alert(t.messages.error, getUserErrorMessage(error, t.messages.networkError));
    }
  }, [activeFarmCycle, addPond, canManageCycles, canManagePonds, company, isEnterpriseTechnician, newCycleForm, pond, ponds, router, t]);

  const closeEditModal = useCallback(() => {
    setSelectedSample(null);
  }, []);

  const handleSaveEdit = useCallback((sampleId: string, data: SamplingEdits) => {
    const currentPond = pond && getPondById(pond.id);
    if (!canRecordPondData || !currentPond || !isPondCycleActive(currentPond)) return false;
    if (!currentPond.samplings?.some((sample) => sample.id === sampleId)) return false;

    updateSampling(currentPond.id, sampleId, data);
    setPond(getPondById(currentPond.id) ?? currentPond);
    return true;
  }, [canRecordPondData, pond, updateSampling, getPondById]);

  const openEditMortalityModal = useCallback((record: MortalityRecord) => {
    if (!canRecordPondData || !pond || !isPondCycleActive(pond)) {
      Alert.alert(
        t.home.permissionDenied,
        !pond || !isPondCycleActive(pond)
          ? 'Ended cycles are read-only. Start a new cycle before adding or editing mortality data.'
          : t.home.onlyTechniciansCanEdit,
        [{ text: t.actions.confirm }]
      );
      return;
    }
    
    setSelectedMortalityRecord(record);
    setEditMortalityModalVisible(true);
  }, [canRecordPondData, pond, t]);

  const closeEditMortalityModal = useCallback(() => {
    setEditMortalityModalVisible(false);
    setSelectedMortalityRecord(null);
  }, []);

  const handleSaveMortalityEdit = useCallback((
    recordId: string,
    data: { count: number; observationType: MortalityObservationType; siponShift?: 'morning' | 'evening'; siphonedCount?: number; mortalCount?: number; notes?: string }
  ) => {
    if (!pond) return;

    updateMortalityRecord(pond.id, recordId, data);

    const updatedPond = getPondById(pond.id);
    if (updatedPond) {
      setPond(updatedPond);
    }
  }, [pond, updateMortalityRecord, getPondById]);

  const handleDeleteMortality = useCallback((record: MortalityRecord) => {
    if (!pond || !canRecordPondData || !isPondCycleActive(pond)) return;
    const formattedDate = new Date(record.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    const countText = record.observationType === 'none_observed' ? '0 pcs' : `${record.count} pcs`;
    Alert.alert(
      t.actions.delete,
      `${t.home.mortalityHistory}: ${formattedDate} (${countText})?`,
      [
        { text: t.actions.cancel, style: 'cancel' },
        {
          text: t.actions.delete,
          style: 'destructive',
          onPress: () => {
            deleteMortalityRecord(pond.id, record.id);
            const updatedPond = getPondById(pond.id);
            if (updatedPond) {
              setPond(updatedPond);
            }
          },
        },
      ]
    );
  }, [pond, canRecordPondData, deleteMortalityRecord, getPondById, t]);

  const handleDeleteSampling = useCallback((sample: Sampling) => {
    if (!pond || !canRecordPondData || !isPondCycleActive(pond)) return;
    const formattedDate = new Date(sample.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    Alert.alert(
      t.actions.delete,
      `${t.home.samplingData}: ${formattedDate} (MBW ${sample.mbw}g)?`,
      [
        { text: t.actions.cancel, style: 'cancel' },
        {
          text: t.actions.delete,
          style: 'destructive',
          onPress: () => {
            deleteSampling(pond.id, sample.id);
            const updatedPond = getPondById(pond.id);
            if (updatedPond) {
              setPond(updatedPond);
            }
          },
        },
      ]
    );
  }, [pond, canRecordPondData, deleteSampling, getPondById, t]);

  if (!pond || !calculations) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: t.actions.loading }} />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>{t.messages.loadingData}</Text>
        </View>
      </View>
    );
  }

  const {
    doc,
    totalMortality,
    currentPopulation,
    estBiomass,
    sr,
    size,
    lastADG,
    avgADG,
    totalFeed,
    fcr,
    mortalityPieces,
    mortalityWeight,
    totalMortalityWeight,
    pondSamplingData,
    feedBiomassInsight
  } = calculations;
  const isEnded = getPondCycleStatus(pond) === 'ended';
  const canEditRecords = canRecordPondData && isPondCycleActive(pond);
  const canUseOrson = hasFarmPermission(user, 'useOrson', company?.ownerId);
  const isIndonesian = currentLanguage === 'id';
  const visibleMortalityRows = currentCycleMortalityRecords.slice(0, visibleMortalityCount);
  const remainingMortalityCount = Math.max(0, currentCycleMortalityRecords.length - visibleMortalityRows.length);
  const visibleSamplingRows = enrichedSamplingRows.slice(0, visibleSamplingCount);
  const remainingSamplingCount = Math.max(0, enrichedSamplingRows.length - visibleSamplingRows.length);
  const latestLabStatus = pond.latestLabStatus;
  const waterQualityLabStatus = latestLabStatus?.byType?.water_quality
    ?? (latestLabStatus?.reportType === 'water_quality' || (!latestLabStatus?.reportType && !latestLabStatus?.byType) ? latestLabStatus : undefined);
  const planktonLabStatus = latestLabStatus?.byType?.plankton
    ?? (latestLabStatus?.reportType === 'plankton' ? latestLabStatus : undefined);
  const labStatusCards = [
    { key: 'water_quality', title: t.waterQuality.mineralQuality, icon: 'water-outline' as const, status: waterQualityLabStatus },
    { key: 'plankton', title: t.waterQuality.planktonQuality, icon: 'leaf-outline' as const, status: planktonLabStatus },
  ].filter((item) => item.status);

  return (
    <>
      <Stack.Screen 
        options={{
          title: pond.pondName,
          headerBackTitle: t.nav.ponds,
        }}
      />
      <StatusBar barStyle="dark-content" />
      <GestureHandlerRootView style={styles.container}>
        <ScrollView 
          style={[styles.scrollView, farmEdgeStyles.underHeaderScroll]}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ 
          paddingTop: FARM_HEADER_OVERLAP + 10,
          paddingBottom: Platform.OS === 'android' 
            ? Math.max(insets.bottom, 20) + 20 
            : 20 
        }}
        >
          <View style={styles.summaryCard}>
            {(isEnded || pond.cycleStartMode === 'midcycle') && (
              <View style={styles.statusRow}>
                <View style={styles.statusDetails}>
                  {isEnded && <Text style={styles.statusText}>{copy.ended}</Text>}
                  {pond.cycleStartMode === 'midcycle' && (
                    <Text style={styles.statusText}>{t.midcycleOnboarding.importedMidcycle}</Text>
                  )}
                </View>
                {isEnded && canManagePonds && canManageCycles && (
                  <TouchableOpacity accessibilityRole="button" style={styles.startCycleButton} onPress={() => setStartCycleVisible(true)}>
                    <Text style={styles.startCycleButtonText}>{copy.startNewCycle}</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
            <View style={[styles.summaryRow, !isEnded && pond.cycleStartMode !== 'midcycle' && styles.firstSummaryRow]}>
              <DataRow summary label={copy.ageDoc} value={doc} unit={copy.days} />
              <DataRow summary label={copy.estimatedBiomass} value={estBiomass.toLocaleString(currentLanguage, { maximumFractionDigits: 1 })} unit="kg" />
            </View>
            <View style={styles.summaryRow}>
              <DataRow summary label={copy.averageDailyGrowth} value={lastADG.toFixed(2)} unit={`g/${copy.days}`} />
              <DataRow summary label={copy.survivalRate} value={`${sr}%`} />
            </View>
            {canUseOrson && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isIndonesian ? 'Tanya Orson tentang kolam ini' : 'Ask Orson about this pond'}
                style={styles.askOrsonPondButton}
                onPress={() => router.push(buildOrsonMobileRoute({
                  pondId: pond.id,
                  prompt: isIndonesian
                    ? `Tinjau kondisi ${pond.pondName} (DOC ${doc}) berdasarkan data air, pakan, sampling, dan mortalitas terbaru. Apa yang harus saya cek berikutnya?`
                    : `Review ${pond.pondName} (DOC ${doc}) using the latest saved water, feed, sampling, and mortality records. What should I check next?`,
                }))}
              >
                <Ionicons name="chatbubble-ellipses-outline" size={16} color={farmSurfaceColors.primary} />
                <Text style={styles.askOrsonPondButtonText}>
                  {isIndonesian ? 'Tanya Orson tentang kolam ini' : 'Ask Orson about this pond'}
                </Text>
                <Ionicons name="chevron-forward" size={15} color={farmSurfaceColors.primary} />
              </TouchableOpacity>
            )}
          </View>

          {feedBiomassInsight?.latest && (
            <View style={styles.feedInsightStrip}>
              <View style={styles.feedInsightIcon}>
                <Ionicons name="analytics-outline" size={18} color={farmSurfaceColors.warningText} />
              </View>
              <View style={styles.feedInsightContent}>
                <Text style={styles.feedInsightTitle}>{copy.feedReview}</Text>
                <Text style={styles.feedInsightText}>
                  {copy.feedDifference.replace('{{count}}', String(feedBiomassInsight.requiredRecords))}
                </Text>
                <View style={styles.feedInsightStats}>
                  <Text style={styles.feedInsightStat}>{copy.records} {feedBiomassInsight.latest.recordBiomassKg.toFixed(1)} kg</Text>
                  <Text style={styles.feedInsightStat}>{copy.feedEstimate} {feedBiomassInsight.latest.feedBasedBiomassKg.toFixed(1)} kg</Text>
                  <Text style={styles.feedInsightStat}>{feedBiomassInsight.latest.differencePercent.toFixed(0)}% {copy.difference}</Text>
                </View>
              </View>
            </View>
          )}

          <PondGrowthChart pond={pond} timeZone={company?.timeZone} copy={copy} docLabel={t.shrimp.doc} locale={currentLanguage} />

          {/* Segmented History Switcher */}
          <View style={styles.segmentedControl}>
            <TouchableOpacity
              style={[styles.segmentButton, activeHistoryTab === 'sampling' && styles.segmentButtonActive]}
              onPress={() => setActiveHistoryTab('sampling')}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeHistoryTab === 'sampling' }}
              activeOpacity={0.8}
            >
              <Text style={[styles.segmentText, activeHistoryTab === 'sampling' && styles.segmentTextActive]}>
                {t.home.samplingHistory}
              </Text>
              <View style={[styles.segmentBadge, activeHistoryTab === 'sampling' && styles.segmentBadgeActive]}>
                <Text style={[styles.segmentBadgeText, activeHistoryTab === 'sampling' && styles.segmentBadgeTextActive]}>
                  {pondSamplingData.length}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.segmentButton, activeHistoryTab === 'mortality' && styles.segmentButtonActive]}
              onPress={() => setActiveHistoryTab('mortality')}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeHistoryTab === 'mortality' }}
              activeOpacity={0.8}
            >
              <Text style={[styles.segmentText, activeHistoryTab === 'mortality' && styles.segmentTextActive]}>
                {t.home.mortalityHistory}
              </Text>
              <View style={[styles.segmentBadge, activeHistoryTab === 'mortality' && styles.segmentBadgeActive]}>
                <Text style={[styles.segmentBadgeText, activeHistoryTab === 'mortality' && styles.segmentBadgeTextActive]}>
                  {currentCycleMortalityRecords.length}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {activeHistoryTab === 'mortality' ? (
            <>
              {/* Mortality Overview Card */}
              <View style={styles.mortalitySummaryCard}>
                <View style={styles.mortalitySummaryCol}>
                  <Text style={styles.mortalitySummaryLabel}>{t.home.todayMortality}</Text>
                  <Text style={styles.mortalitySummaryValue}>
                    {mortalityPieces.toLocaleString()} <Text style={styles.mortalitySummaryUnit}>pcs</Text>
                  </Text>
                  <Text style={styles.mortalitySummarySub}>
                    {mortalityWeight > 0 ? `${mortalityWeight.toFixed(2)} kg` : '0 kg'}
                  </Text>
                </View>
                <View style={styles.mortalitySummaryDivider} />
                <View style={styles.mortalitySummaryCol}>
                  <Text style={styles.mortalitySummaryLabel}>{t.home.total} {t.shrimp.mortality}</Text>
                  <Text style={styles.mortalitySummaryValue}>
                    {totalMortality.toLocaleString()} <Text style={styles.mortalitySummaryUnit}>pcs</Text>
                  </Text>
                  <Text style={styles.mortalitySummarySub}>
                    {totalMortalityWeight > 0 ? `${totalMortalityWeight.toFixed(2)} kg` : '0 kg'}
                  </Text>
                </View>
              </View>

              {/* Clean Mortality Activity List */}
              {currentCycleMortalityRecords.length === 0 ? (
                <View style={styles.emptyMortalityCard}>
                  <Text style={styles.emptyMortalityText}>{t.home.noMortalityRecords}</Text>
                </View>
              ) : (
                <View style={styles.mortalityListCard}>
                  {visibleMortalityRows.map(({ record, weightKg, formattedDate }, index) => (
                    <MortalityHistoryRow
                      key={record.id || `${record.date}-${index}`}
                      record={record}
                      formattedDate={formattedDate}
                      weightKg={weightKg}
                      isLast={index === visibleMortalityRows.length - 1 && remainingMortalityCount === 0}
                      canEdit={canEditRecords}
                      editAccessibilityLabel={`${t.actions.edit} ${t.home.mortalityHistory} · ${record.date}`}
                      deleteLabel={t.actions.delete}
                      onEdit={openEditMortalityModal}
                      onDelete={handleDeleteMortality}
                    />
                  ))}
                  {remainingMortalityCount > 0 && (
                    <TouchableOpacity
                      style={styles.showMoreButton}
                      onPress={() => setVisibleMortalityCount((count) => count + HISTORY_PAGE_SIZE)}
                      accessibilityRole="button"
                    >
                      <Text style={styles.showMoreButtonText}>
                        Show more ({remainingMortalityCount} remaining)
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </>
          ) : (
            /* Sampling History List */
            pondSamplingData.length === 0 ? (
              <View style={styles.emptyMortalityCard}>
                <Text style={styles.emptyMortalityText}>{t.messages.dataNotFound}</Text>
              </View>
            ) : (
              <View style={styles.mortalityListCard}>
                {visibleSamplingRows.map(({ sample, formattedDate, feedName }, index) => (
                  <SamplingHistoryRow
                    key={sample.id || `${sample.date}-${index}`}
                    sample={sample}
                    formattedDate={formattedDate}
                    feedName={feedName}
                    isLast={index === visibleSamplingRows.length - 1 && remainingSamplingCount === 0}
                    canEdit={canEditRecords}
                    editAccessibilityLabel={`${t.actions.edit} ${t.home.samplingHistory} · ${sample.date}`}
                    deleteLabel={t.actions.delete}
                    onEdit={openEditModal}
                    onDelete={handleDeleteSampling}
                  />
                ))}
                {remainingSamplingCount > 0 && (
                  <TouchableOpacity
                    style={styles.showMoreButton}
                    onPress={() => setVisibleSamplingCount((count) => count + HISTORY_PAGE_SIZE)}
                    accessibilityRole="button"
                  >
                    <Text style={styles.showMoreButtonText}>
                      Show more ({remainingSamplingCount} remaining)
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )
          )}

          <View style={styles.labStatusCard}>
            <View style={styles.labStatusHeader}>
              <View style={styles.labStatusTitleRow}>
                <Ionicons name="flask-outline" size={18} color={farmSurfaceColors.secondaryText} />
                <Text style={styles.labStatusTitle}>{t.waterQuality.labReports}</Text>
              </View>
              {canUseOrson && labStatusCards.length > 0 && (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isIndonesian ? 'Tanya Orson tentang hasil lab' : 'Ask Orson about lab results'}
                  style={styles.askOrsonLabChip}
                  onPress={() => router.push(buildOrsonMobileRoute({
                    pondId: pond.id,
                    prompt: isIndonesian
                      ? `Tafsirkan hasil lab terbaru untuk ${pond.pondName} dan jelaskan risiko atau tindakan pengecekan selanjutnya.`
                      : `Interpret the latest lab results for ${pond.pondName} and explain what to check next.`,
                  }))}
                >
                  <Ionicons name="chatbubble-ellipses-outline" size={13} color={farmSurfaceColors.primary} />
                  <Text style={styles.askOrsonLabChipText}>{isIndonesian ? 'Tanya Orson' : 'Ask Orson'}</Text>
                </TouchableOpacity>
              )}
            </View>
            {labStatusCards.length === 0 ? (
              <View style={styles.labStatusEmpty}>
                <Text style={styles.labStatusIssue}>{t.waterQuality.noConfirmedLabWarning}</Text>
              </View>
            ) : (
              <View style={styles.labStatusGrid}>
                {labStatusCards.map((item) => {
                  const statusStyle = getLabStatusStyle(item.status?.status, {
                    critical: t.waterQuality.statusCritical,
                    warning: t.waterQuality.statusWarning,
                    watch: t.waterQuality.statusWatch,
                    good: t.waterQuality.statusGood,
                  });
                  return (
                    <View key={item.key} style={styles.labStatusTypeCard}>
                      <View style={styles.labStatusTypeHeader}>
                        <View style={styles.labStatusTitleRow}>
                          <Ionicons name={item.icon} size={16} color={farmSurfaceColors.secondaryText} />
                          <Text style={styles.labStatusTypeTitle}>{item.title}</Text>
                        </View>
                        <View style={[styles.labStatusBadge, { backgroundColor: statusStyle.bg }]}>
                          <Ionicons name={statusStyle.icon} size={13} color={statusStyle.color} />
                          <Text style={[styles.labStatusBadgeText, { color: statusStyle.color }]}>{statusStyle.label}</Text>
                        </View>
                      </View>
                      <Text style={styles.labStatusIssue}>{item.status?.mainIssue || t.waterQuality.noConfirmedLabWarning}</Text>
                      {item.status?.sampleDate && (
                        <Text style={styles.labStatusDate}>
                          {t.waterQuality.lastLab}: {new Date(item.status.sampleDate).toLocaleDateString()}
                        </Text>
                      )}
                      {item.status?.keyRisks && item.status.keyRisks.length > 0 && (
                        <View style={styles.labStatusList}>
                          {item.status.keyRisks.slice(0, 2).map((risk, index) => (
                            <Text key={`${item.key}-${risk}-${index}`} style={styles.labStatusListItem}>• {risk}</Text>
                          ))}
                        </View>
                      )}
                      {item.status?.recommendations?.[0] && (
                        <View style={styles.labStatusRecommendation}>
                          <Text style={styles.labStatusRecommendationTitle}>{t.waterQuality.recommendedAction}</Text>
                          <Text style={styles.labStatusRecommendationText}>{item.status.recommendations[0]}</Text>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          <View style={styles.detailsBubble}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>{copy.detailedMetrics}</Text>
            <View style={styles.columnContainer}>
              <View style={styles.column}>
                <Text style={styles.detailGroupTitle}>{copy.biologicalAndFeed}</Text>
                <DataRow label={copy.currentPopulation} value={currentPopulation.toLocaleString(currentLanguage)} unit={copy.pieces} />
                <DataRow label={copy.currentSize} value={size} unit={`${copy.pieces}/kg`} />
                <DataRow label={copy.totalFeedUsed} value={totalFeed.toFixed(1)} unit="kg" />
                <DataRow label={copy.fcrEstimated} value={fcr} />
                <DataRow label={`${t.home.average} ${t.shrimp.adg}`} value={avgADG.toFixed(2)} unit={`g/${copy.days}`} />
                {(pond.totalHarvestedBiomass || 0) > 0 && (
                  <DataRow label={t.shrimp.harvested} value={(pond.totalHarvestedBiomass || 0).toFixed(1)} unit="kg" />
                )}
              </View>
              <View style={styles.column}>
                <Text style={styles.detailGroupTitle}>{copy.pondSpecifications}</Text>
                <DataRow label={copy.totalArea} value={pond.pondArea?.toLocaleString(currentLanguage) ?? '—'} unit="m²" />
                <DataRow label={copy.targetDensity} value={pond.density} unit="PL/m²" />
                <DataRow label={`${t.home.total} ${t.shrimp.population}`} value={pond.initialPopulation?.toLocaleString(currentLanguage) ?? '—'} unit={copy.pieces} />
                <DataRow label={copy.plSupplier} value={getPondPlSupplier(pond)} />
              </View>
            </View>
          </View>
        </ScrollView>

        {selectedSample && (
          <EditSamplingModal
            key={selectedSample.id}
            sample={selectedSample}
            title={copy.editSampling}
            onClose={closeEditModal}
            onSave={handleSaveEdit}
          />
        )}
        <EditMortalityModal
          visible={editMortalityModalVisible}
          record={selectedMortalityRecord}
          onClose={closeEditMortalityModal}
          onSave={handleSaveMortalityEdit}
        />
        <Modal visible={startCycleVisible} animationType="slide" transparent onRequestClose={() => setStartCycleVisible(false)}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.editModalContainer}
          >
            <View style={styles.editModalContent}>
              <View style={styles.editModalHeader}>
                <Text style={styles.editModalTitle}>Start New Cycle</Text>
                <TouchableOpacity onPress={() => setStartCycleVisible(false)} style={styles.closeButton} accessibilityRole="button" accessibilityLabel={t.actions.cancel}>
                  <Ionicons name="close" size={24} color={farmSurfaceColors.secondaryText} />
                </TouchableOpacity>
              </View>
              <ScrollView
                style={styles.editModalScrollView}
                contentContainerStyle={styles.editModalScrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                nestedScrollEnabled={true}
                bounces={false}
              >
                <Text style={styles.cycleHint}>{pond.pondName} and {pond.pondArea.toLocaleString()} m² will be reused. Enter new stocking details for this cycle.</Text>
                <EditInputField label={t.forms.density} value={newCycleForm.density} onChangeText={(value) => setNewCycleForm(prev => ({ ...prev, density: value }))} keyboardType="numeric" />
                <View style={styles.editInputContainer}>
                  <AppDatePicker
                    label={t.forms.startDate}
                    value={newCycleForm.docStart}
                    onChange={(date) => setNewCycleForm((prev) => ({
                      ...prev,
                      docStart: getFarmDateKey(date, company?.timeZone),
                    }))}
                    cancelLabel={t.actions.cancel}
                    confirmLabel={t.actions.confirm}
                  />
                </View>
                <EditInputField label={t.forms.plValue} value={newCycleForm.plValue} onChangeText={(value) => setNewCycleForm(prev => ({ ...prev, plValue: value }))} keyboardType="numeric" />
                <EditInputField label="PL Supplier" value={newCycleForm.plSupplier} onChangeText={(value) => setNewCycleForm(prev => ({ ...prev, plSupplier: value }))} />
              </ScrollView>
              <View style={styles.editButtonContainer}>
                <TouchableOpacity style={styles.editCancelButton} onPress={() => setStartCycleVisible(false)}>
                  <Text style={styles.editCancelText}>{t.actions.cancel}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.editSaveButton} onPress={handleStartNewCycle}>
                  <Text style={styles.editSaveText}>Start Cycle</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </GestureHandlerRootView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: farmSurfaceColors.background },
  scrollView: { flex: 1, paddingHorizontal: 14 },
  summaryCard: { marginBottom: 12, borderRadius: 15, borderWidth: 1, borderColor: farmSurfaceColors.border, backgroundColor: farmSurfaceColors.card },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 12, paddingVertical: 7 },
  statusDetails: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  statusText: { color: farmSurfaceColors.secondaryText, fontWeight: '700', fontSize: 11 },
  startCycleButton: { minHeight: 44, justifyContent: 'center', borderRadius: 10, paddingHorizontal: 12, backgroundColor: farmSurfaceColors.primary },
  startCycleButtonText: { color: farmSurfaceColors.onPrimary, fontSize: 12, fontWeight: '700' },
  firstSummaryRow: { borderTopWidth: 0 },
  summaryRow: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: farmSurfaceColors.border },
  summaryItem: { flex: 1, minWidth: 0, paddingVertical: 8, paddingHorizontal: 12, gap: 2 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: farmSurfaceColors.text, marginBottom: 10 },
  detailsBubble: { backgroundColor: farmSurfaceColors.card, borderRadius: 15, padding: 12, borderWidth: 1, borderColor: farmSurfaceColors.border, marginBottom: 12 },
  columnContainer: { flexDirection: 'row', gap: 12 },
  column: { flex: 1, minWidth: 0 },
  detailGroupTitle: { color: farmSurfaceColors.text, fontSize: 12, fontWeight: '800', marginBottom: 8 },
  dataRow: { marginBottom: 8, gap: 1 },
  dataLabel: { fontSize: 11, color: farmSurfaceColors.secondaryText, fontWeight: '500' },
  dataValue: { fontSize: 14, color: farmSurfaceColors.text, fontWeight: '700' },
  summaryValue: { fontSize: 20, fontWeight: '800' },
  dataUnit: { fontSize: 11, color: farmSurfaceColors.secondaryText, fontWeight: '500' },
  feedInsightStrip: { flexDirection: 'row', gap: 12, backgroundColor: farmSurfaceColors.warningSurface, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: farmSurfaceColors.warningBorder, marginBottom: 12 },
  feedInsightIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: farmSurfaceColors.warningInset, alignItems: 'center', justifyContent: 'center' },
  feedInsightContent: { flex: 1, gap: 5 },
  feedInsightTitle: { color: farmSurfaceColors.warningText, fontSize: 14, fontWeight: '900' },
  feedInsightText: { color: farmSurfaceColors.warningText, fontSize: 12, fontWeight: '700', lineHeight: 17 },
  feedInsightStats: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  feedInsightStat: { color: farmSurfaceColors.warningText, fontSize: 11, fontWeight: '900', backgroundColor: farmSurfaceColors.warningInset, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  labStatusCard: { backgroundColor: farmSurfaceColors.card, borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: farmSurfaceColors.border, elevation: 3 },
  labStatusHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 10 },
  labStatusTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  labStatusTitle: { color: farmSurfaceColors.text, fontSize: 15, fontWeight: '900' },
  labStatusGrid: { gap: 10 },
  labStatusTypeCard: { backgroundColor: farmSurfaceColors.inset, borderRadius: 14, padding: 13, borderWidth: 1, borderColor: farmSurfaceColors.border },
  labStatusTypeHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 8 },
  labStatusTypeTitle: { color: farmSurfaceColors.text, fontSize: 13, fontWeight: '900' },
  labStatusEmpty: { backgroundColor: farmSurfaceColors.inset, borderRadius: 14, padding: 13, borderWidth: 1, borderColor: farmSurfaceColors.border },
  labStatusBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  labStatusBadgeText: { fontSize: 11, fontWeight: '900' },
  labStatusIssue: { color: farmSurfaceColors.text, fontSize: 14, fontWeight: '800', lineHeight: 21 },
  labStatusDate: { color: farmSurfaceColors.secondaryText, fontSize: 12, fontWeight: '700', marginTop: 6 },
  labStatusList: { marginTop: 10, gap: 4 },
  labStatusListItem: { color: farmSurfaceColors.secondaryText, fontSize: 13, fontWeight: '700', lineHeight: 19 },
  labStatusRecommendation: { marginTop: 12, backgroundColor: farmSurfaceColors.inset, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: farmSurfaceColors.border },
  labStatusRecommendationTitle: { color: farmSurfaceColors.text, fontSize: 11, fontWeight: '900', marginBottom: 4, textTransform: 'uppercase' },
  labStatusRecommendationText: { color: farmSurfaceColors.secondaryText, fontSize: 13, fontWeight: '700', lineHeight: 19 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: farmSurfaceColors.secondaryText, fontSize: 16 },
  samplingContainer: { marginBottom: 20 },
  samplingRow: { flexDirection: 'row', alignItems: 'center', padding: 14, backgroundColor: farmSurfaceColors.card, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: farmSurfaceColors.border },
  samplingData: { flex: 1 },
  samplingDate: { fontWeight: 'bold', color: farmSurfaceColors.text },
  samplingValue: { color: farmSurfaceColors.secondaryText, fontSize: 12 },
  editButton: { padding: 8, backgroundColor: farmSurfaceColors.control, borderRadius: 8, borderWidth: 1, borderColor: farmSurfaceColors.border },
  
  // MODAL STYLES
  samplingModalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  samplingModalContent: { maxHeight: '100%', padding: 16, borderWidth: 1, borderColor: farmSurfaceColors.border },
  samplingModalHeader: { marginBottom: 12 },
  samplingInputRow: { flexDirection: 'row', gap: 12 },
  samplingInputColumn: { flex: 1, minWidth: 0 },
  editModalContainer: { flex: 1, backgroundColor: farmSurfaceColors.modalBackdrop, justifyContent: 'center', alignItems: 'center', padding: 20 },
  editModalContent: { backgroundColor: farmSurfaceColors.card, borderRadius: 20, width: '100%', maxWidth: 400, maxHeight: '85%', padding: 24 },
  editModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  editModalTitle: { flex: 1, marginRight: 8, fontSize: 20, fontWeight: 'bold', color: farmSurfaceColors.text },
  editModalScrollView: { flexGrow: 0, flexShrink: 1 },
  editModalScrollContent: { paddingBottom: 12 },
  closeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: farmSurfaceColors.control },
  editInputContainer: { marginBottom: 16 },
  editInputLabel: { color: farmSurfaceColors.text, fontSize: 14, fontWeight: '600', marginBottom: 8 },
  editInput: { borderWidth: 1, borderColor: farmSurfaceColors.border, padding: 12, borderRadius: 8, backgroundColor: farmSurfaceColors.inset, color: farmSurfaceColors.text },
  cycleHint: { color: farmSurfaceColors.secondaryText, fontSize: 13, lineHeight: 18, marginBottom: 16 },
  editButtonContainer: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 8 },
  editCancelButton: { flex: 1, minHeight: 44, backgroundColor: farmSurfaceColors.control, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: farmSurfaceColors.border, alignItems: 'center' },
  editCancelText: { color: farmSurfaceColors.text, fontWeight: 'bold' },
  editSaveButton: { flex: 1, minHeight: 44, padding: 12, borderRadius: 8, backgroundColor: farmSurfaceColors.primary, alignItems: 'center' },
  editSaveText: { color: farmSurfaceColors.onPrimary, fontWeight: 'bold' },
  inputContainer: { marginBottom: 16 },
  inputLabel: { color: farmSurfaceColors.text, fontSize: 14, fontWeight: '600', marginBottom: 8 },
  input: { borderWidth: 1, borderColor: farmSurfaceColors.border, padding: 12, borderRadius: 8, backgroundColor: farmSurfaceColors.inset, color: farmSurfaceColors.text },
  inputHint: { color: farmSurfaceColors.text, fontSize: 12, marginTop: 4, fontStyle: 'italic' },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: farmSurfaceColors.inset,
    borderRadius: 14,
    padding: 4,
    marginBottom: 14,
    marginTop: 16,
    gap: 4,
  },
  segmentButton: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 11,
    gap: 6,
  },
  segmentButtonActive: {
    backgroundColor: farmSurfaceColors.selected,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: farmSurfaceColors.secondaryText,
  },
  segmentTextActive: {
    color: farmSurfaceColors.text,
    fontWeight: '800',
  },
  segmentBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 999,
    backgroundColor: farmSurfaceColors.card,
  },
  segmentBadgeActive: {
    backgroundColor: farmSurfaceColors.card,
  },
  segmentBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: farmSurfaceColors.secondaryText,
  },
  segmentBadgeTextActive: {
    color: farmSurfaceColors.text,
  },
  mortalitySummaryCard: {
    flexDirection: 'row',
    backgroundColor: farmSurfaceColors.card,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    marginBottom: 12,
    alignItems: 'center',
  },
  mortalitySummaryCol: {
    flex: 1,
    alignItems: 'center',
  },
  mortalitySummaryDivider: {
    width: 1,
    height: '70%',
    backgroundColor: farmSurfaceColors.inset,
  },
  mortalitySummaryLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: farmSurfaceColors.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: 4,
    textAlign: 'center',
  },
  mortalitySummaryValue: {
    fontSize: 16,
    fontWeight: '800',
    color: farmSurfaceColors.text,
    textAlign: 'center',
  },
  mortalitySummaryUnit: {
    fontSize: 12,
    fontWeight: '500',
    color: farmSurfaceColors.secondaryText,
  },
  mortalitySummarySub: {
    fontSize: 11,
    fontWeight: '600',
    color: farmSurfaceColors.secondaryText,
    marginTop: 2,
    textAlign: 'center',
  },
  mortalityListCard: {
    backgroundColor: farmSurfaceColors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    marginBottom: 20,
    overflow: 'hidden',
  },
  mortalityItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: farmSurfaceColors.card,
  },
  mortalityItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: farmSurfaceColors.border,
  },
  mortalityItemLeft: {
    flex: 1,
    marginRight: 12,
  },
  mortalityItemDate: {
    fontSize: 13,
    fontWeight: '700',
    color: farmSurfaceColors.text,
  },
  mortalityItemNote: {
    fontSize: 12,
    fontWeight: '500',
    color: farmSurfaceColors.secondaryText,
    fontStyle: 'italic',
    marginTop: 3,
  },
  mortalityItemRight: {
    alignItems: 'flex-end',
  },
  mortalityCountBig: {
    fontSize: 14,
    fontWeight: '800',
  },
  countLoss: {
    color: farmSurfaceColors.text,
  },
  countNone: {
    color: '#16a34a',
  },
  mortalityWeightSub: {
    fontSize: 11,
    fontWeight: '600',
    color: farmSurfaceColors.secondaryText,
    marginTop: 2,
  },
  emptyMortalityCard: {
    backgroundColor: farmSurfaceColors.card,
    borderRadius: 14,
    padding: 24,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    marginBottom: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyMortalityTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: farmSurfaceColors.text,
    marginBottom: 2,
  },
  emptyMortalityText: {
    fontSize: 12,
    fontWeight: '500',
    color: farmSurfaceColors.secondaryText,
    textAlign: 'center',
  },
  samplingItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: farmSurfaceColors.card,
  },
  samplingItemLeft: {
    flex: 1,
  },
  samplingItemDate: {
    fontSize: 13,
    fontWeight: '700',
    color: farmSurfaceColors.text,
    marginBottom: 3,
  },
  samplingMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  samplingMetricTag: {
    fontSize: 12,
    color: farmSurfaceColors.secondaryText,
    fontWeight: '500',
  },
  samplingMetricBold: {
    fontWeight: '700',
    color: farmSurfaceColors.text,
  },
  samplingMetricDivider: {
    fontSize: 10,
    color: farmSurfaceColors.secondaryText,
  },
  samplingMetricTagLoss: {
    fontSize: 12,
    fontWeight: '700',
    color: '#dc2626',
  },
  samplingFeedName: {
    fontSize: 11,
    color: farmSurfaceColors.secondaryText,
    marginTop: 3,
    fontStyle: 'italic',
  },
  samplingEditBtn: {
    padding: 7,
    backgroundColor: farmSurfaceColors.control,
    borderRadius: 8,
    marginLeft: 10,
  },
  obsTypeSelector: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
  },
  obsTypePill: {
    flex: 1,
    minHeight: 44,
    paddingVertical: 9,
    paddingHorizontal: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    backgroundColor: farmSurfaceColors.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  obsTypePillActive: {
    borderColor: farmSurfaceColors.selected,
    backgroundColor: farmSurfaceColors.selected,
  },
  obsTypePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: farmSurfaceColors.secondaryText,
    textAlign: 'center',
  },
  obsTypePillTextActive: {
    color: farmSurfaceColors.text,
  },
  swipeDeleteButton: {
    width: 76,
    backgroundColor: farmSurfaceColors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  swipeDeleteText: {
    color: farmSurfaceColors.onPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  showMoreButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: farmSurfaceColors.border,
    backgroundColor: farmSurfaceColors.inset,
  },
  showMoreButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: farmSurfaceColors.text,
  },
  editInputMultiline: {
    minHeight: 64,
    textAlignVertical: 'top',
    paddingTop: 8,
  },
  askOrsonPondButton: {
    marginTop: 10,
    minHeight: 42,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: farmSurfaceColors.ice,
    borderWidth: 1,
    borderColor: '#c8dfee',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  askOrsonPondButtonText: {
    flex: 1,
    color: farmSurfaceColors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  askOrsonLabChip: {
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
  askOrsonLabChipText: {
    color: farmSurfaceColors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
});
