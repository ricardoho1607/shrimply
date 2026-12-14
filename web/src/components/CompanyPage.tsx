import '@/components/landing/ocean-home.css';
import Image from 'next/image';
import Link from 'next/link';
import Navbar from './Navbar';
import NavbarID from './NavbarID';
import NavbarTH from './NavbarTH';
import NavbarVI from './NavbarVI';
import Footer from './Footer';
import FooterID from './FooterID';
import FooterTH from './FooterTH';
import FooterVI from './FooterVI';
import { landingCopy } from './landing/copy';
import { authEntryPath, landingPath, type LandingLocale } from './landing/publicRoutes';
import { companyCopy } from './companyCopy';

const navbars = { en: Navbar, id: NavbarID, th: NavbarTH, vi: NavbarVI };
const footers = { en: Footer, id: FooterID, th: FooterTH, vi: FooterVI };

export default function CompanyPage({
  locale = 'en',
  page,
}: {
  locale?: LandingLocale;
  page: 'about' | 'workflow' | 'orson';
}) {
  const Navbar = navbars[locale];
  const Footer = footers[locale];
  const labels = landingCopy[locale];
  const copy = companyCopy[locale][page];

  return (
    <main className="ocean-home">
      <Navbar />
      <section className="hero wrap">
        <div className="hero-copy">
          <h1>{copy.title}</h1>
          <p>{copy.intro}</p>
          <div className="hero-actions">
            {page === 'orson' && (
              <Link className="button" href={authEntryPath('/auth/join', locale)} prefetch={false}>
                {labels.start}
              </Link>
            )}
            <Link className={page === 'orson' ? 'text-link' : 'button'} href={landingPath(locale, copy.link)}>
              {copy.action}
            </Link>
          </div>
        </div>
        {page !== 'orson' && (
          <Image
            className="field-art"
            src={page === 'about' ? '/assets/pondlight.webp' : '/assets/pond-rounds.webp'}
            alt=""
            width={680}
            height={510}
            loading="eager"
          />
        )}
        {page === 'orson' && (
          <div className="conversation">
            <div className="conversation-head">
              <strong>Orson</strong>
              <span className="example">{labels.exampleShort}</span>
            </div>
            <div className="conversation-body">
              <div className="question">{labels.question}</div>
              <div className="answer">
                <p>{labels.answer}</p>
                <div className="insight-pair">
                  <div>
                    <small>{labels.feedLogged}</small>
                    <strong>
                      32 → 38 <span>{labels.dailyUnit}</span>
                    </strong>
                  </div>
                  <div>
                    <small>{labels.oxygen}</small>
                    <strong>
                      5.8 → 5.2 <span>mg/L</span>
                    </strong>
                  </div>
                </div>
                <p>{labels.advice}</p>
                <div className="next-check">
                  <span>
                    <strong>{labels.nextStep}</strong> {labels.nextAction}
                  </span>
                </div>
              </div>
              <div className="conversation-caption">{labels.responseCaption}</div>
            </div>
          </div>
        )}
      </section>
      <section className="section wrap" style={{ paddingTop: '30px' }}>
        <h2>{copy.heading}</h2>
        <div className="capabilities" style={{ marginTop: '24px' }}>
          {copy.items.map(({ title, body, href, action }) => (
            <article key={title}>
              <h3 className="feature-title" style={{ marginBottom: '10px' }}>
                {title}
              </h3>
              <p>{body}</p>
              {href && (
                <Link className="text-link" href={landingPath(locale, href)}>
                  {action} →
                </Link>
              )}
            </article>
          ))}
        </div>
      </section>
      <Footer />
    </main>
  );
}
