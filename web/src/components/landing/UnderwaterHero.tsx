'use client';

import { useState } from 'react';
import { ArrowDown, ArrowRight, Waves } from 'lucide-react';
import Link from 'next/link';
import PondSummaryCard from '../PondSummaryCard';
import type { LandingCopy } from './copy';

const ponds = [
  {
    id: 'A1', day: 65, weight: '18.5', survival: '92.4', biomass: '1,580', adg: '0.29',
    waterLogged: true, feedLogged: false,
  },
  {
    id: 'A2', day: 42, weight: '8.8', survival: '95.0', biomass: '836', adg: '0.21',
    waterLogged: false, feedLogged: true,
  },
  {
    id: 'A3', day: 83, weight: '25.4', survival: '90.1', biomass: '2,289', adg: '0.31',
    waterLogged: true, feedLogged: true,
  },
];

export default function UnderwaterHero({ copy: c, startHref }: { copy: LandingCopy; startHref: string }) {
  const [active, setActive] = useState(0);
  const pond = ponds[active];
  const next = (active + 1) % ponds.length;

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
          {ponds.map(({ id }, index) => (
            <button key={id} type="button" aria-pressed={active === index}
              aria-controls="pond-preview" onClick={() => setActive(index)}>
              <span>{c.pond} {id}</span>
            </button>
          ))}
        </nav>

        <div className="pond-preview" id="pond-preview" aria-live="polite" aria-atomic="true">
          <PondSummaryCard
            className="example-pond-card"
            name={`${c.pond} ${pond.id}`}
            day={`DOC ${pond.day}`}
            risk={<small className="sample-label">{c.exampleShort}</small>}
            metrics={[
              { label: c.avgWeight, value: pond.weight, unit: 'g' },
              { label: c.survival, value: pond.survival, unit: '%', color: '#85f3c2' },
              { label: c.biomass, value: pond.biomass, unit: 'kg' },
              { label: 'ADG', value: pond.adg, unit: 'g/d' },
            ]}
            water={{ logged: pond.waterLogged, label: pond.waterLogged ? c.waterLogged : c.waterNotLogged }}
            feed={{ logged: pond.feedLogged, label: pond.feedLogged ? c.feedLogged : c.feedNotLogged }}
            nextPond={{ label: `${c.jumpLabel} · ${c.pond} ${ponds[next].id}`, onClick: () => setActive(next) }}
          />
        </div>
      </div>
    </section>
  );
}
