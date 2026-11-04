'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { app, auth } from '@/lib/firebase';
import { readWebView, saveWebView, removeWebView, isWebViewConnectionError } from '@/lib/webViewCache';
import { useAuth } from '@/contexts/AuthContext';

type FinanceRecord = { id: string; type: 'expense' | 'income' };
type Summary = { totalExpense: number | null; totalIncome: number | null; profit: number | null;
  count: number; expenseCount: number; incomeCount: number; months: { key: string; income: number; expenses: number }[] };
type View<T, P> = { summary: Summary; records: T[]; pageIds: string[]; recentIds: string[]; nextCursor: string | null; resetRequired: boolean; ponds?: P[] };

export function useWebFinanceView<T extends FinanceRecord, P>(cycle: string, tab: 'overview' | 'expenses' | 'income', search: string, enabled: boolean) {
  const { user, company } = useAuth();
  const uid = user?.uid, companyId = company?.id;
  const identity = enabled && uid && companyId && companyId === user?.companyId
    ? JSON.stringify([uid, companyId, user?.role, user?.permissionOverrides, company?.ownerId]) : null;
  const type = tab === 'overview' ? 'overview' : tab === 'income' ? 'income' : 'expense';
  const queryKey = JSON.stringify([identity, cycle, type, search]);
  const key = useMemo(() => ({ value: queryKey }), [queryKey]);
  const current = useRef(key);
  const revision = (company as unknown as { webDataRevision?: number })?.webDataRevision || 0;
  const [state, setState] = useState<{ key: { value: string }; view: View<T, P>; saved?: boolean } | null>(null);
  const [failureState, setFailure] = useState<{ key: { value: string }; error: Error } | null>(null);
  const error = failureState?.key === key ? failureState.error : null;
  const [loadingMore, setLoadingMore] = useState(false);
  const requestNumber = useRef(0);
  const view = state?.key === key && identity ? state.view : null;
  const load = useCallback(async (cursor: string | null = null, changed?: { type: 'expense' | 'income'; id: string }) => {
    if (!identity || !companyId || !uid) return;
    const captured = key, number = ++requestNumber.current;
    try {
      const get = httpsCallable<Record<string, unknown>, View<T, P>>(getFunctions(app), 'getWebFinanceView', { timeout: 540000 });
      const query = { companyId, scope: cycle, type, search, ...(changed ? { changed } : {}) };
      let result = await get({ ...query, cursor, includePonds: !cursor });
      if (result.data.resetRequired && cursor) {
        cursor = null;
        result = await get({ ...query, cursor: null, includePonds: true });
      }
      if (current.current !== captured || auth.currentUser?.uid !== uid || number !== requestNumber.current) return;
      setFailure(null);
      if (!cursor) void saveWebView(`finance:${queryKey}`, result.data);
      setState(previous => {
        const old = previous?.key === captured ? previous.view : null;
        return { key: captured, view: cursor && old ? { ...result.data, ponds: old.ponds,
          records: [...new Map([...old.records, ...result.data.records].map(record => [`${record.type}:${record.id}`, record])).values()],
          pageIds: [...new Set([...old.pageIds, ...result.data.pageIds])],
        } : result.data };
      });
    } catch (failure) {
      if (isWebViewConnectionError(failure)) {
        const cached = await readWebView<View<T, P>>(`finance:${queryKey}`);
        if (current.current === captured && auth.currentUser?.uid === uid && number === requestNumber.current && cached) {
          setState(previous => ({ key: captured, view: previous?.key === captured ? previous.view : cached, saved: true }));
          setFailure(null);
          return;
        }
      }
      if (!isWebViewConnectionError(failure)) await removeWebView(`finance:${queryKey}`);
      if (current.current === captured && number === requestNumber.current) {
        setState(null);
        setFailure({ key: captured, error: failure instanceof Error ? failure : new Error('Finance could not be loaded.') });
      }
    }
  }, [identity, companyId, uid, key, queryKey, cycle, type, search]);
  useEffect(() => {
    current.current = key;
    if (!identity) return;
    const timer = setTimeout(() => { void load(); }, 100);
    const reconnect = () => { void load(); };
    if (typeof window !== 'undefined') window.addEventListener('online', reconnect);
    return () => { clearTimeout(timer); if (typeof window !== 'undefined') window.removeEventListener('online', reconnect); };
  }, [identity, key, load, revision]);
  const loadMore = async () => {
    if (!view?.nextCursor || loadingMore) return;
    setLoadingMore(true);
    try { await load(view.nextCursor); } finally { setLoadingMore(false); }
  };
  const find = (ids: string[]) => ids.flatMap(id => view?.records.filter(record => `${record.type}:${record.id}` === id) || []);
  return { records: view?.records || [], page: find(view?.pageIds || []), recent: find(view?.recentIds || []),
    ponds: view?.ponds || [], summary: view?.summary, loading: Boolean(identity && !view && !error),
    saved: Boolean(view && state?.saved), error: identity ? error : null, hasMore: Boolean(view?.nextCursor), loadingMore, loadMore,
    refresh: (changed?: { type: 'expense' | 'income'; id: string }) => load(null, changed) };
}
