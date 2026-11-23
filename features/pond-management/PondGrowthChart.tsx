import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polygon, Polyline, Text as SvgText } from 'react-native-svg';
import type { Pond } from '../../app/store/pondStore';
import { farmSurfaceColors } from '../../constants/Colors';
import { differenceInFarmCalendarDays, normalizeFarmDateKey } from '../../shared/farmDate';
import { getSamplingMbw, isBaselineSampling } from '../../shared/pondCalculations';
import type { PondDetailCopy } from '../../shared/pondDetailI18n';

const WIDTH = 320;
const HEIGHT = 132;
const LEFT = 34;
const RIGHT = WIDTH - 12;
const TOP = 10;
const BOTTOM = HEIGHT - 23;
const LINE_COLOR = '#0f4c75';

export function PondGrowthChart({ pond, timeZone, copy, docLabel, locale }: {
  pond: Pick<Pond, 'docStart' | 'samplings'>;
  timeZone?: string;
  copy: PondDetailCopy;
  docLabel: string;
  locale: string;
}) {
  const [selectedDay, setSelectedDay] = useState<number>();
  const [chartWidth, setChartWidth] = useState(0);
  const data = useMemo(() => {
    const start = normalizeFarmDateKey(pond.docStart, timeZone);
    if (!start) return [];

    const samplesByDay = new Map<number, { day: number; date: string; weight: number }>();
    for (const sample of pond.samplings ?? []) {
      const date = normalizeFarmDateKey(sample.date, timeZone);
      const weight = getSamplingMbw(sample);
      if (date && date >= start && weight > 0 && !isBaselineSampling(sample)) {
        const day = differenceInFarmCalendarDays(date, start);
        samplesByDay.set(day, { day, date, weight });
      }
    }
    return Array.from(samplesByDay.values()).sort((first, second) => first.day - second.day);
  }, [pond.docStart, pond.samplings, timeZone]);

  const first = data[0];
  const last = data.at(-1);
  const hasTrend = first && last && first.day !== last.day;
  const maxWeight = data.reduce((maximum, { weight }) => Math.max(maximum, weight), 0) * 1.15;
  const points = hasTrend ? data.map((point) => ({
    ...point,
    x: LEFT + (point.day - first.day) / (last.day - first.day) * (RIGHT - LEFT),
    y: BOTTOM - point.weight / maxWeight * (BOTTOM - TOP),
  })) : [];
  const path = points.map(({ x, y }) => `${x},${y}`).join(' ');
  const selectedPoint = points.find((point) => point.day === selectedDay);
  const formatDate = (date: string) => new Intl.DateTimeFormat(locale, {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
  const readout = selectedPoint
    ? `${docLabel} ${selectedPoint.day} · ${formatDate(selectedPoint.date)} · MBW ${selectedPoint.weight.toLocaleString(locale)} g`
    : undefined;

  const selectAt = (locationX: number) => {
    if (chartWidth <= 0 || !points.length) return;
    const scale = Math.min(1, chartWidth / WIDTH);
    const plotX = (locationX - (chartWidth - WIDTH * scale) / 2) / scale;
    const nearest = points.reduce((closest, point) => (
      Math.abs(point.x - plotX) < Math.abs(closest.x - plotX) ? point : closest
    ));
    setSelectedDay(nearest.day);
  };

  const moveSelection = (direction: number) => {
    const index = points.findIndex((point) => point.day === selectedDay);
    const next = points[Math.max(0, Math.min(points.length - 1, index + direction))];
    if (next) setSelectedDay(next.day);
  };

  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>{copy.growthCurve}</Text>
      {hasTrend ? (
        <>
          <View>
            <View pointerEvents="none" aria-hidden={true}>
              <Svg width="100%" height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
                {[0, 0.5, 1].map((fraction) => {
                  const y = BOTTOM - fraction * (BOTTOM - TOP);
                  return (
                    <Line key={fraction} x1={LEFT} x2={RIGHT} y1={y} y2={y} stroke={farmSurfaceColors.border} strokeDasharray="4 4" />
                  );
                })}
                <SvgText x={LEFT - 5} y={TOP + 3} textAnchor="end" fontSize={9} fill={farmSurfaceColors.secondaryText}>
                  {Number(maxWeight.toFixed(1))} g
                </SvgText>
                <SvgText x={LEFT - 5} y={BOTTOM + 3} textAnchor="end" fontSize={9} fill={farmSurfaceColors.secondaryText}>0</SvgText>
                <Polygon points={`${LEFT},${BOTTOM} ${path} ${RIGHT},${BOTTOM}`} fill={farmSurfaceColors.selected} />
                <Polyline points={path} fill="none" stroke={LINE_COLOR} strokeWidth={2} strokeLinejoin="round" />
                {points.map(({ day, x, y }) => (
                  <Circle key={day} cx={x} cy={y} r={2.5} fill={farmSurfaceColors.card} stroke={LINE_COLOR} strokeWidth={1.4} />
                ))}
                {selectedPoint && (
                  <>
                    <Line x1={selectedPoint.x} x2={selectedPoint.x} y1={TOP} y2={BOTTOM} stroke={LINE_COLOR} strokeDasharray="3 3" />
                    <Circle cx={selectedPoint.x} cy={selectedPoint.y} r={4.5} fill={LINE_COLOR} stroke={farmSurfaceColors.card} strokeWidth={1.5} />
                  </>
                )}
                <SvgText x={LEFT} y={HEIGHT - 6} fontSize={10} fill={farmSurfaceColors.secondaryText}>{docLabel} {first.day}</SvgText>
                <SvgText x={RIGHT} y={HEIGHT - 6} textAnchor="end" fontSize={10} fill={farmSurfaceColors.secondaryText}>{docLabel} {last.day}</SvgText>
              </Svg>
            </View>
            <View
              accessible
              accessibilityRole="adjustable"
              accessibilityLabel={copy.growthCurveDescription}
              aria-valuetext={readout}
              aria-valuemin={first.day}
              aria-valuemax={last.day}
              aria-valuenow={selectedPoint?.day ?? first.day}
              accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
              onAccessibilityAction={({ nativeEvent }) => moveSelection(nativeEvent.actionName === 'increment' ? 1 : -1)}
              style={StyleSheet.absoluteFill}
              onLayout={({ nativeEvent }) => setChartWidth(nativeEvent.layout.width)}
              onStartShouldSetResponder={() => true}
              onResponderGrant={({ nativeEvent }) => selectAt(nativeEvent.locationX)}
              onResponderMove={({ nativeEvent }) => selectAt(nativeEvent.locationX)}
              onResponderTerminationRequest={() => true}
              onKeyDown={(event) => {
                const { key } = event.nativeEvent;
                if (key === 'ArrowLeft' || key === 'ArrowRight') {
                  event.preventDefault();
                  moveSelection(key === 'ArrowLeft' ? -1 : 1);
                }
              }}
              tabIndex={0}
            />
          </View>
          <Text style={styles.readout} aria-hidden={true}>{readout ?? ' '}</Text>
        </>
      ) : (
        <Text style={styles.empty}>{copy.insufficientSampling}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    borderRadius: 15,
    backgroundColor: farmSurfaceColors.card,
  },
  title: { color: farmSurfaceColors.text, fontSize: 15, fontWeight: '800' },
  readout: { color: farmSurfaceColors.text, fontSize: 12, fontWeight: '700', textAlign: 'center', minHeight: 17 },
  empty: { color: farmSurfaceColors.secondaryText, fontSize: 12, marginTop: 6 },
});
