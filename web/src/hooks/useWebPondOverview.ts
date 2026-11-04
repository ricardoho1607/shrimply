'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { app, auth } from '@/lib/firebase';
import { readWebView, saveWebView, removeWebView, isWebViewConnectionError } from '@/lib/webViewCache';
import { clearWebSessionCache, readWebSession, requestWebSession, subscribeWebSession, webSessionGeneration, writeWebSession } from '@/lib/webSessionCache';
import { useAuth } from '@/contexts/AuthContext';
import { useFarmDateKey } from './useFarmDateKey';
import { FARM_OPERATIONAL_DAY_ROLLOVER_HOUR } from '../../../shared/farmDate';

export function useWebPondOverview<T>(enabled = true) {
  const { user, company } = useAuth();
  const calendarDay = useFarmDateKey(company?.timeZone);
  const operationalDay = useFarmDateKey(company?.timeZone, FARM_OPERATIONAL_DAY_ROLLOVER_HOUR);
  const identity = enabled && !user?.founderAccessSuspended && user?.uid && company && company.id === user.companyId
    ? JSON.stringify([user.uid, company.id, user.role, user.permissionOverrides, user.founderAccessSuspended, company.ownerId, company.teamMembers, company.businessSize, company.timeZone]) : null;
  const scope = useMemo(() => identity ? { identity } : null, [identity]);
  const revisions = company as unknown as { webDataRevision?: number; webPondRevision?: number };
  const revision = revisions?.webPondRevision ?? revisions?.webDataRevision ?? 0;
  const sessionKey = JSON.stringify(["ponds", identity, revision, calendarDay, operationalDay]);
  const [retryNumber, setRetryNumber] = useState(0);
  const [state, setState] = useState<{ scope: { identity: string }; data: T[]; error: Error | null; saved?: boolean } | null>(null);
  const origin = useRef({});
  useEffect(() => subscribeWebSession((domain, source, denial) => {
    if (domain !== 'ponds' || source === origin.current) return;
    if (denial && scope) setState({ scope, data: [], error: denial instanceof Error ? denial : new Error('Ponds could not be loaded.') });
    else if (!denial) setRetryNumber(value => value + 1);
  }), [scope]);
  const companyId = company?.id, uid = user?.uid;
  useEffect(() => { if (!identity) clearWebSessionCache('ponds', origin.current); }, [identity]);
  useEffect(() => {
    if (!scope || !companyId || !uid) return;
    let active = true;
    const generation = webSessionGeneration('ponds');
    const cached = readWebSession<T[]>(sessionKey);
    if (cached) void Promise.resolve(cached).then(data => {
      if (active && auth.currentUser?.uid === uid && generation === webSessionGeneration('ponds')) setState({ scope, data, error: null });
    });
    const timer = cached ? undefined : setTimeout(() => {
      const get = httpsCallable<{ companyId: string }, { ponds: T[] }>(getFunctions(app), 'getWebPondOverview');
      void requestWebSession(sessionKey, () => get({ companyId })).then(result => {
        if (active && auth.currentUser?.uid === uid && generation === webSessionGeneration('ponds')) {
          writeWebSession(sessionKey, result.data.ponds, generation);
          setState({ scope, data: result.data.ponds, error: null });
          void saveWebView(`ponds:${scope.identity}`, result.data.ponds, () => generation === webSessionGeneration('ponds') && auth.currentUser?.uid === uid);
        }
      }).catch(async error => {
        const valid = () => active && auth.currentUser?.uid === uid && generation === webSessionGeneration('ponds');
        if (!valid()) return;
        const cached = isWebViewConnectionError(error) ? await readWebView<T[]>(`ponds:${scope.identity}`) : null;
        if (!valid()) return;
        if (!isWebViewConnectionError(error)) {
          clearWebSessionCache('ponds', origin.current, error);
          const deniedGeneration = webSessionGeneration('ponds');
          const validDenial = () => active && auth.currentUser?.uid === uid && deniedGeneration === webSessionGeneration('ponds');
          await removeWebView(`ponds:${scope.identity}`, validDenial);
          if (!validDenial()) return;
        }
        if (active && auth.currentUser?.uid === uid) setState({ scope, data: cached || [], error: cached ? null : error, saved: Boolean(cached) });
      });
    }, 100);
    return () => { active = false; clearTimeout(timer); };
  }, [scope, companyId, uid, sessionKey, retryNumber]);
  useEffect(() => {
    if (!scope || typeof window === 'undefined') return;
    const reconnect = () => { clearWebSessionCache('ponds', origin.current); setRetryNumber(value => value + 1); };
    window.addEventListener('online', reconnect);
    return () => window.removeEventListener('online', reconnect);
  }, [scope]);
  return { saved: Boolean(scope && state?.scope === scope && state.saved), retry: () => { clearWebSessionCache('ponds', origin.current); setRetryNumber(value => value + 1); }, data: scope && state?.scope === scope ? state.data : [],
    loading: Boolean(scope && state?.scope !== scope), error: scope && state?.scope === scope ? state.error : null };
}
