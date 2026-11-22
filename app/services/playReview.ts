import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform } from 'react-native';

const STORAGE_KEY = '@shrimply/play-review';
const MIN_FEED_DAYS = 3;
const REQUESTED = 'requested';
let recording = false;

export async function recordFeedDayForPlayReview(day: string, isFeedScreenReady: () => boolean): Promise<void> {
  if (Platform.OS !== 'android' || recording) return;
  recording = true;

  const canPrompt = () => AppState.currentState === 'active' && isFeedScreenReady();
  try {
    const previous = await AsyncStorage.getItem(STORAGE_KEY);
    if (previous === REQUESTED) return;

    const days = [...new Set([...(previous?.split(',').filter(Boolean) || []), day])].slice(-MIN_FEED_DAYS);
    const storedDays = days.join(',');
    if (previous !== storedDays) await AsyncStorage.setItem(STORAGE_KEY, storedDays);
    if (days.length < MIN_FEED_DAYS || !canPrompt()) return;

    const storeReview = await import('expo-store-review');
    if (!await storeReview.isAvailableAsync() || !canPrompt()) return;
    await AsyncStorage.setItem(STORAGE_KEY, REQUESTED);

    if (canPrompt()) {
      await storeReview.requestReview();
    } else {
      await AsyncStorage.setItem(STORAGE_KEY, storedDays);
    }
  } catch {
    // Rating availability must never interrupt feed logging.
  } finally {
    recording = false;
  }
}
