import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Download } from 'lucide-react';
import { canonicalUrl } from '@/config/seo';
import Navbar from './Navbar';
import NavbarID from './NavbarID';
import Footer from './Footer';
import FooterID from './FooterID';
import CommissionExample from './CommissionExample';
import './landing/product-pages.css';
import styles from './EarnPage.module.css';

type Locale = 'en' | 'id';

export function earnMetadata(locale: Locale): Metadata {
  const id = locale === 'id';
  const title = id ? 'Dapatkan komisi bersama Shrimply' : 'Earn with Shrimply';
  const description = id
    ? 'Ajak pemilik tambak menggunakan Shrimply. Dapatkan komisi 25% dari setiap pembayaran langsung yang memenuhi syarat, termasuk perpanjangan.'
    : 'Invite a shrimp farm owner to Shrimply. Earn 25% of each eligible direct referral payment, including renewals. See examples and download the guide.';
  const languages = { en: canonicalUrl('/earn'), id: canonicalUrl('/id/earn') };
  const images = [{ url: '/assets/earn-' + locale + '.jpg', width: 1672, height: 941, alt: title }];
  return {
    title: { absolute: title }, description, alternates: { canonical: languages[locale], languages },
    openGraph: { title, description, url: languages[locale], images, type: 'website', locale: id ? 'id_ID' : 'en_US' },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

export default function EarnPage({ locale }: { locale: Locale }) {
  const id = locale === 'id';
  const Navigation = id ? NavbarID : Navbar;
  const SiteFooter = id ? FooterID : Footer;
  const pdf = id ? '/pdf/komisi-shrimply.pdf' : '/pdf/earn-with-shrimply.pdf';
  const referrals = '/auth?from=referrals&lang=' + locale;
  const steps = id ? [
    ['Bagikan tautan Anda', 'Masuk dan verifikasi email Anda. Buka Pengaturan → Referral, lalu kirim tautan atau kode pribadi Anda kepada pemilik tambak.'],
    ['Pemilik memakai kode Anda', 'Pemilik memeriksa kode sebelum membayar paket Plus atau Pro untuk pertama kali. Perusahaan mendapat diskon 20% untuk 4 bulan berbayar pertama.'],
    ['Terima komisi', 'Komisi dihitung dari jumlah yang dibayar setelah diskon. Anda juga mendapat komisi saat perusahaan memperpanjang paket.'],
  ] : [
    ['Share your link', 'Sign in and verify your email. Open Settings → Referrals and send your personal link or code to a farm owner.'],
    ['The owner uses your code', 'They confirm it at their first Plus or Pro checkout. Their company gets 20% off its first four paid months.'],
    ['Earn on renewals', 'Your commission is based on what the company pays after discounts. Each eligible renewal earns you another commission.'],
  ];
  const questions = id ? [
    ['Siapa yang bisa saya ajak?', 'Ajak pemilik tambak, teknisi, atau konsultan. Diskon berlaku untuk perusahaan yang baru pertama kali berlangganan paket berbayar. Pemilik dan pemberi referral harus memakai email terverifikasi yang berbeda. Teknisi boleh mengajak pemilik tambaknya sendiri. Pemilik tidak boleh memakai kode sendiri.'],
    ['Kapan komisi tidak langsung berlaku?', 'Teknisi atau konsultan bisa mendaftar lewat tautan Anda, memverifikasi email, lalu mengajak pemilik tambak tanpa harus berlangganan. Saat pemilik membayar dengan kode mereka, mereka mendapat 25% dan Anda mendapat 10%. Pendaftaran saja tidak menghasilkan komisi. Komisi berakhir di tingkat ketiga.'],
    ['Bagaimana cara mencairkan komisi?', 'Setiap komisi ditahan selama 30 hari. Jika saldo tersedia mencapai Rp100.000, buka menu Referral di situs Shrimply dan ajukan pencairan seluruh saldo ke rekening bank Anda. Shrimply meninjau setiap pengajuan.'],
    ['Bagaimana jika pembayaran dikembalikan?', 'Pengembalian dana atau pembatalan pembayaran mengurangi komisi di semua tingkat terkait. Jika sudah dicairkan, selisihnya dipotong dari komisi berikutnya.'],
  ] : [
    ['Who can I refer?', 'Invite farm owners, technicians or consultants. The discount is for companies starting their first paid plan. You and the owner need separate verified email accounts. Technicians can refer their own farm owner. Owners cannot use their own code.'],
    ['When do indirect commissions start?', 'A technician or consultant can sign up with your link, verify their email and refer a farm without subscribing. When the farm pays with their code, they earn 25% and you earn 10%. Signup alone pays nothing. Commissions stop at the third level.'],
    ['How do I get paid?', 'Each commission clears after 30 days. Once your available balance reaches Rp100,000, open Referrals on the website to request the full amount by bank transfer. Shrimply reviews each request.'],
    ['What happens if a payment is refunded?', 'Refunds and chargebacks reduce the commissions for that payment at every level. If you have already been paid, the difference comes out of future earnings.'],
  ];
  const action = <Link className="btn-primary" prefetch={false} href={referrals}>
    {id ? 'Lihat kode saya' : 'Get my link'} <ArrowRight size={18} aria-hidden />
  </Link>;
  return <>
    <Navigation />
    <main className={`product-page ${styles.page}`}>
      <section className="product-hero">
        <div className="product-copy">
          <div className={styles.kicker}>{id ? 'Program referral Shrimply' : 'Earn with Shrimply'}</div>
          <h1>{id ? 'Ajak petambak.' : 'Share Shrimply.'}<br />
            <em>{id ? 'Raih komisi.' : 'Earn with every renewal.'}</em>
          </h1>
          <p>{id ? <>Kenalkan Shrimply kepada pemilik tambak. Mereka hemat <strong>20%</strong> selama 4 bulan berbayar pertama. Anda mendapat <strong>25%</strong> dari setiap pembayaran yang memenuhi syarat, termasuk perpanjangan.</> :
            <>Introduce a farm owner to Shrimply. They save <strong>20%</strong> on their first four paid months. You earn <strong>25%</strong> of each eligible payment.</>}</p>
          <div className="product-actions">
            {action}
            <a className="btn-outline" href={pdf} download><Download size={18} aria-hidden />{id ? 'Unduh PDF' : 'Download PDF'}</a>
          </div>
        </div>
        <div className="product-art">
          <picture>
            <source
              type="image/webp"
              srcSet="/assets/pond-referrals-480.webp 480w, /assets/pond-referrals-960.webp 960w, /assets/pond-referrals.webp 1152w"
              sizes="(max-width: 800px) 100vw, 50vw"
            />
            <Image priority src="/assets/pond-referrals.webp" width={1152} height={864}
              alt={id ? 'Teknisi menunjukkan Shrimply kepada pemilik tambak udang.' : 'A technician shares Shrimply with a shrimp farm owner by the ponds.'} />
          </picture>
        </div>
      </section>
      <ol className={styles.steps}>
        {steps.map(([title, text], i) => <li key={title}><span>0{i + 1}</span><h2>{title}</h2><p>{text}</p></li>)}
      </ol>
      <CommissionExample locale={locale} />
      <section className={styles.questions}>
        <div>
          <h2 className="section-title">{id ? <>Sebelum <em>mengajak.</em></> : <>Before you <em>share.</em></>}</h2>
          <div className="product-actions">{action}</div>
        </div>
        <div>{questions.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
      </section>
    </main>
    <SiteFooter />
  </>;
}
