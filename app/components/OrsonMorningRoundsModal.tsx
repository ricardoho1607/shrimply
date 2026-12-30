import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { farmSurfaceColors } from '../../constants/Colors';
import FarmModal from './FarmModal';
import FarmModalBackdrop from './FarmModalBackdrop';
import { FarmHeaderButton } from './FarmPageHeader';
import type { MorningRoundItem, MorningRoundsSummary } from '../../orson/morningRounds';

const TIER_COLORS = {
  red: { bg: '#fee2e2', text: '#991b1b', border: '#fecaca' },
  amber: { bg: '#fef3c7', text: '#92400e', border: '#fde68a' },
  green: { bg: '#dcfce7', text: '#166534', border: '#bbf7d0' },
} as const;

export default function OrsonMorningRoundsModal({
  visible,
  summary,
  checkedIds,
  language,
  onToggleChecked,
  onInspectPond,
  onLogMorning,
  onClose,
}: {
  visible: boolean;
  summary: MorningRoundsSummary;
  checkedIds: Set<string>;
  language: string;
  onToggleChecked: (pondId: string) => void;
  onInspectPond: (item: MorningRoundItem) => void;
  onLogMorning: (item: MorningRoundItem) => void;
  onClose: () => void;
}) {
  const isId = language === 'id';
  const checkedCount = summary.items.filter((i) => checkedIds.has(i.pondId)).length;

  return (
    <FarmModal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {() => (
        <View style={styles.overlay}>
          <FarmModalBackdrop />
          <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={onClose} />
          <View style={styles.panel} accessibilityViewIsModal>
            <View style={styles.header}>
              <View style={styles.titleWrap}>
                <Text accessibilityRole="header" style={styles.title}>
                  {isId ? 'Cek Pagi Teknisi' : 'Morning Rounds'}
                </Text>
                <Text style={styles.subtitle}>
                  {isId
                    ? `${checkedCount}/${summary.counts.total} dicek · ${summary.counts.red} kritis · ${summary.counts.amber} pantau · ${summary.counts.green} aman`
                    : `${checkedCount}/${summary.counts.total} checked · ${summary.counts.red} critical · ${summary.counts.amber} watch · ${summary.counts.green} OK`}
                </Text>
              </View>
              <FarmHeaderButton icon="close" label={isId ? 'Tutup' : 'Close'} onPress={onClose} />
            </View>

            <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
              {summary.items.length === 0 ? (
                <Text style={styles.empty}>
                  {isId ? 'Belum ada kolam aktif untuk cek pagi.' : 'No active ponds found for morning rounds.'}
                </Text>
              ) : summary.items.map((item) => {
                const checked = checkedIds.has(item.pondId);
                const colors = TIER_COLORS[item.tier];
                const tierLabel = item.tier === 'red'
                  ? (isId ? 'Kritis' : 'Critical')
                  : item.tier === 'amber'
                    ? (isId ? 'Pantau' : 'Watch')
                    : (isId ? 'Aman' : 'OK');
                return (
                  <View key={item.pondId} style={[styles.card, { borderColor: colors.border }, checked && styles.cardChecked]}>
                    <View style={styles.cardTop}>
                      <View style={styles.identity}>
                        <View style={[styles.tierBadge, { backgroundColor: colors.bg }]}>
                          <Text style={[styles.tierText, { color: colors.text }]}>{tierLabel}</Text>
                        </View>
                        <Text style={styles.pondName}>{item.pondName}</Text>
                        {item.doc !== null && <Text style={styles.meta}>DOC {item.doc}</Text>}
                      </View>
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityState={{ selected: checked }}
                        style={[styles.checkBtn, checked && styles.checkBtnActive]}
                        onPress={() => onToggleChecked(item.pondId)}
                      >
                        <Ionicons
                          name={checked ? 'checkmark-circle' : 'checkmark-circle-outline'}
                          size={16}
                          color={checked ? '#166534' : farmSurfaceColors.secondaryText}
                        />
                        <Text style={[styles.checkText, checked && styles.checkTextActive]}>
                          {checked ? (isId ? 'Dicek' : 'Checked') : (isId ? 'Cek' : 'Check')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.headline}>{item.headline}</Text>
                    <View style={styles.metricsRow}>
                      {item.latestDoMin !== null && <Text style={styles.metricPill}>DO {item.latestDoMin.toFixed(1)}</Text>}
                      {!!item.latestPhRange && <Text style={styles.metricPill}>pH {item.latestPhRange}</Text>}
                      {item.latestMbwG !== null && <Text style={styles.metricPill}>MBW {item.latestMbwG.toFixed(1)}g</Text>}
                    </View>
                    <View style={styles.actions}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        style={styles.primaryAction}
                        onPress={() => onInspectPond(item)}
                      >
                        <Text style={styles.primaryActionText}>{isId ? 'Tanya Orson' : 'Ask Orson'}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        accessibilityRole="button"
                        style={styles.secondaryAction}
                        onPress={() => onLogMorning(item)}
                      >
                        <Text style={styles.secondaryActionText}>{isId ? 'Catat pagi' : 'Log morning'}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      )}
    </FarmModal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  panel: { width: '100%', maxWidth: 460, maxHeight: '85%', padding: 14, borderRadius: 20, borderWidth: 1, borderColor: farmSurfaceColors.border, backgroundColor: farmSurfaceColors.card, gap: 10 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  titleWrap: { flex: 1, gap: 2 },
  title: { color: farmSurfaceColors.text, fontSize: 18, fontWeight: '700' },
  subtitle: { color: farmSurfaceColors.mutedText, fontSize: 12, fontWeight: '600' },
  list: { flexGrow: 0 },
  listContent: { gap: 10, paddingBottom: 8 },
  empty: { padding: 24, textAlign: 'center', color: farmSurfaceColors.mutedText, fontSize: 13 },
  card: { padding: 12, borderRadius: 14, borderWidth: 1, backgroundColor: farmSurfaceColors.inset, gap: 7 },
  cardChecked: { opacity: 0.68 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  tierBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  tierText: { fontSize: 11, fontWeight: '700' },
  pondName: { color: farmSurfaceColors.text, fontSize: 15, fontWeight: '700' },
  meta: { color: farmSurfaceColors.mutedText, fontSize: 12, fontWeight: '600' },
  checkBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: farmSurfaceColors.border, backgroundColor: farmSurfaceColors.card },
  checkBtnActive: { backgroundColor: '#dcfce7', borderColor: '#bbf7d0' },
  checkText: { color: farmSurfaceColors.secondaryText, fontSize: 11, fontWeight: '700' },
  checkTextActive: { color: '#166534' },
  headline: { color: farmSurfaceColors.text, fontSize: 13, lineHeight: 19 },
  metricsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  metricPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: farmSurfaceColors.card, color: farmSurfaceColors.secondaryText, fontSize: 11, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 2 },
  primaryAction: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 9, borderRadius: 10, backgroundColor: farmSurfaceColors.primary },
  primaryActionText: { color: farmSurfaceColors.onPrimary, fontSize: 12, fontWeight: '700' },
  secondaryAction: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 9, borderRadius: 10, borderWidth: 1, borderColor: '#c8dfee', backgroundColor: farmSurfaceColors.ice },
  secondaryActionText: { color: farmSurfaceColors.primary, fontSize: 12, fontWeight: '700' },
});
