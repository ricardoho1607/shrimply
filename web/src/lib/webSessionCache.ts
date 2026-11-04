'use client';

// Private view data lives only in memory and is bounded by time and capacity.
const MAX_AGE = 60_000;
const MAX_ENTRIES = 40;
const entries = new Map<string, { value: unknown; time: number }>();
const pending = new Map<string, Promise<unknown>>();
type Domain = 'finance' | 'ponds';
const generations: Record<Domain, number> = { finance: 0, ponds: 0 };
const listeners = new Set<(domain: Domain, origin?: object, denial?: unknown) => void>();
export function subscribeWebSession(listener: (domain: Domain, origin?: object, denial?: unknown) => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
const domainOf = (key: string): Domain => {
  let name = JSON.parse(key)[0];
  if (typeof name === 'string' && name.startsWith('[')) name = JSON.parse(name)[0];
  return name === 'ponds' ? 'ponds' : 'finance';
};
export function clearWebSessionCache(domain?: Domain, origin?: object, denial?: unknown) {
  for (const part of (domain ? [domain] : ['finance', 'ponds'] as Domain[])) {
    generations[part]++;
    for (const key of entries.keys()) if (domainOf(key) === part) entries.delete(key);
    for (const key of pending.keys()) if (domainOf(key) === part) pending.delete(key);
    for (const listener of listeners) listener(part, origin, denial);
  }
}
export function webSessionGeneration(domain: Domain) { return generations[domain]; }
export function readWebSession<T>(key: string): T | undefined {
  if (typeof window === 'undefined') return undefined;
  const entry = entries.get(key);
  if (!entry) return undefined;
  if (Date.now() - entry.time >= MAX_AGE) { entries.delete(key); return undefined; }
  return entry.value as T;
}
export function writeWebSession<T>(key: string, value: T, expected = webSessionGeneration(domainOf(key))) {
  if (typeof window === 'undefined' || expected !== webSessionGeneration(domainOf(key))) return;
  entries.delete(key);
  entries.set(key, { value, time: Date.now() });
  while (entries.size > MAX_ENTRIES) entries.delete(entries.keys().next().value!);
}
export function requestWebSession<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  if (typeof window === 'undefined') return fetcher();
  const existing = pending.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const promise = fetcher().finally(() => { if (pending.get(key) === promise) pending.delete(key); });
  pending.set(key, promise);
  return promise;
}
