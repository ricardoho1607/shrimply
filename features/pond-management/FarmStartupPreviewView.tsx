import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { farmSurfaceColors } from '../../constants/Colors';
import { useLanguage } from '../../context/LanguageContext';
import type { FarmStartupPreview } from '../../shared/farmStartupPreview';

const labels = {
  en: { saved: 'Saved pond overview', loading: 'Opening full pond records…' },
  id: { saved: 'Ringkasan kolam tersimpan', loading: 'Membuka catatan kolam lengkap…' },
  th: { saved: 'ภาพรวมบ่อที่บันทึกไว้', loading: 'กำลังเปิดบันทึกบ่อฉบับเต็ม…' },
  vi: { saved: 'Tổng quan ao đã lưu', loading: 'Đang mở hồ sơ ao đầy đủ…' },
  zh: { saved: '已保存的池塘概览', loading: '正在打开完整池塘记录…' },
};

export default function FarmStartupPreviewView({ preview }: { preview: FarmStartupPreview }) {
  const { t, currentLanguage } = useLanguage();
  const copy = labels[currentLanguage];
  const saved = new Date(preview.savedAt).toLocaleString(currentLanguage);
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title} numberOfLines={2}>{preview.companyName}</Text>
        <Text style={styles.subtitle}>{copy.saved} · {saved}</Text>
        <View style={styles.status} accessibilityLiveRegion="polite">
          <ActivityIndicator color={farmSurfaceColors.primary} accessible={false} />
          <Text style={styles.subtitle}>{copy.loading}</Text>
        </View>
        <Text style={styles.heading}>{t.nav.ponds} ({preview.activePondCount.toLocaleString(currentLanguage)})</Text>
        {preview.ponds.map(pond => (
          <View key={pond.id} style={styles.card}>
            <Text style={styles.pond} numberOfLines={2}>{pond.name}</Text>
            {pond.area !== undefined
              ? <Text style={styles.subtitle}>{pond.area.toLocaleString(currentLanguage)} m²</Text>
              : null}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: farmSurfaceColors.background },
  content: { padding: 20, gap: 10 },
  title: { color: farmSurfaceColors.text, fontSize: 25, fontWeight: '700' },
  subtitle: { color: farmSurfaceColors.secondaryText, fontSize: 13 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 4 },
  heading: { color: farmSurfaceColors.text, fontSize: 15, fontWeight: '700', marginTop: 6 },
  card: { paddingVertical: 11, paddingHorizontal: 14, borderWidth: 1, borderRadius: 10, borderColor: farmSurfaceColors.border, backgroundColor: farmSurfaceColors.card },
  pond: { color: farmSurfaceColors.text, fontSize: 16, fontWeight: '600' },
});
