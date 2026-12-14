import { GrowthChart } from '@/app/dashboard/ponds/detail/GrowthChart';
import { PondMetricSummary } from '@/app/dashboard/ponds/detail/PondMetricSummary';
import { pondDetailTranslations } from '../../../../shared/pondDetailI18n';
import type { LandingCopy } from './copy';
import type { ExamplePond } from './examplePonds';
import type { LandingLocale } from './publicRoutes';
import styles from './PondPreviewDetails.module.css';

type Props = { pond: ExamplePond; locale: LandingLocale; copy: LandingCopy };

export default function PondPreviewDetails({ pond, locale, copy: c }: Props) {
  const labels = pondDetailTranslations[locale];
  const { samples, latest, water } = pond;
  const waterFeature = c.features.find(feature => feature.id === 'water')!;

  return (
    <div className={styles.details}>
      <PondMetricSummary metrics={pond.metrics} copy={labels} />
      <div className={styles.columns}>
        <div className={styles.column}>
          <section className={styles.chart}>
            <h3>{labels.growthCurve}</h3>
            <p>{labels.growthCurveDescription}</p>
            <GrowthChart data={samples.map(({ doc, weight }) => ({ x: doc, y: weight }))}
              emptyMessage={labels.insufficientSampling} />
          </section>
          <section className={styles.history}>
            <h3>{labels.samplingHistory}</h3>
            <table aria-label={labels.samplingHistory}>
              <thead>
                <tr>
                  <th>DOC</th><th>MBW (g)</th><th>ADG</th>
                  <th>{labels.size}</th><th>{labels.feedKg}</th>
                </tr>
              </thead>
              <tbody>
                {[...samples].reverse().map(sample => (
                  <tr key={sample.doc}>
                    <td>{sample.doc}</td>
                    <td>{sample.weight}</td>
                    <td>{sample.adg?.toFixed(2) ?? '—'}</td>
                    <td>{Math.round(1000 / sample.weight)}</td>
                    <td>{sample.feed ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
        <div className={styles.column}>
          <section>
            <h3>{waterFeature.label}</h3>
            {water ? (
              <dl>
                <div><dt>{waterFeature.metricLabel}</dt><dd>{water.oxygen} mg/L</dd></div>
                <div><dt>pH</dt><dd>{water.ph}</dd></div>
              </dl>
            ) : <p>{c.waterNotLogged}</p>}
          </section>
          <section>
            <h3>{labels.detailedMetrics}</h3>
            <h4>{labels.biologicalAndFeed}</h4>
            <dl>
              <div><dt>{c.weight}</dt><dd>{latest.weight} g</dd></div>
              <div><dt>{labels.currentPopulation}</dt><dd>{pond.population.toLocaleString(locale)}</dd></div>
              <div><dt>{labels.currentSize}</dt><dd>{Math.round(1000 / latest.weight)} {labels.pieces}/kg</dd></div>
              <div><dt>{labels.feed} · DOC {latest.doc}</dt><dd>{latest.feed === null ? labels.logMissing : `${latest.feed} kg`}</dd></div>
              <div><dt>{labels.totalFeedUsed}</dt><dd>{pond.totalFeed.toLocaleString(locale)} kg</dd></div>
            </dl>
            <h4>{labels.pondSpecifications}</h4>
            <dl>
              <div><dt>{labels.totalArea}</dt><dd>{pond.area.toLocaleString(locale)} m²</dd></div>
              <div><dt>{labels.targetDensity}</dt><dd>{pond.stocked / pond.area} PL/m²</dd></div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
