import { FARM_HEADER_OVERLAP, farmEdgeStyles } from './components/FarmEdgeGradient';
import { farmSurfaceColors } from '../constants/Colors';
import React, { useEffect, useMemo } from "react";
import { FlatList, StyleSheet, Text, View, StatusBar, Platform } from "react-native";
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { hasWaterQualityData, usePondStore, type Sampling } from "./store/pondStore";
import { useLanguage } from '.././context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { getAssignedEnterpriseBlockIds } from '../shared/enterpriseBlocks';
import { useEnterpriseBlocks } from './hooks/useEnterpriseBlocks';

const ParameterItem = React.memo(function ParameterItem({ iconName, label, value, color, unit }: any) {
  return (
    <View style={styles.parameterItem}>
      {value ? <Ionicons name={iconName} size={16} color={farmSurfaceColors.mutedText} /> : null}
      <Text style={styles.parameterLabel}>{label}</Text>
      <Text style={[styles.parameterValue, { color }]}>{value || "N/A"}{value && unit ? ` ${unit}` : null}</Text>
    </View>
  );
});

export default function WaterQualityHistoryScreen() {
  const navigation = useNavigation();
  const { pondId, pondName } = useLocalSearchParams();
  const resolvedPondId = Array.isArray(pondId) ? pondId[0] : pondId;
  const sourcePond = usePondStore((state) => state.ponds.find((p) => p.id === resolvedPondId));
  const { t } = useLanguage();
  const { user, company } = useAuth();
  const enterpriseBlocks = useEnterpriseBlocks(
    company?.businessSize === 'enterprise' ? company?.id : undefined,
    user?.uid,
  );
  const assignedBlockIds = useMemo(
    () => getAssignedEnterpriseBlockIds(enterpriseBlocks.blocks, user?.uid),
    [enterpriseBlocks.blocks, user?.uid],
  );
  const isEnterpriseTechnician = company?.businessSize === 'enterprise' && user?.role === 'technician';
  const canAccessPond = !isEnterpriseTechnician
    || (typeof sourcePond?.blockId === 'string' && assignedBlockIds.has(sourcePond.blockId));
  const pond = canAccessPond ? sourcePond : undefined;

  const waterQualityHistory = useMemo(() => {
    if (!pond) return [];
    return pond.samplings
      .filter(hasWaterQualityData)
      .sort((a: Sampling, b: Sampling) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .filter((current: Sampling, index: number, array: Sampling[]) =>
        index === 0 || current.date !== array[index - 1].date);
  }, [pond]);

  useEffect(() => {
    navigation.setOptions({
      title: canAccessPond ? `${pondName || ''} ${t.waterQuality.historyTitle}`.trim() : t.waterQuality.historyTitle,
      headerBackTitle: t.nav.waterQuality,
    });
  }, [canAccessPond, navigation, pondName, t]);

  if (isEnterpriseTechnician && enterpriseBlocks.loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>{t.actions.loading}</Text>
      </View>
    );
  }
  
  if (!pond) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>{t.waterQuality.pondNotFound}</Text>
      </View>
    );
  }

  const getColor = (type: string, value: string) => {
    const num = parseFloat(value);
    if (isNaN(num)) return farmSurfaceColors.text;
    
    switch (type) {
      case "do":
        if (num < 3.5) return farmSurfaceColors.danger;
        if (num <= 4.5) return "#92540f";
        return "#137348";
      case "ph":
        if (num < 7.5) return farmSurfaceColors.danger;
        if (num <= 8.5) return "#137348";
        return farmSurfaceColors.danger;
      case "transparency":
        if (num < 30) return farmSurfaceColors.danger;
        if (num <= 40) return "#137348";
        return farmSurfaceColors.danger;
      default:
        return farmSurfaceColors.text;
    }
  };

  const getDaysAgo = (date: string) => {
    const today = new Date();
    const recordDate = new Date(date);
    const diffTime = today.getTime() - recordDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return t.waterQuality.today;
    if (diffDays === 1) return t.waterQuality.yesterday;
    return `${diffDays} ${t.waterQuality.daysAgo}`;
  };

  return (
    <>
      <StatusBar barStyle="dark-content" />
      <View style={styles.container}>
        <FlatList
          style={farmEdgeStyles.underHeaderScroll}
          data={waterQualityHistory}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>{t.waterQuality.noHistoryYet}</Text>
              <Text style={styles.emptySubtitle}>{t.waterQuality.recordsWillAppear}</Text>
            </View>
          }
          renderItem={({ item: record }) => (
              <View style={styles.recordCard}>
                <View style={styles.cardHeader}>
                  <View style={styles.dateInfo}>
                    <Text style={styles.recordDate}>
                      {new Date(record.date).toLocaleDateString()}
                    </Text>
                    <Text style={styles.daysAgo}>{getDaysAgo(record.date)}</Text>
                  </View>
                </View>

                <View style={styles.parametersContainer}>
                  <View style={styles.parameterRow}>
                    <ParameterItem iconName="sunny-outline" label={t.waterQuality.phMorning} 
                      value={record.phMorning ?? ""} color={getColor("ph", record.phMorning ?? "")} />
                    <ParameterItem iconName="moon-outline" label={t.waterQuality.phEvening} 
                      value={record.phEvening ?? ""} color={getColor("ph", record.phEvening ?? "")} />
                  </View>
                  <View style={styles.parameterRow}>
                    <ParameterItem iconName="sunny-outline" label={t.waterQuality.doMorning} 
                      value={record.doMorning ?? ""} color={getColor("do", record.doMorning ?? "")} />
                    <ParameterItem iconName="moon-outline" label={t.waterQuality.doEvening} 
                      value={record.doEvening ?? ""} color={getColor("do", record.doEvening ?? "")} />
                  </View>
                  <View style={styles.parameterRow}>
                    <ParameterItem iconName="eye-outline" label={t.waterQuality.transparency} 
                      value={record.transparency} unit="cm"
                      color={getColor("transparency", record.transparency ?? "")} />
                    <ParameterItem iconName="water-outline" label={t.waterQuality.salinity} 
                      value={record.salinity} unit="ppt" color={farmSurfaceColors.text} />
                  </View>
                </View>
              </View>
          )}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: farmSurfaceColors.background },
  scrollContent: { padding: Platform.OS === 'android' ? 16 : 20, paddingTop: FARM_HEADER_OVERLAP + (Platform.OS === 'android' ? 16 : 20), paddingBottom: 40 },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: Platform.OS === 'android' ? 60 : 80 },
  emptyTitle: { color: farmSurfaceColors.text, fontSize: Platform.OS === 'android' ? 22 : 24, fontWeight: 'bold' },
  emptySubtitle: { color: farmSurfaceColors.secondaryText, fontSize: Platform.OS === 'android' ? 15 : 16, marginTop: 8, textAlign: 'center', lineHeight: Platform.OS === 'android' ? 20 : 22 },
  loadingText: { color: farmSurfaceColors.secondaryText, fontSize: 16, textAlign: 'center', marginTop: 100 },
  errorText: { color: farmSurfaceColors.danger, fontSize: Platform.OS === 'android' ? 17 : 18, textAlign: 'center', marginTop: 100 },
  recordCard: { backgroundColor: farmSurfaceColors.card, padding: Platform.OS === 'android' ? 16 : 20, borderRadius: 16, marginBottom: Platform.OS === 'android' ? 12 : 16, borderWidth: 1, borderColor: farmSurfaceColors.border },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Platform.OS === 'android' ? 12 : 16 },
  dateInfo: { flex: 1 },
  recordDate: { fontSize: Platform.OS === 'android' ? 17 : 18, fontWeight: 'bold', color: farmSurfaceColors.text },
  daysAgo: { fontSize: Platform.OS === 'android' ? 11 : 12, color: farmSurfaceColors.mutedText, marginTop: 2 },
  parametersContainer: { gap: Platform.OS === 'android' ? 10 : 12 },
  parameterRow: { flexDirection: 'row', justifyContent: 'space-between' },
  parameterItem: { flex: 1, flexDirection: 'row', alignItems: 'center', marginHorizontal: 4, minWidth: 0 },
  parameterLabel: { color: farmSurfaceColors.text, fontSize: Platform.OS === 'android' ? 11 : 12, marginLeft: 6, flexShrink: 1 },
  parameterValue: { fontSize: Platform.OS === 'android' ? 11 : 12, fontWeight: '600', textAlign: 'right', marginLeft: 'auto', paddingLeft: 4 },
});
