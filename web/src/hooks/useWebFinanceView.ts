'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { app, auth } from '@/lib/firebase';
import { callRegionalCallable } from '@/lib/regionalCallable';
import { readWebView, saveWebView, removeWebView, isWebViewConnectionError } from '@/lib/webViewCache';
import { clearWebSessionCache, readWebSession, requestWebSession, subscribeWebSession, webSessionGeneration, writeWebSession } from '@/lib/webSessionCache';
import { useAuth } from '@/contexts/AuthContext';
import { useWebRevisions, type WebRevisions } from './useWebRevisions';

type FinanceRecord = { id: string; type: 'expense' | 'income' };
type Summary = { totalExpense: number | null; totalIncome: number | null; profit: number | null;
  count: number; expenseCount: number; incomeCount: number; months: { key: string; income: number; expenses: number }[] };
type View<T, P> = { summary: Summary; records: T[]; pageIds: string[]; recentIds: string[]; nextCursor: string | null; resetRequired: boolean; ponds?: P[] };

function lookupRecordsByIds<T>(ids: string[] | undefined, recordsByKey: Map<string, T | T[]>): T[] {
  if (!ids?.length || !recordsByKey.size) return [];
  const result: T[] = [];
  for (let i = 0; i < ids.length; i++) {
    const match = recordsByKey.get(ids[i]);
    if (match === undefined) continue;
    if (Array.isArray(match)) {
      for (let j = 0; j < match.length; j++) result.push(match[j]);
    } else {
      result.push(match);
    }
  }
  return result;
}

