export const STORE_CHECK_TIMEOUT_MS = 5000;
export const FOREGROUND_CHECK_COOLDOWN_MS = 5 * 60 * 1000;

export type ManualUpdateCheckResult =
  | { status: 'store' }
  | { status: 'ota' }
  | { status: 'up-to-date' }
  | { status: 'unavailable' }
  | { status: 'error'; message: string };

export async function withTimeout<T>(
  operation: () => Promise<T>,
  timeoutMs: number,
  fallback: T,
): Promise<{ value: T; timedOut: boolean }> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const timeoutPromise = new Promise<{ value: T; timedOut: true }>((resolve) => {
    timer = setTimeout(() => resolve({ value: fallback, timedOut: true }), timeoutMs);
  });
  const workPromise = operation().then((value) => ({ value, timedOut: false as const }));
  try {
    return await Promise.race([workPromise, timeoutPromise]);
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

export function shouldRunForegroundUpdateCheck(
  state: {
    lastCompletedAt: number | null;
    lastFailed: boolean;
    inFlight: boolean;
    promptVisible: boolean;
  },
  now: number,
  cooldownMs = FOREGROUND_CHECK_COOLDOWN_MS,
): boolean {
  if (state.inFlight || state.promptVisible) return false;
  if (state.lastFailed || state.lastCompletedAt === null) return true;
  return now - state.lastCompletedAt >= cooldownMs;
}

export function formatAppUpdateBuildLabel(
  updateId: string | null | undefined,
  isEmbeddedLaunch?: boolean,
): string {
  const cleanId = typeof updateId === 'string' ? updateId.trim() : '';
  if (!cleanId || isEmbeddedLaunch) return 'Embedded';
  return cleanId.slice(0, 8);
}

type ManualUpdateChecker = () => Promise<ManualUpdateCheckResult>;

let registeredManualChecker: ManualUpdateChecker | null = null;

export function registerManualAppUpdateChecker(checker: ManualUpdateChecker | null): void {
  registeredManualChecker = checker;
}

export async function requestManualAppUpdateCheck(): Promise<ManualUpdateCheckResult> {
  if (!registeredManualChecker) return { status: 'unavailable' };
  return registeredManualChecker();
}
