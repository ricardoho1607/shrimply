import { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

// All 60 original frames play once. The GIF holds its final frame on slower launches.
const INTRO_MS = 5000;

export default function StartupLogo({ onFinish }: { onFinish: () => void }) {
  const { loading, farmStartupPreview } = useAuth();
  const { t } = useLanguage();
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [played, setPlayed] = useState(reducedMotion);
  const ready = !loading || (pathname === '/' && !!farmStartupPreview);

  function startPlaybackTimer() {
    if (reducedMotion || timer.current !== null) return;
    timer.current = setTimeout(() => setPlayed(true), INTRO_MS);
  }

  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current);
  }, []);

  useEffect(() => {
    if (played && ready) onFinish();
  }, [played, ready, onFinish]);

  return (
    <View style={styles.overlay} accessible accessibilityViewIsModal accessibilityLabel={t.actions.loading}>
      <StatusBar style="dark" />
      <Image
        source={reducedMotion
          ? require('../assets/images/Shrimply2Logo.png')
          : require('../assets/images/shrimply-startup.gif')}
        onLoad={startPlaybackTimer}
        onError={onFinish}
        fadeDuration={0}
        resizeMode="contain"
        style={styles.logo}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  logo: { width: '75%', maxWidth: 240, aspectRatio: 1 },
});
