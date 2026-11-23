import { useBottomTabBarHeight } from 'expo-router/js-tabs';
import { Platform, useWindowDimensions } from 'react-native';

export function useFarmTabBarSpace() {
  const height = useBottomTabBarHeight();
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width > 1024 ? 0 : height;
}
