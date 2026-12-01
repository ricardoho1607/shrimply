import { connectStorageEmulator, getStorage } from 'firebase/storage';
import { app, useLocalOrsonEmulators } from './firebase';

export const storage = getStorage(app);

if (useLocalOrsonEmulators && typeof window !== 'undefined') {
  const runtime = globalThis as typeof globalThis & { __shrimplyLocalStorageConnected?: boolean };
  if (!runtime.__shrimplyLocalStorageConnected) {
    connectStorageEmulator(storage, '127.0.0.1', 9297);
    runtime.__shrimplyLocalStorageConnected = true;
  }
}
