import { useEffect, useMemo, useState } from 'react';
import { pondAlerts, pondInboxScope, type PondReceipt, type PondSnapshot } from './pondInbox';

export type PondInboxStore = {
  listen(companyId: string, next: (snapshot: PondSnapshot) => void, fail: () => void): () => void;
  save(companyId: string, uid: string, pondId: string, itemId: string, value: PondReceipt): Promise<void>;
};

// The web and Expo bundles each supply their own Firebase SDK and connection.
export function usePondInbox(store: PondInboxStore, user: Parameters<typeof pondInboxScope>[0],
  company: Parameters<typeof pondInboxScope>[1], language: string, enabled = true) {
  const scope = enabled ? pondInboxScope(user, company) : null;
  const companyId = company?.id;
  const uid = user?.uid;
  const session = useMemo(() => ({ scope }), [scope]);
  const [state, setState] = useState<{ session: typeof session; snapshot: PondSnapshot; now: Date } | null>(null);
  useEffect(() => {
    if (!session.scope || !companyId) return;
    let active = true;
    const unsubscribe = store.listen(companyId, snapshot => {
      if (active && !snapshot.metadata.fromCache) setState({ session, snapshot, now: new Date() });
    }, () => { if (active) setState(null); });
    // A previously fresh reading can expire while the inbox is open.
    const timer = setInterval(() => setState(old => old?.session === session
      ? { ...old, now: new Date() } : old), 60_000);
    return () => { active = false; clearInterval(timer); unsubscribe(); };
  }, [store, companyId, session]);
  const alerts = useMemo(() => session.scope && uid && state?.session === session
    ? pondAlerts(state.snapshot, uid, language, state.now) : [], [session, state, uid, language]);
  const visible = alerts.filter(item => !item.dismissed);
  const byId = new Map(visible.map(item => [item.id, item]));
  const unread = visible.filter(item => !item.read);
  const save = async (value: PondReceipt, id?: string) => {
    if (!companyId || !uid || !scope) return;
    const targets = value === 'read' ? unread : visible;
    await Promise.all(targets.filter(item => !id || item.id === id).map(item =>
      store.save(companyId, uid, item.pondId, item.itemId, value)));
  };
  return { alerts, byId, unreadCount: unread.length, save };
}
