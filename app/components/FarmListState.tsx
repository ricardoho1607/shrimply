import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { farmSurfaceColors as colors } from '../../constants/Colors';
import { useLanguage } from '../../context/LanguageContext';
import { useFirebaseSync } from '../hooks/useFirebaseSync';

const messages = {
  en: { loading: 'Loading…', offline: 'Offline', failed: 'Could not refresh data', retry: 'Retry' },
  id: { loading: 'Memuat…', offline: 'Luring', failed: 'Gagal memperbarui data', retry: 'Coba lagi' },
  th: { loading: 'กำลังโหลด…', offline: 'ออฟไลน์', failed: 'ไม่สามารถรีเฟรชข้อมูลได้', retry: 'ลองอีกครั้ง' },
  vi: { loading: 'Đang tải…', offline: 'Ngoại tuyến', failed: 'Không thể cập nhật dữ liệu', retry: 'Thử lại' },
  zh: { loading: '加载中…', offline: '网络已断开', failed: '无法刷新数据', retry: '重试' },
};

type Layout = 'ponds' | 'feed' | 'water' | 'dashboard' | 'stock' | 'assets';
type Source = { ready: boolean; failed: boolean; retry: () => void };

function Metrics({ count }: { count: number }) {
  return <View style={styles.row}>
    {Array.from({ length: count }, (_, i) => (
      <View key={i} style={styles.cell}>
        <View style={styles.line} />
        <View style={styles.value} />
      </View>
    ))}
  </View>;
}

function Skeleton({ layout, label }: { layout: Layout; label: string }) {
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    const pulse = Animated.loop(Animated.sequence([0.55, 1].map(toValue =>
      Animated.timing(opacity, { toValue, duration: 800, useNativeDriver: true, isInteraction: false })
    )));
    let active = true;
    const updateMotion = (reduce: boolean) => {
      if (!active) return;
      pulse.stop();
      opacity.setValue(1);
      if (!reduce) {
        pulse.reset();
        pulse.start();
      }
    };
    void AccessibilityInfo.isReduceMotionEnabled().then(updateMotion).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', updateMotion);
    return () => {
      active = false;
      subscription.remove();
      pulse.stop();
    };
  }, [opacity]);
  const dashboard = layout === 'dashboard';
  const pond = layout === 'ponds';
  return (
    <Animated.View accessible accessibilityLabel={label} accessibilityState={{ busy: true }} style={[styles.stack, { opacity }]}>
      {layout === 'feed' && <View style={styles.card}><Metrics count={1} /></View>}
      {dashboard && [0, 1].map(row => (
        <View key={row} style={styles.row}>
          <View style={styles.cardHalf}><Metrics count={1} /></View>
          <View style={styles.cardHalf}><Metrics count={1} /></View>
        </View>
      ))}
      {[0, 1, 2].map(row => (
        <View key={row} style={styles.card}>
          <View style={styles.row}>
            {layout === 'assets' && <View style={styles.photo} />}
            <View style={styles.name} />
            <View style={styles.badge} />
          </View>
          {!dashboard && <Metrics count={layout === 'feed' || layout === 'water' ? 2 : 3} />}
          {pond && <Metrics count={3} />}
          {layout === 'water' && <><Metrics count={2} /><Metrics count={2} /></>}
          {pond && <View style={styles.line} />}
        </View>
      ))}
    </Animated.View>
  );
}

// A cached row can be shown immediately. An empty cache cannot confirm an empty farm.
export function useFarmListState(layout: Layout, hasRows: boolean, source?: Source) {
  const { currentLanguage } = useLanguage();
  const copy = messages[currentLanguage];
  const { syncStatus, pondLoad, retryPonds } = useFirebaseSync();
  const { ready, failed, retry } = source ?? {
    ready: pondLoad === 'ready', failed: pondLoad === 'failed', retry: retryPonds,
  };
  const offline = syncStatus.networkKnown && !syncStatus.isOnline;
  const blocked = !hasRows && (!ready || failed || !!offline);
  const notice = offline || failed ? (
    <View style={styles.notice} accessibilityLiveRegion="polite">
      <Text style={styles.message}>{offline ? copy.offline : copy.failed}</Text>
      {(blocked || failed) && (
        <TouchableOpacity accessibilityRole="button" style={styles.retry} onPress={retry}>
          <Text style={styles.action}>{copy.retry}</Text>
        </TouchableOpacity>
      )}
    </View>
  ) : null;
  return {
    notice,
    placeholder: blocked && !notice ? <Skeleton layout={layout} label={copy.loading} /> : null,
    blocked,
  };
}

const card = { backgroundColor: colors.card, borderRadius: 15, padding: 14, gap: 14, borderWidth: 1, borderColor: colors.border };
const bar = { backgroundColor: colors.border, height: 10, borderRadius: 6 };
const styles = StyleSheet.create({
  stack: { padding: 16, gap: 10, flexShrink: 1, overflow: 'hidden' },
  card,
  cardHalf: { ...card, flex: 1 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'space-between' },
  cell: { flex: 1, gap: 7 },
  name: { ...bar, width: '36%', height: 16 },
  badge: { ...bar, width: '22%', height: 14 },
  photo: { ...bar, height: 48, width: 48 },
  line: { ...bar, width: '65%' },
  value: { ...bar, height: 14, width: '45%' },
  notice: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, minHeight: 36 },
  message: { color: colors.text, flexShrink: 1 },
  retry: { minHeight: 44, paddingHorizontal: 14, justifyContent: 'center' },
  action: { color: colors.primary, fontWeight: '700' },
});
