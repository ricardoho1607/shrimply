import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { landingCopy } from './copy';
import { authEntryPath, type LandingLocale } from './publicRoutes';
import { PondDemo } from './UnderwaterHero';
import './ocean-home.css';
import './product-pages.css';

const scenes = {
  'shrimp-farm-management-software': 'aerial',
  'vannamei-shrimp-farming-app': 'rounds',
  'shrimp-feed-management-software': 'feed',
  'shrimp-growth-sampling-software': 'sampling',
  'shrimp-water-quality-monitoring-software': 'water',
  'feed-inventory': 'feed',
  'feed-management': 'feed',
  'water-quality-monitoring': 'water',
  'growth-sampling': 'sampling',
  'shrimp-harvest-tracking': 'harvest',
  'shrimp-farm-finance': 'aerial',
  'disease-alerts': 'alerts',
  'assets-maintenance': 'maintenance',
  'team-management': 'team',
} as const;

type Props = {
  path: string;
  locale: LandingLocale;
  title: ReactNode;
  intro: string;
  children?: ReactNode;
};

export default function ProductHero({ path, locale, title, intro, children }: Props) {
  const slug = path.split('/').at(-1) as keyof typeof scenes;
  const scene = scenes[slug] ?? 'aerial';
  const showDemo = slug === 'shrimp-farm-management-software' || slug === 'vannamei-shrimp-farming-app';
  const copy = landingCopy[locale];

  return (
    <section className="product-hero">
      <div className="product-copy">
        <h1>{title}</h1>
        <p>{intro}</p>
        <div className="product-actions">
          <Link className="btn-primary" href={authEntryPath('/auth/join', locale)} prefetch={false}>
            {copy.start} <ArrowRight size={18} aria-hidden="true" />
          </Link>
          {children}
        </div>
      </div>
      <div className="ocean-home product-art">
        <picture>
          <source
            type="image/webp"
            srcSet={`/assets/pond-${scene}-480.webp 480w, /assets/pond-${scene}-960.webp 960w, /assets/pond-${scene}.webp ${scene === 'rounds' ? 1050 : 1152}w`}
            sizes="(max-width: 800px) 100vw, 50vw"
          />
          <Image src={`/assets/pond-${scene}.webp`} width={1152} height={864} alt="" loading="eager" fetchPriority="high" />
        </picture>
        {showDemo && <PondDemo copy={copy} locale={locale} />}
      </div>
    </section>
  );
}
