import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Linking, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { farmSurfaceColors as colors } from '../constants/Colors';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { FARM_HEADER_OVERLAP, farmEdgeStyles } from './components/FarmEdgeGradient';
import FarmPageHeader, { FarmHeaderButton, farmPageStyles } from './components/FarmPageHeader';
import { getReferralSummary, type ReferralSummary, WEB_REFERRALS_URL } from './services/referrals';

const rupiah = (amount: number) => 'Rp' + amount.toLocaleString('id-ID');
const REFERRALS_STALE_MS = 30_000;

export default function ReferralsScreen() {
  const { user } = useAuth();
  return user?.uid ? <PersonalReferrals key={user.uid} /> : null;
}

function PersonalReferrals() {
  const router = useRouter();
  const { t } = useLanguage();
  const copy = t.referrals;
  const [data, setData] = useState<ReferralSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const request = useRef(0);
  const lastFetchedAtRef = useRef(0);
  const load = useCallback(async (force = false) => {
    if (!force && lastFetchedAtRef.current > 0 && Date.now() - lastFetchedAtRef.current < REFERRALS_STALE_MS) {
      return;
    }
    const id = ++request.current;
    setLoading(true);
    setError('');
    try {
      const result = await getReferralSummary();
      if (request.current === id) {
        setData(result);
        lastFetchedAtRef.current = Date.now();
      }
    } catch {
      if (request.current === id) {
        setData(null);
        setError(copy.unavailable);
      }
    } finally {
      if (request.current === id) setLoading(false);
    }
  }, [copy.unavailable]);

  useFocusEffect(useCallback(() => {
    void load(false);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void load(false);
    });
    return () => { request.current++; subscription.remove(); };
  }, [load]));

  async function share(code: string) {
    setError('');
    try {
      await Share.share({ message: copy.invitation.replaceAll('{{code}}', code) });
    } catch { setError(copy.shareError); }
  }

  const summary = data?.summary;
  return (
    <SafeAreaView style={styles.page}>
      <FarmPageHeader title={copy.title} backLabel={t.actions.back}
        onBack={() => router.canGoBack() ? router.back() : router.replace('/settings')}
        right={<FarmHeaderButton icon="refresh-outline" label={t.actions.refresh} disabled={loading} onPress={() => void load(true)} />} />
      <ScrollView style={farmEdgeStyles.underHeaderScroll} contentContainerStyle={styles.content}>
        {!data && loading && <ActivityIndicator accessibilityLabel={t.actions.loading} color={colors.primary} />}
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        {!data && !loading && <TouchableOpacity accessibilityRole="button" style={farmPageStyles.secondaryButton} onPress={() => void load(true)}>
          <Text style={farmPageStyles.secondaryButtonText}>{t.settings.retryBilling}</Text>
        </TouchableOpacity>}
        {data && summary && <>
          <View style={styles.hero}>
            <View pointerEvents="none" aria-hidden style={styles.ring} />
            <View pointerEvents="none" aria-hidden style={[styles.ring, styles.innerRing]} />
            <View style={styles.line}>
              <Ionicons name="gift-outline" size={19} color="#c6e7fa" />
              <Text style={styles.heroLabel}>{copy.code}</Text>
            </View>
            <Text selectable adjustsFontSizeToFit numberOfLines={1} style={styles.code}>{summary.code}</Text>
            <Text style={styles.pitch}>{copy.pitch}</Text>
            <TouchableOpacity accessibilityRole="button" style={[farmPageStyles.primaryButton, styles.share]}
              onPress={() => void share(summary.code)}>
              <Ionicons name="share-social-outline" size={18} color={colors.primary} />
              <Text style={styles.buttonText}>{copy.share}</Text>
            </TouchableOpacity>
          </View>

          <View style={[farmPageStyles.card, styles.card]}>
            <Text accessibilityRole="header" style={styles.heading}>{copy.earnings}</Text>
            <View style={styles.totals}>
              <View style={styles.total}>
                <Text style={styles.label}>{copy.companies}</Text>
                <Text style={styles.amount}>{summary.companies}</Text>
              </View>
              <View style={styles.total}>
                <Text style={styles.label}>{copy.earned}</Text>
                <Text adjustsFontSizeToFit numberOfLines={1} style={styles.amount}>{rupiah(summary.earned)}</Text>
              </View>
            </View>
            <View style={styles.balance}>
              <Text style={styles.balanceLabel}>{copy.available}</Text>
              <Text style={styles.balanceValue}>{rupiah(summary.available)}</Text>
            </View>
            {([['held', 'time-outline'], ['reserved', 'hourglass-outline'], ['paid', 'checkmark-circle-outline']] as const).map(([key, icon]) => (
              <View key={key} style={styles.line}>
                <Ionicons name={icon} size={17} color={colors.mutedText} />
                <Text style={[styles.label, styles.grow]}>{copy[key]}</Text>
                <Text style={styles.value}>{rupiah(summary[key])}</Text>
              </View>
            ))}
          </View>
          <View style={[farmPageStyles.card, styles.card]}>
            <Text accessibilityRole="header" style={styles.heading}>{copy.levels}</Text>
            <Text style={[styles.badge, styles.direct]}>{copy.direct}</Text>
            <Text style={[styles.badge, styles.second]}>{copy.second}</Text>
            <Text style={[styles.badge, styles.third]}>{copy.third}</Text>
            <Text style={styles.label}>{copy.qualify}</Text>
          </View>
          <Text style={styles.note}>{copy.rules.replace('{{amount}}', rupiah(data.minimum))}</Text>
          <TouchableOpacity accessibilityRole="link" style={[farmPageStyles.primaryButton, styles.line]}
            onPress={() => { void Linking.openURL(WEB_REFERRALS_URL).catch(() => setError(copy.webError)); }}>
            <Text style={[farmPageStyles.primaryButtonText, styles.webLabel]}>
              {summary.available >= data.minimum && !summary.reserved ? copy.web : copy.viewWeb}
            </Text>
            <Ionicons name="open-outline" size={17} color={colors.onPrimary} />
          </TouchableOpacity>
        </>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 540, alignSelf: 'center', paddingHorizontal: 16, paddingTop: FARM_HEADER_OVERLAP + 14, paddingBottom: 26, gap: 14 },
  hero: { padding: 20, borderRadius: 20, backgroundColor: '#103653', overflow: 'hidden' },
  ring: { position: 'absolute', width: 208, height: 208, borderRadius: 104, right: -78, top: -99, borderWidth: 1.5, borderColor: '#26506b' },
  innerRing: { top: -128, right: -45 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroLabel: { color: '#c6e7fa', fontSize: 14, fontWeight: '600', flexShrink: 1 },
  code: { color: 'white', fontSize: 30, fontWeight: '800', letterSpacing: 2, marginVertical: 8 },
  pitch: { color: '#e1eef6', fontSize: 14, lineHeight: 20 },
  share: { marginTop: 18, backgroundColor: '#fff', flexDirection: 'row', gap: 8 },
  buttonText: { color: colors.primary, fontSize: 15, fontWeight: '700', flexShrink: 1 },
  card: { padding: 18, gap: 14 },
  heading: { fontSize: 17, color: colors.text, fontWeight: '700' },
  totals: { flexDirection: 'row', gap: 12 },
  total: { flex: 1, justifyContent: 'space-between', gap: 3 },
  label: { color: colors.secondaryText, fontSize: 14 },
  amount: { color: colors.text, fontSize: 20, fontWeight: '700' },
  balance: { padding: 14, borderRadius: 12, backgroundColor: '#e1f3eb', gap: 3 },
  balanceLabel: { color: '#1b654e', fontSize: 14, fontWeight: '500' },
  balanceValue: { color: '#105a46', fontSize: 24, fontWeight: '700' },
  grow: { flex: 1 },
  value: { fontSize: 14, fontWeight: '600', color: colors.text },
  webLabel: { flexShrink: 1, textAlign: 'center' },
  badge: { alignSelf: 'flex-start', fontSize: 13, fontWeight: '700', lineHeight: 19, paddingVertical: 5, paddingHorizontal: 10, borderRadius: 6, overflow: 'hidden' },
  direct: { backgroundColor: '#d7eafa', color: '#114e7c' },
  second: { backgroundColor: '#d2f3e7', color: '#0d624b' },
  third: { backgroundColor: '#ece4fc', color: '#593496' },
  note: { fontSize: 13, lineHeight: 19, textAlign: 'center', color: colors.mutedText, paddingHorizontal: 12 },
  error: { color: colors.danger, fontSize: 14, lineHeight: 20 },
});
