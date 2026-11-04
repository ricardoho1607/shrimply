'use client';

import { useEffect, useMemo, useState } from 'react';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { app, auth } from '@/lib/firebase';
import { readWebView, saveWebView, removeWebView, isWebViewConnectionError } from '@/lib/webViewCache';
import { useAuth } from '@/contexts/AuthContext';
import { useFarmDateKey } from './useFarmDateKey';
import { FARM_OPERATIONAL_DAY_ROLLOVER_HOUR } from '../../../shared/farmDate';

export function useWebPondOverview<T>(enabled = true) {
  const { user, company } = useAuth();
  const calendarDay = useFarmDateKey(company?.timeZone);
  const operationalDay = useFarmDateKey(company?.timeZone, FARM_OPERATIONAL_DAY_ROLLOVER_HOUR);
  const identity = enabled && user?.uid && company && company.id === user.companyId
    ? JSON.stringify([user.uid, company.id, user.role, user.permissionOverrides, company.ownerId, company.businessSize, company.timeZone]) : null;
  const scope = useMemo(() => identity ? { identity } : null, [identity]);
  const revision = (company as unknown as { webDataRevision?: number })?.webDataRevision || 0;
  const [retryNumber, setRetryNumber] = useState(0);
  const [state, setState] = useState<{ scope: { identity: string }; data: T[]; error: Error | null; saved?: boolean } | null>(null);
  const companyId = company?.id, uid = user?.uid;
  useEffect(() => {
    if (!scope || !companyId || !uid) return;
    let active = true;
    const timer = setTimeout(() => {
      const get = httpsCallable<{ companyId: string }, { ponds: T[] }>(getFunctions(app), 'getWebPondOverview');
      void get({ companyId }).then(result => {
        if (active && auth.currentUser?.uid === uid) {
          setState({ scope, data: result.data.ponds, error: null });
          void saveWebView(`ponds:${scope.identity}`, result.data.ponds);
        }
      }).catch(async error => {
        const cached = isWebViewConnectionError(error) ? await readWebView<T[]>(`ponds:${scope.identity}`) : null;
        if (!isWebViewConnectionError(error)) await removeWebView(`ponds:${scope.identity}`);
        if (active && auth.currentUser?.uid === uid) setState({ scope, data: cached || [], error: cached ? null : error, saved: Boolean(cached) });
      });
    }, 100);
    return () => { active = false; clearTimeout(timer); };
  }, [scope, companyId, uid, revision, calendarDay, operationalDay, retryNumber]);
  useEffect(() => {
    if (!scope || typeof window === 'undefined') return;
    const reconnect = () => setRetryNumber(value => value + 1);
    window.addEventListener('online', reconnect);
    return () => window.removeEventListener('online', reconnect);
  }, [scope]);
  return { saved: Boolean(scope && state?.scope === scope && state.saved), retry: () => setRetryNumber(value => value + 1), data: scope && state?.scope === scope ? state.data : [],
    loading: Boolean(scope && state?.scope !== scope), error: scope && state?.scope === scope ? state.error : null };
}
