import { useEffect, useState } from 'react';

type TimeListener = (now: number) => void;

interface SharedTimerBucket {
  listeners: Set<TimeListener>;
  timer: ReturnType<typeof setInterval>;
}

const timerBuckets = new Map<number, SharedTimerBucket>();

const subscribeSharedTime = (intervalMs: number, listener: TimeListener): (() => void) => {
  let bucket = timerBuckets.get(intervalMs);
  if (!bucket) {
    const listeners = new Set<TimeListener>();
    const timer = setInterval(() => {
      const now = Date.now();
      listeners.forEach((cb) => cb(now));
    }, intervalMs);
    bucket = { listeners, timer };
    timerBuckets.set(intervalMs, bucket);
  }
  bucket.listeners.add(listener);

  return () => {
    const activeBucket = timerBuckets.get(intervalMs);
    if (!activeBucket) return;
    activeBucket.listeners.delete(listener);
    if (activeBucket.listeners.size === 0) {
      clearInterval(activeBucket.timer);
      timerBuckets.delete(intervalMs);
    }
  };
};

/** Refresh relative-time displays even when no new server snapshot arrives. */
export function useCurrentTime(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    return subscribeSharedTime(intervalMs, setNow);
  }, [intervalMs]);
  return now;
}
