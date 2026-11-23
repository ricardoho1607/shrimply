import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FarmFormActions from '../../app/components/FarmFormActions';
import FarmModal from '../../app/components/FarmModal';
import FarmModalBackdrop from '../../app/components/FarmModalBackdrop';
import { FarmHeaderButton, farmPageStyles } from '../../app/components/FarmPageHeader';
import { useEnterpriseBlocks } from '../../app/hooks/useEnterpriseBlocks';
import { useFeedAdditiveStore, type Feed } from '../../app/store/feedAdditiveStore';
import { isPondCycleActive, usePondStore } from '../../app/store/pondStore';
import { AppAlert } from '../../components/alerts/appAlert';
import { db } from '../../config/firebase';
import { farmSurfaceColors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { applyFeedSupplementMix, archiveFeedMix, latestActiveFeedMixBatch, reverseFeedMixBatch } from '../../shared/feedSupplementInventory';
import { hasFarmPermission } from '../../shared/permissions';
import { filterPondRecordsForUser } from '../../shared/pondAssignments';
import { isFeedSupplementMix } from '../../shared/treatmentMix';
import { getUserErrorMessage } from '../../shared/userError';
import { useSaveOperation } from '../../shared/useSaveOperation';
import { feedMixCopy } from './feedMixCopy';

export default function FeedMixStock() {
  const router = useRouter();
  const { t, currentLanguage } = useLanguage();
  const { formatCurrency } = useCurrency();
  const { user, company } = useAuth();
  const copy = feedMixCopy[currentLanguage];
  const labels = t.inventory.treatmentMix;
  const feeds = useFeedAdditiveStore(state => state.feeds);
  const mixes = useMemo(() => feeds.filter(item => item.inventoryKind === 'feedMix' && !item.archived), [feeds]);
  const ponds = usePondStore(state => state.ponds);
  const cycles = usePondStore(state => state.cycles);
  const { blocks } = useEnterpriseBlocks(company?.businessSize === 'enterprise' ? company.id : undefined, user?.uid);
  const activePonds = useMemo(() => filterPondRecordsForUser(ponds, {
    businessSize: company?.businessSize, role: user?.role, userId: user?.uid,
    blocks, cycles, companyOwnerId: company?.ownerId,
  }).filter(isPondCycleActive), [blocks, company?.businessSize, company?.ownerId, cycles, ponds, user?.role, user?.uid]);
  const canEdit = hasFarmPermission(user, 'manageFeedInventory', company?.ownerId);
  const { save, busy } = useSaveOperation();
  const [selected, setSelected] = useState<Feed | null>(null);
  const [pondId, setPondId] = useState('');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const selectedMix = mixes.find(mix => mix.id === selected?.id) ?? selected;

  const reportError = (error: unknown) => AppAlert.alert(t.messages.error, getUserErrorMessage(error, labels.unknownError));

  const openApplication = (mix: Feed) => {
    if (!save.reset()) return;
    setPondId('');
    setAmount('');
    setNotes('');
    setSelected(mix);
  };

  const recordApplication = async () => {
    if (!company?.id || !selectedMix || !canEdit) return;
    if (!activePonds.some(pond => pond.id === pondId)) {
      AppAlert.alert(labels.selectPond, labels.selectPondMessage);
      return;
    }
    const quantity = Number(amount.trim().replace(',', '.'));
    if (!Number.isFinite(quantity) || quantity < 0.001 || quantity > selectedMix.totalStock) {
      AppAlert.alert(copy.amount, copy.invalidAmount);
      return;
    }
    if (!save.acquire()) return;
    try {
      await applyFeedSupplementMix(db, company.id, selectedMix.id, pondId, quantity, company.timeZone, notes, save.id(`supplement:${selectedMix.id}`));
      save.complete();
      setSelected(null);
    } catch (error) {
      reportError(error);
    } finally {
      save.release();
    }
  };

  const confirmStockChange = (mix: Feed, action: 'undo' | 'remove', batchId?: string) => {
    const companyId = company?.id;
    if (!companyId || !canEdit || !save.reset()) return;
    const title = copy[action];
    AppAlert.alert(`${title}: ${mix.feedName}`, action === 'undo' ? copy.undoMessage : copy.removeMessage, [
      { text: t.actions.cancel, style: 'cancel' },
      {
        text: title, style: 'destructive',
        onPress: async () => {
          if (!save.acquire()) return;
          try {
            if (action === 'undo' && batchId) await reverseFeedMixBatch(db, companyId, mix.id, batchId, company.timeZone);
            if (action === 'remove') await archiveFeedMix(db, companyId, mix.id);
            save.complete();
          } catch (error) {
            reportError(error);
          } finally {
            save.release();
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.list}>
      {mixes.length === 0 && <Text style={styles.empty}>{copy.empty}</Text>}
      {mixes.map(mix => {
        const supplement = isFeedSupplementMix(mix);
        const batch = latestActiveFeedMixBatch(mix);
        const batchId = batch?.source === 'treatmentMixProduction' && mix.totalStock >= batch.quantity ? batch.id : undefined;
        const latestUse = mix.usageHistory?.findLast(entry => entry.feedSupplementApplication);
        return (
          <View key={mix.id} style={[farmPageStyles.card, styles.card]}>
            <View style={styles.summary}>
              <View style={styles.nameGroup}>
                <Text style={styles.title}>{mix.feedName}</Text>
                <Text style={styles.detail}>{mix.totalStock} kg {labels.available}</Text>
              </View>
              <Text style={styles.detail}>{formatCurrency(mix.totalCost)}</Text>
            </View>
            {mix.feedMixRecipe ? (
              <View style={styles.recipe}>
                <Text style={styles.label}>{labels.recipeFor} {mix.feedMixRecipe.yieldKg} kg</Text>
                {mix.feedMixRecipe.components.map(ingredient => (
                  <Text key={`${ingredient.collection ?? 'additives'}:${ingredient.additiveId}`} style={styles.detail}>
                    {ingredient.quantity} {ingredient.unit} · {ingredient.additiveName}
                  </Text>
                ))}
              </View>
            ) : null}
            {latestUse?.pondName ? (
              <Text style={styles.detail}>{latestUse.pondName} · {latestUse.quantity} kg · {latestUse.date}</Text>
            ) : null}
            {canEdit && mix.totalStock > 0 ? (
              <TouchableOpacity
                accessibilityRole="button" disabled={busy}
                onPress={() => supplement ? openApplication(mix) : router.navigate('/feed')}
                style={[farmPageStyles.primaryButton, busy && styles.disabled]}
              >
                <Text style={farmPageStyles.primaryButtonText}>{supplement ? copy.apply : copy.log}</Text>
              </TouchableOpacity>
            ) : null}
            {canEdit && batchId ? (
              <TouchableOpacity accessibilityRole="button" disabled={busy}
                onPress={() => confirmStockChange(mix, 'undo', batchId)}
                style={[farmPageStyles.secondaryButton, busy && styles.disabled]}>
                <Text style={farmPageStyles.secondaryButtonText}>{copy.undo}</Text>
              </TouchableOpacity>
            ) : null}
            {canEdit && mix.totalStock === 0 ? (
              <TouchableOpacity accessibilityRole="button" disabled={busy}
                onPress={() => confirmStockChange(mix, 'remove')}
                style={[farmPageStyles.secondaryButton, busy && styles.disabled]}>
                <Text style={styles.delete}>{copy.remove}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        );
      })}

      <FarmModal visible={selected !== null} transparent animationType="slide" onRequestClose={() => { if (!busy) setSelected(null); }}>
        {() => (
          <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <FarmModalBackdrop />
            <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.sheet}>
              <View style={styles.sheetHeader}>
                <View style={styles.nameGroup}>
                  <Text accessibilityRole="header" style={styles.title}>{copy.apply}</Text>
                  <Text style={styles.detail}>{selectedMix?.feedName}</Text>
                </View>
                <FarmHeaderButton icon="close" label={t.actions.cancel} onPress={() => setSelected(null)} disabled={busy} />
              </View>
              <ScrollView style={styles.fields} contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
                <Text style={styles.label}>{labels.pond}</Text>
                {activePonds.length ? (
                  <View style={styles.pondOptions} accessibilityRole="radiogroup" accessibilityLabel={labels.pond}>
                    {activePonds.map(pond => (
                      <TouchableOpacity key={pond.id} accessibilityRole="radio"
                        accessibilityState={{ checked: pondId === pond.id }}
                        onPress={() => setPondId(pond.id)} style={[styles.pondChip, pondId === pond.id && styles.selectedPondChip]}>
                        <Text style={farmPageStyles.secondaryButtonText}>{pond.pondName}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : <Text style={styles.detail}>{labels.noActivePonds}</Text>}
                <Text style={styles.label}>{copy.amount}</Text>
                <TextInput accessibilityLabel={copy.amount} inputMode="decimal" value={amount} onChangeText={setAmount} style={styles.input} />
                <Text style={styles.detail}>{selectedMix?.totalStock ?? 0} kg {labels.available}</Text>
                <Text style={styles.label}>{labels.notesOptional}</Text>
                <TextInput accessibilityLabel={labels.notesOptional} multiline value={notes} onChangeText={setNotes} style={[styles.input, styles.notes]} />
              </ScrollView>
              <View style={styles.footer}>
                <FarmFormActions onCancel={() => setSelected(null)} onSave={recordApplication} saving={busy} />
              </View>
            </SafeAreaView>
          </KeyboardAvoidingView>
        )}
      </FarmModal>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  card: { padding: 14, gap: 9 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nameGroup: { flex: 1, gap: 3 },
  title: { color: farmSurfaceColors.text, fontSize: 17, fontWeight: '800' },
  detail: { color: farmSurfaceColors.secondaryText, fontSize: 13 },
  empty: { color: farmSurfaceColors.secondaryText, paddingVertical: 24, textAlign: 'center' },
  recipe: { padding: 10, gap: 5, borderRadius: 12, backgroundColor: farmSurfaceColors.inset },
  label: { color: farmSurfaceColors.text, fontSize: 14, fontWeight: '700' },
  delete: { color: farmSurfaceColors.danger, fontSize: 14, fontWeight: '700' },
  disabled: { opacity: 0.55 },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { maxHeight: '92%', borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: farmSurfaceColors.card, overflow: 'hidden' },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: farmSurfaceColors.border },
  fields: { flexShrink: 1 },
  form: { padding: 16, gap: 10 },
  footer: { padding: 16, borderTopWidth: 1, borderTopColor: farmSurfaceColors.border },
  pondOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pondChip: { minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 12, backgroundColor: farmSurfaceColors.selected },
  selectedPondChip: { backgroundColor: farmSurfaceColors.pondSelected },
  input: { minHeight: 44, borderWidth: 1, borderColor: farmSurfaceColors.border, borderRadius: 12, backgroundColor: farmSurfaceColors.inset, paddingHorizontal: 10, color: farmSurfaceColors.text, fontSize: 16 },
  notes: { minHeight: 68, paddingVertical: 10, textAlignVertical: 'top' },
});
