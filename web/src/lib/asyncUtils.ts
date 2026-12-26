export { getUserErrorMessage as getErrorMessage } from './userError';

export class AppTimeoutError extends Error {
  constructor(message = 'The request took too long. Please try again.') {
    super(message);
    this.name = 'AppTimeoutError';
  }
}

export function withTimeout<T>(promise: Promise<T>, timeoutMs = 12000, message?: string): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout>;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new AppTimeoutError(message)), timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timeoutId));
}
