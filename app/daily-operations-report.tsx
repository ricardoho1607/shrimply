import FarmEdgeGradient, { FARM_HEADER_OVERLAP, farmEdgeStyles } from './components/FarmEdgeGradient';
import { farmSurfaceColors } from '../constants/Colors';
import FarmPageHeader, { FarmHeaderButton, farmPageStyles } from './components/FarmPageHeader';
import ShrimpIcon from './components/icons/ShrimpIcon';
import { AppAlert as Alert } from '../components/alerts/appAlert';
import { pondExistsOnReportDate } from '../shared/reportSnapshots';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getFarmDateKey, getSystemTimeZone, resolveFarmTimeZone } from '../shared/farmDate';
import { useFarmDateKey } from './hooks/useFarmDateKey';
import {
  buildDailyOperationsReport,
  type DailyOperationsPondSource,
} from '../shared/dailyOperationsReport';
import {
  dailyOperationsTranslations,
  type DailyOperationsLanguage,
} from '../shared/dailyOperationsI18n';
import { hasFarmPermission } from '../shared/permissions';
import { getAssignedEnterpriseBlockIds } from '../shared/enterpriseBlocks';
import AppDatePicker from './components/forms/AppDatePicker';
import { useEnterpriseBlocks } from './hooks/useEnterpriseBlocks';
import { exportDailyOperationsReportPDF } from './services/dailyOperationsReportExportService';
import { usePondStore } from './store/pondStore';

type ReportTab = 'sipon' | 'water';

const Cell = ({ value, width = 86, header = false }: { value: string | number; width?: number; header?: boolean }) => (
  <View style={[styles.cell, { width }, header && styles.headerCell]}>
    <Text style={[styles.cellText, header && styles.headerText]} numberOfLines={2}>{value}</Text>
  </View>
);

