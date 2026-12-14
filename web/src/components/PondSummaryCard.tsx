import type { ReactNode } from 'react';
import { Check, ChevronRight, Minus } from 'lucide-react';
import styles from './PondSummaryCard.module.css';

type DailyLog = { logged: boolean; label: string; detail?: ReactNode };
type Metric = { label: string; value: string; unit: string; color?: string };

type Props = {
  className: string;
  name: string;
  day: string;
  supplier?: { label: string; name: string };
  risk?: ReactNode;
  metrics: Metric[];
  water: DailyLog;
  feed: DailyLog;
  detailsAction?: { label: string; onClick: () => void };
};

function LogStatus({ logged, label, detail }: DailyLog) {
  const Icon = logged ? Check : Minus;
  return (
    <span className={styles.pondLog} data-logged={logged}>
      <Icon size={14} aria-hidden="true" />
      <span>{label}{detail}</span>
    </span>
  );
}

export default function PondSummaryCard({ className, name, day, supplier, risk, metrics, water, feed, detailsAction }: Props) {
  return (
    <div className={`${styles.card} ${className}`}>
      <div className={styles.header}>
        <div className={styles.identity}>
          <span className={styles.name} title={name}>{name}</span>
          <div className={styles.stockDetails}>
            <span className={styles.pondDay}>{day}</span>
            {supplier && (
              <span className={styles.supplier}>
                <span className={styles.visuallyHidden}>{supplier.label} </span>{supplier.name}
              </span>
            )}
          </div>
        </div>
        <div className={styles.actions}>
          {risk}
          {detailsAction ? (
            <button type="button" className={styles.arrow} aria-haspopup="dialog" aria-label={detailsAction.label} onClick={detailsAction.onClick}>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          ) : (
            <div className={styles.arrow}><ChevronRight size={16} aria-hidden="true" /></div>
          )}
        </div>
      </div>
      <div className={styles.pondMetrics}>
        {metrics.map(({ label, value, unit, color }) => (
          <div key={label} className={styles.metric}>
            <span className={styles.label}>{label}</span>
            <span className={styles.value} style={{ color }}>{value}<span className={styles.unit}>{unit}</span></span>
          </div>
        ))}
      </div>
      <div className={styles.pondLogs}>
        <LogStatus {...water} />
        <LogStatus {...feed} />
      </div>
    </div>
  );
}
