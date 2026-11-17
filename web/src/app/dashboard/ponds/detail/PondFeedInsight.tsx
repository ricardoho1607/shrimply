"use client";
import type { PondDetailViewModel } from './usePondDetail';
type Props = Pick<PondDetailViewModel,
  'metrics'
  | 'copy'>;
export function PondFeedInsight({ metrics, copy }: Props) {
  const insight = metrics?.feedBiomassInsight;
  if (!insight?.latest) return null;
  const { latest, requiredRecords } = insight;

  return (
    <div className="pond-feed-insight">
      <strong>{copy.feedReview}</strong>
      <p>{copy.feedDifference.replace('{{count}}', String(requiredRecords))}</p>
      <div className="pond-feed-insight-values">
        <span>{copy.records} {latest.recordBiomassKg.toFixed(1)} kg</span>
        <span>{copy.feedEstimate} {latest.feedBasedBiomassKg.toFixed(1)} kg</span>
        <span>{latest.differencePercent.toFixed(0)}% {copy.difference}</span>
      </div>
    </div>
  );
}
