'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import Link from 'next/link';
import PondSummaryCard from '../PondSummaryCard';
import type { LandingCopy } from './copy';

const ponds = [
  {
    id: 'A1', day: 65, weight: '18.5', survival: '92.4', biomass: '1,580', adg: '0.29',
    supplier: 'Blue Cove Hatchery', waterLogged: true, feedLogged: false,
  },
  {
    id: 'A2', day: 42, weight: '8.8', survival: '95.0', biomass: '836', adg: '0.21',
    supplier: 'East Bay Hatchery', waterLogged: false, feedLogged: true,
  },
  {
    id: 'A3', day: 83, weight: '25.4', survival: '90.1', biomass: '2,289', adg: '0.31',
    supplier: 'Blue Cove Hatchery', waterLogged: true, feedLogged: true,
  },
];

export default function UnderwaterHero({ copy: c, startHref }: { copy: LandingCopy; startHref: string }) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const previousPond = useRef(0);
  const [active, setActive] = useState(0);

  const pond = ponds[active];
  const next = (active + 1) % ponds.length;

  useLayoutEffect(() => {
    const direction = Math.sign(active - previousPond.current);
    previousPond.current = active;
    if (!direction || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const entrance = cardRef.current?.animate([
      { opacity: 0, transform: `translate(${direction * 36}px, ${direction * 8}px) scale(.98)` },
      { opacity: 1, transform: 'none' },
    ], { duration: 520, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    return () => entrance?.cancel();
  }, [active]);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const distance = Math.max(1, section.offsetHeight - stage.offsetHeight);
      const progress = Math.max(0, Math.min(1, -section.getBoundingClientRect().top / distance));
      setActive(Math.round(progress * (ponds.length - 1)));
      stage.style.setProperty('--journey-progress', `${progress * 100}%`);
    };
    const queueUpdate = () => { if (!frame) frame = requestAnimationFrame(update); };
    const observer = new ResizeObserver(queueUpdate);
    observer.observe(section);
    observer.observe(stage);
    window.addEventListener('scroll', queueUpdate, { passive: true });
    window.addEventListener('resize', queueUpdate);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', queueUpdate);
      window.removeEventListener('resize', queueUpdate);
    };
  }, []);

  const visit = (index: number) => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const start = section.getBoundingClientRect().top + window.scrollY;
    const distance = section.offsetHeight - stage.offsetHeight;
    window.scrollTo({ top: start + distance * index / (ponds.length - 1), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };

  return <section className="underwater-journey" ref={sectionRef} aria-label={c.journeyLabel}>
    <div className="journey-stage" ref={stageRef}>
      <div className="journey-top wrap"><span className="journey-chapter">{c.example} · {c.pond} {pond.id} <span>/ 03</span></span></div>
      <div className="journey-content wrap">
        <div className="journey-copy"><h1>{c.headline}<br/><span>{c.headlineAccent}</span></h1><p>{c.intro}</p><div className="hero-actions"><Link className="button" href={startHref} prefetch={false}>{c.start}</Link><a className="text-link" href="#platform">{c.explore}</a></div></div>
        <div className="pond-journey" ref={cardRef}>
          <PondSummaryCard
            className="example-pond-card"
            name={`${c.pond} ${pond.id}`}
            day={`DOC ${pond.day}`}
            supplier={{ label: c.shrimpSupplier, name: pond.supplier }}
            metrics={[
              { label: c.avgWeight, value: pond.weight, unit: 'g' },
              { label: c.survival, value: pond.survival, unit: '%', color: '#16a34a' },
              { label: c.biomass, value: pond.biomass, unit: 'kg' },
              { label: 'ADG', value: pond.adg, unit: 'g/d' },
            ]}
            water={{ logged: pond.waterLogged, label: pond.waterLogged ? c.waterLogged : c.waterNotLogged }}
            feed={{ logged: pond.feedLogged, label: pond.feedLogged ? c.feedLogged : c.feedNotLogged }}
            nextPond={{ label: `${c.jumpLabel} · ${c.pond} ${ponds[next].id}`, onClick: () => visit(next) }}
          />
        </div>
      </div>
      <div className="journey-bottom wrap"><div className="scroll-invitation"><ArrowDown size={18}/><span>{active === 2 ? c.scrollEnd : c.scroll}</span></div><nav className="pond-navigation" aria-label={c.jumpLabel}>{ponds.map((pond, index) => <button type="button" key={pond.id} onClick={() => visit(index)} aria-current={index === active ? 'step' : undefined}><span>0{index + 1}</span> {c.pond} {pond.id}</button>)}</nav><span className="journey-counter">0{active + 1}<span> / 03</span></span></div>
      <div className="journey-progress" aria-hidden="true"><span/></div>
    </div>
  </section>;
}
