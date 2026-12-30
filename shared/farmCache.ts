export const FARM_CACHE_VERSION = 1;

const FARM_CACHE_PREFIX = 'shrimply:farm-cache';
const FARM_CACHE_META_PREFIX = 'shrimply:farm-cache-meta';
const FARM_STARTUP_PREVIEW_PREFIX = 'shrimply:farm-startup-preview';
const AUTH_BOOTSTRAP_PREFIX = 'shrimply:auth-bootstrap';
const AUTH_BINDING_PREFIX = 'shrimply:auth-binding';
const PENDING_SYNC_PREFIX = 'shrimply:pending-sync';

const encodeKeyPart = (value: string): string => encodeURIComponent(value);

export const getFarmCacheKey = (userId: string, companyId: string): string =>
  `${FARM_CACHE_PREFIX}:v${FARM_CACHE_VERSION}:${encodeKeyPart(userId)}:${encodeKeyPart(companyId)}`;

export const getFarmCacheMetaKey = (userId: string, companyId: string): string =>
  `${FARM_CACHE_META_PREFIX}:v${FARM_CACHE_VERSION}:${encodeKeyPart(userId)}:${encodeKeyPart(companyId)}`;

export const getFarmStartupPreviewKey = (userId: string, companyId: string): string =>
  `${FARM_STARTUP_PREVIEW_PREFIX}:v${FARM_CACHE_VERSION}:${encodeKeyPart(userId)}:${encodeKeyPart(companyId)}`;

export const getAuthBootstrapKey = (userId: string, companyId: string): string =>
  `${AUTH_BOOTSTRAP_PREFIX}:v${FARM_CACHE_VERSION}:${encodeKeyPart(userId)}:${encodeKeyPart(companyId)}`;

export const getAuthBindingKey = (userId: string): string =>
  `${AUTH_BINDING_PREFIX}:v${FARM_CACHE_VERSION}:${encodeKeyPart(userId)}`;

export const getPendingSyncKey = (userId: string, companyId: string): string =>
  `${PENDING_SYNC_PREFIX}:${encodeKeyPart(userId)}:${encodeKeyPart(companyId)}`;

export const isUserPendingWorkKey = (key: string, userId: string): boolean =>
  key.startsWith(`${PENDING_SYNC_PREFIX}:${encodeKeyPart(userId)}:`)
  || key.startsWith(`shrimply:offline-mutations:v1:${encodeKeyPart(userId)}:`);

export const isUserScopedCacheKey = (key: string, userId: string): boolean => {
  const encodedUserId = encodeKeyPart(userId);
  return key.startsWith(`${FARM_CACHE_PREFIX}:v${FARM_CACHE_VERSION}:${encodedUserId}:`)
    || key.startsWith(`${FARM_CACHE_META_PREFIX}:v${FARM_CACHE_VERSION}:${encodedUserId}:`)
    || key.startsWith(`${FARM_STARTUP_PREVIEW_PREFIX}:v${FARM_CACHE_VERSION}:${encodedUserId}:`)
    || key.startsWith(`${AUTH_BOOTSTRAP_PREFIX}:v${FARM_CACHE_VERSION}:${encodedUserId}:`)
    || key === getAuthBindingKey(userId)
    || key.startsWith(`${PENDING_SYNC_PREFIX}:${encodedUserId}:`)
    || key.startsWith(`shrimply:offline-collection:v1:${encodedUserId}:`)
    || key.startsWith(`shrimply:offline-mutations:v1:${encodedUserId}:`);
};

export interface FarmCacheData {
  ponds: unknown[];
  physicalPonds: unknown[];
  cycles: unknown[];
  harvestRecords: unknown[];
  currentTimeZone?: string;
}

export interface FarmCacheSnapshot {
  version: typeof FARM_CACHE_VERSION;
  userId: string;
  companyId: string;
  cachedAt: number;
  lastSyncedAt?: number;
  data: FarmCacheData;
}

export interface FarmCacheFreshnessMeta {
  version: typeof FARM_CACHE_VERSION;
  userId: string;
  companyId: string;
  lastSyncedAt: number;
}

export interface AuthBootstrapSnapshot {
  version: typeof FARM_CACHE_VERSION;
  userId: string;
  companyId: string;
  cachedAt: number;
  user: Record<string, unknown>;
  company: Record<string, unknown>;
}

export interface AuthBindingSnapshot {
  version: typeof FARM_CACHE_VERSION;
  userId: string;
  companyId: string;
}

const selectRecordFields = (
  record: Record<string, unknown>,
  fields: string[],
): Record<string, unknown> => fields.reduce<Record<string, unknown>>((selected, field) => {
  if (record[field] !== undefined) selected[field] = record[field];
  return selected;
}, {});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