export default function DailyOperationsReportScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, company } = useAuth();
  const { t, currentLanguage } = useLanguage();
  const langKey = (currentLanguage in dailyOperationsTranslations ? currentLanguage : 'en') as DailyOperationsLanguage;
  const localeCopy = dailyOperationsTranslations[langKey] || dailyOperationsTranslations.en;
  const copy = useMemo(() => {
    const rawContext = (t?.dailyOperationsReports || {}) as Record<string, unknown>;
    const base = { ...dailyOperationsTranslations.en, ...localeCopy } as Record<string, string>;
    const merged = { ...base };
    for (const [key, value] of Object.entries(rawContext)) {
      if (typeof value === 'string' && value.trim() && value !== 'undefined' && value !== 'null') {
        merged[key] = value;
      }
    }
    return merged as typeof dailyOperationsTranslations.en;
  }, [currentLanguage, localeCopy, t?.dailyOperationsReports]);
  const harvests = usePondStore((state) => state.harvestRecords);
  const ponds = usePondStore((state) => state.ponds);
  const timeZone = resolveFarmTimeZone(company?.timeZone, getSystemTimeZone());
  const today = useFarmDateKey(timeZone);
  const [selectedDate, setReportDate] = useState<string | null>(null);
  const reportDate = selectedDate ?? today;
  const [activeTab, setActiveTab] = useState<ReportTab>('sipon');
  const [selectedBlock, setSelectedBlock] = useState('all');
  const [exporting, setExporting] = useState(false);
  const canViewReports = hasFarmPermission(user, 'viewReports', company?.ownerId);
  const canExportReports = hasFarmPermission(user, 'exportReports', company?.ownerId);
  const enterpriseBlocks = useEnterpriseBlocks(
    company?.businessSize === 'enterprise' ? company.id : undefined,
    user?.uid,
  );

  const assignedBlockIds = useMemo(
    () => getAssignedEnterpriseBlockIds(enterpriseBlocks.blocks, user?.uid),
    [enterpriseBlocks.blocks, user?.uid],
  );

  const activePonds = useMemo(() => ponds.filter((pond) => (
    pondExistsOnReportDate(pond, reportDate, timeZone) && (
      company?.businessSize !== 'enterprise' || user?.role !== 'technician' ||
      (typeof pond.blockId === 'string' && assignedBlockIds.has(pond.blockId))
    )
  )), [assignedBlockIds, company?.businessSize, timeZone, reportDate, ponds, user?.role]);
  const blocks = useMemo(() => Array.from(new Set(activePonds.map((pond) => pond.blockName).filter(Boolean) as string[])).sort(), [activePonds]);
  const selectedPonds = useMemo(
    () => selectedBlock === 'all' ? activePonds : activePonds.filter((pond) => pond.blockName === selectedBlock),
    [activePonds, selectedBlock],
  );
  const report = useMemo(() => buildDailyOperationsReport({
    companyName: company?.companyName || copy.myFarm,
    reportDate,
    generatedBy: user?.name || user?.email?.split('@')[0] || copy.shrimplyUser,
    ponds: selectedPonds as DailyOperationsPondSource[], harvests,
    timeZone,
  }), [company?.companyName, timeZone, copy.myFarm, copy.shrimplyUser, reportDate, selectedPonds, harvests, user?.email, user?.name]);

  const exportReport = async () => {
    if (!canExportReports || exporting) return;
    if (report.warnings?.length) { Alert.alert('Incomplete report history', report.warnings.join('\n')); return; }
    setExporting(true);
    try {
      await exportDailyOperationsReportPDF(report, currentLanguage);
    } catch {
      Alert.alert(copy.exportFailedTitle, copy.exportFailedMessage);
    } finally {
      setExporting(false);
    }
  };

  if (!canViewReports) {
    return (
      <SafeAreaView style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />
        <FarmPageHeader title={copy.menuLabel} onBack={() => router.back()} backLabel={t.actions.back} />
        <Text style={styles.emptyTitle}>{copy.noPermission}</Text>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.topSafeArea} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <FarmEdgeGradient direction="down" header style={farmEdgeStyles.overHeader} />
          <FarmHeaderButton icon="arrow-back" label={t.actions.back} onPress={() => router.back()} />
          <Text accessibilityRole="header" style={[farmPageStyles.title, styles.headerTitle]}>{copy.menuLabel}</Text>
          <View style={styles.headerSpacer} />
        </View>
      </SafeAreaView>
      <ScrollView style={farmEdgeStyles.underHeaderScroll} contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 44) }]}>
        <View style={styles.hero}>
          <View style={styles.heroIcon}><Ionicons name="clipboard-outline" size={24} color={farmSurfaceColors.text} /></View>
          <View style={styles.heroCopy}>
            <Text style={styles.subtitle}>{copy.subtitle}</Text>
          </View>
        </View>

        <View style={styles.filters}>
          <AppDatePicker
            label={copy.reportDate}
            value={reportDate}
            maximumDate={new Date(`${today}T23:59:59`)}
            onChange={(date) => setReportDate(getFarmDateKey(date, getSystemTimeZone()))}
          />
          {blocks.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.blockRow}>
            {['all', ...blocks].map((block) => (
              <TouchableOpacity key={block} accessibilityRole="button" accessibilityState={{ selected: selectedBlock === block }} style={[styles.blockChip, selectedBlock === block && styles.blockChipActive]} onPress={() => setSelectedBlock(block)}>
                <Text style={[styles.blockChipText, selectedBlock === block && styles.blockChipTextActive]}>{block === 'all' ? copy.allBlocks : block}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>}
        </View>

        <View style={styles.tabs} accessibilityRole="tablist">
          {([
            { key: 'sipon' as const, label: copy.dailySipon, icon: 'shrimp' as const },
            { key: 'water' as const, label: copy.waterQuality, icon: 'water-outline' as const },
          ]).map((tab) => {
            const iconColor = activeTab === tab.key ? farmSurfaceColors.text : farmSurfaceColors.secondaryText;
            return (
              <TouchableOpacity key={tab.key} accessibilityRole="tab" accessibilityLabel={tab.label} aria-selected={activeTab === tab.key} style={[styles.tab, activeTab === tab.key && styles.tabActive]} onPress={() => setActiveTab(tab.key)}>
                {tab.icon === 'shrimp' ? (
                  <ShrimpIcon size={17} color={iconColor} />
                ) : (
                  <Ionicons name={tab.icon} size={17} color={iconColor} />
                )}
                <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>{tab.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.reportCard}>
          <ScrollView horizontal showsHorizontalScrollIndicator>
            {activeTab === 'sipon' ? (
              <View>
                <View style={styles.row}>
                  {[
                    copy.pond || 'Pond',
                    copy.doc || 'DOC',
                    copy.morningSiphoned || 'AM Siphoned',
                    copy.morningMortal || 'AM Mortal',
                    copy.morningTotal || 'AM Total',
                    copy.eveningSiphoned || 'PM Siphoned',
                    copy.eveningMortal || 'PM Mortal',
                    copy.eveningTotal || 'PM Total',
                    copy.dailyTotal || 'Daily Total',
                    copy.cumulative || 'Cumulative',
                    copy.population || 'Population',
                    copy.density || 'Density',
                  ].map((label, index) => <Cell key={label || index} value={label} header width={label === copy.pond ? 78 : 86} />)}
                </View>
                {report.siponRows.map((row, rowIndex) => <View key={row.pondName || rowIndex} style={styles.row}>
                  <Cell value={row.pondName || 'N/A'} width={78} /><Cell value={row.doc ?? 0} />
                  <Cell value={row.morningSiphoned ?? 0} /><Cell value={row.morningMortal ?? 0} /><Cell value={row.morningTotal ?? 0} />
                  <Cell value={row.eveningSiphoned ?? 0} /><Cell value={row.eveningMortal ?? 0} /><Cell value={row.eveningTotal ?? 0} />
                  <Cell value={row.dailyTotal ?? 0} /><Cell value={row.cumulativeTotal ?? 0} />
                  <Cell value={Number.isFinite(row.estimatedPopulation) ? Math.round(row.estimatedPopulation).toLocaleString() : 'N/A'} /><Cell value={Number.isFinite(row.density) ? Math.round(row.density) : 'N/A'} />
                </View>)}
              </View>
            ) : (
              <View>
                <View style={styles.row}>
                  {[
                    copy.stocked, copy.pond, copy.doc, copy.recordedBy,
                    copy.phMorning, copy.phEvening, copy.phRange,
                    copy.temperatureMorning,
                    copy.temperatureEvening,
                    copy.waterAppearanceMorning,
                    copy.waterAppearanceEvening,
                    copy.waterDepthMorning,
                    copy.waterDepthEvening,
                    copy.transparencyMorning,
                    copy.transparencyEvening,
                    copy.salinity,
                    copy.alkalinity, 'DO AM (mg/L)', 'DO PM (mg/L)', 'Ammonia (mg/L)',
                    copy.feedIndex,
                    copy.dailyFeed,
                    copy.cumulativeFeed,
                    copy.targetAdg,
                    copy.estimatedPopulation,
                  ].map((label, index) => <Cell key={label || index} value={label} header />)}
                </View>
                {report.waterQualityRows.map((row, rowIndex) => <View key={row.pondName || rowIndex} style={styles.row}>
                  <Cell value={row.stockingDate || 'N/A'} /><Cell value={row.pondName || 'N/A'} /><Cell value={row.doc ?? 0} /><Cell value={row.recordedBy || 'N/A'} />
                  <Cell value={row.phMorning || 'N/A'} /><Cell value={row.phEvening || 'N/A'} /><Cell value={row.phRange || 'N/A'} />
                  <Cell value={row.temperatureMorning || 'N/A'} /><Cell value={row.temperatureEvening || 'N/A'} />
                  <Cell value={row.waterAppearanceMorning || 'N/A'} /><Cell value={row.waterAppearanceEvening || 'N/A'} />
                  <Cell value={row.waterDepthCmMorning || 'N/A'} /><Cell value={row.waterDepthCmEvening || 'N/A'} />
                  <Cell value={row.transparencyMorning || 'N/A'} /><Cell value={row.transparencyEvening || 'N/A'} />
                  <Cell value={row.salinity || 'N/A'} /><Cell value={row.alkalinity || 'N/A'} /><Cell value={row.doMorning} /><Cell value={row.doEvening} /><Cell value={row.ammonia} />
                  <Cell value={row.feedIndex || 'N/A'} /><Cell value={row.dailyFeedKg || 'N/A'} /><Cell value={row.cumulativeFeedKg || 'N/A'} /><Cell value={row.targetAdg || 'N/A'} />
                  <Cell value={row.estimatedPopulation == null || !Number.isFinite(row.estimatedPopulation) ? 'N/A' : Math.round(row.estimatedPopulation).toLocaleString()} />
                </View>)}
                {report.waterQualityRows.length === 0 && <View style={styles.emptyRow}><Text style={styles.emptyText}>{copy.noWaterRecords || 'No water-quality records were saved for this date.'}</Text></View>}
              </View>
            )}
          </ScrollView>
        </View>

        <TouchableOpacity accessibilityRole="button" style={[styles.exportButton, (!canExportReports || exporting) && styles.disabled]} onPress={exportReport} disabled={!canExportReports || exporting}>
          {exporting ? <ActivityIndicator color="#fff" /> : <Ionicons name="download-outline" size={20} color="#fff" />}
          <Text style={styles.exportText}>{exporting ? copy.exporting : copy.exportBoth}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: farmSurfaceColors.background },
  topSafeArea: { zIndex: 1 },
  header: { ...farmPageStyles.header, backgroundColor: 'transparent' },
  headerTitle: { flex: 1, minWidth: 0 },
  headerSpacer: { width: 44 },
  content: { padding: 18, paddingTop: FARM_HEADER_OVERLAP + 18, paddingBottom: 44, gap: 16 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroIcon: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: farmSurfaceColors.inset },
  heroCopy: { flex: 1 },
  subtitle: { color: farmSurfaceColors.secondaryText, fontSize: 13, marginTop: 3, lineHeight: 18 },
  filters: { backgroundColor: farmSurfaceColors.card, padding: 15, borderRadius: 16, borderWidth: 1, borderColor: farmSurfaceColors.border },
  blockRow: { gap: 8, paddingTop: 12 },
  blockChip: { minHeight: 44, justifyContent: 'center', borderRadius: 999, borderWidth: 1, borderColor: farmSurfaceColors.border, paddingHorizontal: 14, paddingVertical: 8 },
  blockChipActive: { backgroundColor: farmSurfaceColors.selected, borderColor: farmSurfaceColors.border },
  blockChipText: { color: farmSurfaceColors.secondaryText, fontSize: 12, fontWeight: '600' },
  blockChipTextActive: { color: farmSurfaceColors.text },
  tabs: { flexDirection: 'row', backgroundColor: farmSurfaceColors.inset, borderRadius: 14, padding: 4 },
  tab: { flex: 1, minHeight: 44, borderRadius: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  tabActive: { backgroundColor: farmSurfaceColors.selected },
  tabText: { color: farmSurfaceColors.secondaryText, fontSize: 13, fontWeight: '700' },
  tabTextActive: { color: farmSurfaceColors.text },
  reportCard: { backgroundColor: farmSurfaceColors.card, borderRadius: 16, borderWidth: 1, borderColor: farmSurfaceColors.border, overflow: 'hidden' },
  row: { flexDirection: 'row' },
  cell: { minHeight: 48, paddingHorizontal: 5, paddingVertical: 8, borderRightWidth: 1, borderBottomWidth: 1, borderColor: farmSurfaceColors.border, alignItems: 'center', justifyContent: 'center' },
  headerCell: { backgroundColor: farmSurfaceColors.inset, minHeight: 58 },
  cellText: { color: farmSurfaceColors.secondaryText, fontSize: 11, textAlign: 'center' },
  headerText: { color: farmSurfaceColors.text, fontWeight: '700', fontSize: 10 },
  emptyRow: { width: 1548, padding: 28, alignItems: 'center' },
  emptyText: { color: farmSurfaceColors.mutedText, fontSize: 13 },
  emptyTitle: { color: farmSurfaceColors.text, fontSize: 18, fontWeight: '700', margin: 24, textAlign: 'center' },
  exportButton: { minHeight: 52, borderRadius: 14, backgroundColor: farmSurfaceColors.primary, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center' },
  exportText: { color: farmSurfaceColors.onPrimary, fontSize: 14, fontWeight: '700' },
  disabled: { opacity: 0.5 },
});
