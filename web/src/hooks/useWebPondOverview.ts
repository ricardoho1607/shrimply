'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { app, auth } from '@/lib/firebase';
import { requestWebPondOverview } from '@/lib/webPondOverviewRequest';
import { readWebViewSnapshot, saveWebView, removeWebView, isWebViewConnectionError } from '@/lib/webViewCache';
import { clearWebSessionCache, readWebSession, requestWebSession, subscribeWebSession, webSessionGeneration, writeWebSession } from '@/lib/webSessionCache';
import { useAuth } from '@/contexts/AuthContext';
import { useFarmDateKey } from './useFarmDateKey';
import { useWebRevisions, type WebRevisions } from './useWebRevisions';
import { FARM_OPERATIONAL_DAY_ROLLOVER_HOUR } from '../../../shared/farmDate';
import { hasFarmPermission } from '../../../shared/permissions';

export function useWebPondOverview<T>(enabled = true) {
  const { user, company, loading, companyLoading } = useAuth();
  const calendarDay = useFarmDateKey(company?.timeZone);
  const operationalDay = useFarmDateKey(company?.timeZone, FARM_OPERATIONAL_DAY_ROLLOVER_HOUR);
  const identity = enabled && !user?.founderAccessSuspended && user?.uid && company && company.id === user.companyId
    ? JSON.stringify([user.uid, company.id, user.role, user.permissionOverrides, user.founderAccessSuspended, company.ownerId, company.teamMembers, company.businessSize, company.timeZone]) : null;
  const scope = useMemo(() => identity ? { identity } : null, [identity]);
  const revisions = useWebRevisions(company?.id, company as unknown as WebRevisions, Boolean(identity));
  const revisionsPending = Boolean(revisions?.__revisionsPending);
  const revision = revisions?.webPondRevision ?? revisions?.webDataRevision ?? 0;
  const sessionKey = JSON.stringify(["ponds", identity, revision, calendarDay, operationalDay]);
  const [retryNumber, setRetryNumber] = useState(0);
  const [state, setState] = useState<{ scope: { identity: string }; data: T[]; error: Error | null; savedAt?: number; offline?: boolean; previewSession?: string } | null>(null);
  const origin = useRef({});
  const requestedScope = useRef<typeof scope>(null);
  useEffect(() => subscribeWebSession((domain, source, denial) => {
    if (domain !== 'ponds' || source === origin.current) return;
    if (denial && scope) setState({ scope, data: [], error: denial instanceof Error ? denial : new Error('Ponds could not be loaded.') });
    else if (!denial) setRetryNumber(value => value + 1);
  }), [scope]);
  const companyId = company?.id, uid = user?.uid;
  useEffect(() => { if (!identity) clearWebSessionCache('ponds', origin.current); }, [identity]);
  const signInTime = auth.currentUser?.metadata?.lastSignInTime;
  const mayPreview = !loading && !companyLoading && !!user && !!company &&
    (company.ownerId === uid || company.teamMembers?.includes(user.uid)) &&
    hasFarmPermission(user, 'viewFarm', company.ownerId);
  useEffect(() => {
    if (!mayPreview || !scope || !uid || !signInTime || auth.currentUser?.uid !== uid || readWebSession(sessionKey)) return;
    let active = true;
    const generation = webSessionGeneration('ponds');
    void readWebViewSnapshot<T[]>(`ponds:${scope.identity}`).then(snapshot => {
      if (!active || snapshot?.signInTime !== signInTime || auth.currentUser?.uid !== uid || generation !== webSessionGeneration('ponds')) return;
      // A slower disk read must never replace the live response or a denial.
      setState(previous => previous?.scope === scope ? previous : { scope, data: snapshot.value, error: null, savedAt: snapshot.savedAt, previewSession: signInTime });
    });
    return () => { active = false; };
  }, [mayPreview, scope, uid, signInTime, sessionKey]);
  useEffect(() => {
    if (!scope || !companyId || !uid) return;
    let active = true;
    const generation = webSessionGeneration('ponds');
    const cached = readWebSession<T[]>(sessionKey);
    if (cached) void Promise.resolve(cached).then(data => {
      if (active && auth.currentUser?.uid === uid && generation === webSessionGeneration('ponds')) setState({ scope, data, error: null });
    });
    // Wait briefly while the tiny meta/revisions doc arrives on cold load so the
    // first callable carries the live revision and hits the server pondOverview cache.
    // Coalesce rapid live revisions, not the first settled visit to a farm.
    const delay = requestedScope.current === scope
      ? 100
      : (revisionsPending && revision === 0 ? 250 : 0);
    const timer = cached ? undefined : setTimeout(() => {
      if (!active || auth.currentUser?.uid !== uid || generation !== webSessionGeneration('ponds')) return;
      requestedScope.current = scope;
      const requestSignInTime = auth.currentUser?.metadata?.lastSignInTime;
      // The request is shared across mounts. Use the auth/session generation,
      // not the first consumer's mount state, to authorize a potential retry.
      const isCurrentSession = () => auth.currentUser?.uid === uid &&
        auth.currentUser?.metadata?.lastSignInTime === requestSignInTime &&
        generation === webSessionGeneration('ponds');
      void requestWebSession(sessionKey, () => requestWebPondOverview<T>(app, companyId, isCurrentSession, revision)).then(result => {
        if (active && isCurrentSession()) {
          writeWebSession(sessionKey, result.data.ponds, generation);
          setState({ scope, data: result.data.ponds, error: null });
          void saveWebView(`ponds:${scope.identity}`, result.data.ponds, isCurrentSession, requestSignInTime);
        }
      }).catch(async error => {
        const valid = () => active && isCurrentSession();
        if (!valid()) return;
        const cached = isWebViewConnectionError(error) ? await readWebViewSnapshot<T[]>(`ponds:${scope.identity}`) : null;
        if (!valid()) return;
        if (!isWebViewConnectionError(error)) {
          clearWebSessionCache('ponds', origin.current, error);
          const deniedGeneration = webSessionGeneration('ponds');
          const validDenial = () => active && auth.currentUser?.uid === uid && deniedGeneration === webSessionGeneration('ponds');
          setState({ scope, data: [], error });
          await removeWebView(`ponds:${scope.identity}`, validDenial);
          return;
        }
        if (active && auth.currentUser?.uid === uid) setState({ scope, data: cached?.value ?? [], error: cached ? null : error, savedAt: cached?.savedAt, offline: true });
      });
    }, delay);
    return () => { active = false; clearTimeout(timer); };
  }, [scope, companyId, uid, sessionKey, retryNumber, revisionsPending, revision]);
  useEffect(() => {
    if (!scope || typeof window === 'undefined') return;
    const reconnect = () => { clearWebSessionCache('ponds', origin.current); setRetryNumber(value => value + 1); };
    window.addEventListener('online', reconnect);
    return () => window.removeEventListener('online', reconnect);
  }, [scope]);
  const visible = scope && state?.scope === scope &&
    (!state.previewSession || (mayPreview && state.previewSession === signInTime && auth.currentUser?.uid === uid)) ? state : null;
  return {
    saved: Boolean(visible?.savedAt),
    savedAt: visible?.savedAt,
    offline: visible?.offline,
    retry: () => { clearWebSessionCache('ponds', origin.current); setRetryNumber(value => value + 1); },
    data: visible?.data ?? [],
    loading: Boolean(scope && !visible),
    error: visible?.error ?? null,
  };
}
