import { useFarmListState } from '../components/FarmListState';
import { FARM_HEADER_OVERLAP, farmEdgeStyles } from '../components/FarmEdgeGradient';
import FarmModalBackdrop from '../components/FarmModalBackdrop';
import FarmFormActions from '../components/FarmFormActions';
import FarmCompactFilter from '../components/FarmCompactFilter';
import FeedMixStock from '../../features/feed-mixes/FeedMixStock';
import { feedMixCopy } from '../../features/feed-mixes/feedMixCopy';
import FarmPageHeader, { FarmHeaderButton, farmPageStyles } from '../components/FarmPageHeader';
import { farmSurfaceColors } from '../../constants/Colors';
import { getUserErrorMessage } from '../../shared/userError';
import { AppAlert as Alert } from '../../components/alerts/appAlert';
import { useSaveOperation } from '../../shared/useSaveOperation';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';
import { useAuth } from '../../context/AuthContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { calculateTreatmentDoseLiters } from '../../shared/treatmentMix';
import {
  type Additive,
  type TreatmentMixComponent,
  useFeedAdditiveStore,
} from '../store/feedAdditiveStore';
import { isPondCycleActive, usePondStore } from '../store/pondStore';

type ModalMode = 'create' | 'use' | null;

const parsePositiveNumber = (value: string) => {
  const parsed = Number(value.replace(',', '.'));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};

