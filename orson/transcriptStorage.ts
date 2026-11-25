type TranscriptStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

const pendingWrites = new Map<string, Promise<void>>();

export async function loadOrsonTranscript(storage: TranscriptStorage, key: string) {
  await pendingWrites.get(key);
  return storage.getItem(key);
}

// A new screen must read after the previous screen's final save or reset.
export function saveOrsonTranscript(storage: TranscriptStorage, key: string, value: string | null) {
  const previous = pendingWrites.get(key) ?? Promise.resolve();
  const write = previous.then(() => value === null ? storage.removeItem(key) : storage.setItem(key, value))
    .catch(() => { console.warn('Orson chat could not be saved on this device.'); })
    .finally(() => { if (pendingWrites.get(key) === write) pendingWrites.delete(key); });
  pendingWrites.set(key, write);
}
