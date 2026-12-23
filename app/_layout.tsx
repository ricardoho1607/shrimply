import AppAlertHost from '../components/alerts/AppAlertHost';
import { useSopPush } from './hooks/useSopPush';
// app/_layout.tsx
import { Stack, useGlobalSearchParams, usePathname, useRootNavigationState, useRouter, useSegments, type NativeStackNavigationOptions } from 'expo-router';
import * as Sentry from '@sentry/react-native';
import * as Updates from 'expo-updates';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { LanguageProvider, useLanguage } from '../context/LanguageContext';
import { CurrencyProvider } from '../context/CurrencyContext';
import { LanguageCurrencySync } from '../context/LanguageCurrencySync';
import { SidebarProvider } from '../context/sidebarContext';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Platform, Text, useWindowDimensions, View } from 'react-native';
import StartupLogo from '../components/StartupLogo';
import { RegularSidebar, BuyerSidebar, StaticSidebar, StaticBuyerSidebar } from './components/sidebarComponents';
import MobileSidebarLayout from './components/MobileSidebarLayout';
import { useNotificationChecker } from './hooks/useNotificationChecker';
import { useMobileActivityTracker } from './hooks/useMobileActivityTracker';
import { FirebaseSyncProvider } from './hooks/useFirebaseSync';
import { StartupUpdateManager } from './components/StartupUpdateManager';
import { FarmStackPageHeader } from './components/FarmPageHeader';
import FarmEdgeGradient, { farmEdgeStyles } from './components/FarmEdgeGradient';
import { farmSurfaceColors } from '../constants/Colors';
import FarmStartupPreviewView from '../features/pond-management/FarmStartupPreviewView';

const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

if (sentryDsn) {
  Sentry.init({
    dsn: sentryDsn,
    debug: __DEV__,
    enableAutoSessionTracking: true,
    tracesSampleRate: __DEV__ ? 1.0 : 0.1,
  });

  const manifest = Updates.manifest;
  const metadata = manifest && 'metadata' in manifest ? manifest.metadata : undefined;
  const extra = manifest && 'extra' in manifest ? manifest.extra : undefined;
  const updateGroup = metadata && 'updateGroup' in metadata ? metadata.updateGroup : undefined;
  const scope = Sentry.getGlobalScope();

  scope.setTag('expo-update-id', Updates.updateId ?? 'embedded');
  scope.setTag('expo-is-embedded-update', String(Updates.isEmbeddedLaunch));

  if (typeof updateGroup === 'string') {
    const owner = extra?.expoClient?.owner ?? 'unknown';
    const slug = extra?.expoClient?.slug ?? 'unknown';
    scope.setTag('expo-update-group-id', updateGroup);
    scope.setTag('expo-update-debug-url', `https://expo.dev/accounts/${owner}/projects/${slug}/updates/${updateGroup}`);
  } else if (Updates.isEmbeddedLaunch) {
    scope.setTag('expo-update-debug-url', 'embedded-release');
  }
}

if (__DEV__) {
  const originalWarn = console.warn;
  console.warn = (...args) => {
    if (args[0]?.includes?.('findDOMNode')) return;
    originalWarn(...args);
  };
}

function AuthNavigationGuard() {
  const { user, loading, isAuthenticated, emailVerified, needsRoleSelection, needsSetup, isBuyer } = useAuth();
  const segments = useSegments() as string[];
  const params = useGlobalSearchParams<{ edit?: string }>();
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();
  const homePath = user?.role === 'consultant' ? '/consultants' : isBuyer ? '/indexbuyer' : '/';

  useEffect(() => {
    if (loading || !rootNavigationState?.key) return;

    const firstSegment = segments?.[0] ?? null;
    const isInAuth = firstSegment === 'auth' || segments?.includes('auth');
    const isInEmailVerification = firstSegment === 'verify-email';
    const isInRoleSelection = segments?.includes('roleselection');

    const handleRedirect = (path: string) => {
      router.replace(path as any);
    };

    // Authentication flow logic
    if (!isAuthenticated) {
      if (!isInAuth) {
        handleRedirect('/auth');
      }
      return;
    }

    if (!emailVerified) {
      if (!isInEmailVerification) handleRedirect('/verify-email');
      return;
    }

    if (needsRoleSelection) {
      if (!isInRoleSelection) {
        handleRedirect('/roleselection');
      }
      return;
    }

    if (needsSetup) {
      if (firstSegment === 'referrals' && user?.role === 'technician') return;
      let setupPath = '/company-setup2'; // Owners use the validated, resumable farm setup flow

      if (user?.role === 'consultant') {
        setupPath = '/consultants';
      } else if (user?.role === 'buyer') {
        setupPath = '/buyersetup';
      } else if (user?.role === 'co-owner' || user?.role === 'technician' || user?.role === 'manager' || user?.role === 'admin' || user?.role === 'mechanic') {
        setupPath = '/companysearch';
      }

      const isInSetup = segments?.includes(setupPath.replace('/', ''));
      
      if (!isInSetup) {
        handleRedirect(setupPath);
      }
      return;
    }

    const isInSetup = segments?.includes('company-setup') || segments?.includes('company-setup2') || segments?.includes('buyersetup') || segments?.includes('companysearch');
    const isEditingCompanySetup = segments?.includes('company-setup2') && params.edit === 'true';

    if (user?.role === 'consultant' && firstSegment === '(tabs)') { handleRedirect('/consultants'); return; }

    if (!firstSegment) {
      handleRedirect(homePath);
      return;
    }

    if (isInAuth || isInEmailVerification || isInRoleSelection || (isInSetup && !isEditingCompanySetup)) {
      handleRedirect(homePath);
      return;
    }
  }, [isAuthenticated, emailVerified, needsRoleSelection, needsSetup, segments, loading, router, rootNavigationState?.key, user?.role, homePath, params.edit]);

  return null;
}

