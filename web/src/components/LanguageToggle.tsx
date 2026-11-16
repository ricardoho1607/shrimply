"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, ChevronDown, Globe } from "lucide-react";

import { publicLanguageOptions, type PublicLanguagePaths } from './landing/publicRoutes';

const locales = [
  { code: 'en', name: 'English', mobileName: 'English', label: 'Switch to English' },
  { code: 'id', name: 'Bahasa Indonesia', mobileName: 'Indonesia', label: 'Ganti ke Bahasa Indonesia' },
  { code: 'th', name: 'ภาษาไทย', mobileName: 'ภาษาไทย', label: 'เปลี่ยนเป็นภาษาไทย' },
  { code: 'vi', name: 'Tiếng Việt', mobileName: 'Tiếng Việt', label: 'Chuyển sang Tiếng Việt' },
] as const;

export default function LanguageToggle({ isMobile = false, articlePaths }: { isMobile?: boolean; articlePaths?: PublicLanguagePaths }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const initialFocus = useRef<'first' | 'last'>('first');
  const { locale, paths } = publicLanguageOptions(usePathname(), articlePaths);
  const languages = locales.flatMap(language => {
    const href = paths[language.code];
    return href ? [{...language, href, active: language.code === locale}] : [];
  });
  const currentLanguage = locales.find(language => language.code === locale) ?? locales[0];

  useEffect(() => {
    if (!menuOpen) return;

    const options = [...(menuRef.current?.querySelectorAll<HTMLAnchorElement>('[role="menuitem"]') ?? [])];
    (initialFocus.current === 'last' ? options.at(-1) : options[0])?.focus();

    const handlePointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [menuOpen]);

  if (languages.length < 2) return null;

  if (isMobile) {
    return (
      <div className="mobile-lang-toggle">
        <div className="mobile-lang-label">
          <Globe size={14} strokeWidth={1.8} />
          <span>Ngôn ngữ / ภาษา / Bahasa / Language</span>
        </div>
        <div className="mobile-lang-options">
          {languages.map(language => (
            <Link key={language.code} href={language.href}
              className={`mobile-lang-btn ${language.active ? 'active' : ''}`}
              aria-label={language.label} aria-current={language.active ? 'page' : undefined}
              lang={language.code}>
              {language.mobileName}
            </Link>
          ))}
        </div>
        <style jsx>{`
          .mobile-lang-toggle {
            display: flex;
            flex-direction: column;
            gap: 8px;
            margin-bottom: 16px;
            padding: 12px 16px;
            background: rgba(255, 255, 255, 0.7);
            border: 1px solid var(--slate);
            border-radius: 14px;
          }
          .mobile-lang-label {
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 0.68rem;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            color: var(--muted);
          }
          .mobile-lang-options {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 6px;
          }
          .mobile-lang-btn {
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 8px 6px;
            font-size: 0.74rem;
            font-weight: 600;
            color: var(--ink);
            text-decoration: none;
            border-radius: 8px;
            background: transparent;
            transition: all 0.2s ease;
            text-align: center;
          }
          .mobile-lang-btn.active {
            background: var(--navy);
            color: var(--white);
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="lang-toggle-wrap" ref={menuRef}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
      }}>
      <button
        type="button"
        ref={triggerRef}
        className="lang-toggle-button"
        aria-label={`Choose language. Current language: ${currentLanguage.name}`}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => {
          initialFocus.current = 'first';
          setMenuOpen(!menuOpen);
        }}
        onKeyDown={event => {
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
          event.preventDefault();
          initialFocus.current = event.key === 'ArrowUp' ? 'last' : 'first';
          setMenuOpen(true);
        }}
      >
        <Globe size={13} strokeWidth={1.8} className="globe-icon" />
        <span>{currentLanguage.code.toUpperCase()}</span>
        <ChevronDown size={13} strokeWidth={2} className={`chevron-icon ${menuOpen ? "open" : ""}`} />
      </button>

      {menuOpen && (
        <div className="language-menu" role="menu" aria-label="Choose language"
          onKeyDown={event => {
            if (event.key === 'Escape' || event.key === 'Tab') {
              if (event.key === 'Escape') event.preventDefault();
              // Tab can continue from the trigger in either direction.
              triggerRef.current?.focus();
              setMenuOpen(false);
              return;
            }

            const options = [...event.currentTarget.querySelectorAll<HTMLAnchorElement>('[role="menuitem"]')];
            const index = options.indexOf(document.activeElement as HTMLAnchorElement);
            const targets: Record<string, number> = {
              ArrowDown: (index + 1) % options.length,
              ArrowUp: (index - 1 + options.length) % options.length,
              Home: 0,
              End: options.length - 1,
            };
            if (!Object.hasOwn(targets, event.key)) return;
            event.preventDefault();
            options[targets[event.key]]?.focus();
          }}>
          {languages.map((language) => (
            <Link
              key={language.code}
              href={language.href}
              className={`language-option ${language.active ? "active" : ""}`}
              role="menuitem"
              aria-label={language.label}
              tabIndex={-1}
              lang={language.code}
              aria-current={language.active ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
            >
              <span className="language-code">{language.code.toUpperCase()}</span>
              <span className="language-name">{language.name}</span>
              {language.active && <Check size={14} strokeWidth={2.2} />}
            </Link>
          ))}
        </div>
      )}

    </div>
  );
}