export function useWebFinanceView<T extends FinanceRecord, P>(cycle: string, tab: 'overview' | 'expenses' | 'income', search: string, enabled: boolean) {
  const { user, company } = useAuth();
  const uid = user?.uid, companyId = company?.id;
  const identity = enabled && !user?.founderAccessSuspended && uid && companyId && companyId === user?.companyId
    ? JSON.stringify([uid, companyId, user?.role, user?.permissionOverrides, user?.founderAccessSuspended, company?.ownerId, company?.teamMembers]) : null;
  const type = tab === 'overview' ? 'overview' : tab === 'income' ? 'income' : 'expense';
  const revisions = useWebRevisions(companyId, company as unknown as WebRevisions, Boolean(identity));
  const revisionsPending = Boolean(revisions?.__revisionsPending);
  const financeRevision = revisions?.webFinanceRevision ?? revisions?.webDataRevision ?? 0;
  const choicesRevision = revisions?.webPondChoicesRevision ?? revisions?.webDataRevision ?? 0;
  const queryKey = JSON.stringify([identity, cycle, type, search]);
  const sessionKey = JSON.stringify(["finance", queryKey, financeRevision, choicesRevision]);
  const choicesKey = JSON.stringify(["choices", identity, choicesRevision]);
  const key = useMemo(() => ({ value: sessionKey }), [sessionKey]);
  const current = useRef(key);
  useLayoutEffect(() => { current.current = key; }, [key]);
  const [state, setState] = useState<{ key: { value: string }; view: View<T, P>; saved?: boolean } | null>(null);
  const [failureState, setFailure] = useState<{ key: { value: string }; error: Error } | null>(null);
  const error = failureState?.key === key ? failureState.error : null;
  const [loadingMore, setLoadingMore] = useState(false);
  const requestNumber = useRef(0);
  const origin = useRef({});
  const [invalidation, setInvalidation] = useState(0);
  useEffect(() => subscribeWebSession((domain, source, denial) => {
    if (domain !== 'finance' || source === origin.current) return;
    if (denial) { setState(null); setFailure({ key: current.current, error: denial instanceof Error ? denial : new Error('Finance could not be loaded.') }); }
    else setInvalidation(value => value + 1);
  }), []);
  const view = state?.key === key && identity ? state.view : null;
  const load = useCallback(async (cursor: string | null = null, changed?: { type: 'expense' | 'income'; id: string }) => {
    if (!identity || !companyId || !uid) return;
    const captured = key, number = ++requestNumber.current, generation = webSessionGeneration('finance');
    try {
      const get = (payload: Record<string, unknown>) =>
        callRegionalCallable<Record<string, unknown>, View<T, P>>(app, 'getWebFinanceView', payload, { timeout: 540000 });
      const query = { companyId, scope: cycle, type, search, ...(changed ? { changed } : {}) };
      const choices = readWebSession<P[]>(choicesKey);
      const includePonds = !cursor && !choices;
      const request = (requestCursor: string | null, include: boolean) => requestWebSession(JSON.stringify([sessionKey, requestCursor, include, changed]), () => get({ ...query, cursor: requestCursor, includePonds: include }));
      let result = await request(cursor, includePonds);
      if (result.data.resetRequired && cursor) {
        cursor = null;
        result = await request(null, !choices);
      }
      if (current.current !== captured || auth.currentUser?.uid !== uid || number !== requestNumber.current || generation !== webSessionGeneration('finance')) return;
      const ponds = result.data.ponds ?? choices;
      if (result.data.ponds) writeWebSession(choicesKey, result.data.ponds, generation);
      result = { ...result, data: { ...result.data, ponds } };
      setFailure(null);
      if (!cursor) {
        writeWebSession(sessionKey, result.data, generation);
        void saveWebView(`finance:${queryKey}`, result.data, () => generation === webSessionGeneration('finance') && auth.currentUser?.uid === uid);
      }
      setState(previous => {
        const old = previous?.key === captured ? previous.view : null;
        return { key: captured, view: cursor && old ? { ...result.data, ponds: old.ponds,
          records: [...new Map([...old.records, ...result.data.records].map(record => [`${record.type}:${record.id}`, record])).values()],
          pageIds: [...new Set([...old.pageIds, ...result.data.pageIds])],
        } : result.data };
      });
    } catch (failure) {
      const valid = () => current.current === captured && auth.currentUser?.uid === uid && number === requestNumber.current && generation === webSessionGeneration('finance');
      if (!valid()) return;
      if (isWebViewConnectionError(failure)) {
        const cached = await readWebView<View<T, P>>(`finance:${queryKey}`);
        if (!valid()) return;
        if (cached) {
          setState(previous => ({ key: captured, view: previous?.key === captured ? previous.view : cached, saved: true }));
          setFailure(null);
          return;
        }
      }
      if (!isWebViewConnectionError(failure)) {
        clearWebSessionCache('finance', origin.current, failure);
        const deniedGeneration = webSessionGeneration('finance');
        const validDenial = () => current.current === captured && auth.currentUser?.uid === uid && number === requestNumber.current && deniedGeneration === webSessionGeneration('finance');
        await removeWebView(`finance:${queryKey}`, validDenial);
        if (!validDenial()) return;
      }
      if (current.current === captured && auth.currentUser?.uid === uid && number === requestNumber.current) {
        setState(null);
        setFailure({ key: captured, error: failure instanceof Error ? failure : new Error('Finance could not be loaded.') });
      }
    }
  }, [identity, companyId, uid, key, queryKey, sessionKey, choicesKey, cycle, type, search]);
  useEffect(() => { if (!identity) clearWebSessionCache('finance', origin.current); }, [identity]);
  useEffect(() => {
    if (!identity) return;
    let active = true;
    const generation = webSessionGeneration('finance');
    const cached = readWebSession<View<T, P>>(sessionKey);
    if (cached) void Promise.resolve(cached).then(view => {
      if (active && auth.currentUser?.uid === uid && generation === webSessionGeneration('finance')) {
        setState({ key, view }); setFailure(null);
      }
    });
    const delay = revisionsPending && financeRevision === 0 && choicesRevision === 0 ? 250 : 100;
    const timer = cached ? undefined : setTimeout(() => { void load(); }, delay);
    const reconnect = () => { clearWebSessionCache('finance', origin.current); void load(); };
    if (typeof window !== 'undefined') window.addEventListener('online', reconnect);
    return () => { active = false; clearTimeout(timer); if (typeof window !== 'undefined') window.removeEventListener('online', reconnect); };
  }, [identity, key, load, sessionKey, uid, invalidation, revisionsPending, financeRevision, choicesRevision]);
  const loadMore = async () => {
    if (!view?.nextCursor || loadingMore) return;
    setLoadingMore(true);
    try { await load(view.nextCursor); } finally { setLoadingMore(false); }
  };
  const records = useMemo(() => view?.records ?? [], [view?.records]);
  const ponds = useMemo(() => view?.ponds ?? [], [view?.ponds]);
  const recordsByKey = useMemo(() => {
    const map = new Map<string, T | T[]>();
    for (let i = 0; i < records.length; i++) {
      const record = records[i];
      const recordKey = `${record.type}:${record.id}`;
      const existing = map.get(recordKey);
      if (existing === undefined) {
        map.set(recordKey, record);
      } else if (Array.isArray(existing)) {
        existing.push(record);
      } else {
        map.set(recordKey, [existing, record]);
      }
    }
    return map;
  }, [records]);
  const page = useMemo(() => lookupRecordsByIds(view?.pageIds, recordsByKey), [view?.pageIds, recordsByKey]);
  const recent = useMemo(() => lookupRecordsByIds(view?.recentIds, recordsByKey), [view?.recentIds, recordsByKey]);
  return { records, page, recent,
    ponds, summary: view?.summary, loading: Boolean(identity && !view && !error),
    saved: Boolean(view && state?.saved), error: identity ? error : null, hasMore: Boolean(view?.nextCursor), loadingMore, loadMore,
    refresh: (changed?: { type: 'expense' | 'income'; id: string }) => { clearWebSessionCache('finance', origin.current); return load(null, changed); } };
}
