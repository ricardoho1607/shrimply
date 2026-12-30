"use client";

import { useMemo, useState } from 'react';
import { buildOrsonInlineCharts, type OrsonInlineChartSpec } from '../../../../orson/chatCharts';

const WIDTH = 340;
const HEIGHT = 112;
const PAD_X = 16;
const PAD_Y = 14;

export default function OrsonInlineCharts({
  charts: providedCharts,
  ponds,
  pondId,
  messageText,
  promptText,
  hasOperations,
  timeZone,
  language,
}: {
  charts?: OrsonInlineChartSpec[];
  ponds?: Record<string, any>[];
  pondId?: string;
  messageText?: string;
  promptText?: string;
  hasOperations?: boolean;
  timeZone?: string;
  language: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedPointIndex, setSelectedPointIndex] = useState<number | null>(null);
  const charts = useMemo(() => {
    if (providedCharts) return providedCharts;
    if (!ponds?.length || !messageText) return [];
    return buildOrsonInlineCharts({
      ponds,
      pondId,
      messageText,
      promptText,
      hasOperations,
      language,
      timeZone,
    });
  }, [providedCharts, ponds, pondId, messageText, promptText, hasOperations, language, timeZone]);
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
      ? WIDTH / 2
      : PAD_X + (idx / (points.length - 1)) * (WIDTH - PAD_X * 2);
  const yFor = (val: number) =>
    PAD_Y + ((scaleMax - val) / Math.max(0.0001, scaleMax - scaleMin)) * (HEIGHT - PAD_Y * 2);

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

  const activePoint = selectedPointIndex !== null ? points[selectedPointIndex] : points[points.length - 1];
  const maxMort = secondaryVals.length ? Math.max(...secondaryVals) : 0;

  return (
    <div className="orson-inline-chart" role="region" aria-label={`${chart.pondName} ${chart.title}`}>
      <div className="orson-chart-header">
        <div className="orson-chart-title-group">
          <strong>{chart.pondName} · {chart.title}</strong>
          <span className="orson-chart-summary">{chart.summary}</span>
        </div>
        {charts.length > 1 && (
          <div className="orson-chart-tabs" role="tablist">
            {charts.map((item, idx) => (
              <button
                key={item.kind}
                type="button"
                role="tab"
                aria-selected={idx === activeIndex}
                className={`orson-chart-tab${idx === activeIndex ? ' is-active' : ''}`}
                onClick={() => {
                  setActiveIndex(idx);
                  setSelectedPointIndex(null);
                }}
              >
                {item.kind === 'do' ? 'DO'
                  : item.kind === 'ph' ? 'pH'
                  : item.kind === 'mbw' ? 'MBW'
                  : (isId ? 'Pakan' : 'Feed')}
              </button>
            ))}
          </div>
        )}
      </div>

      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="orson-chart-svg" preserveAspectRatio="none">
        {chart.thresholdLow !== undefined && (
          <line
            x1={PAD_X}
            x2={WIDTH - PAD_X}
            y1={yFor(chart.thresholdLow)}
            y2={yFor(chart.thresholdLow)}
            stroke="#dc2626"
            strokeOpacity="0.45"
            strokeDasharray="4 4"
            strokeWidth="1.2"
          />
        )}
        {chart.thresholdHigh !== undefined && (
          <line
            x1={PAD_X}
            x2={WIDTH - PAD_X}
            y1={yFor(chart.thresholdHigh)}
            y2={yFor(chart.thresholdHigh)}
            stroke="#dc2626"
            strokeOpacity="0.45"
            strokeDasharray="4 4"
            strokeWidth="1.2"
          />
        )}

        {isBarOverlay ? (
          points.map((p, idx) => {
            const x = xFor(idx);
            const barW = Math.max(8, Math.min(20, (WIDTH - PAD_X * 2) / Math.max(points.length * 1.8, 1)));
            const feedY = p.primary !== null ? yFor(p.primary) : HEIGHT - PAD_Y;
            const barH = Math.max(2, HEIGHT - PAD_Y - feedY);
            const mortY = p.secondary && maxMort > 0
              ? PAD_Y + (1 - p.secondary / maxMort) * (HEIGHT - PAD_Y * 2)
              : null;
            return (
              <g key={p.date} onMouseEnter={() => setSelectedPointIndex(idx)} onClick={() => setSelectedPointIndex(idx)} style={{ cursor: 'pointer' }}>
                {p.primary !== null && (
                  <rect
                    x={x - barW / 2}
                    y={feedY}
                    width={barW}
                    height={barH}
                    rx="3"
                    fill={chart.primaryColor}
                    fillOpacity={selectedPointIndex === idx ? 1 : 0.72}
                  />
                )}
                {mortY !== null && (
                  <circle cx={x} cy={mortY} r={selectedPointIndex === idx ? 5 : 3.5} fill={chart.secondaryColor || '#dc2626'} />
                )}
              </g>
            );
          })
        ) : (
          <>
            {primaryPolyline && (
              <polyline
                fill="none"
                stroke={chart.primaryColor}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={primaryPolyline}
              />
            )}
            {secondaryPolyline && (
              <polyline
                fill="none"
                stroke={chart.secondaryColor || '#0F4C75'}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={secondaryPolyline}
              />
            )}
            {points.map((p, idx) => {
              const x = xFor(idx);
              const isSelected = selectedPointIndex === idx;
              return (
                <g key={p.date} onMouseEnter={() => setSelectedPointIndex(idx)} onClick={() => setSelectedPointIndex(idx)} style={{ cursor: 'pointer' }}>
                  <rect x={x - 12} y={0} width={24} height={HEIGHT} fill="transparent" />
                  {p.primary !== null && (
                    <circle cx={x} cy={yFor(p.primary)} r={isSelected ? 4.8 : 3} fill={chart.primaryColor} />
                  )}
                  {p.secondary !== undefined && p.secondary !== null && (
                    <circle cx={x} cy={yFor(p.secondary)} r={isSelected ? 4.8 : 3} fill={chart.secondaryColor || '#0F4C75'} />
                  )}
                </g>
              );
            })}
          </>
        )}
      </svg>

      <div className="orson-chart-footer">
        <div className="orson-chart-legend">
          <span>
            <i style={{ background: chart.primaryColor }} />
            {chart.primaryLabel}
          </span>
          {chart.secondaryLabel && (
            <span>
              <i style={{ background: chart.secondaryColor || '#0F4C75' }} />
              {chart.secondaryLabel}
            </span>
          )}
        </div>
        {activePoint && (
          <div className="orson-chart-readout">
            <span>{activePoint.label}:</span>
            <strong>
              {activePoint.primary !== null ? `${activePoint.primary}${chart.unit ? ` ${chart.unit}` : ''}` : '-'}
              {chart.secondaryLabel && activePoint.secondary !== undefined && activePoint.secondary !== null
                ? ` / ${activePoint.secondary}${chart.kind === 'feed_mortality' ? (isId ? ' ekor' : ' pcs') : (chart.unit ? ` ${chart.unit}` : '')}`
                : ''}
            </strong>
          </div>
        )}
      </div>
    </div>
  );
}
