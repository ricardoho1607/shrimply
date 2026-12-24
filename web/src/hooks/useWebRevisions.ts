'use client';

import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export type WebRevisions = {
  webDataRevision?: number;
  webPondRevision?: number;
  webFinanceRevision?: number;
  webPondChoicesRevision?: number;
};

type ListenerEntry = {
  value: WebRevisions | null;
  subscribers: Set<(value: WebRevisions | null) => void>;
  unsubscribe: () => void;
};

const activeListeners = new Map<string, ListenerEntry>();

function subscribeCompanyRevisions(
  companyId: string,
  callback: (value: WebRevisions | null) => void,
): () => void {
  let entry = activeListeners.get(companyId);
  if (!entry) {
    const subscribers = new Set<(value: WebRevisions | null) => void>();
    const unsubscribe = onSnapshot(
      doc(db, 'companies', companyId, 'meta', 'revisions'),
      (snapshot) => {
        const current = activeListeners.get(companyId);
        if (!current) return;
        current.value = snapshot.exists() ? (snapshot.data() as WebRevisions) : null;
        current.subscribers.forEach((listener) => listener(current.value));
      },
      () => {
        const current = activeListeners.get(companyId);
        if (!current) return;
        current.value = null;
        current.subscribers.forEach((listener) => listener(null));
      },
    );
    entry = { value: null, subscribers, unsubscribe };
    activeListeners.set(companyId, entry);
  }
  entry.subscribers.add(callback);
  if (entry.value !== null) callback(entry.value);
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
  const [state, setState] = useState<{ companyId: string; value: WebRevisions | null } | null>(null);

  useEffect(() => {
    if (!enabled || !companyId) return;
    let active = true;
    const unsubscribe = subscribeCompanyRevisions(companyId, (value) => {
      if (active) setState({ companyId, value });
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [companyId, enabled]);

  const live = enabled && companyId && state?.companyId === companyId ? state.value : null;
  if (live) return live;
  return legacyCompany || {};
}
