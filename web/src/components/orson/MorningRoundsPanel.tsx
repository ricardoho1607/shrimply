"use client";

import { useMemo } from 'react';
import { Check, CheckCircle2, ClipboardCheck, X } from 'lucide-react';
import { buildMorningRounds, type MorningRoundItem } from '../../../../orson/morningRounds';

export default function MorningRoundsPanel({
  ponds,
  timeZone,
  checkedIds,
  language,
  onToggleChecked,
  onInspectPond,
  onLogMorning,
  onClose,
}: {
  ponds: Record<string, any>[];
  timeZone?: string;
  checkedIds: Set<string>;
  language: string;
  onToggleChecked: (pondId: string, dateKey: string) => void;
  onInspectPond: (item: MorningRoundItem) => void;
  onLogMorning: (item: MorningRoundItem, dateKey: string) => void;
  onClose: () => void;
}) {
  const summary = useMemo(
    () => buildMorningRounds(ponds, { timeZone, language }),
    [ponds, timeZone, language],
  );
  const isId = language === 'id';
  const checkedCount = summary.items.filter((i) => checkedIds.has(i.pondId)).length;

  return (
    <section className="orson-rounds-panel" aria-label={isId ? 'Cek Pagi Kolam' : 'Morning Rounds'}>
      <div className="orson-rounds-head">
        <div>
          <div className="orson-rounds-title">
            <ClipboardCheck size={17} aria-hidden="true" />
            <strong>{isId ? 'Cek Pagi Teknisi' : 'Morning Rounds Checklist'}</strong>
            <span className="orson-rounds-date">{summary.dateKey}</span>
          </div>
          <p className="orson-rounds-sub">
            {isId
              ? `${checkedCount} dari ${summary.counts.total} kolam selesai dicek · ${summary.counts.red} kritis · ${summary.counts.amber} pantau · ${summary.counts.green} normal`
              : `${checkedCount} of ${summary.counts.total} ponds checked · ${summary.counts.red} critical · ${summary.counts.amber} watch · ${summary.counts.green} normal`}
          </p>
        </div>
        <button type="button" className="orson-icon-close" onClick={onClose} aria-label={isId ? 'Tutup cek pagi' : 'Close morning rounds'}>
          <X size={17} aria-hidden="true" />
        </button>
      </div>

      {summary.items.length === 0 ? (
        <div className="orson-rounds-empty">
          {isId ? 'Belum ada kolam aktif untuk cek pagi.' : 'No active ponds found for morning rounds.'}
        </div>
      ) : (
        <div className="orson-rounds-list">
          {summary.items.map((item) => {
            const checked = checkedIds.has(item.pondId);
            const tierLabel = item.tier === 'red'
              ? (isId ? 'Kritis' : 'Critical')
              : item.tier === 'amber'
                ? (isId ? 'Pantau' : 'Watch')
                : (isId ? 'Aman' : 'OK');
            return (
              <div key={item.pondId} className={`orson-round-card is-${item.tier}${checked ? ' is-checked' : ''}`}>
                <div className="orson-round-top">
                  <div className="orson-round-identity">
                    <span className={`orson-tier-pill is-${item.tier}`}>{tierLabel}</span>
                    <strong>{item.pondName}</strong>
                    {item.doc !== null && <span className="orson-round-meta">DOC {item.doc}</span>}
                    {item.latestDoMin !== null && <span className="orson-round-meta">DO {item.latestDoMin.toFixed(1)}</span>}
                    {item.latestPhRange && <span className="orson-round-meta">pH {item.latestPhRange}</span>}
                    {item.latestMbwG !== null && <span className="orson-round-meta">MBW {item.latestMbwG.toFixed(1)}g</span>}
                  </div>
                  <button
                    type="button"
                    className={`orson-round-check${checked ? ' is-checked' : ''}`}
                    aria-pressed={checked}
                    onClick={() => onToggleChecked(item.pondId, summary.dateKey)}
                  >
                    {checked ? <CheckCircle2 size={15} aria-hidden="true" /> : <Check size={14} aria-hidden="true" />}
                    <span>{checked ? (isId ? 'Sudah dicek' : 'Checked') : (isId ? 'Tandai dicek' : 'Mark checked')}</span>
                  </button>
                </div>
                <p className="orson-round-headline">{item.headline}</p>
                <div className="orson-round-actions">
                  <button type="button" className="orson-round-btn is-primary" onClick={() => onInspectPond(item)}>
                    <span>{isId ? 'Tanya Orson' : 'Ask Orson'}</span>
                  </button>
                  <button type="button" className="orson-round-btn" onClick={() => onLogMorning(item, summary.dateKey)}>
                    <span>{isId ? 'Catat pagi' : 'Log morning'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
