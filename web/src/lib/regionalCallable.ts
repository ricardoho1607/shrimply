import type { FirebaseApp } from 'firebase/app';
import {
  getFunctions,
  httpsCallable,
  type HttpsCallableOptions,
  type HttpsCallableResult,
} from 'firebase/functions';

export const SINGAPORE_REGION = 'asia-southeast1';

export type RegionalFailoverMode = 'read' | 'not-found-only';

export type RegionalCallableOptions = HttpsCallableOptions & {
  failoverMode?: RegionalFailoverMode;
};

const REGIONAL_READ_FALLBACK_CODES = new Set([
  'functions/not-found',
  'functions/unavailable',
  'functions/deadline-exceeded',
]);

const REGIONAL_MUTATION_FALLBACK_CODES = new Set([
  'functions/not-found',
]);

const ORSON_STREAM_FALLBACK_CODES = new Set([
  'functions/not-found',
  'functions/unavailable',
]);

function isClientOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine !== false;
}

export function isRegionalFallbackError(
  error: unknown,
  failoverMode: RegionalFailoverMode = 'read',
): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  const allowedCodes = failoverMode === 'not-found-only'
    ? REGIONAL_MUTATION_FALLBACK_CODES
    : REGIONAL_READ_FALLBACK_CODES;
  if (typeof code !== 'string' || !allowedCodes.has(code)) return false;
  return isClientOnline();
}

export function isOrsonRegionalFallbackError(
  error: unknown,
  options?: { streaming?: boolean },
): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  const allowedCodes = options?.streaming === false
    ? REGIONAL_MUTATION_FALLBACK_CODES
    : ORSON_STREAM_FALLBACK_CODES;
  if (typeof code !== 'string' || !allowedCodes.has(code)) return false;
  return isClientOnline();
}

export async function callRegionalCallable<RequestData = unknown, ResponseData = unknown>(
  app: FirebaseApp,
  baseName: string,
  data?: RequestData,
  options?: RegionalCallableOptions,
): Promise<HttpsCallableResult<ResponseData>> {
  const { failoverMode = 'read', ...callableOptions } = options ?? {};
  const hasCallableOptions = Object.keys(callableOptions).length > 0;
  try {
    return await httpsCallable<RequestData, ResponseData>(
      getFunctions(app, SINGAPORE_REGION),
      `${baseName}Singapore`,
      hasCallableOptions ? callableOptions : undefined,
    )(data);
  } catch (error) {
    if (!isRegionalFallbackError(error, failoverMode)) throw error;
    return httpsCallable<RequestData, ResponseData>(
      getFunctions(app),
      baseName,
      hasCallableOptions ? callableOptions : undefined,
    )(data);
  }
}
