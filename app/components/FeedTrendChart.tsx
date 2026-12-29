import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Polyline, Stop } from 'react-native-svg';
import { farmSurfaceColors } from '../../constants/Colors';
import type { Sampling } from '../store/pondStore';

const BOX_WIDTH = 124;
const CHART_WIDTH = 106;
const CHART_HEIGHT = 48;
const LINE_COLOR = '#4a78a8';
const FILL_COLOR = farmSurfaceColors.pondSelected;

interface FeedTrendChartProps {
  samplings: Sampling[];
  title: string;
  noTrendLabel: string;
}

const parseFeedKg = (sampling: Sampling): number | undefined => {
  const raw = sampling.feedData?.totalDailyFeed ?? sampling.feed;
  if (raw === undefined || raw === null || raw === '') return undefined;
  const num = typeof raw === 'number' ? raw : parseFloat(String(raw).replace(',', '.'));
  return Number.isFinite(num) && num > 0 ? num : undefined;
};

const formatKg = (val: number): string => {
  if (Number.isInteger(val)) return String(val);
  return val.toFixed(1);
};

export const FeedTrendChart = React.memo(function FeedTrendChart({
  samplings,
  title,
  noTrendLabel,
}: FeedTrendChartProps) {
  const series = useMemo(() => {
    const byDate = new Map<string, number>();
    const sorted = [...samplings].sort((a, b) => a.date.localeCompare(b.date));
    for (const s of sorted) {
      if (!s.date) continue;
      const kg = parseFeedKg(s);
      if (kg !== undefined) byDate.set(s.date, kg);
    }

    const values = Array.from(byDate.values()).slice(-7);
    if (values.length < 2) {
      return {
        hasEnoughPoints: false,
        rangeText: '—',
        coords: [] as { x: number; y: number }[],
        areaPath: '',
      };
    }

    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const pad = rawMax === rawMin ? Math.max(rawMax * 0.15, 2) : (rawMax - rawMin) * 0.2;
    const min = rawMin - pad;
    const max = rawMax + pad;

    const padX = 5;
    const padY = 6;
    const plotWidth = CHART_WIDTH - padX * 2;
    const plotHeight = CHART_HEIGHT - padY * 2;

    const coords = values.map((val, idx) => {
      const x = padX + (idx / (values.length - 1)) * plotWidth;
      const ratio = max === min ? 0.5 : (val - min) / (max - min);
      const y = padY + plotHeight - ratio * plotHeight;
      return { x, y };
    });

    const baselineY = padY + plotHeight;
    const linePart = coords.map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
    const areaPath = `${linePart} L ${coords[coords.length - 1].x} ${baselineY} L ${coords[0].x} ${baselineY} Z`;

    return {
      hasEnoughPoints: true,
      rangeText: `${formatKg(rawMin)}–${formatKg(rawMax)} kg`,
      coords,
      areaPath,
    };
  }, [samplings]);

  return (
    <View style={styles.box}>
      <View style={styles.topRow}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        <Text style={styles.rangeText} numberOfLines={1}>{series.rangeText}</Text>
      </View>

      <View style={styles.chartWrap}>
        {series.hasEnoughPoints ? (
          <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
            <Defs>
              <LinearGradient id="feed-trend-fill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={FILL_COLOR} stopOpacity={0.65} />
                <Stop offset="100%" stopColor={FILL_COLOR} stopOpacity={0.05} />
              </LinearGradient>
            </Defs>
            {series.areaPath ? <Path d={series.areaPath} fill="url(#feed-trend-fill)" /> : null}
            <Polyline
              points={series.coords.map((pt) => `${pt.x},${pt.y}`).join(' ')}
              fill="none"
              stroke={LINE_COLOR}
              strokeWidth={1.9}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Circle
              cx={series.coords[series.coords.length - 1].x}
              cy={series.coords[series.coords.length - 1].y}
              r={2.5}
              fill={LINE_COLOR}
            />
          </Svg>
        ) : (
          <Text style={styles.emptyText}>{noTrendLabel}</Text>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  box: {
    width: BOX_WIDTH,
    height: 82,
    backgroundColor: farmSurfaceColors.inset,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    paddingHorizontal: 8,
    paddingVertical: 6,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  title: {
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
});