const errorMessage = (error: unknown, fallback: string) => getUserErrorMessage(error, fallback);
const interpolate = (template: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((result, [key, value]) => result.replace(`{{${key}}}`, String(value)), template);

export default function TreatmentMixesScreen({ embedded = false }: { embedded?: boolean }) {
  const router = useRouter();
  const { company } = useAuth();
  const { formatCurrency } = useCurrency();
  const { t, currentLanguage } = useLanguage();
  const mixT = t.inventory.treatmentMix;
  const [mixType, setMixType] = useState<'treatment' | 'feed'>('treatment');
  const {
    additives: rawAdditives,
    feeds, feedLoad, additiveLoad, currentCompanyId, retryInventory,
    initializeForCompany,
    createTreatmentMix,
    makeTreatmentMixBatch,
    useTreatmentMix: applyTreatmentMix,
  } = useFeedAdditiveStore(
    useShallow((state) => ({
      additives: state.additives,
      feeds: state.feeds,
      feedLoad: state.feedLoad,
      additiveLoad: state.additiveLoad,
      currentCompanyId: state.currentCompanyId,
      retryInventory: state.retryInventory,
      initializeForCompany: state.initializeForCompany,
      createTreatmentMix: state.createTreatmentMix,
      makeTreatmentMixBatch: state.makeTreatmentMixBatch,
      useTreatmentMix: state.useTreatmentMix,
    })),
  );
  const ponds = usePondStore((state) => state.ponds);
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [selectedMix, setSelectedMix] = useState<Additive | null>(null);
  const [name, setName] = useState('');
  const [yieldLiters, setYieldLiters] = useState('');
  const [notes, setNotes] = useState('');
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [pondId, setPondId] = useState('');
  const [ppm, setPpm] = useState('');
  const { save } = useSaveOperation();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!company?.id || embedded) return;
    return initializeForCompany(company.id, company.timeZone);
  }, [company?.id, company?.timeZone, embedded, initializeForCompany]);

  const additives = useMemo(
    () => rawAdditives.filter((item) => item.inventoryKind !== 'treatmentMix' && !item.archived),
    [rawAdditives],
  );
  const mixes = useMemo(
    () => rawAdditives.filter((item) => item.inventoryKind === 'treatmentMix' && !item.archived),
    [rawAdditives],
  );
  const sameFarm = !!company?.id && currentCompanyId === company.id;
  const load = mixType === 'feed' ? feedLoad : additiveLoad;
  const hasMixes = mixType === 'feed' ? feeds.some(item => item.inventoryKind === 'feedMix' && !item.archived) : mixes.length > 0;
  const list = useFarmListState('stock', sameFarm && hasMixes, {
    ready: sameFarm && load === 'ready',
    failed: sameFarm && load === 'failed',
    retry: retryInventory,
  });
  const activePonds = useMemo(() => ponds.filter(isPondCycleActive), [ponds]);
  const selectedPond = activePonds.find((pond) => pond.id === pondId);
  const dose = useMemo(() => {
    const parsedPpm = parsePositiveNumber(ppm);
    if (!selectedPond || parsedPpm <= 0 || selectedPond.pondArea <= 0) return null;
    return calculateTreatmentDoseLiters(selectedPond.pondArea, parsedPpm);
  }, [ppm, selectedPond]);

  const resetModal = () => {
    if (save.busy) return;
    save.reset();
    setModalMode(null);
    setSelectedMix(null);
    setName('');
    setYieldLiters('');
    setNotes('');
    setQuantities({});
    setPondId('');
    setPpm('');
    setSaving(false);
  };

  const createMix = async () => {
    const finalYield = parsePositiveNumber(yieldLiters);
    const components: TreatmentMixComponent[] = additives.flatMap((additive) => {
      const quantity = parsePositiveNumber(quantities[additive.id] || '');
      return quantity > 0 ? [{
        additiveId: additive.id,
        additiveName: additive.additiveName,
        quantity,
        unit: additive.unit || 'kg',
      }] : [];
    });
    if (!name.trim()) return Alert.alert(mixT.missingName, mixT.missingNameMessage);
    if (finalYield <= 0) return Alert.alert(mixT.missingVolume, mixT.missingVolumeMessage);
    if (components.length === 0) return Alert.alert(mixT.missingIngredients, mixT.missingIngredientsMessage);

    if (!save.acquire()) return;
    setSaving(true);
    try {
      await createTreatmentMix({ name, yieldLiters: finalYield, components, notes, operationId: save.id(`mix:${company?.id}`) });
      save.complete();
      save.release();
      resetModal();
      Alert.alert(mixT.created, mixT.createdMessage);
    } catch (error) {
      Alert.alert(mixT.createFailed, errorMessage(error, mixT.unknownError));
      setSaving(false);
    }
    finally { save.release(); setSaving(false); }
  };

  const makeBatch = (mix: Additive) => {
    const recipe = mix.treatmentMixRecipe;
    if (!recipe) return;
    const requirements = recipe.components.map((item) => `${item.quantity} ${item.unit} ${item.additiveName}`).join('\n');
    Alert.alert(
      `${mixT.makeBatch}: ${recipe.yieldLiters} L ${mix.additiveName}?`,
      requirements,
      [
        { text: mixT.cancel, style: 'cancel' },
        {
          text: mixT.makeBatch,
          onPress: async () => {
            if (!save.acquire()) return;
            setSaving(true);
            try {
              await makeTreatmentMixBatch(mix.id, save.id(`batch:${mix.id}`));
              save.complete();
              Alert.alert(mixT.batchCreated, interpolate(mixT.batchAdded, { amount: recipe.yieldLiters }));
            } catch (error) {
              Alert.alert(mixT.batchFailed, errorMessage(error, mixT.unknownError));
            }
            finally { save.release(); setSaving(false); }
          },
        },
      ],
    );
  };

  const useMix = async () => {
    if (!selectedMix || !selectedPond) return Alert.alert(mixT.selectPond, mixT.selectPondMessage);
    const parsedPpm = parsePositiveNumber(ppm);
    if (parsedPpm <= 0) return Alert.alert(mixT.enterPpm, mixT.enterPpmMessage);
    if (!save.acquire()) return;
    setSaving(true);
    try {
      const result = await applyTreatmentMix(
        selectedMix.id,
        { id: selectedPond.id, name: selectedPond.pondName, areaM2: selectedPond.pondArea },
        parsedPpm,
        notes,
        save.id(`treatment:${selectedMix.id}`),
      );
      save.complete();
      save.release();
      resetModal();
      Alert.alert(mixT.treatmentRecorded, interpolate(mixT.treatmentDeducted, { amount: result.quantityLiters }));
    } catch (error) {
      Alert.alert(mixT.useFailed, errorMessage(error, mixT.unknownError));
      setSaving(false);
    }
    finally { save.release(); setSaving(false); }
  };

  const openUse = (mix: Additive) => {
    if (!save.reset()) return;
    setSelectedMix(mix);
    setNotes('');
    setPondId('');
    setPpm('');
    setModalMode('use');
  };

  return (
    <View style={embedded ? styles.embeddedRoot : styles.safeArea}>
      <SafeAreaView style={styles.headerSafeArea} edges={embedded ? [] : ['top', 'left', 'right']}>
        {embedded ? (
          <View style={[farmPageStyles.header, styles.embeddedHeader]}>
            <View style={styles.headerTitleWrap}>
              <Text accessibilityRole="header" style={styles.title}>{mixT.title}</Text>
            </View>
            {mixType === 'treatment' && <FarmHeaderButton icon="add" label={mixT.create} onPress={() => setModalMode('create')} />}
          </View>
        ) : (
          <FarmPageHeader
            title={mixT.title}
            onBack={() => router.back()}
            backLabel={t.actions.back}
            right={mixType === 'treatment' ? <FarmHeaderButton icon="add" label={mixT.create} onPress={() => setModalMode('create')} /> : null}
          />
        )}
      </SafeAreaView>

      <ScrollView style={!embedded && farmEdgeStyles.underHeaderScroll} contentContainerStyle={[styles.content, !embedded && styles.headerInset]}>
        <View style={styles.mixFilter}>
          <FarmCompactFilter value={mixType} onChange={setMixType} options={[
            { value: 'treatment', label: mixT.title },
            { value: 'feed', label: feedMixCopy[currentLanguage].title },
          ]} />
        </View>
        {list.notice}
        {list.blocked ? list.placeholder : mixType === 'feed' ? <FeedMixStock /> : mixes.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>{mixT.noMixes}</Text>
            <Text style={styles.emptyText}>{mixT.emptyDescription}</Text>
            <TouchableOpacity style={styles.primaryButton} onPress={() => setModalMode('create')}>
              <Text style={styles.primaryButtonText}>{mixT.create}</Text>
            </TouchableOpacity>
          </View>
        ) : mixes.map((mix) => (
          <View key={mix.id} style={styles.mixCard}>
            <View style={styles.mixTopRow}>
              <View style={styles.flex}>
                <Text style={styles.mixName}>{mix.additiveName}</Text>
                <Text style={styles.stockText}>{mix.totalStock || 0} L {mixT.available}</Text>
              </View>
              <View style={styles.valuePill}><Text style={styles.valueText}>{formatCurrency(mix.totalCost || 0)}</Text></View>
            </View>
            <View style={styles.recipeBox}>
              <Text style={styles.recipeTitle}>{mixT.recipeFor} {mix.treatmentMixRecipe?.yieldLiters || 0} L</Text>
              {(mix.treatmentMixRecipe?.components || []).map((component) => (
                <Text key={component.additiveId} style={styles.recipeLine}>
                  {component.quantity} {component.unit} · {component.additiveName}
                </Text>
              ))}
            </View>
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.secondaryButton} onPress={() => makeBatch(mix)}>
                <Ionicons name="refresh" size={18} color={farmSurfaceColors.secondaryText} />
                <Text style={styles.secondaryButtonText}>{mixT.makeBatch}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.useButton, (mix.totalStock || 0) <= 0 && styles.disabledButton]} onPress={() => openUse(mix)} disabled={(mix.totalStock || 0) <= 0}>
                <Ionicons name="water" size={18} color="#fff" />
                <Text style={styles.useButtonText}>{mixT.use}</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>

      <Modal visible={modalMode !== null} animationType="slide" transparent onRequestClose={resetModal}>
        <KeyboardAvoidingView style={styles.formOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <FarmModalBackdrop />
          <SafeAreaView
            style={styles.modalSafeArea}
            edges={['left', 'right', 'bottom']}
            pointerEvents={saving ? 'none' : 'auto'}
          >
            <View style={styles.modalHeader}>
              <View style={styles.headerTitleWrap}>
                <Text style={styles.modalTitle}>{modalMode === 'create' ? mixT.create : `${mixT.use}: ${selectedMix?.additiveName || ''}`}</Text>
                <Text style={styles.modalSubtitle}>{modalMode === 'create' ? mixT.createSubtitle : mixT.useSubtitle}</Text>
              </View>
              <FarmHeaderButton icon="close" label={t.actions.cancel} onPress={resetModal} disabled={saving} />
            </View>

            <ScrollView style={styles.formScroll} contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
              {modalMode === 'create' ? (
                <>
                  <Text style={styles.label}>{mixT.mixName}</Text>
                  <TextInput style={styles.input} value={name} onChangeText={setName} placeholder={mixT.mixNamePlaceholder} placeholderTextColor={farmSurfaceColors.mutedText} />
                  <Text style={styles.label}>{mixT.finalVolume}</Text>
                  <TextInput style={styles.input} value={yieldLiters} onChangeText={setYieldLiters} keyboardType="decimal-pad" placeholder={mixT.finalVolumePlaceholder} placeholderTextColor={farmSurfaceColors.mutedText} />
                  <Text style={styles.sectionTitle}>{mixT.ingredients}</Text>
                  <Text style={styles.helper}>{mixT.ingredientsHelper}</Text>
                  {additives.length === 0 ? (
                    <Text style={styles.warning}>{mixT.additiveRequired}</Text>
                  ) : additives.map((additive) => (
                    <View key={additive.id} style={styles.ingredientRow}>
                      <View style={styles.flex}>
                        <Text style={styles.ingredientName}>{additive.additiveName}</Text>
                        <Text style={styles.available}>{additive.totalStock || 0} {additive.unit || 'kg'} {mixT.available}</Text>
                      </View>
                      <TextInput
                        style={styles.quantityInput}
                        value={quantities[additive.id] || ''}
                        onChangeText={(value) => setQuantities((current) => ({ ...current, [additive.id]: value }))}
                        keyboardType="decimal-pad"
                        placeholder="0"
                        placeholderTextColor={farmSurfaceColors.mutedText}
                      />
                      <Text style={styles.unit}>{additive.unit || 'kg'}</Text>
                    </View>
                  ))}
                </>
              ) : (
                <>
                  <Text style={styles.label}>{mixT.pond}</Text>
                  <View style={styles.chipWrap}>
                    {activePonds.map((pond) => (
                      <TouchableOpacity
                        key={pond.id}
                        style={[styles.chip, pondId === pond.id && styles.chipSelected]}
                        onPress={() => setPondId(pond.id)}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: pondId === pond.id }}
                      >
                        <Text style={[styles.chipText, pondId === pond.id && styles.chipTextSelected]}>{pond.pondName} · {pond.pondArea} m²</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  {activePonds.length === 0 && <Text style={styles.warning}>{mixT.noActivePonds}</Text>}
                  <Text style={styles.label}>{mixT.concentration}</Text>
                  <TextInput style={styles.input} value={ppm} onChangeText={setPpm} keyboardType="decimal-pad" placeholder={mixT.ppmPlaceholder} placeholderTextColor={farmSurfaceColors.mutedText} />
                  {dose && (
                    <View style={styles.calculationCard}>
                      <Text style={styles.calculationTitle}>{mixT.doseCalculation}</Text>
                      <Text style={styles.calculationLine}>{mixT.pondVolume}: {dose.pondVolumeLiters.toLocaleString()} L</Text>
                      <Text style={styles.calculationResult}>{ppm} PPM × {selectedPond?.pondArea} m² ÷ 1,000 = {dose.requiredMixLiters} L</Text>
                      {selectedMix && dose.requiredMixLiters > (selectedMix.totalStock || 0) && (
                        <Text style={styles.shortage}>{interpolate(mixT.onlyAvailable, { amount: selectedMix.totalStock || 0 })}</Text>
                      )}
                    </View>
                  )}
                </>
              )}

              <Text style={styles.label}>{mixT.notesOptional}</Text>
              <TextInput style={[styles.input, styles.notes]} value={notes} onChangeText={setNotes} multiline placeholder={mixT.notesPlaceholder} placeholderTextColor={farmSurfaceColors.mutedText} />
            </ScrollView>
            <View style={styles.formFooter}>
              <FarmFormActions
                onCancel={resetModal}
                onSave={modalMode === 'create' ? createMix : useMix}
                saving={saving}
                saveLabel={modalMode === 'use' ? mixT.recordTreatment : undefined}
              />
            </View>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: farmSurfaceColors.background },
  embeddedRoot: { flex: 1, backgroundColor: farmSurfaceColors.background },
  headerSafeArea: { backgroundColor: farmSurfaceColors.background, zIndex: 1 },
  embeddedHeader: { paddingTop: 12 },
  headerTitleWrap: { flex: 1, minWidth: 0 },
  title: { fontSize: 20, fontWeight: '800', color: farmSurfaceColors.text },
  content: { padding: 16, paddingBottom: 32 },
  headerInset: { paddingTop: FARM_HEADER_OVERLAP + 16 },
  mixFilter: { marginBottom: 12 },
  empty: { alignItems: 'center', paddingVertical: 42, paddingHorizontal: 24 },
  emptyTitle: { marginTop: 14, fontSize: 19, fontWeight: '800', color: farmSurfaceColors.text },
  emptyText: { marginTop: 7, textAlign: 'center', color: farmSurfaceColors.secondaryText, lineHeight: 20 },
  primaryButton: { minHeight: 44, justifyContent: 'center', marginTop: 20, borderRadius: 14, paddingHorizontal: 20, paddingVertical: 13, backgroundColor: farmSurfaceColors.primary },
  primaryButtonText: { color: farmSurfaceColors.onPrimary, fontWeight: '800' },
  mixCard: { backgroundColor: farmSurfaceColors.card, borderRadius: 18, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: farmSurfaceColors.border },
  mixTopRow: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  mixName: { fontSize: 18, fontWeight: '800', color: farmSurfaceColors.text },
  stockText: { marginTop: 3, color: farmSurfaceColors.text, fontWeight: '600' },
  valuePill: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, backgroundColor: farmSurfaceColors.inset },
  valueText: { fontSize: 12, color: farmSurfaceColors.text, fontWeight: '800' },
  recipeBox: { marginTop: 14, padding: 13, borderRadius: 13, backgroundColor: farmSurfaceColors.inset },
  recipeTitle: { marginBottom: 6, fontSize: 12, color: farmSurfaceColors.secondaryText, fontWeight: '800', textTransform: 'uppercase' },
  recipeLine: { color: farmSurfaceColors.secondaryText, lineHeight: 21, fontWeight: '600' },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  secondaryButton: { minHeight: 44, flex: 1, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 13, borderWidth: 1, borderColor: farmSurfaceColors.border, backgroundColor: farmSurfaceColors.control },
  secondaryButtonText: { color: farmSurfaceColors.text, fontWeight: '800' },
  useButton: { minHeight: 44, flex: 1, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 13, backgroundColor: farmSurfaceColors.primary },
  useButtonText: { color: farmSurfaceColors.onPrimary, fontWeight: '800' },
  formOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalSafeArea: { maxHeight: '92%', borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden', backgroundColor: farmSurfaceColors.card },
  formFooter: { padding: 16, borderTopWidth: 1, borderTopColor: farmSurfaceColors.border },
  formScroll: { flexShrink: 1 },
  modalHeader: { gap: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, backgroundColor: farmSurfaceColors.card, borderBottomWidth: 1, borderBottomColor: farmSurfaceColors.border },
  modalTitle: { fontSize: 21, color: farmSurfaceColors.text, fontWeight: '800' },
  modalSubtitle: { marginTop: 3, fontSize: 12, color: farmSurfaceColors.secondaryText },
  form: { padding: 20 },
  label: { marginTop: 15, marginBottom: 8, fontSize: 13, color: farmSurfaceColors.secondaryText, fontWeight: '800' },
  input: { minHeight: 50, borderWidth: 1, borderColor: farmSurfaceColors.border, borderRadius: 13, paddingHorizontal: 14, backgroundColor: farmSurfaceColors.card, color: farmSurfaceColors.text, fontSize: 16 },
  notes: { minHeight: 86, paddingTop: 14, textAlignVertical: 'top' },
  sectionTitle: { marginTop: 25, fontSize: 17, color: farmSurfaceColors.text, fontWeight: '800' },
  helper: { marginTop: 4, marginBottom: 10, color: farmSurfaceColors.secondaryText, lineHeight: 18 },
  warning: { marginTop: 10, padding: 12, borderRadius: 10, color: farmSurfaceColors.warningText, backgroundColor: farmSurfaceColors.warningInset, fontWeight: '600' },
  ingredientRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: farmSurfaceColors.border },
  ingredientName: { color: farmSurfaceColors.text, fontWeight: '700' },
  available: { marginTop: 3, fontSize: 12, color: farmSurfaceColors.secondaryText },
  quantityInput: { width: 74, height: 44, borderWidth: 1, borderColor: farmSurfaceColors.border, borderRadius: 11, paddingHorizontal: 10, textAlign: 'right', backgroundColor: farmSurfaceColors.card, fontSize: 15 },
  unit: { width: 38, marginLeft: 7, color: farmSurfaceColors.secondaryText, fontWeight: '700' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 13, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: farmSurfaceColors.border, backgroundColor: farmSurfaceColors.selected },
  chipSelected: { borderColor: farmSurfaceColors.pondSelected, backgroundColor: farmSurfaceColors.pondSelected },
  chipText: { color: farmSurfaceColors.secondaryText, fontWeight: '700' },
  chipTextSelected: { color: farmSurfaceColors.text },
  calculationCard: { marginTop: 15, padding: 15, borderRadius: 14, backgroundColor: farmSurfaceColors.inset },
  calculationTitle: { fontWeight: '800', color: farmSurfaceColors.text, marginBottom: 6 },
  calculationLine: { color: farmSurfaceColors.secondaryText, lineHeight: 20 },
  calculationResult: { marginTop: 5, color: farmSurfaceColors.text, fontWeight: '800', fontSize: 15 },
  shortage: { marginTop: 8, color: farmSurfaceColors.danger, fontWeight: '800' },
  disabledButton: { opacity: 0.6 },
});
