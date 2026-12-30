import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { farmSurfaceColors } from '../../constants/Colors';
import type { Sampling } from '../store/pondStore';

export type WaterTrendMetric = 'ph' | 'do' | 'transparency' | 'salinity';

const METRIC_ORDER: WaterTrendMetric[] = ['ph', 'do', 'transparency', 'salinity'];
const SQUARE_WIDTH = 124;
const SLIDE_WIDTH = SQUARE_WIDTH - 2; // minus 1px left + 1px right border
const CHART_WIDTH = 106;
const CHART_HEIGHT = 44;

interface TrendPoint {
  date: string;
  morning?: number;
  evening?: number;
  value?: number;
}

interface WaterQualityTrendChartProps {
  samplings: Sampling[];
  activeMetric: WaterTrendMetric;
  onSelectMetric: (metric: WaterTrendMetric) => void;
  labels: {
    ph: string;
    do: string;
    transparency: string;
    salinity: string;
    noTrend: string;
  };
}

export const MORNING_LINE_COLOR = '#d97706';
export const EVENING_LINE_COLOR = '#4a78a8';
const SINGLE_LINE_COLOR = '#4a78a8';
const SAFE_ZONE_LINE_COLOR = '#e74c3c';
const SAFE_ZONE_LINE_OPACITY = 0.38;

const SAFE_ZONE_THRESHOLDS: Partial<Record<WaterTrendMetric, { low?: number; high?: number }>> = {
  ph: { low: 7.5, high: 8.5 },
  do: { low: 4.0 },
  transparency: { low: 30, high: 40 },
};

const parseNum = (raw?: string): number | undefined => {
  if (!raw) return undefined;
  const n = parseFloat(String(raw).replace(',', '.'));
  return Number.isFinite(n) ? n : undefined;
};

const formatShortVal = (val: number, metric: WaterTrendMetric): string => {
  if (metric === 'ph' || metric === 'do') return val.toFixed(1);
  return String(Math.round(val));
};

const buildMetricSeries = (sortedSamplings: Sampling[], metric: WaterTrendMetric) => {
  const isDual = metric === 'ph' || metric === 'do';
  const byDate = new Map<string, TrendPoint>();

  for (const s of sortedSamplings) {
    if (!s.date) continue;
    if (metric === 'ph') {
      const morning = parseNum(s.phMorning);
      const evening = parseNum(s.phEvening);
      if (morning === undefined && evening === undefined) continue;
      byDate.set(s.date, { date: s.date, morning, evening });
    } else if (metric === 'do') {
      const morning = parseNum(s.doMorning);
      const evening = parseNum(s.doEvening);
      if (morning === undefined && evening === undefined) continue;
      byDate.set(s.date, { date: s.date, morning, evening });
    } else if (metric === 'transparency') {
      const value = parseNum(s.transparency);
      if (value === undefined) continue;
      byDate.set(s.date, { date: s.date, value });
    } else {
      const value = parseNum(s.salinity);
      if (value === undefined) continue;
      byDate.set(s.date, { date: s.date, value });
    }
  }

  const points = Array.from(byDate.values()).slice(-7);
  const allValues: number[] = [];
  for (const p of points) {
    if (p.morning !== undefined) allValues.push(p.morning);
    if (p.evening !== undefined) allValues.push(p.evening);
    if (p.value !== undefined) allValues.push(p.value);
  }

  if (points.length < 2 || allValues.length === 0) {
    return {
      isDual,
      hasEnoughPoints: false,
      rangeText: '—',
      morningCoords: [] as { x: number; y: number }[],
      eveningCoords: [] as { x: number; y: number }[],
      singleCoords: [] as { x: number; y: number }[],
      safeLowY: null as number | null,
      safeHighY: null as number | null,
    };
  }

  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const threshold = SAFE_ZONE_THRESHOLDS[metric];
  const scaleMin = threshold?.low !== undefined ? Math.min(rawMin, threshold.low) : rawMin;
  const scaleMax = threshold?.high !== undefined ? Math.max(rawMax, threshold.high) : rawMax;
  const pad = scaleMax === scaleMin ? (isDual ? 0.4 : 2) : (scaleMax - scaleMin) * 0.16;
  const min = scaleMin - pad;
  const max = scaleMax + pad;

  const padX = 5;
  const padY = 5;
  const plotWidth = CHART_WIDTH - padX * 2;
  const plotHeight = CHART_HEIGHT - padY * 2;

  const getX = (idx: number) => padX + (idx / (points.length - 1)) * plotWidth;
  const getY = (val: number) => {
    if (max === min) return padY + plotHeight / 2;
    const ratio = (val - min) / (max - min);
    return padY + plotHeight - ratio * plotHeight;
  };

  const morningCoords = points
    .map((p, i) => (p.morning !== undefined ? { x: getX(i), y: getY(p.morning) } : null))
    .filter((v): v is { x: number; y: number } => v !== null);

  const eveningCoords = points
    .map((p, i) => (p.evening !== undefined ? { x: getX(i), y: getY(p.evening) } : null))
    .filter((v): v is { x: number; y: number } => v !== null);

  const singleCoords = points
    .map((p, i) => (p.value !== undefined ? { x: getX(i), y: getY(p.value) } : null))
    .filter((v): v is { x: number; y: number } => v !== null);

  return {
    isDual,
    hasEnoughPoints: true,
    rangeText: `${formatShortVal(rawMin, metric)}–${formatShortVal(rawMax, metric)}`,
    morningCoords,
    eveningCoords,
    singleCoords,
    safeLowY: threshold?.low !== undefined ? getY(threshold.low) : null,
    safeHighY: threshold?.high !== undefined ? getY(threshold.high) : null,
  };
};

