import { AppAlert as Alert } from '../components/alerts/appAlert';
// app/settings.tsx - Optimized with consistent Android styles
import { useEffect, useMemo, useState, type ComponentProps, type ReactNode } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch, ActivityIndicator, StatusBar, Platform, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { farmSurfaceColors } from '../constants/Colors';
import FarmPageHeader, { FarmHeaderButton, farmPageStyles } from './components/FarmPageHeader';
import { FARM_HEADER_OVERLAP, farmEdgeStyles } from './components/FarmEdgeGradient';
import { useLanguage } from '../context/LanguageContext';
import { useCurrency, CURRENCIES } from '../context/CurrencyContext';
import { migrateOwnCompany } from './utils/migrateOwnCompany';
import { useAuth } from '../context/AuthContext';
import { useCurrentTime } from './hooks/useCurrentTime';
import { useFarmDateKey } from './hooks/useFarmDateKey';
import { useDataBackup } from './hooks/useDataBackup';
import { requestOfflineMutationFlush } from './services/offlineWorkspace';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import FarmModal from './components/FarmModal';
import FarmModalBackdrop from './components/FarmModalBackdrop';

const AVAILABLE_LANGUAGES = [
  { code: 'en', name: 'English', flag: '🇺🇸', nativeName: 'English' },
  { code: 'id', name: 'Bahasa Indonesia', flag: '🇮🇩', nativeName: 'Bahasa Indonesia' },
  { code: 'th', name: 'Thai', flag: '🇹🇭', nativeName: 'ไทย' },
  { code: 'zh', name: 'Chinese', flag: '🇨🇳', nativeName: '中文' },
  { code: 'vi', name: 'Vietnamese', flag: '🇻🇳', nativeName: 'Tiếng Việt' },
] as const;

interface ActivitySummary {
  totalSeconds: number;
  lastSeenAt: Date | null;
}

const ACTIVITY_ACTIVE_WINDOW_MS = 5 * 60 * 1000;

const toActivityDate = (value: unknown): Date | null => {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    const date = (value as { toDate: () => Date }).toDate();
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
};

const formatActivityHours = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0h';
  const hours = seconds / 3600;
  if (hours >= 1) return `${hours.toFixed(hours >= 10 ? 0 : 1)}h`;
  return `${Math.max(1, Math.round(seconds / 60))}m`;
};

function SettingsSection({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      {title && <Text accessibilityRole="header" style={styles.sectionHeader}>{title}</Text>}
      <View style={[farmPageStyles.card, styles.settingsCard]}>{children}</View>
    </View>
  );
}

