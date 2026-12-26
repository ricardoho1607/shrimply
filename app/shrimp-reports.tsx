import { FARM_HEADER_OVERLAP, farmEdgeStyles } from './components/FarmEdgeGradient';
import { farmSurfaceColors } from '../constants/Colors';
import FarmPageHeader from './components/FarmPageHeader';
import { useShallow } from 'zustand/react/shallow';
import { getUserErrorMessage } from '../shared/userError';
import { AppAlert as Alert } from '../components/alerts/appAlert';
import { filterPondRecordsForUser } from '../shared/pondAssignments';
import {
  buildPondReportSnapshot,
  createReportSnapshotHarvestIndex,
  reportCalculationOptions,
  type ReportSnapshotHarvestIndex,
} from '../shared/reportSnapshots';
import {
  calculatePondMetricsWithHarvest as calculateReportMetrics,
  calculateSamplingAdg,
  getPondCurrentDoc,
  getSamplingMbw,
  toFiniteNumber,
} from '../shared/pondCalculations';
import { withFinalHarvestDates, type HarvestRecordForReadiness } from '../shared/harvestCalculations';

import { useEnterpriseBlocks } from './hooks/useEnterpriseBlocks';
// app/shrimp-reports.tsx - Optimized with Android Consistency
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View, Platform, StatusBar } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { usePondStore, type Pond, getPondPlSupplier, isBaselineSampling, isPondCycleActive } from './store/pondStore';
import { exportSamplingReportPDF, prepareSamplingReportData } from './services/samplingReportExportService';
import { hasFarmPermission } from '../shared/permissions';
import { useFarmDateKey } from './hooks/useFarmDateKey';
import { FARM_OPERATIONAL_DAY_ROLLOVER_HOUR } from '../shared/farmDate';

const isAndroid = Platform.OS === 'android';

// With 12,000 past harvests, building the index cost about ten full scans.
const MIN_GROWTH_ROWS_FOR_HARVEST_INDEX = 12;

interface PondReportCardStats {
  doc: number;
  currentPopulation: number;
  biomass: number;
  sr: number;
  latestMBW: number;
  samplingCount: number;
}

interface FinalHarvestRecordIndex {
  byPondId: Map<string, HarvestRecordForReadiness[]>;
  byPondCycleId: Map<string, HarvestRecordForReadiness[]>;
}

const EMPTY_POND_STATS: PondReportCardStats = {
  doc: 0,
  currentPopulation: 0,
  biomass: 0,
  sr: 0,
  latestMBW: 0,
  samplingCount: 0,
};

const indexFinalHarvestRecords = (records: HarvestRecordForReadiness[] = []): FinalHarvestRecordIndex => {
  const byPondId = new Map<string, HarvestRecordForReadiness[]>();
  const byPondCycleId = new Map<string, HarvestRecordForReadiness[]>();

  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    if (!record || record.voided || !record.date) continue;
    const lines = record.ponds;
    if (!lines || lines.length === 0) continue;

    for (let j = 0; j < lines.length; j++) {
      const line = lines[j];
      if (!line || line.harvestType !== 'final') continue;
      if (line.pondId) {
        const list = byPondId.get(line.pondId);
        if (!list) {
          byPondId.set(line.pondId, [record]);
        } else if (list[list.length - 1] !== record) {
          list.push(record);
        }
      }
      if (line.pondCycleId) {
        const list = byPondCycleId.get(line.pondCycleId);
        if (!list) {
          byPondCycleId.set(line.pondCycleId, [record]);
        } else if (list[list.length - 1] !== record) {
          list.push(record);
        }
      }
    }
  }

  return { byPondId, byPondCycleId };
};

const getCandidateFinalHarvestRecords = (
  pond: Pond,
  index: FinalHarvestRecordIndex,
): HarvestRecordForReadiness[] => {
  const byPondId = index.byPondId.get(pond.id);
  const byPondCycleId = pond.pondCycleId ? index.byPondCycleId.get(pond.pondCycleId) : undefined;
  if (!byPondId) return byPondCycleId || [];
  if (!byPondCycleId) return byPondId;
  const merged: HarvestRecordForReadiness[] = [...byPondId];
  for (let i = 0; i < byPondCycleId.length; i++) {
    const record = byPondCycleId[i];
    if (!merged.includes(record)) merged.push(record);
  }
  return merged;
};

