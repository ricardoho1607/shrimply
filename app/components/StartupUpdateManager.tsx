import * as Sentry from '@sentry/react-native';
import FarmMessageDialog from '../../components/alerts/FarmMessageDialog';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Modal, Platform, StyleSheet, Text } from 'react-native';
import { useLanguage } from '../../context/LanguageContext';
import { farmSurfaceColors } from '../../constants/Colors';
import {
  FOREGROUND_CHECK_COOLDOWN_MS,
  registerManualAppUpdateChecker,
  shouldRunForegroundUpdateCheck,
  STORE_CHECK_TIMEOUT_MS,
  withTimeout,
  type ManualUpdateCheckResult,
} from '../../shared/appUpdateCheck';

const UPDATE_COPY = {
  title: 'A better Shrimply is ready',
  message:
    'We’re making Shrimply safer, faster, and better for you. Please update now to continue.',
  otaMessage:
    'A new version of Shrimply is available. Tap below to download and restart the app now.',
  update: 'Update Shrimply',
  retry: 'Try again',
  close: 'Close',
  otaFailed: 'Could not download the update. Check your internet connection and try again.',
};

type UpdatePromptKind = 'store' | 'ota' | null;

const reportUpdateError = (phase: string, error: unknown) => {
  console.log(`App update (${phase}) failed:`, error);
  try {
    const err = error instanceof Error ? error : new Error(String(error));
    Sentry.captureException(err, {
      tags: {
        update_phase: phase,
        expo_runtime_version: Updates.runtimeVersion ?? 'unknown',
        expo_update_id: Updates.updateId ?? 'embedded',
      },
    });
  } catch {
    // Ignore telemetry failures when Sentry is not initialized.
  }
};