export const toCacheSafeValue = (value: unknown): unknown => {
  if (value === undefined) return undefined;
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) {
    const length = value.length;
    const result = new Array<unknown>(length);
    for (let i = 0; i < length; i += 1) {
      const normalized = toCacheSafeValue(value[i]);
      result[i] = normalized === undefined ? null : normalized;
    }
    return result;
  }
  if (typeof value === 'object') {
    const timestamp = value as { toMillis?: () => number; seconds?: number; nanoseconds?: number };
    if (typeof timestamp.toMillis === 'function') {
      const milliseconds = timestamp.toMillis();
      return {
        seconds: Math.floor(milliseconds / 1000),
        nanoseconds: Math.floor((milliseconds % 1000) * 1_000_000),
      };
    }

    const record = value as Record<string, unknown>;
    const safe: Record<string, unknown> = {};
    for (const key in record) {
      if (!Object.prototype.hasOwnProperty.call(record, key)) continue;
      const normalized = toCacheSafeValue(record[key]);
      if (normalized !== undefined) safe[key] = normalized;
    }
    return safe;
  }
  return undefined;
};

export const createFarmCacheSnapshot = (
  userId: string,
  companyId: string,
  data: FarmCacheData,
  options?: { cachedAt?: number; lastSyncedAt?: number },
): FarmCacheSnapshot => ({
  version: FARM_CACHE_VERSION,
  userId,
  companyId,
  cachedAt: options?.cachedAt ?? Date.now(),
  ...(options?.lastSyncedAt ? { lastSyncedAt: options.lastSyncedAt } : {}),
  data: toCacheSafeValue(data) as FarmCacheData,
});

export const createFarmCacheFreshnessMeta = (
  userId: string,
  companyId: string,
  lastSyncedAt: number,
): FarmCacheFreshnessMeta => ({
  version: FARM_CACHE_VERSION,
  userId,
  companyId,
  lastSyncedAt,
});

export const createAuthBootstrapSnapshot = (
  userId: string,
  companyId: string,
  user: Record<string, unknown>,
  company: Record<string, unknown>,
): AuthBootstrapSnapshot => ({
  version: FARM_CACHE_VERSION,
  userId,
  companyId,
  cachedAt: Date.now(),
  user: toCacheSafeValue(selectRecordFields(user, [
    'id', 'uid', 'email', 'name', 'phone', 'profileImage', 'role',
    'hasCompletedSetup', 'companyId', 'invitedBy', 'joinedDate', 'founderAccessSuspended',
  ])) as Record<string, unknown>,
  company: toCacheSafeValue(selectRecordFields(company, [
    'id', 'companyName', 'primaryLocation', 'farmType', 'businessSize',
    'description', 'contactPhone', 'isPublicProfile', 'country', 'ownerId',
    'serviceRadius', 'locationData', 'isSearchable', 'logo', 'logoUrl', 'timeZone',
  ])) as Record<string, unknown>,
});

export const parseFarmCacheSnapshot = (
  raw: string,
  expectedUserId: string,
  expectedCompanyId: string,
): FarmCacheSnapshot | null => {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)
      || parsed.version !== FARM_CACHE_VERSION
      || parsed.userId !== expectedUserId
      || parsed.companyId !== expectedCompanyId
      || typeof parsed.cachedAt !== 'number'
      || !isRecord(parsed.data)) return null;

    const data = parsed.data;
    if (!Array.isArray(data.ponds)
      || !Array.isArray(data.physicalPonds)
      || !Array.isArray(data.cycles)
      || !Array.isArray(data.harvestRecords)
      || (data.currentTimeZone !== undefined && typeof data.currentTimeZone !== 'string')) return null;

    return parsed as unknown as FarmCacheSnapshot;
  } catch {
    return null;
  }
};

export const parseFarmCacheFreshnessMeta = (
  raw: string,
  expectedUserId: string,
  expectedCompanyId: string,
): FarmCacheFreshnessMeta | null => {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)
      || parsed.version !== FARM_CACHE_VERSION
      || parsed.userId !== expectedUserId
      || parsed.companyId !== expectedCompanyId
      || typeof parsed.lastSyncedAt !== 'number'
      || !Number.isFinite(parsed.lastSyncedAt)
      || parsed.lastSyncedAt <= 0) return null;
    return parsed as unknown as FarmCacheFreshnessMeta;
  } catch {
    return null;
  }
};

export const parseAuthBootstrapSnapshot = (
  raw: string,
  expectedUserId: string,
  expectedCompanyId: string,
): AuthBootstrapSnapshot | null => {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)
      || parsed.version !== FARM_CACHE_VERSION
      || parsed.userId !== expectedUserId
      || parsed.companyId !== expectedCompanyId
      || typeof parsed.cachedAt !== 'number'
      || !isRecord(parsed.user)
      || !isRecord(parsed.company)
      || parsed.user.uid !== expectedUserId
      || parsed.user.companyId !== expectedCompanyId
      || parsed.company.id !== expectedCompanyId) return null;

    return parsed as unknown as AuthBootstrapSnapshot;
  } catch {
    return null;
  }
};

export const parseAuthBindingSnapshot = (
  raw: string,
  expectedUserId: string,
): AuthBindingSnapshot | null => {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)
      || parsed.version !== FARM_CACHE_VERSION
      || parsed.userId !== expectedUserId
      || typeof parsed.companyId !== 'string'
      || !parsed.companyId) return null;
    return parsed as unknown as AuthBindingSnapshot;
  } catch {
    return null;
  }
};
