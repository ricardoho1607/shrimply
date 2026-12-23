import { Link, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, AppState, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { farmSurfaceColors } from '../constants/Colors';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import FarmPageHeader, { farmPageStyles } from './components/FarmPageHeader';
import { FARM_HEADER_OVERLAP, farmEdgeStyles } from './components/FarmEdgeGradient';
import { getCompanyPlanSummary, type CompanyPlanSummary } from './services/companyBilling';

const WEB_BILLING_URL = 'https://www.shrimplytech.com/dashboard/settings?tab=billing';
const BILLING_STALE_MS = 30_000;

export default function BillingScreen() {
  const router = useRouter();
  const { company, isBuyer } = useAuth();
  const { t } = useLanguage();

  return (
    <SafeAreaView style={styles.page}>
      <FarmPageHeader
        title={t.settings.billing}
        backLabel={t.actions.back}
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/settings');
        }}
      />
      {!isBuyer && company?.id ? (
        <CompanyBilling key={company.id} companyId={company.id} />
      ) : (
        <Text style={[styles.content, styles.secondary]}>{t.settings.billingUnavailable}</Text>
      )}
    </SafeAreaView>
  );
}

function CompanyBilling({ companyId }: { companyId: string }) {
  const { currentLanguage, t } = useLanguage();
  const copy = t.settings;
  const [summary, setSummary] = useState<CompanyPlanSummary | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const reloadPlan = useRef<(() => void) | null>(null);
  const lastFetchedAtRef = useRef(0);

  useFocusEffect(useCallback(() => {
    let active = true;
    let loading = false;
    const load = async (force = false) => {
      if (loading) return;
      if (!force && lastFetchedAtRef.current > 0 && Date.now() - lastFetchedAtRef.current < BILLING_STALE_MS) {
        return;
      }
      loading = true;
      try {
        const result = await getCompanyPlanSummary(companyId);
        if (active) {
          setSummary(result);
          setLoadFailed(false);
          lastFetchedAtRef.current = Date.now();
        }
      } catch (error) {
        console.error('Failed to load billing:', error);
        if (active) setLoadFailed(true);
      } finally {
        loading = false;
      }
    };

    reloadPlan.current = () => {
      setLoadFailed(false);
      void load(true);
    };
    void load(false);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void load(false);
    });
    return () => {
      active = false;
      reloadPlan.current = null;
      subscription.remove();
    };
  }, [companyId]));

  const formatUsage = (used: number, limit: number | null) =>
    `${used.toLocaleString(currentLanguage)} / ${limit?.toLocaleString(currentLanguage) ?? copy.unlimited}`;
  const complimentaryAccess = summary?.entitlements.complimentaryAccess;

  return (
    <ScrollView style={farmEdgeStyles.underHeaderScroll} contentContainerStyle={[styles.content, styles.headerInset]}>
      <View style={[farmPageStyles.card, styles.card]}>
        <Text accessibilityRole="header" style={styles.title}>{copy.accountPlan}</Text>
        {summary ? (
          <>
            <Text style={styles.planName}>{summary.entitlements.planName}</Text>
            <View style={styles.usageRow}>
              <Text style={styles.usageLabel}>{t.nav.ponds}</Text>
              <Text style={styles.value}>{formatUsage(summary.usage.physicalPonds, summary.entitlements.pondLimit)}</Text>
            </View>
            <View style={styles.usageRow}>
              <Text style={styles.usageLabel}>{copy.monthlyOrsonUsage}</Text>
              <Text style={styles.value}>{formatUsage(summary.usage.orsonMonthly, summary.entitlements.orson.monthlyTotal)}</Text>
            </View>
            {summary.entitlements.planId === 'lifetime' && <Text style={styles.secondary}>{copy.lifetimePlanNote}</Text>}
            {complimentaryAccess && (
              <Text style={styles.secondary}>
                {copy.complimentaryPlanNote.replace('{{plan}}', complimentaryAccess.planId).replace(
                  '{{date}}',
                  new Date(complimentaryAccess.expiresAt).toLocaleDateString(currentLanguage),
                )}
              </Text>
            )}
          </>
        ) : loadFailed ? (
          <>
            <Text accessibilityRole="alert" style={styles.secondary}>{copy.billingUnavailable}</Text>
            <TouchableOpacity
              accessibilityRole="button"
              style={farmPageStyles.secondaryButton}
              onPress={() => reloadPlan.current?.()}
            >
              <Text style={farmPageStyles.secondaryButtonText}>{copy.retryBilling}</Text>
            </TouchableOpacity>
          </>
        ) : (
          <ActivityIndicator accessibilityLabel={t.messages.loadingData} color={farmSurfaceColors.primary} />
        )}
      </View>

      <View style={[farmPageStyles.card, styles.card]}>
        <Text accessibilityRole="header" style={styles.title}>{copy.upgradePlan}</Text>
        <Text style={styles.secondary}>{copy.upgradePlanSubtitle}</Text>
        <Link
          href={WEB_BILLING_URL}
          target="_blank"
          rel="noopener noreferrer"
          style={[farmPageStyles.primaryButton, farmPageStyles.primaryButtonText, styles.upgradeLink]}
        >
          {copy.upgrade}
        </Link>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: farmSurfaceColors.background },
  content: { width: '100%', maxWidth: 540, alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 8, gap: 14 },
  headerInset: { paddingTop: 8 + FARM_HEADER_OVERLAP },
  card: { padding: 16, gap: 10 },
  title: { color: farmSurfaceColors.text, fontSize: 17, fontWeight: '700' },
  planName: { color: farmSurfaceColors.text, fontSize: 24, fontWeight: '800' },
  secondary: { color: farmSurfaceColors.secondaryText, fontSize: 14, lineHeight: 20 },
  usageRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  usageLabel: { flexShrink: 1, color: farmSurfaceColors.secondaryText, fontSize: 14, lineHeight: 20 },
  value: { flexShrink: 1, color: farmSurfaceColors.text, fontSize: 14, fontWeight: '700', textAlign: 'right' },
  upgradeLink: { textAlign: 'center', lineHeight: 24 },
});