function SettingItem({ icon, title, subtitle, onPress, showArrow = true, rightComponent, destructive = false, disabled = false }: {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  subtitle?: string;
  onPress?: () => void;
  showArrow?: boolean;
  rightComponent?: ReactNode;
  destructive?: boolean;
  disabled?: boolean;
}) {
  const content = (
    <>
      <View style={styles.settingLeft}>
        <View style={styles.iconContainer}>
          <Ionicons name={icon} size={20} color={destructive ? '#a92924' : '#425a6c'} />
        </View>
        <View style={styles.textContainer}>
          <Text style={[styles.settingTitle, destructive && styles.dangerText]}>{title}</Text>
          {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      <View style={styles.settingRight}>
        {rightComponent}
        {showArrow && onPress && <Ionicons name="chevron-forward" size={18} color="#315f57" />}
      </View>
    </>
  );
  if (!onPress) return <View style={styles.settingItem}>{content}</View>;

  return (
    <TouchableOpacity style={styles.settingItem} accessibilityRole="button" accessibilityLabel={title} accessibilityHint={subtitle} onPress={onPress} disabled={disabled}>
      {content}
    </TouchableOpacity>
  );
}

export default function Settings() {
  const router = useRouter();
  const { currentLanguage, setLanguage, t } = useLanguage();
  const { currentCurrency, currencyConfig, setCurrency, autoSyncEnabled, setAutoSyncEnabled } = useCurrency();
  const { company, user, signOut, isBuyer } = useAuth();
  const isOwner = user?.role === 'owner' || user?.role === 'co-owner' || Boolean(user?.uid && user.uid === company?.ownerId);
  const companyRoute = user?.role === 'buyer' ? '/companybuyer'
    : isOwner ? '/companydetails'
      : user && !user.companyId && !company ? '/companysearch' : undefined;
  const canViewActivity = Platform.OS !== 'web' && ['owner', 'co-owner', 'manager', 'admin'].includes(user?.role || '');
  const [selector, setSelector] = useState<'language' | 'currency' | null>(null);
  const [isChangingPreference, setIsChangingPreference] = useState(false);
  const [isMigrating, setIsMigrating] = useState(false);
  const { manualRestore, isRestoring, syncStatus, triggerSync } = useDataBackup();
  const [activitySource, setActivitySource] = useState<{ companyId: string; rows: ActivitySummary[] } | null>(null);
  const farmToday = useFarmDateKey(company?.timeZone);
  const currentCompanyId = company?.id;

  const closeSettings = () => {
    if (router.canGoBack()) router.back();
    else router.replace(isBuyer ? '/indexbuyer' : '/');
  };

  const confirmSignOut = () => {
    Alert.alert(t.sidebar.signOut, t.sidebar.signOutWarning, [
      { text: t.actions.cancel, style: 'cancel' },
      {
        text: t.sidebar.signOut,
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut();
          } catch (error) {
            console.error('Sign out failed:', error);
            Alert.alert(t.messages.error, t.sidebar.signOutFailed);
          }
        },
      },
    ]);
  };

  useEffect(() => {
    if (!canViewActivity || !company?.id) {
      return;
    }

    const activityQuery = query(
      collection(db, 'companies', company.id, 'userActivityDaily'),
      where('dateKey', '==', farmToday)
    );

    const unsubscribe = onSnapshot(activityQuery, (snapshot) => {
      setActivitySource({ companyId: company.id, rows: snapshot.docs.map((summaryDoc) => {
        const data = summaryDoc.data();
        return {
          totalSeconds: typeof data.totalSeconds === 'number' && Number.isFinite(data.totalSeconds) ? data.totalSeconds : 0,
          lastSeenAt: toActivityDate(data.lastSeenAt),
        };
      }) });
    }, (error) => {
      console.log('Failed to load settings activity summary:', error);
      setActivitySource({ companyId: company.id, rows: [] });
    });

    return unsubscribe;
  }, [canViewActivity, company?.id, farmToday]);

  const nowMs = useCurrentTime();
  const activityStatusLine = useMemo(() => {
    const activitySummaries = canViewActivity && activitySource?.companyId === currentCompanyId ? activitySource?.rows ?? [] : [];
    const totalSeconds = activitySummaries.reduce((sum, summary) => sum + summary.totalSeconds, 0);
    const activeNow = activitySummaries.filter((summary) => {
      const lastSeenMs = summary.lastSeenAt?.getTime() ?? 0;
      return lastSeenMs > 0 && nowMs - lastSeenMs <= ACTIVITY_ACTIVE_WINDOW_MS;
    }).length;

    if (activitySummaries.length === 0) return t.activityTracker?.noActivityToday || 'No mobile activity tracked today.';
    return `${activeNow} active now · ${formatActivityHours(totalSeconds)} today`;
  }, [nowMs, canViewActivity, activitySource, currentCompanyId, t.activityTracker?.noActivityToday]);

  const closeSelector = () => {
    if (!isChangingPreference) setSelector(null);
  };

  const selectPreference = async (applyPreference: () => Promise<void>) => {
    if (isChangingPreference) return;
    setIsChangingPreference(true);
    try {
      await applyPreference();
      setSelector(null);
    } catch (error) {
      console.error('Failed to change preference:', error);
      Alert.alert(t.messages.error, t.settings.preferenceSaveFailed);
    } finally {
      setIsChangingPreference(false);
    }
  };

  const handleMigration = async () => {
    if (!company) {
      Alert.alert('Error', 'No company found. Please set up your company first.');
      return;
    }

    if (typeof company.primaryLocation === 'object' && company.primaryLocation !== null) {
      Alert.alert(
        'Already Migrated',
        'Your company location is already using the new format with coordinates. No migration needed!',
        [{ text: 'OK' }]
      );
      return;
    }

    Alert.alert(
      'Migrate Your Company Location?',
      'This will update your company to use the new location format with coordinates. This is necessary for disease outbreak notifications to work properly.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Migrate Now',
          onPress: async () => {
            try {
              setIsMigrating(true);
              console.log('Starting migration for company:', company.id);
              
              const result = await migrateOwnCompany(company.id);
              console.log('Migration result:', result);
              
              if (result.needsManualUpdate) {
                Alert.alert(
                  'Migration Partially Complete',
                  result.message,
                  [
                    { text: 'Update Location', onPress: () => router.push('/company-setup2?edit=true' as any) },
                    { text: 'Later', style: 'cancel' },
                  ]
                );
              } else if (result.alreadyMigrated) {
                Alert.alert('Already Up to Date', result.message);
              } else {
                Alert.alert('Migration Complete!', result.message + '\n\nYour farm will now receive disease outbreak notifications based on proximity.');
              }
            } catch (error: any) {
              console.error('Migration failed:', error);
              Alert.alert(
                'Migration Failed', 
                'An error occurred during migration. Please try updating your location manually in Company Settings.'
              );
            } finally {
              setIsMigrating(false);
            }
          },
        },
      ]
    );
  };

  const handleManualRestore = () => {
    Alert.alert('Restore Data', 'Reload ponds, cycles and harvest records from the cloud? Pending edits will be kept.', [
      { text: t.actions?.cancel || 'Cancel', style: 'cancel' },
      {
        text: 'Restore',
        onPress: async () => {
          try {
            await manualRestore();
            Alert.alert(t.messages?.success || 'Success', 'Ponds, cycles and harvest records refreshed.');
          } catch (error: any) {
            console.error('Restore failed:', error);
            Alert.alert('Restore Failed', 'Could not refresh all farm records. Check your connection and try again.');
          }
        }
      }
    ]);
  };

  const handleCloudSync = () => {
    if (!user?.uid || !company?.id || isBuyer || !syncStatus.isOnline || syncStatus.isSyncing || isRestoring) return;
    triggerSync();
    requestOfflineMutationFlush(user.uid, company.id);
  };

  const currentLangInfo = AVAILABLE_LANGUAGES.find(lang => lang.code === currentLanguage);
  const choiceTitle = selector === 'currency' ? t.settings.selectCurrency : t.settings.selectLanguage;

  const renderChoice = (choice: {
    key: string;
    title: string;
    subtitle?: string;
    flag: string;
    selected: boolean;
    apply: () => Promise<void>;
  }) => (
    <TouchableOpacity
      key={choice.key}
      accessibilityRole="radio"
      accessibilityLabel={choice.title}
      aria-checked={choice.selected}
      accessibilityState={{ checked: choice.selected, disabled: isChangingPreference }}
      disabled={isChangingPreference}
      onPress={() => { void selectPreference(choice.apply); }}
      style={[styles.choice, choice.selected && styles.selectedChoice]}
    >
      <Text style={styles.flag} aria-hidden>{choice.flag}</Text>
      <View style={styles.textContainer}>
        <Text style={styles.settingTitle}>{choice.title}</Text>
        {choice.subtitle ? <Text style={styles.settingSubtitle}>{choice.subtitle}</Text> : null}
      </View>
      {choice.selected && <Ionicons name="checkmark-circle" size={22} color={farmSurfaceColors.primary} />}
    </TouchableOpacity>
  );

  return (
    <View style={styles.outerContainer}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.topSafeArea} edges={['top', 'left', 'right']}>
        <FarmPageHeader title={t.nav.settings} onBack={closeSettings} backIcon="close" backLabel={t.settings.close} />
      </SafeAreaView>

      <SafeAreaView style={[styles.container, farmEdgeStyles.underHeaderScroll]} edges={['left', 'right', 'bottom']}>
        <ScrollView style={styles.scrollContainer} contentContainerStyle={styles.scrollContent}>
          <SettingsSection title={t.settings.account}>
            <SettingItem
              icon="person-outline"
              title={t.nav.profile}
              onPress={() => router.navigate('/userprofile')}
            />
            {companyRoute && (
              <SettingItem
                icon="business-outline"
                title={companyRoute === '/companysearch' ? t.roleSelection.findYourCompany : t.companyDetails.title}
                onPress={() => router.navigate(companyRoute)}
              />
            )}
            {!isBuyer && currentCompanyId && (
              <SettingItem
                icon="card-outline"
                title={t.settings.billing}
                onPress={() => router.navigate('/billing')}
              />
            )}
            <SettingItem
              icon="gift-outline"
              title={t.referrals.title}
              onPress={() => router.navigate('/referrals')}
            />
            <SettingItem
              icon="notifications-outline"
              title={t.nav.notifications}
              onPress={() => router.navigate('/notifications')}
            />
          </SettingsSection>

          <SettingsSection title={t.settings.app}>
            <SettingItem
              icon="language-outline"
              title={t.settings.language}
              onPress={() => setSelector('language')}
              rightComponent={<Text style={styles.currentValue}>{currentLangInfo?.nativeName}</Text>}
            />
            <SettingItem
              icon="cash-outline"
              title={t.settings.currency}
              onPress={() => setSelector('currency')}
              rightComponent={<Text style={styles.currentValue}>{currencyConfig.symbol} {currencyConfig.code}</Text>}
            />
            <SettingItem
              icon="sync-outline"
              title={t.settings.autoSyncLanguage}
              showArrow={false}
              rightComponent={
                <Switch
                  accessibilityLabel={t.settings.autoSyncLanguage}
                  value={autoSyncEnabled}
                  onValueChange={setAutoSyncEnabled}
                  trackColor={{ false: '#dbe7df', true: '#315f57' }}
                  thumbColor={autoSyncEnabled ? '#FFFFFF' : '#f4f8fc'}
                />
              }
            />
            {canViewActivity && (
              <SettingItem
                icon="time-outline"
                title={t.activityTracker?.title || 'Team activity'}
                subtitle={activityStatusLine}
                showArrow={false}
              />
            )}
            {!isBuyer && Boolean(user?.uid && company?.id) && (
              <>
                <SettingItem
                  icon="cloud-download-outline"
                  title={t.sidebar?.restoreFromCloud || t.settings?.restoreFromCloud || 'Restore from Cloud'}
                  subtitle="Refresh ponds, cycles and harvest records."
                  onPress={handleManualRestore}
                  disabled={!syncStatus.isOnline || syncStatus.isSyncing || isRestoring}
                  rightComponent={isRestoring ? <ActivityIndicator size="small" color="#315f57" /> : null}
                />
                <SettingItem
                  icon="cloud-upload-outline"
                  title={t.nav.dataSync}
                  onPress={handleCloudSync}
                  showArrow={false}
                  disabled={!syncStatus.isOnline || syncStatus.isSyncing || isRestoring}
                  rightComponent={syncStatus.isSyncing ? <ActivityIndicator size="small" color="#315f57" /> : null}
                />
              </>
            )}
            {company && typeof company.primaryLocation === 'string' && (
              <View style={styles.migrationCard}>
                <View style={styles.migrationHeader}>
                  <Ionicons name="warning" size={24} color="#f39c12" />
                  <Text style={styles.migrationTitle}>Location Update Required</Text>
                </View>
                <Text style={styles.migrationDescription}>
                  Your company location needs to be updated to the new format. This is required for disease outbreak notifications to work.
                </Text>
                <TouchableOpacity
                  style={[styles.migrationButton, isMigrating && styles.migrationButtonDisabled]}
                  onPress={handleMigration}
                  disabled={isMigrating}
                >
                  {isMigrating ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <>
                      <Ionicons name="refresh" size={20} color="#fff" />
                      <Text style={styles.migrationButtonText}>Update My Company Location</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}
            <SettingItem
              icon="information-circle-outline"
              title={t.settings?.about || 'About Shrimply'}
              subtitle="Version 1.0.0"
              onPress={() => Alert.alert('About', 'Shrimply v1.0.0\nAquaculture Management System')}
            />
            <SettingItem
              icon="help-circle-outline"
              title={t.settings?.help || 'Help & Support'}
              onPress={() => router.navigate('/help-support')}
            />
            <SettingItem
              icon="document-text-outline"
              title={t.settings.privacy}
              onPress={() => router.navigate('/privacy-policy')}
            />
            <SettingItem icon="log-out-outline" title={t.sidebar.signOut} onPress={confirmSignOut} showArrow={false} destructive />
          </SettingsSection>
        </ScrollView>
      </SafeAreaView>

      <FarmModal visible={selector !== null} transparent animationType="fade" onRequestClose={closeSelector}>{() => (
        <View style={styles.selectorOverlay}>
          <FarmModalBackdrop />
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            style={StyleSheet.absoluteFill}
            onPress={closeSelector}
          />
          <View
            style={[farmPageStyles.card, styles.selectorCard]}
            role="dialog"
            aria-modal
            accessibilityLabel={choiceTitle}
            accessibilityViewIsModal
          >
            <View style={styles.selectorHeader}>
              <Text accessibilityRole="header" style={styles.selectorTitle}>{choiceTitle}</Text>
              <FarmHeaderButton icon="close" label={t.actions.cancel} onPress={closeSelector} disabled={isChangingPreference} />
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" style={styles.selectorOptions} role="radiogroup" accessibilityLabel={choiceTitle}>
              {selector === 'currency'
                ? Object.values(CURRENCIES).map((currency) => renderChoice({
                    key: currency.code,
                    title: currency.name,
                    subtitle: `${currency.symbol} (${currency.code})`,
                    flag: currency.flag,
                    selected: currency.code === currentCurrency,
                    apply: () => setCurrency(currency.code),
                  }))
                : AVAILABLE_LANGUAGES.map((language) => renderChoice({
                    key: language.code,
                    title: language.nativeName,
                    subtitle: language.name === language.nativeName ? undefined : language.name,
                    flag: language.flag,
                    selected: language.code === currentLanguage,
                    apply: () => setLanguage(language.code),
                  }))}
            </ScrollView>
          </View>
        </View>
      )}</FarmModal>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: { flex: 1, backgroundColor: farmSurfaceColors.background },
  topSafeArea: { zIndex: 1 },
  container: { flex: 1 },
  scrollContainer: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 6 + FARM_HEADER_OVERLAP, paddingBottom: 16 },
  section: { marginBottom: 20 },
  sectionHeader: {
    color: '#425a6c',
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 6,
    marginBottom: 8,
  },
  settingsCard: { overflow: 'hidden' },
  settingItem: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingHorizontal: Platform.OS === 'android' ? 14 : 16, 
    paddingVertical: Platform.OS === 'android' ? 10 : 12, 
    minHeight: 52,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: farmSurfaceColors.border,
  },
  settingLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  iconContainer: { 
    width: Platform.OS === 'android' ? 30 : 32, 
    height: Platform.OS === 'android' ? 30 : 32, 
    borderRadius: Platform.OS === 'android' ? 7 : 8, 
    backgroundColor: farmSurfaceColors.inset,
    justifyContent: 'center', 
    alignItems: 'center', 
    marginRight: Platform.OS === 'android' ? 10 : 12, 
    borderWidth: 1, 
    borderColor: '#e8f2f9' 
  },
  textContainer: { flex: 1 },
  settingTitle: { 
    color: '#0d2137', 
    fontSize: Platform.OS === 'android' ? 15 : 16, 
    fontWeight: '500' 
  },
  dangerText: { color: '#a92924' },
  settingSubtitle: { 
    color: '#526777',
    fontSize: 13,
    marginTop: 2 
  },
  settingRight: { flexDirection: 'row', alignItems: 'center' },
  currentValue: {
    color: farmSurfaceColors.secondaryText,
    fontSize: 13,
    marginRight: 8,
  },
  selectorOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  selectorCard: { width: '100%', maxWidth: 408, maxHeight: '85%', padding: 14 },
  selectorHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 6, marginBottom: 10 },
  selectorTitle: { flex: 1, color: farmSurfaceColors.text, fontSize: 19, fontWeight: '700' },
  selectorOptions: { flexGrow: 0 },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 50,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 11,
  },
  selectedChoice: { backgroundColor: farmSurfaceColors.selected },
  flag: { fontSize: 21 },
  migrationCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: Platform.OS === 'android' ? 14 : 16,
    borderRadius: Platform.OS === 'android' ? 10 : 12,
    padding: Platform.OS === 'android' ? 14 : 16,
    borderWidth: 1,
    borderColor: '#f39c12',
  },
  migrationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Platform.OS === 'android' ? 10 : 12,
  },
  migrationTitle: {
    fontSize: Platform.OS === 'android' ? 15 : 16,
    fontWeight: '600',
    color: '#0d2137',
    marginLeft: Platform.OS === 'android' ? 10 : 12,
  },
  migrationDescription: {
    fontSize: Platform.OS === 'android' ? 13 : 14,
    color: '#64748b',
    marginBottom: Platform.OS === 'android' ? 14 : 16,
    lineHeight: Platform.OS === 'android' ? 18 : 20,
  },
  migrationButton: {
    backgroundColor: '#315f57',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Platform.OS === 'android' ? 7 : 8,
    padding: Platform.OS === 'android' ? 12 : 14,
    borderRadius: Platform.OS === 'android' ? 9 : 10,
  },
  migrationButtonDisabled: { opacity: 0.6 },
  migrationButtonText: {
    color: '#FFFFFF',
    fontSize: Platform.OS === 'android' ? 14 : 15,
    fontWeight: '600',
  },
});
