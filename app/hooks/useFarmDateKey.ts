import { useEffect, useState } from 'react';
import { AppState, type NativeEventSubscription } from 'react-native';
import { getFarmDateKeyAtRollover } from '../../shared/farmDate';

const FARM_DATE_REFRESH_MS = 30 * 1000;

type RolloverListener = (now: Date) => void;

const rolloverListeners = new Set<RolloverListener>();
let sharedInterval: ReturnType<typeof setInterval> | null = null;
let sharedAppStateSubscription: NativeEventSubscription | null = null;

const notifyRolloverListeners = () => {
  const now = new Date();
  rolloverListeners.forEach((listener) => listener(now));
};

const subscribeRolloverTicker = (listener: RolloverListener): (() => void) => {
  rolloverListeners.add(listener);
  if (rolloverListeners.size === 1) {
    sharedInterval = setInterval(notifyRolloverListeners, FARM_DATE_REFRESH_MS);
    sharedAppStateSubscription = AppState.addEventListener('change', notifyRolloverListeners);
  }

  return () => {
    rolloverListeners.delete(listener);
    if (rolloverListeners.size === 0) {
      if (sharedInterval) {
        clearInterval(sharedInterval);
        sharedInterval = null;
      }
      if (sharedAppStateSubscription) {
        sharedAppStateSubscription.remove();
        sharedAppStateSubscription = null;
      }
    }
  };
};

export const useFarmDateKey = (timeZone?: string, rolloverHour: number = 0): string => {
  const [dateKey, setDateKey] = useState(() => getFarmDateKeyAtRollover(new Date(), timeZone, rolloverHour));

  useEffect(() => {
    const refresh = (now: Date) => setDateKey(getFarmDateKeyAtRollover(now, timeZone, rolloverHour));
    refresh(new Date());
    return subscribeRolloverTicker(refresh);
  }, [rolloverHour, timeZone]);

  return dateKey;
};
