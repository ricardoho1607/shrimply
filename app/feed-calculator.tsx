import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { type ComponentRef, useMemo, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { farmSurfaceColors } from '../constants/Colors';
import { useLanguage } from '../context/LanguageContext';
import { calculateFeedPlan, getShrimplyCalculatorFeedRate, parseFeedCalculatorNumber, SHRIMPLY_FR_WEIGHT_RANGE } from '../shared/feedCalculator';
import FarmCompactFilter from './components/FarmCompactFilter';
import { FARM_HEADER_OVERLAP, farmEdgeStyles } from './components/FarmEdgeGradient';
import FarmPageHeader, { farmPageStyles } from './components/FarmPageHeader';
import { feedCalculatorCopy } from '../shared/feedCalculatorI18n';

function NumberField({ label, value, onChange, placeholder, whole, readOnly }: {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  placeholder: string;
  whole?: boolean;
  readOnly?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityState={{ disabled: readOnly }}
        editable={!readOnly}
        inputMode={whole ? 'numeric' : 'decimal'}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={farmSurfaceColors.mutedText}
        style={[styles.input, readOnly && styles.readOnlyInput]}
      />
    </View>
  );
}

export default function FeedCalculator() {
  const router = useRouter();
  const scrollView = useRef<ComponentRef<typeof ScrollView>>(null);
  const { bottom } = useSafeAreaInsets();
  const { currentLanguage, t } = useLanguage();
  const copy = feedCalculatorCopy[currentLanguage];
  const formatter = useMemo(() => new Intl.NumberFormat(currentLanguage, { maximumFractionDigits: 3 }), [currentLanguage]);
  const example = (value: string) => copy.example.replace('{{value}}', value);
  const [mode, setMode] = useState<'biomass' | 'population'>('biomass');
  const [biomass, setBiomass] = useState('');
  const [stocked, setStocked] = useState('');
  const [survival, setSurvival] = useState('');
  const [harvested, setHarvested] = useState('');
  const [weight, setWeight] = useState('');
  const [manualRate, setManualRate] = useState('');
  const [feedings, setFeedings] = useState('4');
  const [useShrimply, setUseShrimply] = useState(false);
  const [estimate, setEstimate] = useState<ReturnType<typeof calculateFeedPlan> | null>(null);

  const weightG = parseFeedCalculatorNumber(weight);
  const feedRate = useShrimply ? getShrimplyCalculatorFeedRate(weightG) : parseFeedCalculatorNumber(manualRate);
  const weightRange = copy.weightRange
    .replace('{{min}}', formatter.format(SHRIMPLY_FR_WEIGHT_RANGE.min))
    .replace('{{max}}', formatter.format(SHRIMPLY_FR_WEIGHT_RANGE.max));
  const error = estimate && 'error' in estimate ? estimate.error : null;
  const result = estimate && 'dailyFeedKg' in estimate ? estimate : null;
  const shrimplyWeightError = useShrimply && (error === 'weight' || error === 'feedRate');

  function updateField<T>(setValue: (value: T) => void) {
    return (value: T) => {
      setValue(value);
      setEstimate(null);
    };
  }

  function revealEstimate() {
    requestAnimationFrame(() => scrollView.current?.scrollToEnd({ animated: true }));
  }

  function handleCalculate() {
    Keyboard.dismiss();
    setEstimate(calculateFeedPlan(mode === 'biomass'
      ? { mode, biomassKg: parseFeedCalculatorNumber(biomass) }
      : {
        mode,
        stockedCount: parseFeedCalculatorNumber(stocked, true),
        survivalPercent: parseFeedCalculatorNumber(survival),
        harvestedCount: harvested.trim() ? parseFeedCalculatorNumber(harvested, true) : 0,
        weightG,
      }, feedRate, parseFeedCalculatorNumber(feedings, true)));
    if (estimate) revealEstimate();
  }

  return (
    <View style={styles.screen}>
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.topSafeArea}>
        <FarmPageHeader title={copy.title} backLabel={t.actions.back} onBack={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }} />
      </SafeAreaView>
      <ScrollView
        ref={scrollView}
        style={[styles.scroll, farmEdgeStyles.underHeaderScroll]}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(bottom, 16) + 16 }]}
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.content}>
          <FarmCompactFilter value={mode} onChange={value => {
            if (value !== mode) updateField(setMode)(value);
          }} options={[
            { value: 'biomass', label: copy.biomassMode },
            { value: 'population', label: copy.populationMode },
          ]} />
          <View style={[farmPageStyles.card, styles.card]}>
            {mode === 'biomass' ? (
              <NumberField label={copy.biomass} value={biomass} onChange={updateField(setBiomass)} placeholder={example('2000')} />
            ) : (
              <>
                <NumberField label={copy.stocked} value={stocked} onChange={updateField(setStocked)} placeholder={example('150000')} whole />
                <NumberField label={copy.survival} value={survival} onChange={updateField(setSurvival)} placeholder={example('75')} />
                <NumberField label={copy.harvested} value={harvested} onChange={updateField(setHarvested)} placeholder="0" whole />
              </>
            )}
            {mode === 'population' || useShrimply ? (
              <NumberField label={copy.weight} value={weight} onChange={updateField(setWeight)} placeholder={example('14')} />
            ) : null}
            <View>
              <NumberField
                label={copy.feedRate}
                value={useShrimply ? (feedRate === null ? '' : formatter.format(feedRate)) : manualRate}
                onChange={useShrimply ? undefined : updateField(setManualRate)}
                readOnly={useShrimply}
                placeholder={useShrimply ? '—' : example(formatter.format(3.3))}
              />
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={copy.useShrimply}
                accessibilityState={{ checked: useShrimply }}
                aria-checked={useShrimply}
                onPress={() => { Keyboard.dismiss(); updateField(setUseShrimply)(!useShrimply); }}
                style={styles.checkboxRow}
              >
                <View style={[styles.checkbox, useShrimply && styles.checkboxChecked]}>
                  {useShrimply ? <Ionicons name="checkmark" size={14} color={farmSurfaceColors.onPrimary} accessible={false} /> : null}
                </View>
                <Text style={styles.checkboxLabel}>{copy.useShrimply}</Text>
              </Pressable>
              {useShrimply ? <Text style={styles.hint}>{weightRange}</Text> : null}
            </View>
            <NumberField label={copy.feedings} value={feedings} onChange={updateField(setFeedings)} placeholder={example('4')} whole />
            <Pressable
              accessibilityRole="button"
              onPress={handleCalculate}
              style={({ pressed }) => [farmPageStyles.primaryButton, pressed && styles.pressed]}
            >
              <Text style={farmPageStyles.primaryButtonText}>{copy.calculate}</Text>
            </Pressable>
          </View>

          {error ? (
            <View style={[farmPageStyles.card, styles.card]} onLayout={revealEstimate}>
              <Text accessibilityLiveRegion="polite" style={styles.error}>
                {shrimplyWeightError ? weightRange : copy.validation[error]}
              </Text>
            </View>
          ) : result ? (
            <View style={[farmPageStyles.card, styles.card, styles.result]} accessibilityLiveRegion="polite" onLayout={revealEstimate}>
              <Text accessibilityRole="header" style={styles.label}>{copy.daily}</Text>
              <Text style={styles.dailyAmount}>{formatter.format(result.dailyFeedKg)} <Text style={styles.dailyUnit}>{copy.dailyUnit}</Text></Text>
              <View style={styles.resultRow}>
                <Text style={styles.resultLabel}>{copy.perMeal}</Text>
                <Text style={styles.resultValue}>{formatter.format(result.feedPerMealKg)} {copy.kg}</Text>
              </View>
              {mode === 'population' ? (
                <View style={styles.resultRow}>
                  <Text style={styles.resultLabel}>{copy.estimatedBiomass}</Text>
                  <Text style={styles.resultValue}>{formatter.format(result.biomassKg)} {copy.kg}</Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: farmSurfaceColors.background },
  topSafeArea: { zIndex: 1 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: FARM_HEADER_OVERLAP + 16 },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: 12 },
  card: { padding: 14, gap: 12 },
  field: { gap: 5 },
  label: { fontSize: 14, fontWeight: '700', color: farmSurfaceColors.text },
  input: { minHeight: 44, borderWidth: 1, borderColor: farmSurfaceColors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: farmSurfaceColors.background, color: farmSurfaceColors.text, fontSize: 16 },
  readOnlyInput: { backgroundColor: farmSurfaceColors.control, color: farmSurfaceColors.mutedText },
  checkboxRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkbox: { width: 18, height: 18, borderWidth: 1, borderColor: farmSurfaceColors.mutedText, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  checkboxChecked: { backgroundColor: farmSurfaceColors.primary, borderColor: farmSurfaceColors.primary },
  checkboxLabel: { flexShrink: 1, fontSize: 13, color: farmSurfaceColors.secondaryText, fontWeight: '600' },
  hint: { color: farmSurfaceColors.mutedText, fontSize: 13, lineHeight: 18 },
  error: { color: farmSurfaceColors.danger, fontSize: 13, lineHeight: 18 },
  pressed: { opacity: 0.78 },
  result: { backgroundColor: farmSurfaceColors.inset, gap: 8 },
  dailyAmount: { color: farmSurfaceColors.text, fontSize: 28, fontWeight: '800' },
  dailyUnit: { color: farmSurfaceColors.secondaryText, fontSize: 14, fontWeight: '600' },
  resultRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, borderTopWidth: 1, borderTopColor: farmSurfaceColors.border, paddingTop: 8 },
  resultLabel: { flexShrink: 1, color: farmSurfaceColors.secondaryText, fontSize: 13 },
  resultValue: { flexShrink: 1, color: farmSurfaceColors.text, fontSize: 14, fontWeight: '700', textAlign: 'right' },
});
