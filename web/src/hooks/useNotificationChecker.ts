import { useEffect } from 'react';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { app, db } from '@/lib/firebase';
import { NotificationService } from '@/lib/notificationService';
import {
  getNotificationCandidates,
  type AssetCandidateSource,
  type InventoryCandidateSource,
} from '../../../shared/notificationCandidates';
import { isOperationalSummaryFresh } from '../../../shared/operationalSummary';

type NotificationSources = {
  feeds: InventoryCandidateSource[];
  additives: InventoryCandidateSource[];
  assets: AssetCandidateSource[];
};

const LEGACY_CHECK_DEBOUNCE_MS = 500;
const LEGACY_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
const RETRY_BASE_DELAY_MS = 5_000;
const MAX_AUTO_RETRIES = 5;

type OperationalAlertType = 'feed_low_stock' | 'asset_overdue';

type TypeCheckState = {
  inFlight: boolean;
  rerunNeeded: boolean;
  needsRetry: boolean;
  onlineWhileInFlight: boolean;
  retryCount: number;
  retryTimer?: ReturnType<typeof setTimeout>;
};

const setupLegacyNotificationChecker = (companyId: string) => {
  const sources: NotificationSources = { feeds: [], additives: [], assets: [] };
  const pendingTypes = new Set<OperationalAlertType>();
  let debounce: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;

  const typeState: Record<OperationalAlertType, TypeCheckState> = {
    feed_low_stock: {
      inFlight: false,
      rerunNeeded: false,
      needsRetry: false,
      onlineWhileInFlight: false,
      retryCount: 0,
    },
    asset_overdue: {
      inFlight: false,
      rerunNeeded: false,
      needsRetry: false,
      onlineWhileInFlight: false,
      retryCount: 0,
    },
  };

  const clearRetryTimer = (type: OperationalAlertType) => {
    const state = typeState[type];
    if (state.retryTimer) {
      clearTimeout(state.retryTimer);
      state.retryTimer = undefined;
    }
  };

  const scheduleRetry = (type: OperationalAlertType) => {
    if (stopped) return;
    const state = typeState[type];
    state.needsRetry = true;
    clearRetryTimer(type);
    if (state.retryCount >= MAX_AUTO_RETRIES) return;
    const delayMs = RETRY_BASE_DELAY_MS * (2 ** state.retryCount);
    state.retryCount += 1;
    state.retryTimer = setTimeout(() => {
      state.retryTimer = undefined;
      void runTypeCheck(type);
    }, delayMs);
  };

  const runTypeCheck = async (type: OperationalAlertType): Promise<void> => {
    if (stopped) return;
    const state = typeState[type];
    if (state.inFlight) {
      state.rerunNeeded = true;
      return;
    }

    clearRetryTimer(type);
    const lowStock = type === 'feed_low_stock'
      ? getNotificationCandidates({ feeds: sources.feeds, additives: sources.additives }).lowStock
      : [];
    const overdue = type === 'asset_overdue'
      ? getNotificationCandidates({ assets: sources.assets }).overdue
      : [];
    const hasCandidates = type === 'feed_low_stock' ? lowStock.length > 0 : overdue.length > 0;
    if (!hasCandidates) {
      state.needsRetry = false;
      state.retryCount = 0;
      return;
    }

    let failed = false;
    state.inFlight = true;
    try {
      const recentIds = await NotificationService.getRecentUnreadOperationalEntityIds(companyId, type);
      if (stopped) return;
      if (recentIds === null) {
        failed = true;
        scheduleRetry(type);
        return;
      }

      state.needsRetry = false;
      state.retryCount = 0;

      if (type === 'feed_low_stock') {
        const pending = lowStock.filter((item) => !recentIds.has(item.itemId));
        if (pending.length > 0) {
          await Promise.all(
            pending.map((item) => NotificationService.createLowStockNotification(
              companyId,
              item.itemName,
              item.itemType,
              item.currentStock,
              item.reorderLevel,
              item.unit,
              item.itemId,
              recentIds,
            )),
          );
        }
      } else {
        const pending = overdue.filter((item) => !recentIds.has(item.assetId));
        if (pending.length > 0) {
          await Promise.all(
            pending.map((item) => NotificationService.createOverdueAssetNotification(
              companyId,
              item.assetId,
              item.assetName,
              item.holderName,
              item.expectedReturn,
              recentIds,
            )),
          );
        }
      }
    } catch (error) {
      if (stopped) return;
      failed = true;
      console.error('Error running fallback operational notification check:', error);
      scheduleRetry(type);
    } finally {
      state.inFlight = false;
      const shouldRetryOnOnline = state.onlineWhileInFlight;
      state.onlineWhileInFlight = false;
      const shouldRerun = !failed && state.rerunNeeded;
      state.rerunNeeded = false;
      if (!stopped && (shouldRetryOnOnline || shouldRerun)) {
        clearRetryTimer(type);
        void runTypeCheck(type);
      }
    }
  };

  const scheduleCheck = (...types: OperationalAlertType[]) => {
    if (stopped) return;
    for (const type of types) pendingTypes.add(type);
    if (debounce) clearTimeout(debounce);
    debounce = setTimeout(() => {
      debounce = undefined;
      const typesToRun = [...pendingTypes];
      pendingTypes.clear();
      for (const type of typesToRun) void runTypeCheck(type);
    }, LEGACY_CHECK_DEBOUNCE_MS);
  };

  const handleOnline = () => {
    if (stopped) return;
    for (const type of ['feed_low_stock', 'asset_overdue'] as const) {
      const state = typeState[type];
      if (!state.needsRetry) continue;
      state.retryCount = 0;
      clearRetryTimer(type);
      if (state.inFlight) {
        state.onlineWhileInFlight = true;
      } else {
        void runTypeCheck(type);
      }
    }
  };

  const onlineTarget = typeof window !== 'undefined' && typeof window.addEventListener === 'function'
    ? window
    : null;
  onlineTarget?.addEventListener('online', handleOnline);

  const subscribe = <K extends keyof NotificationSources>(
    key: K,
    source: ReturnType<typeof collection> | ReturnType<typeof query>,
    alertType: OperationalAlertType,
  ) => (
    onSnapshot(source, (snapshot) => {
      sources[key] = snapshot.docs.map((item) => ({
        id: item.id,
        ...(item.data() as Record<string, unknown>),
      })) as NotificationSources[K];
      scheduleCheck(alertType);
    })
  );

  const unsubscribers = [
    subscribe('feeds', collection(db, 'companies', companyId, 'feeds'), 'feed_low_stock'),
    subscribe('additives', collection(db, 'companies', companyId, 'additives'), 'feed_low_stock'),
    subscribe('assets', query(collection(db, 'assets'), where('companyId', '==', companyId)), 'asset_overdue'),
  ];
  const interval = setInterval(() => scheduleCheck('feed_low_stock', 'asset_overdue'), LEGACY_CHECK_INTERVAL_MS);

  return () => {
    stopped = true;
    pendingTypes.clear();
    if (debounce) clearTimeout(debounce);
    clearInterval(interval);
    clearRetryTimer('feed_low_stock');
    clearRetryTimer('asset_overdue');
    onlineTarget?.removeEventListener('online', handleOnline);
    unsubscribers.forEach((unsubscribe) => unsubscribe());
  };
};

