import Ionicons from '@expo/vector-icons/Ionicons';
import { memo, useMemo } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { getPondPlSupplier, isPondCycleActive, type Pond } from '../../app/store/pondStore';
import { useLanguage } from '../../context/LanguageContext';
import { normalizeFarmDateKey } from '../../shared/farmDate';
import { getLatestGrowthSampling } from '../../shared/pondCalculations';
import { pondDetailTranslations } from '../../shared/pondDetailI18n';
import { getPondDailyLogs } from '../../shared/pondDailyLogs';
import { DetailItem } from './DetailItem';
import { styles } from './pondManagementStyles';
import type { PondManagementViewModel } from './usePondManagement';

type Props = Pick<PondManagementViewModel,
  'calculateMetrics'
  | 'router'
  | 'canEditPonds'
  | 'openBaselineEditModal'
  | 'handleEndPondCycle'
  | 'handleDeletePond'> & { pond: Pond; timeZone?: string; logDate: string };

function LogIndicator({ label, status, logged }: { label: string; status: string; logged: boolean }) {
  return (
    <View style={[styles.detailItem, styles.logIndicator, logged && styles.loggedIndicator]}>
      <View style={styles.logIndicatorTitle}>
        <Text style={[styles.detailLabel, styles.logIndicatorLabel]}>{label}</Text>
        <Ionicons
          name={logged ? 'checkmark' : 'remove'}
          size={13}
          color={logged ? '#15803d' : '#526777'}
          aria-hidden
        />
      </View>
      <Text style={styles.logIndicatorStatus}>{status}</Text>
    </View>
  );
}

export const PondCard = memo(function PondCard({ calculateMetrics, router, canEditPonds, openBaselineEditModal, handleEndPondCycle, handleDeletePond, pond, timeZone, logDate }: Props) {
  const { currentLanguage, t } = useLanguage();
  const copy = pondDetailTranslations[currentLanguage];
  const { doc, currentPopulation } = useMemo(() => calculateMetrics(pond), [calculateMetrics, pond]);
  const active = isPondCycleActive(pond);
  const midcycle = pond.cycleStartMode === 'midcycle';
  const showBaselineAction = active && midcycle;
  const lastSample = useMemo(() => getLatestGrowthSampling(pond), [pond]);
  const logs = useMemo(() => getPondDailyLogs(pond.samplings, logDate), [pond.samplings, logDate]);
  const feedLogged = logs.feed !== 'missing';
  const feedStatus = logs.feed === 'fasted' ? t.harvest.fasted : feedLogged ? copy.logRecorded : copy.logMissing;
  const startDate = normalizeFarmDateKey(pond.docStart, timeZone);
  const sampleDate = normalizeFarmDateKey(lastSample?.date, timeZone);
  const dateOptions = { month: 'short', day: 'numeric', timeZone: 'UTC' } as const;
  const status = active ? `${t.shrimp.doc} ${doc}` : copy.ended;
  const cycleAction = active ? t.farmCycle.endCycleAction : t.farmCycle.pondAlreadyEndedTitle;

  return (
    <View style={styles.pondCard}>
      <TouchableOpacity
        accessibilityRole="link"
        onPress={() => router.push({ pathname: '/ponddetails', params: { pondId: pond.id } })}
      >
        <View style={[
          styles.pondHeader,
          canEditPonds && (showBaselineAction || !active ? styles.pondHeaderTwoActions : styles.pondHeaderOneAction),
        ]}>
          <Text style={styles.pondName} numberOfLines={1}>{pond.pondName}</Text>
          <View style={styles.pondTitleGroup}>
            <Text style={[styles.pondStatus, active && styles.pondStatusActive]}>
              {status}{midcycle ? ` · ${t.midcycleOnboarding.importedMidcycle}` : ''}
            </Text>
            <Text style={styles.pondMeta} numberOfLines={1}>{getPondPlSupplier(pond)}</Text>
          </View>
        </View>

        <View style={styles.pondDetails}>
          <View style={styles.detailRow}>
            <DetailItem label={t.shrimpReports.area} value={pond.pondArea == null ? '—' : `${pond.pondArea.toLocaleString(currentLanguage)} m²`} />
            <DetailItem label={t.shrimpReports.density} value={pond.density == null ? '—' : `${pond.density.toLocaleString(currentLanguage)} PL/m²`} />
            <LogIndicator label={t.nav.feed} status={feedStatus} logged={feedLogged} />
          </View>
          <View style={styles.detailRow}>
            <DetailItem label={t.shrimp.population} value={currentPopulation.toLocaleString(currentLanguage)} />
            <DetailItem
              label={t.shrimp.started}
              value={startDate ? new Date(`${startDate}T00:00:00Z`).toLocaleDateString(currentLanguage, { ...dateOptions, year: '2-digit' }) : '—'}
            />
            <LogIndicator
              label={t.nav.waterQuality}
              status={logs.waterQuality ? copy.logRecorded : copy.logMissing}
              logged={logs.waterQuality}
            />
          </View>
        </View>

        <View style={styles.pondFooter}>
          <Text style={styles.pondFooterText}>
            {copy.lastSampled}: {sampleDate ? new Date(`${sampleDate}T00:00:00Z`).toLocaleDateString(currentLanguage, dateOptions) : '—'}
          </Text>
          <Ionicons name="chevron-forward" size={16} color="#0F4C75" />
        </View>
      </TouchableOpacity>

      {canEditPonds && (
        <View style={styles.pondActions}>
          {showBaselineAction && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`${copy.editBaselineEstimates}, ${pond.pondName}`}
              onPress={() => openBaselineEditModal(pond)}
              style={styles.pondAction}
            >
              <Ionicons name="create-outline" size={17} color="#0F4C75" />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`${cycleAction}, ${pond.pondName}`}
            onPress={() => handleEndPondCycle(pond)}
            style={styles.pondAction}
          >
            <Ionicons name={active ? 'lock-closed-outline' : 'time-outline'} size={17} color="#315f57" />
          </TouchableOpacity>
          {!active && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`${t.home.deletePond} ${pond.pondName}`}
              onPress={() => handleDeletePond(pond)}
              style={styles.pondAction}
            >
              <Ionicons name="trash-outline" size={17} color="#a92924" />
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
});
