import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect } from 'react-native-svg';
import { farmSurfaceColors } from '../../constants/Colors';
import type { OrsonInlineChartSpec } from '../../orson/chatCharts';

const CHART_WIDTH = 300;
const CHART_HEIGHT = 104;
const PAD_X = 14;
const PAD_Y = 12;

export default function OrsonInlineCharts({
  charts,
  language,
}: {
  charts: OrsonInlineChartSpec[];
  language: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedPointIndex, setSelectedPointIndex] = useState<number | null>(null);
  if (!charts.length) return null;

  const isId = language === 'id';
  const chart = charts[Math.min(activeIndex, charts.length - 1)];
  const points = chart.points;
  const isBarOverlay = chart.kind === 'feed_mortality';

  const primaryVals = points.map((p) => p.primary).filter((v): v is number => typeof v === 'number');
  const secondaryVals = points.map((p) => p.secondary).filter((v): v is number => typeof v === 'number');
  const lineVals = isBarOverlay ? primaryVals : [...primaryVals, ...secondaryVals];
  const rawMin = lineVals.length ? Math.min(...lineVals) : 0;
  const rawMax = lineVals.length ? Math.max(...lineVals) : 1;
  const minBound = chart.thresholdLow !== undefined ? Math.min(rawMin, chart.thresholdLow) : (isBarOverlay ? 0 : rawMin);
  const maxBound = chart.thresholdHigh !== undefined ? Math.max(rawMax, chart.thresholdHigh) : rawMax;
  const pad = maxBound === minBound ? (chart.kind === 'ph' ? 0.4 : 1) : (maxBound - minBound) * 0.16;
  const scaleMin = isBarOverlay ? 0 : minBound - pad;
  const scaleMax = maxBound + pad;

  const xFor = (idx: number) =>
    points.length <= 1
      ? CHART_WIDTH / 2
      : PAD_X + (idx / (points.length - 1)) * (CHART_WIDTH - PAD_X * 2);
  const yFor = (val: number) =>
    PAD_Y + ((scaleMax - val) / Math.max(0.0001, scaleMax - scaleMin)) * (CHART_HEIGHT - PAD_Y * 2);

  const primaryPolyline = points
    .map((p, i) => (p.primary !== null ? `${xFor(i).toFixed(1)},${yFor(p.primary).toFixed(1)}` : null))
    .filter(Boolean)
    .join(' ');
  const secondaryPolyline = !isBarOverlay
    ? points
        .map((p, i) => (p.secondary !== undefined && p.secondary !== null ? `${xFor(i).toFixed(1)},${yFor(p.secondary).toFixed(1)}` : null))
        .filter(Boolean)
        .join(' ')
    : '';

  const activeIdx = selectedPointIndex !== null ? selectedPointIndex : points.length - 1;
  const activePoint = points[activeIdx];
  const maxMort = secondaryVals.length ? Math.max(...secondaryVals) : 0;

  return (
    <View style={styles.card} accessibilityLabel={`${chart.pondName} ${chart.title}`}>
      <View style={styles.header}>
        <View style={styles.titleCol}>
          <Text style={styles.title} numberOfLines={1}>{chart.pondName} · {chart.title}</Text>
          <Text style={styles.summary}>{chart.summary}</Text>
        </View>
        {charts.length > 1 && (
          <View style={styles.tabs}>
            {charts.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <TouchableOpacity
                  key={item.kind}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  style={[styles.tab, active && styles.tabActive]}
                  onPress={() => {
                    setActiveIndex(idx);
                    setSelectedPointIndex(null);
                  }}
                >
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>
                    {item.kind === 'do' ? 'DO'
                      : item.kind === 'ph' ? 'pH'
                      : item.kind === 'mbw' ? 'MBW'
                      : (isId ? 'Pakan' : 'Feed')}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      <View style={styles.svgWrap}>
        <Svg width="100%" height={CHART_HEIGHT} viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}>
          {chart.thresholdLow !== undefined && (
            <Line
              x1={PAD_X}
              x2={CHART_WIDTH - PAD_X}
              y1={yFor(chart.thresholdLow)}
              y2={yFor(chart.thresholdLow)}
              stroke="#dc2626"
              strokeOpacity={0.45}
              strokeDasharray="4,4"
              strokeWidth={1.2}
            />
          )}
          {chart.thresholdHigh !== undefined && (
            <Line
              x1={PAD_X}
              x2={CHART_WIDTH - PAD_X}
              y1={yFor(chart.thresholdHigh)}
              y2={yFor(chart.thresholdHigh)}
              stroke="#dc2626"
              strokeOpacity={0.45}
              strokeDasharray="4,4"
              strokeWidth={1.2}
            />
          )}
          {isBarOverlay ? (
            points.map((p, idx) => {
              const x = xFor(idx);
              const barW = Math.max(8, Math.min(18, (CHART_WIDTH - PAD_X * 2) / Math.max(points.length * 1.8, 1)));
              const feedY = p.primary !== null ? yFor(p.primary) : CHART_HEIGHT - PAD_Y;
              const barH = Math.max(2, CHART_HEIGHT - PAD_Y - feedY);
              const mortY = p.secondary && maxMort > 0
                ? PAD_Y + (1 - p.secondary / maxMort) * (CHART_HEIGHT - PAD_Y * 2)
                : null;
              return (
                <React.Fragment key={p.date}>
                  {p.primary !== null && (
                    <Rect
                      x={x - barW / 2}
                      y={feedY}
                      width={barW}
                      height={barH}
                      rx={3}
                      fill={chart.primaryColor}
                      fillOpacity={idx === activeIdx ? 1 : 0.72}
                    />
                  )}
                  {mortY !== null && (
                    <Circle cx={x} cy={mortY} r={idx === activeIdx ? 4.8 : 3.4} fill={chart.secondaryColor || '#dc2626'} />
                  )}
                </React.Fragment>
              );
            })
          ) : (
            <>
              {!!primaryPolyline && (
                <Polyline
                  fill="none"
                  stroke={chart.primaryColor}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={primaryPolyline}
                />
              )}
              {!!secondaryPolyline && (
                <Polyline
                  fill="none"
                  stroke={chart.secondaryColor || '#0F4C75'}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={secondaryPolyline}
                />
              )}
              {points.map((p, idx) => {
                const x = xFor(idx);
                const selected = idx === activeIdx;
                return (
                  <React.Fragment key={p.date}>
                    {p.primary !== null && (
                      <Circle cx={x} cy={yFor(p.primary)} r={selected ? 4.6 : 2.8} fill={chart.primaryColor} />
                    )}
                    {p.secondary !== undefined && p.secondary !== null && (
                      <Circle cx={x} cy={yFor(p.secondary)} r={selected ? 4.6 : 2.8} fill={chart.secondaryColor || '#0F4C75'} />
                    )}
                  </React.Fragment>
                );
              })}
            </>
          )}
        </Svg>
        <View style={styles.datePillRow}>
          {points.map((p, idx) => (
            <Pressable
              key={p.date}
              onPress={() => setSelectedPointIndex(idx)}
              style={[styles.datePill, idx === activeIdx && styles.datePillActive]}
            >
              <Text style={[styles.datePillText, idx === activeIdx && styles.datePillTextActive]}>{p.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: chart.primaryColor }]} />
            <Text style={styles.legendText}>{chart.primaryLabel}</Text>
          </View>
          {!!chart.secondaryLabel && (
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: chart.secondaryColor || '#0F4C75' }]} />
              <Text style={styles.legendText}>{chart.secondaryLabel}</Text>
            </View>
          )}
        </View>
        {activePoint && (
          <Text style={styles.readout}>
            {activePoint.label}:{' '}
            <Text style={styles.readoutStrong}>
              {activePoint.primary !== null ? `${activePoint.primary}${chart.unit ? ` ${chart.unit}` : ''}` : '-'}
              {chart.secondaryLabel && activePoint.secondary !== undefined && activePoint.secondary !== null
                ? ` / ${activePoint.secondary}${chart.kind === 'feed_mortality' ? (isId ? ' ekor' : ' pcs') : (chart.unit ? ` ${chart.unit}` : '')}`
                : ''}
            </Text>
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    marginTop: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: farmSurfaceColors.ice,
    borderWidth: 1,
    borderColor: '#cfe0ee',
    gap: 8,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  titleCol: { flex: 1, gap: 2 },
  title: { color: farmSurfaceColors.text, fontSize: 13, fontWeight: '700' },
  summary: { color: farmSurfaceColors.secondaryText, fontSize: 11, fontWeight: '600' },
  tabs: { flexDirection: 'row', gap: 4 },
  tab: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: farmSurfaceColors.card, borderWidth: 1, borderColor: '#cfe0ee' },
  tabActive: { backgroundColor: farmSurfaceColors.primary, borderColor: farmSurfaceColors.primary },
  tabText: { color: farmSurfaceColors.primary, fontSize: 11, fontWeight: '700' },
  tabTextActive: { color: farmSurfaceColors.onPrimary },
  svgWrap: { backgroundColor: farmSurfaceColors.card, borderRadius: 10, padding: 8, gap: 6 },
  datePillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, justifyContent: 'space-between' },
  datePill: { paddingHorizontal: 5, paddingVertical: 2, borderRadius: 6 },
  datePillActive: { backgroundColor: farmSurfaceColors.ice },
  datePillText: { color: farmSurfaceColors.mutedText, fontSize: 10, fontWeight: '600' },
  datePillTextActive: { color: farmSurfaceColors.primary, fontWeight: '700' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { color: farmSurfaceColors.secondaryText, fontSize: 11, fontWeight: '600' },
  readout: { color: farmSurfaceColors.secondaryText, fontSize: 11 },
  readoutStrong: { color: farmSurfaceColors.text, fontWeight: '700' },
});