export function StartupUpdateManager() {
  const { t } = useLanguage();
  const [promptKind, setPromptKind] = useState<UpdatePromptKind>(null);
  const [isOpeningStore, setOpeningStore] = useState(false);
  const [isInstallingOta, setInstallingOta] = useState(false);
  const [otaError, setOtaError] = useState<string | null>(null);

  const inFlightRef = useRef(false);
  const lastCompletedAtRef = useRef<number | null>(null);
  const lastFailedRef = useRef(false);
  const promptKindRef = useRef<UpdatePromptKind>(null);
  promptKindRef.current = promptKind;

  const copy = {
    title: t.appUpdate?.title || UPDATE_COPY.title,
    storeMessage: t.appUpdate?.storeMessage || UPDATE_COPY.message,
    otaMessage: t.appUpdate?.otaMessage || UPDATE_COPY.otaMessage,
    update: t.appUpdate?.updateButton || UPDATE_COPY.update,
    retry: t.appUpdate?.retryButton || UPDATE_COPY.retry,
    close: t.appUpdate?.closeButton || UPDATE_COPY.close,
    otaFailed: t.appUpdate?.otaFailed || UPDATE_COPY.otaFailed,
  };

  const runUpdateCheck = useCallback(async (manual = false): Promise<ManualUpdateCheckResult> => {
    if (__DEV__ || Platform.OS !== 'android') {
      return { status: 'unavailable' };
    }
    if (inFlightRef.current) {
      return promptKindRef.current === 'store'
        ? { status: 'store' }
        : promptKindRef.current === 'ota'
          ? { status: 'ota' }
          : { status: 'up-to-date' };
    }

    inFlightRef.current = true;
    let encounteredError: unknown = null;

    try {
      try {
        const { checkForUpdate } = await import('expo-in-app-updates');
        const storeOutcome = await withTimeout<{ updateAvailable: boolean }>(
          async () => await checkForUpdate(),
          STORE_CHECK_TIMEOUT_MS,
          { updateAvailable: false },
        );
        if (storeOutcome.timedOut) {
          reportUpdateError('store_check_timeout', new Error('Google Play update check timed out'));
        }
        const storeUpdate = storeOutcome.value;
        if (storeUpdate.updateAvailable) {
          setOtaError(null);
          setPromptKind('store');
          lastCompletedAtRef.current = Date.now();
          lastFailedRef.current = false;
          return { status: 'store' };
        }
      } catch (error) {
        encounteredError = error;
        reportUpdateError('store_check', error);
      }

      if (!Updates.isEnabled) {
        lastCompletedAtRef.current = Date.now();
        lastFailedRef.current = Boolean(encounteredError);
        return encounteredError
          ? { status: 'error', message: copy.otaFailed }
          : { status: 'unavailable' };
      }

      try {
        const checkResult = await Updates.checkForUpdateAsync();
        if (checkResult.isAvailable) {
          setOtaError(null);
          setPromptKind('ota');
          lastCompletedAtRef.current = Date.now();
          lastFailedRef.current = false;
          return { status: 'ota' };
        }
        lastCompletedAtRef.current = Date.now();
        lastFailedRef.current = false;
        return { status: 'up-to-date' };
      } catch (error) {
        reportUpdateError('ota_check', error);
        lastFailedRef.current = true;
        return { status: 'error', message: copy.otaFailed };
      }
    } finally {
      inFlightRef.current = false;
      if (manual && lastCompletedAtRef.current === null && !lastFailedRef.current) {
        lastCompletedAtRef.current = Date.now();
      }
    }
  }, [copy.otaFailed]);

  useEffect(() => {
    registerManualAppUpdateChecker(() => runUpdateCheck(true));
    return () => registerManualAppUpdateChecker(null);
  }, [runUpdateCheck]);

  useEffect(() => {
    if (__DEV__ || Platform.OS !== 'android') return;

    void runUpdateCheck(false);

    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') return;
      const shouldCheck = shouldRunForegroundUpdateCheck(
        {
          lastCompletedAt: lastCompletedAtRef.current,
          lastFailed: lastFailedRef.current,
          inFlight: inFlightRef.current,
          promptVisible: promptKindRef.current !== null,
        },
        Date.now(),
        FOREGROUND_CHECK_COOLDOWN_MS,
      );
      if (shouldCheck) {
        void runUpdateCheck(false);
      }
    });

    return () => subscription.remove();
  }, [runUpdateCheck]);

  const openGooglePlay = async () => {
    if (isOpeningStore) return;
    setOpeningStore(true);

    const packageName = Constants.expoConfig?.android?.package
      ?? 'com.shrimply.tech.investashrimp';
    const marketUrl = `market://details?id=${packageName}`;
    const browserUrl = `https://play.google.com/store/apps/details?id=${packageName}`;

    try {
      await Linking.openURL(marketUrl);
    } catch {
      try {
        await Linking.openURL(browserUrl);
      } catch (error) {
        reportUpdateError('open_store', error);
        return;
      }
    } finally {
      setOpeningStore(false);
    }
  };

  const installOtaUpdate = async () => {
    if (isInstallingOta) return;
    setInstallingOta(true);
    setOtaError(null);
    try {
      const fetchResult = await Updates.fetchUpdateAsync();
      if (fetchResult.isNew || fetchResult.isRollBackToEmbedded) {
        await Updates.reloadAsync();
        return;
      }
      setPromptKind(null);
    } catch (error) {
      reportUpdateError('ota_install', error);
      lastFailedRef.current = true;
      setOtaError(copy.otaFailed);
    } finally {
      setInstallingOta(false);
    }
  };

  const isStore = promptKind === 'store';
  const isOta = promptKind === 'ota';

  const actions = isStore
    ? [{ label: copy.update, onPress: openGooglePlay, busy: isOpeningStore }]
    : otaError
      ? [
          { label: copy.close, style: 'cancel' as const, onPress: () => setPromptKind(null), disabled: isInstallingOta },
          { label: copy.retry, onPress: installOtaUpdate, busy: isInstallingOta },
        ]
      : [{ label: copy.update, onPress: installOtaUpdate, busy: isInstallingOta }];

  return (
    <Modal
      animationType="fade"
      onRequestClose={() => undefined}
      statusBarTranslucent
      transparent
      visible={isStore || isOta}
    >
      <FarmMessageDialog
        title={copy.title}
        message={isStore ? copy.storeMessage : copy.otaMessage}
        actions={actions}
      >
        {otaError ? <Text style={styles.errorText}>{otaError}</Text> : null}
      </FarmMessageDialog>
    </Modal>
  );
}

const styles = StyleSheet.create({
  errorText: {
    color: farmSurfaceColors.danger,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
});
