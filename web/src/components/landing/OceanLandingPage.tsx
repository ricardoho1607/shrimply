import '@/components/landing/ocean-home.css';
import Image from 'next/image';
import {
  ArrowRight,
  ArrowUpRight,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  Waves,
} from 'lucide-react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import NavbarID from '@/components/NavbarID';
import NavbarTH from '@/components/NavbarTH';
import NavbarVI from '@/components/NavbarVI';
import Footer from '@/components/Footer';
import FooterID from '@/components/FooterID';
import FooterTH from '@/components/FooterTH';
import FooterVI from '@/components/FooterVI';
import { GOOGLE_PLAY_URL } from '@/config/site';
import UnderwaterHero from './UnderwaterHero';
import FeatureShowcase from './FeatureShowcase';
import ScrollConversation from './ScrollConversation';
import { landingCopy } from './copy';
import { authEntryPath, landingPath, type LandingLocale } from './publicRoutes';

const capabilityIcons = [Waves, ShieldCheck, QrCode, Users];
const navigation = { en: Navbar, id: NavbarID, th: NavbarTH, vi: NavbarVI };
const footers = { en: Footer, id: FooterID, th: FooterTH, vi: FooterVI };

export default function OceanLandingPage({ locale = 'en' }: { locale?: LandingLocale }) {
  const c = landingCopy[locale];
  const Navigation = navigation[locale];
  const SiteFooter = footers[locale];
  const startHref = authEntryPath('/auth/join', locale);
  return (
    <main className="ocean-home">
      {/* Match both CSS queries so a phone never downloads the wide painting too. */}
      <link rel="preload" as="image" type="image/webp" fetchPriority="high"
        href="/assets/pondlight-home-phone.webp" media="(max-width: 510px), (max-aspect-ratio: 7/10)" />
      <link rel="preload" as="image" type="image/webp" fetchPriority="high"
        href="/assets/pondlight-home-wide.webp" media="(width > 510px) and (aspect-ratio > 7/10)" />
      <Navigation />
      <a className="skip-link" href="#platform">
        {c.explore}
      </a>
      <UnderwaterHero locale={locale} copy={c} startHref={startHref} />
      <section id="platform" className="section wrap">
        <div className="section-heading">
          <div>
            <div className="eyebrow">{c.platformEyebrow}</div>
            <h2>
              {c.platformTitle}
              <br />
              <span>{c.platformAccent}</span>
            </h2>
          </div>
          <p className="section-intro">{c.platformIntro}</p>
        </div>
        <FeatureShowcase copy={c} locale={locale} />
        <div className="capabilities">
          {c.capabilities.map((item, i) => {
            const Icon = capabilityIcons[i];
            return (
              <Link key={item.title} href={landingPath(locale, item.path)}>
                <Icon size={26} strokeWidth={1.65} aria-hidden="true" />
                <h4>{item.title}</h4>
                <p>{item.body}</p>
                <span>
                  {item.cta} <ArrowUpRight size={16} aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>
      <section id="orson" className="orson-section">
        <div className="wrap orson-grid">
          <div className="orson-copy">
            <div className="eyebrow">{c.orsonEyebrow}</div>
            <h2>
              {c.orsonTitle}
              <br />
              <span>{c.orsonAccent}</span>
            </h2>
            <p>{c.orsonIntro}</p>
            <Link className="button light" href={landingPath(locale, '/orson')}>
              {c.orsonCta} <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <div className="orson-footnote">{c.orsonFootnote}</div>
          </div>
          <ScrollConversation>
            <div className="conversation">
              <div className="conversation-head">
                <Sparkles size={23} aria-hidden="true" />
                <div>
                  <strong>Orson</strong>
                  <small>{c.orsonPartner}</small>
                </div>
                <span className="example">{c.exampleShort}</span>
              </div>
              <div className="conversation-body">
                <div className="question">{c.question}</div>
                <div className="answer">
                  <span className="reply-label">{c.connecting}</span>
                  <p>{c.answer}</p>
                  <div className="insight-pair">
                    <div>
                      <small>{c.feedLogged}</small>
                      <strong>
                        32 → 38 <span>{c.dailyUnit}</span>
                      </strong>
                    </div>
                    <div>
                      <small>{c.oxygen}</small>
                      <strong>
                        5.8 → 5.2 <span>mg/L</span>
                      </strong>
                    </div>
                  </div>
                  <p>{c.advice}</p>
                  <div className="next-check">
                    <span>
                      <strong>{c.nextStep}</strong> {c.nextAction}
                    </span>
                  </div>
                </div>
                <div className="conversation-caption">{c.responseCaption}</div>
              </div>
            </div>
          </ScrollConversation>
        </div>
      </section>
      <section id="how-it-works" className="section wrap workflow">
        <div className="section-heading">
          <div>
            <div className="eyebrow">{c.workflowEyebrow}</div>
            <h2>
              {c.workflowTitle}
              <br />
              <span>{c.workflowAccent}</span>
            </h2>
          </div>
          <p className="section-intro">{c.workflowIntro}</p>
        </div>
        <div className="field-guide">
          <picture style={{ display: 'block' }}>
            <source
              type="image/webp"
              srcSet="/assets/pond-rounds-480.webp 480w, /assets/pond-rounds-960.webp 960w, /assets/pond-rounds.webp 1050w"
              sizes="(max-width: 900px) 100vw, 48vw"
            />
            <Image className="field-art" loading="lazy" fetchPriority="low" src="/assets/pond-rounds.webp" width={1050} height={1050} alt="" />
          </picture>
          <div>
            <div className="steps">
              {c.steps.map((step, index) => (
                <article key={step.title}>
                  <div className="step-top">
                    <span>0{index + 1}</span>
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </article>
              ))}
            </div>
            <a className="text-link" href={GOOGLE_PLAY_URL}>
              <Smartphone size={18} aria-hidden="true" /> {c.download}{' '}
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
      <section className="final-cta">
        <div>
          <div className="eyebrow">{c.finalEyebrow}</div>
          <h2>
            {c.finalTitle}
            <br />
            <span>{c.finalAccent}</span>
          </h2>
          <p>{c.finalIntro}</p>
        </div>
        <div className="final-actions">
          <Link className="button" href={startHref} prefetch={false}>
            {c.start} <ArrowRight size={18} aria-hidden="true" />
          </Link>
          <span>{c.finalNote}</span>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
