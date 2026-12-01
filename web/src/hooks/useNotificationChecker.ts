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

const setupLegacyNotificationChecker = (companyId: string) => {
  const sources: NotificationSources = { feeds: [], additives: [], assets: [] };
  let debounce: ReturnType<typeof setTimeout> | undefined;
  const check = () => {
    if (debounce) clearTimeout(debounce);
    debounce = setTimeout(() => {
      const candidates = getNotificationCandidates(sources);
      void Promise.all([
        ...candidates.lowStock.map((item) => NotificationService.createLowStockNotification(
          companyId, item.itemName, item.itemType, item.currentStock, item.reorderLevel, item.unit, item.itemId
        )),
        ...candidates.overdue.map((item) => NotificationService.createOverdueAssetNotification(
          companyId, item.assetId, item.assetName, item.holderName, item.expectedReturn
        )),
      ]);
    }, 500);
  };
  const subscribe = <K extends keyof NotificationSources>(key: K, source: ReturnType<typeof collection> | ReturnType<typeof query>) => (
    onSnapshot(source, (snapshot) => {
      sources[key] = snapshot.docs.map((item) => ({
        id: item.id,
        ...(item.data() as Record<string, unknown>),
      })) as NotificationSources[K];
      check();
    })
  );
  const unsubscribers = [
    subscribe('feeds', collection(db, 'companies', companyId, 'feeds')),
    subscribe('additives', collection(db, 'companies', companyId, 'additives')),
    subscribe('assets', query(collection(db, 'assets'), where('companyId', '==', companyId))),
  ];
  const interval = setInterval(check, 6 * 60 * 60 * 1000);
  return () => {
    if (debounce) clearTimeout(debounce);
    clearInterval(interval);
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
