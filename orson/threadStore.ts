import {
  mergeOrsonThreads,
  sanitizeThreadMessages,
  type OrsonThreadRecord,
} from './phase1Helpers';

export type OrsonThreadSyncState = 'local' | 'synced' | 'syncing';

type AsyncOrSyncStorage = {
  getItem(key: string): string | null | Promise<string | null>;
  setItem(key: string, value: string): unknown;
  removeItem?(key: string): unknown;
};

export const threadsLocalStorageKey = (identity: string): string =>
  `orson_threads_v1:${identity}`;

export const parseStoredThreads = (
  raw: string | null,
  companyId: string,
): OrsonThreadRecord[] => {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is OrsonThreadRecord =>
        Boolean(item && typeof item.id === 'string' && Array.isArray(item.messages)),
      )
      .map((item) => ({
        id: item.id,
        companyId: typeof item.companyId === 'string' ? item.companyId : companyId,
        title: typeof item.title === 'string' && item.title.trim() ? item.title : 'Chat',
        ...(typeof item.pondId === 'string' && item.pondId ? { pondId: item.pondId } : {}),
        ...(typeof item.pondName === 'string' && item.pondName ? { pondName: item.pondName } : {}),
        ...(typeof item.cycleId === 'string' && item.cycleId ? { cycleId: item.cycleId } : {}),
        ...(typeof item.cycleName === 'string' && item.cycleName ? { cycleName: item.cycleName } : {}),
        createdAt: typeof item.createdAt === 'number' && Number.isFinite(item.createdAt) ? item.createdAt : Date.now(),
        updatedAt: typeof item.updatedAt === 'number' && Number.isFinite(item.updatedAt) ? item.updatedAt : Date.now(),
        messages: sanitizeThreadMessages(item.messages),
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 25);
  } catch {
    return [];
  }
};

export const loadLocalThreads = async (
  storage: AsyncOrSyncStorage | null | undefined,
  identity: string,
  companyId: string,
): Promise<OrsonThreadRecord[]> => {
  if (!storage) return [];
  try {
    const raw = await storage.getItem(threadsLocalStorageKey(identity));
    return parseStoredThreads(raw, companyId);
  } catch {
    return [];
  }
};

export const saveLocalThreads = (
  storage: AsyncOrSyncStorage | null | undefined,
  identity: string,
  threads: OrsonThreadRecord[],
): void => {
  if (!storage) return;
  try {
    const key = threadsLocalStorageKey(identity);
    if (!threads.length && typeof storage.removeItem === 'function') {
      void Promise.resolve(storage.removeItem(key)).catch(() => {});
      return;
    }
    void Promise.resolve(storage.setItem(key, JSON.stringify(threads.slice(0, 25)))).catch(() => {});
  } catch {
    // Ignore quota/storage errors.
  }
};

export const upsertThreadInList = (
  threads: OrsonThreadRecord[],
  thread: OrsonThreadRecord,
): OrsonThreadRecord[] => mergeOrsonThreads(
  threads.filter((item) => item.id !== thread.id),
  [thread],
);

export const removeThreadFromList = (
  threads: OrsonThreadRecord[],
  threadId: string,
): OrsonThreadRecord[] => threads.filter((item) => item.id !== threadId);

export const buildFirestoreThreadDoc = (thread: OrsonThreadRecord): Record<string, unknown> => {
  const cleanTitle = (thread.title || 'Chat').trim().slice(0, 120) || 'Chat';
  const payload: Record<string, unknown> = {
    companyId: thread.companyId,
    title: cleanTitle,
    createdAt: thread.createdAt,
    updatedAt: thread.updatedAt,
    messages: sanitizeThreadMessages(thread.messages),
  };
  if (thread.pondId) payload.pondId = thread.pondId;
  if (thread.pondName) payload.pondName = thread.pondName;
  if (thread.cycleId) payload.cycleId = thread.cycleId;
  if (thread.cycleName) payload.cycleName = thread.cycleName;
  return payload;
};

export const parseFirestoreThreadDoc = (
  id: string,
  data: Record<string, unknown>,
  expectedCompanyId: string,
): OrsonThreadRecord | null => {
  if (!data || data.companyId !== expectedCompanyId || !Array.isArray(data.messages)) return null;
  return {
    id,
    companyId: expectedCompanyId,
    title: typeof data.title === 'string' && data.title.trim() ? data.title : 'Chat',
    ...(typeof data.pondId === 'string' && data.pondId ? { pondId: data.pondId } : {}),
    ...(typeof data.pondName === 'string' && data.pondName ? { pondName: data.pondName } : {}),
    ...(typeof data.cycleId === 'string' && data.cycleId ? { cycleId: data.cycleId } : {}),
    ...(typeof data.cycleName === 'string' && data.cycleName ? { cycleName: data.cycleName } : {}),
    createdAt: typeof data.createdAt === 'number' && Number.isFinite(data.createdAt) ? data.createdAt : Date.now(),
    updatedAt: typeof data.updatedAt === 'number' && Number.isFinite(data.updatedAt) ? data.updatedAt : Date.now(),
    messages: sanitizeThreadMessages(data.messages),
  };
};
