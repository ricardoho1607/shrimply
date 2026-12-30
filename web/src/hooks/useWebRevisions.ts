'use client';

import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export type WebRevisions = {
  webDataRevision?: number;
  webPondRevision?: number;
  webFinanceRevision?: number;
  webPondChoicesRevision?: number;
  __revisionsPending?: boolean;
};

type ListenerEntry = {
  settled: boolean;
  value: WebRevisions | null;
  subscribers: Set<(value: WebRevisions | null, settled: boolean) => void>;
  unsubscribe: () => void;
};

const activeListeners = new Map<string, ListenerEntry>();

function subscribeCompanyRevisions(
  companyId: string,
  callback: (value: WebRevisions | null, settled: boolean) => void,
): () => void {
  let entry = activeListeners.get(companyId);
  if (!entry) {
    const subscribers = new Set<(value: WebRevisions | null, settled: boolean) => void>();
    const unsubscribe = onSnapshot(
      doc(db, 'companies', companyId, 'meta', 'revisions'),
      (snapshot) => {
        const current = activeListeners.get(companyId);
        if (!current) return;
        current.settled = true;
        current.value = snapshot.exists() ? (snapshot.data() as WebRevisions) : null;
        current.subscribers.forEach((listener) => listener(current.value, true));
      },
      () => {
        const current = activeListeners.get(companyId);
        if (!current) return;
        current.settled = true;
        current.value = null;
        current.subscribers.forEach((listener) => listener(null, true));
      },
    );
    entry = { settled: false, value: null, subscribers, unsubscribe };
    activeListeners.set(companyId, entry);
  }
  entry.subscribers.add(callback);
  if (entry.settled) callback(entry.value, true);
  return () => {
    const current = activeListeners.get(companyId);
    if (!current) return;
    current.subscribers.delete(callback);
    if (current.subscribers.size === 0) {
      current.unsubscribe();
      activeListeners.delete(companyId);
    }
  };
}

export function useWebRevisions(
  companyId: string | undefined,
  legacyCompany?: WebRevisions | null,
  enabled = true,
): WebRevisions {
  const [state, setState] = useState<{ companyId: string; value: WebRevisions | null; settled: boolean } | null>(() => {
    if (!enabled || !companyId) return null;
    const existing = activeListeners.get(companyId);
    return existing?.settled ? { companyId, value: existing.value, settled: true } : null;
  });

  useEffect(() => {
    if (!enabled || !companyId) return;
    let active = true;
    const unsubscribe = subscribeCompanyRevisions(companyId, (value, settled) => {
      if (active) setState({ companyId, value, settled });
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [companyId, enabled]);

  const settledForCompany = Boolean(enabled && companyId && state?.companyId === companyId && state.settled);
  const live = settledForCompany ? state?.value ?? null : null;
  if (live) return live;
  const fallback = legacyCompany || {};
  if (!enabled || !companyId || settledForCompany) return fallback;
  const pendingFallback = { ...fallback };
  Object.defineProperty(pendingFallback, '__revisionsPending', { value: true, enumerable: false });
  return pendingFallback;
}