const buildPondStatsById = (
  ponds: Pond[],
  finalHarvestIndex: FinalHarvestRecordIndex,
  companyTimeZone: string | undefined,
  farmToday: string,
  metricsTimeZone?: string,
): Map<string, PondReportCardStats> => {
  const statsMap = new Map<string, PondReportCardStats>();
  for (let i = 0; i < ponds.length; i++) {
    const pond = ponds[i];
    const pondWithHarvestDates = withFinalHarvestDates(pond, getCandidateFinalHarvestRecords(pond, finalHarvestIndex));
    const doc = getPondCurrentDoc(pondWithHarvestDates, companyTimeZone, farmToday);
    const metrics = calculateReportMetrics(pondWithHarvestDates, metricsTimeZone);
    const samplings = pond.samplings || [];
    let samplingCount = 0;
    for (let j = 0; j < samplings.length; j++) {
      if (getSamplingMbw(samplings[j]) > 0) samplingCount++;
    }
    statsMap.set(pond.id, {
      doc,
      currentPopulation: metrics.currentPopulation,
      biomass: metrics.currentBiomass,
      sr: metrics.adjustedSR,
      latestMBW: metrics.latestMbw,
      samplingCount,
    });
  }
  return statsMap;
};

const SummaryRow = ({ label, value }: { label: string; value: string }) => (
    <View style={s.summaryRow}>
      <Text style={s.summaryLabel}>{label}:</Text>
      <Text style={s.summaryValue}>{value}</Text>
    </View>
  );

