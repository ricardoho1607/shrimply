import type { FirebaseApp } from 'firebase/app';
import { getFunctions, httpsCallable } from 'firebase/functions';

const CALL_TIMEOUT_MS = 5_000;
const TOTAL_TIMEOUT_MS = 10_000;

function isTransient(error: unknown) {
  const code = (error as { code?: unknown } | null)?.code;
  // The SDK can map network, CORS, and actual server faults to the same
  // `internal` code. Only retry explicit unavailable and deadline failures.
  return code === 'functions/unavailable' || code === 'functions/deadline-exceeded';
}

export async function requestWebPondOverview<T>(
  app: FirebaseApp,
  companyId: string,
  isCurrentSession: () => boolean,
  revision?: number,
) {
  const data = typeof revision === 'number' && revision > 0 ? { companyId, revision } : { companyId };
  const options = { timeout: CALL_TIMEOUT_MS };
  let expired = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // The SDK's HTTP timeout starts after token preparation. Bound the visible
  // wait across both attempts too, and never start another attempt after it.
  const budget = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      expired = true;
      reject(Object.assign(new Error('Pond overview request timed out.'), { code: 'functions/deadline-exceeded' }));
    }, TOTAL_TIMEOUT_MS);
  });
  const request = async () => {
    try {
      return await httpsCallable<typeof data, { ponds: T[] }>(
        getFunctions(app, 'asia-southeast1'), 'getWebPondOverviewSingapore', options,
      )(data);
    } catch (error) {
      if (expired || !isTransient(error) || !isCurrentSession() ||
          (typeof navigator !== 'undefined' && navigator.onLine === false)) throw error;
      // This is a read-only view. Never keep the alternate region as the default.
      return httpsCallable<typeof data, { ponds: T[] }>(
        getFunctions(app), 'getWebPondOverview', options,
      )(data);
    }
  };
  try {
    return await Promise.race([request(), budget]);
  } finally {
    clearTimeout(timer);
  }
}
