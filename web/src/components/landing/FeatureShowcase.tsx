'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import Link from 'next/link';
import type { LandingCopy } from './copy';
import { landingPath, type LandingLocale } from './publicRoutes';

export default function FeatureShowcase({ copy: c, locale }: { copy: LandingCopy; locale: LandingLocale }) {
  const [active, setActive] = useState(0);
  const [interactive, setInteractive] = useState(false);
  const showcaseRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const panelsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const showcase = showcaseRef.current;
    if (!showcase) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setInteractive(true);
        observer.disconnect();
      },
      { rootMargin: '600px 0px' },
    );
    observer.observe(showcase);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!interactive) return;
    const showcase = showcaseRef.current;
    const stage = stageRef.current;
    const panels = panelsRef.current;
    if (!showcase || !stage || !panels) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const distance = Math.max(1, showcase.offsetHeight - stage.offsetHeight);
      const progress = Math.min(1, Math.max(0, -showcase.getBoundingClientRect().top / distance));
      const travel = progress * Math.max(0, c.features.length - 1);
      const selected = Math.round(travel);

      setActive((current) => (current === selected ? current : selected));
      stage.style.setProperty('--feature-progress', `${progress * 100}%`);
    };

    const scheduleUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    // All four examples share a grid cell, so its natural height fits the tallest one.
    const resizeObserver = new ResizeObserver(() => {
      const style = getComputedStyle(stage);
      const available = stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      const scale = Math.min(1, available / Math.max(1, panels.offsetHeight));
      panels.style.setProperty('--feature-scale', String(scale));
      scheduleUpdate();
    });

    resizeObserver.observe(showcase);
    resizeObserver.observe(stage);
    resizeObserver.observe(panels);
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    update();

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [c.features, interactive]);

  return (
    <div className="showcase" ref={showcaseRef}>
      <div className="feature-scroll-stage" ref={stageRef}>
        <div className="feature-panels" ref={panelsRef}>
          {c.features.map((f, index) => (
            <div
              key={f.id}
              id={`feature-panel-${f.id}`}
              className="feature-content"
              aria-hidden={active !== index}
            >
              <div className="feature-copy">
                <span className="feature-number">
                  {f.number} / {f.label}
                </span>
                <h3>{f.title}</h3>
                <p>{f.description}</p>
                <ul>
                  {f.points.map((point) => (
                    <li key={point}>
                      <Check size={17} aria-hidden="true" />
                      {point}
                    </li>
                  ))}
                </ul>
                <Link className="text-link" href={landingPath(locale, `/features/${f.path}`)}>
                  {c.featureExplore} {f.label} <ArrowUpRight size={17} aria-hidden="true" />
                </Link>
              </div>
              <div className="product-stage">
                <div className="product-panel">
                  <div className="panel-heading">
                    <strong>{f.panel}</strong>
                    <span className="example">{c.exampleShort}</span>
                  </div>
                  <div className="panel-metrics">
                    <div>
                      <small>{f.metricLabel}</small>
                      <strong>
                        {f.metric}
                        <span> {f.unit}</span>
                      </strong>
                    </div>
                    <div>
                      <small>{f.secondaryLabel}</small>
                      <b>{f.secondary}</b>
                      <span className="metric-context">{c.recordsConnected}</span>
                    </div>
                  </div>
                  <div className="chart-heading">
                    {f.chartLabel}
                    <span>{f.id === 'growth' || f.id === 'finance' ? c.thisCycle : c.lastDays}</span>
                  </div>
                  <div
                    className="bar-chart"
                    role="img"
                    aria-label={`${f.chartLabel}: ${f.values.map((value, i) => `${f.dates[i]} ${value} ${f.unit}`).join(', ')}`}
                  >
                    {f.values.map((value, i) => (
                      <div className="bar-column" key={i}>
                        <span>
                          {value}
                          {f.id === 'finance' ? '%' : ''}
                        </span>
                        <div
                          className="chart-bar"
                          style={{
                            height: `calc(var(--bar-height, 115px) * ${Math.max(20 / 115, Number(value) / Math.max(...f.values.map(Number)))})`,
                            opacity: 0.42 + i * 0.145,
                          }}
                        />
                        <small>{f.dates[i]}</small>
                      </div>
                    ))}
                  </div>
                  <div className="panel-footer">{c.panelFooter}</div>
                </div>
                <span className="demo-caption">{c.sampleCaption}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="feature-scroll-progress" aria-hidden="true">
          <span />
        </div>
      </div>
    </div>
  );
}
