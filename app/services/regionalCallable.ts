import type { FirebaseApp } from 'firebase/app';
import {
  getFunctions,
  httpsCallable,
  type HttpsCallableOptions,
  type HttpsCallableResult,
} from 'firebase/functions';

export const SINGAPORE_REGION = 'asia-southeast1';

const REGIONAL_FALLBACK_CODES = new Set([
  'functions/not-found',
  'functions/unavailable',
  'functions/deadline-exceeded',
  'functions/internal',
]);

const ORSON_STREAM_FALLBACK_CODES = new Set([
  'functions/not-found',
  'functions/unavailable',
  'functions/deadline-exceeded',
]);

function isClientOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine !== false;
}

export function isRegionalFallbackError(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  if (typeof code !== 'string' || !REGIONAL_FALLBACK_CODES.has(code)) return false;
  return isClientOnline();
}

export function isOrsonRegionalFallbackError(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  if (typeof code !== 'string' || !ORSON_STREAM_FALLBACK_CODES.has(code)) return false;
  return isClientOnline();
}

export async function callRegionalCallable<RequestData = unknown, ResponseData = unknown>(
  app: FirebaseApp,
  baseName: string,
  data?: RequestData,
  options?: HttpsCallableOptions,
): Promise<HttpsCallableResult<ResponseData>> {
  try {
    return await httpsCallable<RequestData, ResponseData>(
      getFunctions(app, SINGAPORE_REGION),
      `${baseName}Singapore`,
      options,
    )(data);
  } catch (error) {
    if (!isRegionalFallbackError(error)) throw error;
    return httpsCallable<RequestData, ResponseData>(
      getFunctions(app),
      baseName,
      options,
    )(data);
  }
}