function StartupLoadingGate({ farmStartupPreview }: { farmStartupPreview: ReturnType<typeof useAuth>['farmStartupPreview'] }) {
  const pathname = usePathname();
  if (Platform.OS !== 'web' && pathname === '/' && farmStartupPreview) {
    return <FarmStartupPreviewView preview={farmStartupPreview} />;
  }
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: farmSurfaceColors.background }}>
      <ActivityIndicator size="large" color={farmSurfaceColors.primary} />
      <Text style={{ marginTop: 10, fontSize: 16, color: farmSurfaceColors.text }}>
        Loading...
      </Text>
    </View>
  );
}

function RootLayoutNav() {
  const { user, loading, isBuyer, farmStartupPreview } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const homePath = user?.role === 'consultant' ? '/consultants' : isBuyer ? '/indexbuyer' : '/';

  useNotificationChecker();
  useMobileActivityTracker();
  useSopPush();

  const { width } = useWindowDimensions();
  const isLargeScreen = Platform.OS === 'web' && width > 1024;

  const detailScreenOptions = useMemo<NativeStackNavigationOptions>(() => ({
    presentation: 'card',
    headerShown: true,
    header: (props) => <FarmStackPageHeader {...props} backLabel={t.actions.back} onBackFallback={() => router.replace(homePath)} />,
  }), [t.actions.back, router, homePath]);

  const pondDetailsOptions = useMemo<NativeStackNavigationOptions>(
    () => ({ ...detailScreenOptions, title: t.shrimp.pondDetails }),
    [detailScreenOptions, t.shrimp.pondDetails],
  );
  const waterQualityHistoryOptions = useMemo<NativeStackNavigationOptions>(
    () => ({ ...detailScreenOptions, title: t.shrimp.waterQualityHistory }),
    [detailScreenOptions, t.shrimp.waterQualityHistory],
  );
  const feedHistoryOptions = useMemo<NativeStackNavigationOptions>(
    () => ({ ...detailScreenOptions, title: t.shrimp.feedHistory }),
    [detailScreenOptions, t.shrimp.feedHistory],
  );
  const harvestDetailsOptions = useMemo<NativeStackNavigationOptions>(
    () => ({ ...detailScreenOptions, title: t.shrimp.harvestDetails }),
    [detailScreenOptions, t.shrimp.harvestDetails],
  );

  if (loading) {
    return <StartupLoadingGate farmStartupPreview={farmStartupPreview} />;
  }

  const content = (
    <>
      <AuthNavigationGuard />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        {/* ... other screens ... */}
        <Stack.Screen name="auth" />
        <Stack.Screen name="verify-email" />
        <Stack.Screen name="roleselection" />
        <Stack.Screen name="company-setup" />
        <Stack.Screen name="company-setup2" />
        <Stack.Screen name="settings" options={{
          presentation: 'card',
          animation: 'slide_from_bottom',
          animationDuration: 240,
        }} />
        <Stack.Screen name="billing" options={{ presentation: 'card' }} />
        <Stack.Screen name="referrals" options={{ presentation: 'card' }} />
        <Stack.Screen name="privacy-policy" options={{ presentation: 'card' }} />
        <Stack.Screen name="feed-calculator" options={{ presentation: 'card' }} />
        <Stack.Screen
          name="AIChat"
          options={{
            presentation: 'card',
            animation: 'slide_from_right',
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="ponddetails"
          options={pondDetailsOptions}
        />
        <Stack.Screen
          name="water-quality-history"
          options={waterQualityHistoryOptions}
        />
        <Stack.Screen
          name="feed-history"
          options={feedHistoryOptions}
        />
        <Stack.Screen
          name="harvestdetails"
          options={harvestDetailsOptions}
        />
        <Stack.Screen
          name="cycle-report"
          options={{
            presentation: 'card',
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="companydetails"
          options={{
            presentation: 'card',
            headerShown: false,
          }}
        />
      </Stack>
    </>
  );

  if (isLargeScreen) {
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: farmSurfaceColors.background }}>
        <StatusBar style="dark" />
        {isBuyer ? <StaticBuyerSidebar /> : <StaticSidebar />}
        <View style={{ flex: 1 }}>
          {content}
          <FarmEdgeGradient direction="up" style={farmEdgeStyles.pageBottom} />
        </View>
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <MobileSidebarLayout sidebar={isBuyer ? <BuyerSidebar /> : <RegularSidebar />}>
        {content}
      </MobileSidebarLayout>
    </>
  );
}

function RootLayout() {
  // Keep the launch overlay outside the sync provider, which remounts on account changes.
  const [showStartup, setShowStartup] = useState(Platform.OS !== 'web');

  return (
    <LanguageProvider>
      <CurrencyProvider>
        <StartupUpdateManager />
        <LanguageCurrencySync>
          <AuthProvider>
            <FirebaseSyncProvider>
              <SidebarProvider>
                <RootLayoutNav />
                <AppAlertHost />
              </SidebarProvider>
            </FirebaseSyncProvider>
            {showStartup && <StartupLogo onFinish={() => setShowStartup(false)} />}
          </AuthProvider>
        </LanguageCurrencySync>
      </CurrencyProvider>
    </LanguageProvider>
  );
}

export default sentryDsn ? Sentry.wrap(RootLayout) : RootLayout;
