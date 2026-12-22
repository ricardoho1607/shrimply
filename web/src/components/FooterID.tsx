"use client";

import Link from 'next/link';
import FooterToolsLinks from './FooterToolsLinks';
import styles from './FooterTools.module.css';

const productLinks = [
  { href: '/id/pricing', label: 'Harga & Langganan' },
  { href: '/id/earn', label: 'Komisi Shrimply' },
  { href: '/id/pricing#support', label: 'Bantuan Pembayaran' },
  { href: '/id/shrimp-farm-management-software', label: 'Software Tambak' },
  { href: '/id/vannamei-shrimp-farming-app', label: 'Aplikasi Vannamei' },
];

const companyLinks = [
  { href: '/id/resources', label: 'Pusat Panduan' },
  { href: '/id/about', label: 'Tentang' },
  { href: '/id/how-it-works', label: 'Cara Kerja' },
  { href: '/id/orson', label: 'Orson AI' },
  { href: '/privacy', label: 'Kebijakan Privasi' },
];

export default function FooterID() {
  return (
    <footer className={`site-footer ${styles.footer}`} style={{ background: 'linear-gradient(160deg, var(--navy) 0%, var(--deep) 100%)', padding: '80px 52px 44px', color: 'var(--muted)' }}>
      <div className={`container site-footer-grid ${styles.grid}`}>
        <div>
          <div style={{ fontFamily: 'var(--serif)', fontSize: '2rem', fontWeight: 600, color: 'var(--white)', marginBottom: '16px' }}>
            Shrimply
          </div>
          <p style={{ maxWidth: '280px', marginBottom: '24px', fontSize: '0.94rem', lineHeight: 1.8 }}>
            Aplikasi untuk mencatat kegiatan tambak udang, dari pakan dan kualitas air sampai panen dan biaya.
          </p>
          <p style={{ fontSize: '0.72rem' }}>
            © 2026 Shrimply Technologies.
          </p>
          <div style={{ marginTop: '14px', display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.75rem' }}>
            <Link href="/" style={{ color: 'var(--muted)', textDecoration: 'none' }}>English</Link>
            <span style={{ opacity: 0.4 }}>•</span>
            <Link href="/id" style={{ color: 'var(--white)', fontWeight: 600, textDecoration: 'none' }}>Bahasa Indonesia</Link>
            <span style={{ opacity: 0.4 }}>•</span>
            <Link href="/th" style={{ color: 'var(--muted)', textDecoration: 'none' }}>ภาษาไทย</Link>
            <span style={{ opacity: 0.4 }}>•</span>
            <Link href="/vi" style={{ color: 'var(--muted)', textDecoration: 'none' }}>Tiếng Việt</Link>
          </div>
        </div>
        
        <div>
          <div style={{ fontFamily: 'var(--sans)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.16em', color: 'var(--white)', marginBottom: '24px' }}>
            Produk
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {productLinks.map(link => (
              <Link href={link.href} style={{ fontSize: '0.94rem' }} key={link.href}>
                {link.label}
              </Link>
            ))}
          </div>
        </div>
        
        <FooterToolsLinks locale="id" />

        <div>
          <div style={{ fontFamily: 'var(--sans)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.16em', color: 'var(--white)', marginBottom: '24px' }}>
            Perusahaan
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {companyLinks.map(link => (
              <Link href={link.href} style={{ fontSize: '0.94rem' }} key={link.href}>
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
