'use client';

import { useRef, useState } from 'react';
import { ArrowDown, ArrowRight, Waves, X } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import type { LandingCopy } from './copy';
import type { LandingLocale } from './publicRoutes';
import { examplePonds } from './examplePonds';

const PondPreviewDetails = dynamic(() => import('./PondPreviewDetails'));

type Props = { copy: LandingCopy; startHref: string; locale: LandingLocale };

export default function UnderwaterHero({ copy: c, startHref, locale }: Props) {
  return (
    <section className="farm-hero" aria-labelledby="farm-title">
      <div className="farm-copy">
        <h1 id="farm-title">
          {c.headline} <span>{c.headlineAccent}</span>
        </h1>
        <p>{c.intro}</p>
        <div className="hero-actions">
          <Link className="button" href={startHref} prefetch={false}>
            {c.start} <ArrowRight size={18} aria-hidden="true" />
          </Link>
          <PondDemo copy={c} locale={locale} />
        </div>
      </div>
      <a className="scroll-invitation" aria-label={c.explore} href="#platform">
        <ArrowDown size={20} aria-hidden="true" />
      </a>
    </section>
  );
}

export function PondDemo({ copy: c, locale }: Omit<Props, 'startHref'>) {
  const [active, setActive] = useState(0);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const pond = examplePonds[active];

  function openDetails() {
    setDetailsOpen(true);
    dialog.current?.showModal();
  }

  return (
    <>
      <button className="button explore" type="button" aria-haspopup="dialog" onClick={openDetails}>
        <Waves size={19} aria-hidden="true" /> {c.demo}
      </button>
      <dialog
        className="pond-dialog"
        ref={dialog}
        aria-labelledby="pond-title"
        onClose={() => setDetailsOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className="pond-dialog-header">
          <h2 id="pond-title">{c.demo}</h2>
          <span>{c.example}</span>
          <button type="button" onClick={() => dialog.current?.close()} aria-label={c.closePondDetails}>
            <X size={20} />
          </button>
        </div>
        <nav className="pond-navigation" aria-label={c.jumpLabel}>
          {examplePonds.map(({ id }, index) => (
            <button
              key={id}
              type="button"
              aria-pressed={active === index}
              aria-controls="pond-preview"
              onClick={() => setActive(index)}
            >
              <span>
                {c.pond} {id}
              </span>
            </button>
          ))}
        </nav>
        <div id="pond-preview" aria-live="polite">
          {detailsOpen && <PondPreviewDetails pond={pond} locale={locale} copy={c} />}
        </div>
      </dialog>
    </>
  );
}
