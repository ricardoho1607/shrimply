'use client';

import { useRef, useState } from 'react';
import { ArrowDown, ArrowRight, Waves, X } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import PondSummaryCard from '../PondSummaryCard';
import type { LandingCopy } from './copy';
import type { LandingLocale } from './publicRoutes';
import { examplePonds } from './examplePonds';

const PondPreviewDetails = dynamic(() => import('./PondPreviewDetails'));

type Props = { copy: LandingCopy; startHref: string; locale: LandingLocale };

export default function UnderwaterHero({ copy: c, startHref, locale }: Props) {
  const [active, setActive] = useState(0);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const pond = examplePonds[active];
  const name = `${c.pond} ${pond.id}`;
  const feedLogged = pond.latest.feed !== null;

  function openDetails() {
    setDetailsOpen(true);
    dialog.current?.showModal();
  }

  return (
    <section className="farm-hero" aria-label={c.journeyLabel}>
      <div className="farm-layout wrap">
        <div className="farm-copy">
          <div className="eyebrow"><Waves size={24} />{c.farmFocus}</div>
          <h1>{c.headline} <span>{c.headlineAccent}</span></h1>
          <p>{c.intro}</p>
          <div className="hero-actions">
            <Link className="button" href={startHref} prefetch={false}>
              {c.start}<ArrowRight size={18} />
            </Link>
            <a className="button explore" href="#platform">
              {c.explore}<ArrowDown size={17} />
            </a>
          </div>
        </div>

        <nav className="pond-navigation" aria-label={c.jumpLabel}>
          {examplePonds.map(({ id }, index) => (
            <button key={id} type="button" aria-pressed={active === index}
              aria-controls="pond-preview" onClick={() => setActive(index)}>
              <span>{c.pond} {id}</span>
            </button>
          ))}
        </nav>

        <div className="pond-preview" id="pond-preview" aria-live="polite" aria-atomic="true">
          <PondSummaryCard
            className="example-pond-card"
            name={name}
            day={`DOC ${pond.metrics.doc}`}
            risk={<small className="sample-label">{c.exampleShort}</small>}
            metrics={[
              { label: c.avgWeight, value: pond.latest.weight.toFixed(1), unit: 'g' },
              { label: c.survival, value: pond.metrics.sr.toFixed(1), unit: '%', color: '#16a34a' },
              { label: c.biomass, value: pond.metrics.biomass.toLocaleString('en', { maximumFractionDigits: 0 }), unit: 'kg' },
              { label: 'ADG', value: pond.metrics.adg.toFixed(2), unit: 'g/d' },
            ]}
            water={{ logged: Boolean(pond.water), label: pond.water ? c.waterLogged : c.waterNotLogged }}
            feed={{ logged: feedLogged, label: feedLogged ? c.feedLogged : c.feedNotLogged }}
            detailsAction={{ label: `${c.pondDetails} · ${name}`, onClick: openDetails }}
          />
        </div>
      </div>
      <dialog className="pond-dialog" ref={dialog} aria-labelledby="pond-title"
        onClose={() => setDetailsOpen(false)}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <div className="pond-dialog-header">
          <h2 id="pond-title">{name}</h2>
          <span>{c.example}</span>
          <button type="button" onClick={() => dialog.current?.close()} aria-label={c.closePondDetails}>
            <X size={20} />
          </button>
        </div>
        {detailsOpen && <PondPreviewDetails pond={pond} locale={locale} copy={c} />}
      </dialog>
    </section>
  );
}
