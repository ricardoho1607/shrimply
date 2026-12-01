/** Compact, account-scoped offline snapshots. Live authorization errors never use this cache. */
const DATABASE = 'shrimply-web-views-v1';
const STORE = 'views';
const MAX_AGE = 7 * 24 * 60 * 60 * 1000;
const MAX_VIEWS = 100;
type SavedView<T> = { key: string; savedAt: number; signInTime?: string; value: T };

async function database(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return null;
  return new Promise(resolve => {
    try {
      const request = indexedDB.open(DATABASE, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(STORE, { keyPath: 'key' }).createIndex('savedAt', 'savedAt');
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch { resolve(null); }
  });
}
export async function readWebViewSnapshot<T>(key: string): Promise<SavedView<T> | null> {
  const db = await database();
  if (!db) return null;
  try {
    return await new Promise(resolve => {
      const request = db.transaction(STORE).objectStore(STORE).get(key);
      request.onsuccess = () => {
        const saved = request.result as SavedView<T> | undefined;
        resolve(saved && Date.now() - saved.savedAt < MAX_AGE ? saved : null);
      };
      request.onerror = () => resolve(null);
    });
  } catch { return null; } finally { db.close(); }
}
export async function readWebView<T>(key: string): Promise<T | null> {
  return (await readWebViewSnapshot<T>(key))?.value ?? null;
}
export async function saveWebView<T>(key: string, value: T, valid: () => boolean = () => true, signInTime?: string): Promise<void> {
  const db = await database();
  if (!db) return;
  try {
    if (!valid()) return;
    await new Promise<void>(resolve => {
      const transaction = db.transaction(STORE, 'readwrite'), store = transaction.objectStore(STORE);
      store.put({ key, savedAt: Date.now(), signInTime, value });
      const count = store.count();
      count.onsuccess = () => {
        let excess = Math.max(0, count.result - MAX_VIEWS);
        const request = store.index('savedAt').openKeyCursor();
        request.onsuccess = () => {
          const cursor = request.result;
          if (cursor && (excess > 0 || Number(cursor.key) <= Date.now() - MAX_AGE)) {
            store.delete(cursor.primaryKey);
            excess--;
            cursor.continue();
          }
        };
      };
      transaction.oncomplete = transaction.onerror = transaction.onabort = () => resolve();
    });
  } catch { /* Private browsing and quota errors must not prevent the live view. */ }
  finally { db.close(); }
}
export async function removeWebView(key: string, valid: () => boolean = () => true): Promise<void> {
  const db = await database();
  if (!db) return;
  try {
    if (!valid()) return;
    await new Promise<void>(resolve => {
      const transaction = db.transaction(STORE, 'readwrite');
      transaction.objectStore(STORE).delete(key);
      transaction.oncomplete = transaction.onerror = transaction.onabort = () => resolve();
    });
  } catch { /* Cache cleanup must not hide the authorization error. */ }
  finally { db.close(); }
}
export function isWebViewConnectionError(error: unknown): boolean {
  const code = (error as { code?: string })?.code;
  return ['functions/unavailable', 'functions/deadline-exceeded', 'unavailable', 'deadline-exceeded'].includes(code || '')
    || (typeof navigator !== 'undefined' && navigator.onLine === false && !['functions/permission-denied', 'functions/unauthenticated', 'permission-denied', 'unauthenticated'].includes(code || ''));
}
