import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  setDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import type { OrsonThreadRecord } from './phase1Helpers';
import {
  buildFirestoreThreadDoc,
  parseFirestoreThreadDoc,
  type OrsonThreadSyncState,
} from './threadStore';

export function subscribeUserOrsonThreads(params: {
  db: Firestore;
  uid: string;
  companyId: string;
  onThreads: (threads: OrsonThreadRecord[]) => void;
  onSyncState?: (state: OrsonThreadSyncState) => void;
}): () => void {
  const { db, uid, companyId, onThreads, onSyncState } = params;
  if (
    !db ||
    !uid ||
    !companyId ||
    typeof collection !== 'function' ||
    typeof query !== 'function' ||
    typeof where !== 'function' ||
    typeof limit !== 'function' ||
    typeof onSnapshot !== 'function'
  ) {
    onSyncState?.('local');
    return () => {};
  }

  try {
    onSyncState?.('syncing');
    const threadsQuery = query(
      collection(db, 'users', uid, 'orsonThreads'),
      where('companyId', '==', companyId),
      limit(25),
    );
    return onSnapshot(
      threadsQuery,
      (snapshot) => {
        const remote: OrsonThreadRecord[] = [];
        snapshot.docs.forEach((entry) => {
          const parsed = parseFirestoreThreadDoc(
            entry.id,
            entry.data() as Record<string, unknown>,
            companyId,
          );
          if (parsed) remote.push(parsed);
        });
        remote.sort((a, b) => b.updatedAt - a.updatedAt);
        onThreads(remote);
        onSyncState?.('synced');
      },
      () => {
        // Gracefully stay on local persistence if rules are not yet deployed or offline.
        onSyncState?.('local');
      },
    );
  } catch {
    onSyncState?.('local');
    return () => {};
  }
}

export async function saveRemoteOrsonThread(
  db: Firestore,
  uid: string,
  thread: OrsonThreadRecord,
): Promise<boolean> {
  if (!db || !uid || !thread?.id || typeof doc !== 'function' || typeof setDoc !== 'function') {
    return false;
  }
  try {
    await setDoc(
      doc(db, 'users', uid, 'orsonThreads', thread.id),
      buildFirestoreThreadDoc(thread),
    );
    return true;
  } catch {
    return false;
  }
}

export async function deleteRemoteOrsonThread(
  db: Firestore,
  uid: string,
  threadId: string,
): Promise<boolean> {
  if (!db || !uid || !threadId || typeof doc !== 'function' || typeof deleteDoc !== 'function') {
    return false;
  }
  try {
    await deleteDoc(doc(db, 'users', uid, 'orsonThreads', threadId));
    return true;
  } catch {
    return false;
  }
}
