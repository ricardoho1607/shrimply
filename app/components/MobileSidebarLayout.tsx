import { useEffect, useMemo, type ReactNode } from 'react';
import { useSegments } from 'expo-router';
import { Animated, BackHandler, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { farmSurfaceColors } from '../../constants/Colors';
import { useLanguage } from '../../context/LanguageContext';
import { useSidebar } from '../../context/sidebarContext';
import FarmEdgeGradient, { farmEdgeStyles } from './FarmEdgeGradient';

export default function MobileSidebarLayout({ sidebar, children }: { sidebar: ReactNode; children: ReactNode }) {
  const { t } = useLanguage();
  const segments = useSegments() as string[];
  const { sidebarVisible, setSidebarVisible, sidebarProgress } = useSidebar();
  const { width } = useWindowDimensions();
  const sidebarWidth = Math.min(300, Math.round(width * 0.78));
  const pageOffset = useMemo(() => Animated.multiply(sidebarProgress, sidebarWidth), [sidebarProgress, sidebarWidth]);
  const pageRadius = useMemo(() => sidebarProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 24],
  }), [sidebarProgress]);

  useEffect(() => {
    if (!sidebarVisible) return;

    if (Platform.OS === 'web') {
      const closeOnEscape = (event: KeyboardEvent) => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        setSidebarVisible(false);
      };
      document.addEventListener('keydown', closeOnEscape);
      return () => document.removeEventListener('keydown', closeOnEscape);
    }

    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setSidebarVisible(false);
      return true;
    });
    return () => back.remove();
  }, [sidebarVisible, setSidebarVisible]);

  return (
    <View style={styles.container}>
      <View
        style={[styles.sidebar, { width: sidebarWidth }]}
        pointerEvents={sidebarVisible ? 'auto' : 'none'}
        {...(Platform.OS === 'web' ? { inert: !sidebarVisible } : {})}
        aria-hidden={!sidebarVisible}
        importantForAccessibility={sidebarVisible ? 'auto' : 'no-hide-descendants'}
      >
        {sidebar}
      </View>

      <Animated.View style={[styles.page, { borderRadius: pageRadius, transform: [{ translateX: pageOffset }] }]}>
        <View
          style={styles.content}
          pointerEvents={sidebarVisible ? 'none' : 'auto'}
          {...(Platform.OS === 'web' ? { inert: sidebarVisible } : {})}
          aria-hidden={sidebarVisible}
          importantForAccessibility={sidebarVisible ? 'no-hide-descendants' : 'auto'}
        >
          {children}
          {!segments.includes('(tabs)') && (
            <FarmEdgeGradient direction="up" style={farmEdgeStyles.pageBottom} />
          )}
        </View>
        {sidebarVisible && (
          <Pressable
            style={styles.dismiss}
            accessibilityRole="button"
            accessibilityLabel={t.actions.cancel}
            onPress={() => setSidebarVisible(false)}
          />
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden', backgroundColor: farmSurfaceColors.card },
  sidebar: { position: 'absolute', top: 0, bottom: 0, left: 0 },
  page: { flex: 1, backgroundColor: farmSurfaceColors.background, overflow: 'hidden' },
  content: { flex: 1 },
  dismiss: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(24, 24, 24, 0.12)' },
});