export default function ShrimpReportsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, company } = useAuth();
  const farmToday = useFarmDateKey(company?.timeZone, FARM_OPERATIONAL_DAY_ROLLOVER_HOUR);
  const { t, currentLanguage } = useLanguage();
  const cycles = usePondStore((state) => state.cycles);
  const { ponds, harvestRecords, currentTimeZone } = usePondStore(useShallow((state) => ({
    ponds: state.ponds,
    harvestRecords: state.harvestRecords,
    currentTimeZone: state.currentTimeZone,
  })));
  const enterpriseBlocks = useEnterpriseBlocks(company?.businessSize === 'enterprise' ? company.id : undefined, user?.uid);
  const [loading, setLoading] = useState(false);
  const [selectedPonds, setSelectedPonds] = useState<Set<string>>(new Set());
  const canViewReports = hasFarmPermission(user, 'viewReports', company?.ownerId);
  const canExportReports = hasFarmPermission(user, 'exportReports', company?.ownerId);

  const finalHarvestIndex = useMemo(
    () => indexFinalHarvestRecords(harvestRecords),
    [harvestRecords]
  );

  const activePonds = useMemo(
    () => filterPondRecordsForUser(ponds, { businessSize: company?.businessSize, role: user?.role, userId: user?.uid, blocks: enterpriseBlocks.blocks, cycles, companyOwnerId: company?.ownerId }).filter((pond) => {
      if (!isPondCycleActive(pond)) return false;
      const pondWithHarvestDates = withFinalHarvestDates(pond, getCandidateFinalHarvestRecords(pond, finalHarvestIndex));
      return getPondCurrentDoc(pondWithHarvestDates, company?.timeZone, farmToday) >= 0;
    }),
    [cycles, company?.ownerId, company?.timeZone, company?.businessSize, user?.role, user?.uid, enterpriseBlocks.blocks, farmToday, finalHarvestIndex, ponds]
  );

  const statsByPondId = useMemo(
    () => buildPondStatsById(activePonds, finalHarvestIndex, company?.timeZone, farmToday, currentTimeZone),
    [activePonds, finalHarvestIndex, company?.timeZone, farmToday, currentTimeZone]
  );

  const pondMembership = useMemo(() => activePonds.map(pond => pond.id).sort().join('|'), [activePonds]);
  const [previousMembership, setPreviousMembership] = useState('');
  if (previousMembership !== pondMembership) {
    const previousIds = new Set(previousMembership.split('|'));
    setPreviousMembership(pondMembership);
    setSelectedPonds(previous => new Set(activePonds.filter(pond => previous.has(pond.id) || !previousIds.has(pond.id)).map(pond => pond.id)));
  }

  const togglePondSelection = (pondId: string) => {
    setSelectedPonds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(pondId)) {
        newSet.delete(pondId);
      } else {
        newSet.add(pondId);
      }
      return newSet;
    });
  };

  const getGrowthSamplings = (pond: Pond) => {
    const operationalSamplings = (pond.samplings || [])
      .filter((sampling) => !isBaselineSampling(sampling))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    return operationalSamplings.filter((sampling) => getSamplingMbw(sampling) > 0);
  };

  const transformSamplingData = (
    pond: Pond,
    growthSamplings: Pond['samplings'],
    harvestIndex?: ReportSnapshotHarvestIndex,
  ) => {
    return growthSamplings
      .map((sampling, index) => {
        const snapshot = buildPondReportSnapshot(pond, sampling.date, harvestRecords, company?.timeZone, harvestIndex);
        const metricsToDate = calculateReportMetrics(snapshot, company?.timeZone, reportCalculationOptions(snapshot, sampling.date, company?.timeZone));
        const samplingDoc = metricsToDate.doc;
        const currentMbw = getSamplingMbw(sampling);
        const fcr = metricsToDate.biomassGainFCR;
        const mortalityPercentage = pond.initialPopulation > 0 ? (metricsToDate.totalMortality / pond.initialPopulation) * 100 : 0;
        return {
          samplingNumber: index + 1,
          samplingDate: sampling.date,
          doc: samplingDoc,
          mbw: currentMbw,
          abw: currentMbw,
          adg: calculateSamplingAdg(snapshot, sampling, company?.timeZone) ?? 0,
          size: currentMbw > 0 ? 1000 / currentMbw : 0,
          sr: metricsToDate.adjustedSR,
          biomass: metricsToDate.currentBiomass,
          feedCumulative: metricsToDate.totalFeedConsumed,
          fcr,
          mortality: toFiniteNumber(sampling.mortality),
          mortalityPercentage,
        };
      });
  };

  const handleGenerateReport = async () => {
    if (!canExportReports) return;
    if (selectedPonds.size === 0) {
      Alert.alert(t.shrimpReports?.noSelection || 'No Ponds Selected', 
        t.shrimpReports?.selectAtLeastOne || 'Please select at least one pond to generate a report');
      return;
    }
    setLoading(true);
    try {
      const selectedPondData = activePonds
        .filter(pond => selectedPonds.has(pond.id))
        .map(pond => ({ pond, growthSamplings: getGrowthSamplings(pond) }));
      const growthCount = selectedPondData.reduce((count, { growthSamplings }) => count + growthSamplings.length, 0);
      const harvestIndex = growthCount >= MIN_GROWTH_ROWS_FOR_HARVEST_INDEX
        ? createReportSnapshotHarvestIndex(harvestRecords, company?.timeZone)
        : undefined;
      const pondDataForPDF = selectedPondData.map(({ pond, growthSamplings }) => {
        return {
          pondNumber: pond.pondName, supplier: getPondPlSupplier(pond), stockingDate: pond.docStart, area: pond.pondArea, initialStock: pond.initialPopulation,
          density: pond.density,
          latestLabStatus: pond.latestLabStatus,
          isMidcycleBaseline: pond.cycleStartMode === 'midcycle',
          baselineDate: pond.baselineDate,
          samplingHistory: transformSamplingData(pond, growthSamplings, harvestIndex),
        };
      });
      const reportData = prepareSamplingReportData(company?.companyName || t.shrimpReports?.myFarm || 'My Farm',
        [...new Set(selectedPondData.map(({ pond }) => pond.blockName).filter(Boolean))].join(', ') || 'Selected ponds', user?.name || t.shrimpReports?.unknown || 'Unknown',
        new Date().toISOString(), `${t.shrimpReports?.cultureCycle || 'Culture Cycle'} ${new Date().getFullYear()}`,
        company?.companyName || t.shrimpReports?.myCompany || 'My Company', pondDataForPDF);
      await exportSamplingReportPDF(reportData, currentLanguage);
      Alert.alert(t.shrimpReports?.success || 'Success', 
        t.shrimpReports?.reportGenerated || 'Sampling report has been generated successfully!');
    } catch (error) {
      console.error('Error generating report:', error);
      Alert.alert(t.shrimpReports?.error || 'Error', 
        getUserErrorMessage(error, (t.shrimpReports?.generateFailed || 'Failed to generate report. Please try again.')));
    } finally {
      setLoading(false);
    }
  };

  const renderPondCard = (pond: Pond) => {
    const stats = statsByPondId.get(pond.id) ?? EMPTY_POND_STATS;
    const isSelected = selectedPonds.has(pond.id);
    return (
      <TouchableOpacity key={pond.id} accessibilityRole="checkbox" accessibilityState={{ checked: isSelected }} style={[s.card, isSelected && s.cardSelected]}
        onPress={() => togglePondSelection(pond.id)}>
        <View style={s.cardHeader}>
          <View style={s.cardInfo}>
            <View style={s.row}>
              <Text style={s.cardTitle}>{pond.pondName}</Text>
              <View style={s.badge}>
                <Text style={s.badgeText}>{t.shrimpReports?.doc || 'DOC'} {stats.doc}</Text>
              </View>
            </View>
            <Text style={s.cardText}>
              {t.shrimpReports?.area || 'Area'}: {pond.pondArea}m² | {t.shrimpReports?.density || 'Density'}: {pond.density} pcs/m²
            </Text>
            <Text style={s.cardText}>
              {t.shrimpReports?.population || 'Population'}: {stats.currentPopulation.toLocaleString()} pcs | SR: {stats.sr.toFixed(1)}%
            </Text>
            <Text style={s.cardText}>
              {t.shrimpReports?.biomass || 'Biomass'}: {stats.biomass.toFixed(1)} kg | MBW: {stats.latestMBW.toFixed(2)} g | 
              {t.shrimpReports?.samplings || 'Samplings'}: {stats.samplingCount}
            </Text>
          </View>
          <Ionicons name={isSelected ? 'checkbox' : 'square-outline'} size={32} 
            color={isSelected ? farmSurfaceColors.primary : farmSurfaceColors.mutedText} />
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={s.empty}>
      <Ionicons name="water-outline" size={64} color={farmSurfaceColors.mutedText} />
      <Text style={s.emptyTitle}>{t.shrimpReports?.noPonds || 'No ponds found'}</Text>
      <Text style={s.emptySubtitle}>{t.shrimpReports?.addPonds || 'Add ponds to start generating reports'}</Text>
    </View>
  );



  if (!canViewReports) return (
    <SafeAreaView style={s.container}>
      <FarmPageHeader
        title={t.shrimpReports?.title || 'Sampling Reports'}
        onBack={() => router.back()}
        backLabel={t.actions.back}
      />
      <View style={s.empty}><Text style={s.emptyTitle}>You do not have permission to view reports.</Text></View>
    </SafeAreaView>
  );

  return (
    <View style={s.container}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={s.topSafeArea} edges={['top', 'left', 'right']}>
        <FarmPageHeader
          title={t.shrimpReports?.title || 'Sampling Reports'}
          onBack={() => router.back()}
          backLabel={t.actions.back}
        />
      </SafeAreaView>

      <ScrollView style={[s.content, farmEdgeStyles.underHeaderScroll]} contentContainerStyle={s.headerInset}>
        <View style={s.section}>
          <Text style={s.sectionTitle}>{t.shrimpReports?.selectPonds || 'Select Ponds'}</Text>
          <Text style={s.sectionSubtitle}>
            {t.shrimpReports?.selectSubtitle || 'Choose which ponds to include in the report'}
          </Text>
          <View style={s.pondList}>{activePonds.map(renderPondCard)}</View>
          {activePonds.length === 0 && renderEmptyState()}
        </View>

        <View style={s.section}>
          <Text style={s.sectionTitle}>{t.shrimpReports?.reportSummary || 'Report Summary'}</Text>
          <View style={s.card}>
            <SummaryRow label={t.shrimpReports?.selectedPonds || 'Selected Ponds'} 
              value={selectedPonds.size.toString()} />
            <SummaryRow label={t.shrimpReports?.reportDate || 'Report Date'} 
              value={new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })} />
            <SummaryRow label={t.shrimpReports?.company || 'Company'} 
              value={company?.companyName || 'N/A'} />
            <SummaryRow label={t.shrimpReports?.technician || 'Technician'} 
              value={user?.name || user?.email?.split('@')[0] || 'Unknown'} />
          </View>
        </View>

        <View style={s.section}>
          <Text style={s.sectionTitle}>{t.shrimpReports?.reportContents || 'Report Contents'}</Text>
          <View style={[s.card, s.contentCard]}>
            <Ionicons name="document-text" size={24} color="#0d2137" />
            <View style={s.contentInfo}>
              <Text style={s.contentTitle}>
                {t.shrimpReports?.comprehensiveReport || 'Comprehensive Sampling Report'}
              </Text>
              <Text style={s.contentText}>
                {t.shrimpReports?.reportFeatures || 
                  '• Complete sampling history with all measurements\n• Growth metrics (ABW, ADG, Size)\n• Performance indicators (SR, FCR)\n• Biomass and feed consumption data\n• Mortality statistics and trends\n• Color-coded performance indicators'}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, isAndroid ? 14 : 16) }]}>
        <TouchableOpacity accessibilityRole="button" style={[s.button, (loading || !canExportReports || selectedPonds.size === 0) && s.buttonDisabled]}
          onPress={handleGenerateReport} disabled={loading || !canExportReports || selectedPonds.size === 0}>
          {loading ? (
            <>
              <ActivityIndicator color="#FFFFFF" />
              <Text style={s.buttonText}>{t.shrimpReports?.generating || 'Generating...'}</Text>
            </>
          ) : (
            <>
              <Ionicons name="download-outline" size={24} color="#FFFFFF" />
              <Text style={s.buttonText}>{t.shrimpReports?.generatePDF || 'Generate PDF Report'}</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: farmSurfaceColors.background },
  topSafeArea: { zIndex: 1 },
  content: { flex: 1 },
  headerInset: { paddingTop: FARM_HEADER_OVERLAP },
  section: { padding: isAndroid ? 14 : 16 },
  sectionTitle: { fontSize: isAndroid ? 17 : 18, fontWeight: '700', color: farmSurfaceColors.text, marginBottom: 4 },
  sectionSubtitle: { fontSize: isAndroid ? 13 : 14, color: farmSurfaceColors.mutedText, marginBottom: isAndroid ? 14 : 16 },
  pondList: { gap: isAndroid ? 10 : 12 },
  card: { backgroundColor: farmSurfaceColors.card, borderRadius: 12, padding: isAndroid ? 14 : 16, borderWidth: 1, borderColor: farmSurfaceColors.border },
  cardSelected: { borderColor: '#0d2137', backgroundColor: farmSurfaceColors.selected },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  cardInfo: { flex: 1, marginRight: isAndroid ? 10 : 12 },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: isAndroid ? 7 : 8 },
  cardTitle: { fontSize: isAndroid ? 15 : 16, fontWeight: '700', color: farmSurfaceColors.text, marginRight: 8 },
  badge: { backgroundColor: farmSurfaceColors.primary, paddingHorizontal: isAndroid ? 7 : 8, paddingVertical: 4, borderRadius: 8 },
  badgeText: { color: farmSurfaceColors.onPrimary, fontSize: isAndroid ? 10 : 11, fontWeight: '600' },
  cardText: { fontSize: isAndroid ? 12 : 13, color: farmSurfaceColors.mutedText, marginBottom: 4 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: isAndroid ? 42 : 48 },
  emptyTitle: { fontSize: isAndroid ? 15 : 16, color: farmSurfaceColors.text, marginTop: isAndroid ? 14 : 16, fontWeight: '600' },
  emptySubtitle: { fontSize: isAndroid ? 13 : 14, color: farmSurfaceColors.mutedText, marginTop: 8 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: isAndroid ? 10 : 12 },
  summaryLabel: { fontSize: isAndroid ? 13 : 14, color: farmSurfaceColors.mutedText, fontWeight: '500' },
  summaryValue: { fontSize: isAndroid ? 13 : 14, color: farmSurfaceColors.text, fontWeight: '700' },
  contentCard: { flexDirection: 'row', alignItems: 'flex-start', gap: isAndroid ? 14 : 16, borderWidth: 1 },
  contentInfo: { flex: 1 },
  contentTitle: { fontSize: isAndroid ? 15 : 16, fontWeight: '700', color: farmSurfaceColors.text, marginBottom: isAndroid ? 7 : 8 },
  contentText: { fontSize: isAndroid ? 12 : 13, color: farmSurfaceColors.mutedText, lineHeight: isAndroid ? 18 : 20 },
  footer: { padding: isAndroid ? 14 : 16, backgroundColor: farmSurfaceColors.card, borderTopWidth: 1, borderTopColor: farmSurfaceColors.border },
  button: { backgroundColor: farmSurfaceColors.primary, borderRadius: 12, paddingVertical: isAndroid ? 14 : 16, paddingHorizontal: isAndroid ? 20 : 24,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: isAndroid ? 10 : 12, shadowColor: farmSurfaceColors.primary,
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { fontSize: isAndroid ? 15 : 16, fontWeight: '700', color: farmSurfaceColors.onPrimary },
});