export const useNotificationChecker = (companyId?: string, role?: string) => {
  useEffect(() => {
    if (!companyId || role === 'buyer') return;

    let legacyCleanup: (() => void) | undefined;
    let fallbackTimer: ReturnType<typeof setTimeout> | undefined;
    let refreshRequested = false;
    let active = true;
    let summaryFresh = false;
    const startLegacyChecker = () => {
      if (active && !summaryFresh && !legacyCleanup) legacyCleanup = setupLegacyNotificationChecker(companyId);
    };
    const stopLegacyChecker = () => {
      legacyCleanup?.();
      legacyCleanup = undefined;
    };
    const requestSummaryRefresh = () => {
      if (refreshRequested) return;
      refreshRequested = true;
      fallbackTimer = setTimeout(startLegacyChecker, 15_000);
      const ensureSummary = httpsCallable<{ companyId: string }, { refreshed: boolean }>(
        getFunctions(app),
        'ensureOperationalSummary',
      );
      void ensureSummary({ companyId }).catch(() => {
        if (fallbackTimer) clearTimeout(fallbackTimer);
        fallbackTimer = undefined;
        startLegacyChecker();
      });
    };

    const unsubscribeSummary = onSnapshot(
      doc(db, 'companies', companyId, 'summaries', 'dashboard'),
      { includeMetadataChanges: true },
      (snapshot) => {
        summaryFresh = snapshot.exists() && isOperationalSummaryFresh(snapshot.data());
        if (summaryFresh) {
          if (fallbackTimer) clearTimeout(fallbackTimer);
          fallbackTimer = undefined;
          stopLegacyChecker();
          return;
        }
        if (!snapshot.metadata.fromCache) requestSummaryRefresh();
      },
      () => {
        summaryFresh = false;
        requestSummaryRefresh();
      },
    );

    return () => {
      active = false;
      unsubscribeSummary();
      if (fallbackTimer) clearTimeout(fallbackTimer);
      stopLegacyChecker();
    };
  }, [companyId, role]);
};