export const WaterQualityTrendChart = React.memo(function WaterQualityTrendChart({
  samplings,
  activeMetric,
  onSelectMetric,
  labels,
}: WaterQualityTrendChartProps) {
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [allSlidesHydrated, setAllSlidesHydrated] = useState(false);

  const sortedSamplings = useMemo(
    () => [...samplings].sort((a, b) => a.date.localeCompare(b.date)),
    [samplings],
  );

  const seriesByMetric = useMemo(() => {
    if (!allSlidesHydrated) {
      return {
        [activeMetric]: buildMetricSeries(sortedSamplings, activeMetric),
      } as Partial<Record<WaterTrendMetric, ReturnType<typeof buildMetricSeries>>>;
    }
    return {
      ph: buildMetricSeries(sortedSamplings, 'ph'),
      do: buildMetricSeries(sortedSamplings, 'do'),
      transparency: buildMetricSeries(sortedSamplings, 'transparency'),
      salinity: buildMetricSeries(sortedSamplings, 'salinity'),
    } as Partial<Record<WaterTrendMetric, ReturnType<typeof buildMetricSeries>>>;
  }, [activeMetric, allSlidesHydrated, sortedSamplings]);

  const hydrateAllSlides = useCallback(() => {
    setAllSlidesHydrated(true);
  }, []);

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.max(0, Math.min(METRIC_ORDER.length - 1, Math.round(offsetX / SLIDE_WIDTH)));
    const nextMetric = METRIC_ORDER[index];
    if (nextMetric && nextMetric !== activeMetric) {
      onSelectMetric(nextMetric);
    }
  };

  const handleTapAdvance = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    if (!allSlidesHydrated) setAllSlidesHydrated(true);
    const nextIdx = (METRIC_ORDER.indexOf(activeMetric) + 1) % METRIC_ORDER.length;
    scrollRef.current?.scrollTo({ x: nextIdx * SLIDE_WIDTH, animated: true });
    onSelectMetric(METRIC_ORDER[nextIdx]);
  };

  return (
    <View style={styles.square}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={SLIDE_WIDTH}
        snapToAlignment="start"
        onScrollBeginDrag={hydrateAllSlides}
        onMomentumScrollEnd={handleScrollEnd}
        onScrollEndDrag={handleScrollEnd}
        style={styles.pager}
      >
        {METRIC_ORDER.map((metric) => {
          const series = seriesByMetric[metric];
          if (!series) {
            return (
              <Pressable
                key={metric}
                onPress={handleTapAdvance}
                style={styles.slide}
                accessibilityRole="button"
                accessibilityLabel={`${labels[metric]} trend`}
              >
                <View style={styles.topRow}>
                  <Text style={styles.metricTitle} numberOfLines={1}>{labels[metric]}</Text>
                  <Text style={styles.rangeText} numberOfLines={1}>—</Text>
                </View>
                <View style={styles.chartWrap} />
              </Pressable>
            );
          }
          return (
            <Pressable
              key={metric}
              onPress={handleTapAdvance}
              style={styles.slide}
              accessibilityRole="button"
              accessibilityLabel={`${labels[metric]} trend`}
            >
              <View style={styles.topRow}>
                <Text style={styles.metricTitle} numberOfLines={1}>{labels[metric]}</Text>
                <Text style={styles.rangeText} numberOfLines={1}>{series.rangeText}</Text>
              </View>

              <View style={styles.chartWrap}>
                {series.hasEnoughPoints ? (
                  <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
                    {series.safeHighY !== null ? (
                      <Line
                        x1={2}
                        y1={series.safeHighY}
                        x2={CHART_WIDTH - 2}
                        y2={series.safeHighY}
                        stroke={SAFE_ZONE_LINE_COLOR}
                        strokeOpacity={SAFE_ZONE_LINE_OPACITY}
                        strokeWidth={1}
                        strokeDasharray="3,2"
                      />
                    ) : null}
                    {series.safeLowY !== null ? (
                      <Line
                        x1={2}
                        y1={series.safeLowY}
                        x2={CHART_WIDTH - 2}
                        y2={series.safeLowY}
                        stroke={SAFE_ZONE_LINE_COLOR}
                        strokeOpacity={SAFE_ZONE_LINE_OPACITY}
                        strokeWidth={1}
                        strokeDasharray="3,2"
                      />
                    ) : null}
                    {series.isDual ? (
                      <>
                        {series.morningCoords.length >= 2 ? (
                          <Polyline
                            points={series.morningCoords.map((pt) => `${pt.x},${pt.y}`).join(' ')}
                            fill="none"
                            stroke={MORNING_LINE_COLOR}
                            strokeWidth={1.8}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        ) : null}
                        {series.eveningCoords.length >= 2 ? (
                          <Polyline
                            points={series.eveningCoords.map((pt) => `${pt.x},${pt.y}`).join(' ')}
                            fill="none"
                            stroke={EVENING_LINE_COLOR}
                            strokeWidth={1.8}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        ) : null}
                        {series.morningCoords.length > 0 ? (
                          <Circle
                            cx={series.morningCoords[series.morningCoords.length - 1].x}
                            cy={series.morningCoords[series.morningCoords.length - 1].y}
                            r={2.4}
                            fill={MORNING_LINE_COLOR}
                          />
                        ) : null}
                        {series.eveningCoords.length > 0 ? (
                          <Circle
                            cx={series.eveningCoords[series.eveningCoords.length - 1].x}
                            cy={series.eveningCoords[series.eveningCoords.length - 1].y}
                            r={2.4}
                            fill={EVENING_LINE_COLOR}
                          />
                        ) : null}
                      </>
                    ) : (
                      <>
                        {series.singleCoords.length >= 2 ? (
                          <Polyline
                            points={series.singleCoords.map((pt) => `${pt.x},${pt.y}`).join(' ')}
                            fill="none"
                            stroke={SINGLE_LINE_COLOR}
                            strokeWidth={1.8}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        ) : null}
                        {series.singleCoords.length > 0 ? (
                          <Circle
                            cx={series.singleCoords[series.singleCoords.length - 1].x}
                            cy={series.singleCoords[series.singleCoords.length - 1].y}
                            r={2.4}
                            fill={SINGLE_LINE_COLOR}
                          />
                        ) : null}
                      </>
                    )}
                  </Svg>
                ) : (
                  <Text style={styles.emptyText}>{labels.noTrend}</Text>
                )}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.dotsRow} pointerEvents="none">
        {METRIC_ORDER.map((metric) => (
          <View
            key={metric}
            style={[styles.dot, metric === activeMetric && styles.dotActive]}
          />
        ))}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  square: {
    width: SQUARE_WIDTH,
    height: 92,
    backgroundColor: farmSurfaceColors.inset,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    overflow: 'hidden',
    paddingBottom: 6,
    alignItems: 'center',
  },
  pager: {
    width: SLIDE_WIDTH,
    flex: 1,
  },
  slide: {
    width: SLIDE_WIDTH,
    paddingHorizontal: 8,
    paddingTop: 6,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  metricTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0d2137',
  },
  rangeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#5c7c89',
  },
  chartWrap: {
    width: CHART_WIDTH,
    height: CHART_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 9,
    color: '#8ba0ad',
    textAlign: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#c9d7e0',
  },
  dotActive: {
    width: 10,
    backgroundColor: '#0d2137',
  },
});
