"use client";
import { getUserErrorMessage } from '@/lib/userError';


import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '@/contexts/authContextStore';
import { useAuthLanguage } from '@/contexts/LanguageContext';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { getRequiredSetupRoute, ROUTES } from '@/config/routes';
import { authEntryPath } from '@/components/landing/publicRoutes';

export default function JoinPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { signUp, isAuthenticated, emailVerified, needsRoleSelection, needsSetup, user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const referral = searchParams.get('ref')?.trim().toUpperCase();
  const inviteToken = searchParams.get('token') || undefined;
  const { t, language, pending } = useAuthLanguage(searchParams.get('lang'));
  const loginHref = authEntryPath(ROUTES.auth, language, inviteToken);

  useEffect(() => {
    if (!isAuthenticated) return;

    if (!emailVerified) {
      router.replace('/auth/verify');
      return;
    }

    if (needsRoleSelection) {
      router.replace(ROUTES.roleSelection);
      return;
    }

    if (needsSetup) {
      router.replace(getRequiredSetupRoute(user?.role));
      return;
    }

    router.replace(ROUTES.dashboard);
  }, [emailVerified, isAuthenticated, needsRoleSelection, needsSetup, router, user?.role]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (password !== confirmPassword) {
      setError(t.auth.passwordMismatch);
      setLoading(false);
      return;
    }
    
    try {
      await signUp(email, password, name, inviteToken);
      router.push('/auth/verify');
    } catch (err: unknown) {
      const code = typeof err === 'object' && err !== null && 'code' in err ? err.code : undefined;
      if (code === 'auth/email-already-in-use') setError(t.auth.emailInUse);
      else if (code === 'auth/weak-password') setError(t.auth.weakPassword);
      else if (code === 'auth/network-request-failed') setError(t.auth.networkError);
      else setError(language === 'en' ? getUserErrorMessage(err, t.auth.signupFailed) : t.auth.signupFailed);
    } finally {
      setLoading(false);
    }
  };

  if (pending) return <main lang={language} aria-busy="true" />;

  return (
    <main className="auth-shell" lang={language}>
      <div className="auth-frame">
        <section className="auth-brand-panel" aria-label={t.auth.signupWorkspace}>
          <Link href={loginHref} className="auth-back">
            <ArrowLeft size={16} />
            {t.auth.backToLogin || 'Back to Login'}
          </Link>

          <div className="brand-lockup">
            <Image
              src="/assets/shrimplylogoweb.webp?v=3"
              width={480}
              height={253}
              alt="Shrimply"
              className="auth-logo"
              priority
              fetchPriority="high"
            />
            <div>
              <p className="auth-kicker">{t.auth.createAccount}</p>
              <h1 className="auth-title">{t.auth.signupWorkspace}</h1>
            </div>
          </div>

          <div className="auth-proof-row">
            <div>
              <span>{t.auth.setup}</span>
              <strong>{t.auth.chooseRole}</strong>
            </div>
            <div>
              <span>{t.auth.connect}</span>
              <strong>{t.auth.createOrJoin}</strong>
            </div>
            <div>
              <span>{t.auth.secure}</span>
              <strong>{t.auth.firebaseAuth}</strong>
            </div>
          </div>
        </section>

        <section className="auth-form-panel" aria-labelledby="signup-heading">
          <div className="mobile-auth-header">
            <Link href={loginHref} className="mobile-auth-back">
              <ArrowLeft size={17} />
              {t.auth.backToLogin || 'Back to Login'}
            </Link>
            <Image
              src="/assets/shrimplylogoweb.webp?v=3"
              width={480}
              height={253}
              alt="Shrimply"
              className="mobile-auth-logo"
            />
          </div>

          <div className="form-heading">
            <div className="secure-badge">
              <ShieldCheck size={16} />
              {t.auth.createAccount}
            </div>
            <h2 id="signup-heading">{t.auth.joinShrimply}</h2>
            <p>{t.auth.signupIntro}</p>
            {referral && /^[A-F0-9]{10}$/.test(referral) && <p style={{ background: '#e1f3eb', color: '#105a46', padding: 12, borderRadius: 12 }}>
              Referral {referral} · Sign up or sign in here for 20% off your company’s first 4 paid months. We’ll check eligibility at checkout. If you sign up and verify your email, your inviter may also earn when someone you refer pays.
            </p>}
          </div>

          <form onSubmit={handleJoin} className="auth-form">
            <div className="field-group">
              <label htmlFor="join-name">{t.auth.fullName}</label>
              <div className="input-wrap">
                <User size={18} />
                <input
                  id="join-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="join-email">{t.auth.email}</label>
              <div className="input-wrap">
                <Mail size={18} />
                <input
                  id="join-email"
                  type="email"
                  autoComplete="email"
                  placeholder={t.auth.emailPlaceholder}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="join-password">{t.auth.password}</label>
              <div className="input-wrap">
                <Lock size={18} />
                <input
                  id="join-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder={t.auth.createPassword}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="join-confirm-password">{t.auth.confirmPassword}</label>
              <div className="input-wrap">
                <Lock size={18} />
                <input
                  id="join-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder={t.auth.confirmPassword}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            {error && <div className="auth-alert error" role="alert">{error}</div>}

            <button type="submit" disabled={loading} className="auth-submit">
              <span>{loading ? t.auth.creatingAccount : t.auth.joinShrimply}</span>
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="auth-divider" />

          <div className="auth-join">
            {t.auth.alreadyHaveAccount}{' '}
            <Link href={loginHref}>
              {t.auth.signIn}
            </Link>
          </div>

          <p className="auth-footnote">{t.auth.secureNote}</p>
        </section>
      </div>

      <style jsx>{`
        .auth-shell {
          min-height: 100dvh;
          background: linear-gradient(180deg, #f8fafc 0%, #eef5fa 100%);
          color: var(--text-primary);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 32px;
        }

        .auth-frame {
          width: min(1120px, 100%);
          min-height: 720px;
          display: grid;
          grid-template-columns: minmax(0, 1.05fr) minmax(400px, 0.95fr);
          background: #ffffff;
          border: 1px solid var(--shell-border);
          border-radius: 24px;
          overflow: hidden;
          box-shadow: 0 24px 70px rgba(15, 76, 117, 0.13);
        }

        .auth-brand-panel {
          position: relative;
          padding: 42px;
          background: linear-gradient(145deg, #ffffff 0%, #f4f8fc 54%, #e8f2f9 100%);
          color: var(--text-primary);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          overflow: hidden;
        }

        .auth-brand-panel::after {
          content: '';
          position: absolute;
          inset: auto -20% -22% -20%;
          height: 42%;
          background: linear-gradient(90deg, rgba(187, 225, 250, 0.32), rgba(50, 130, 184, 0.08));
          transform: skewY(-7deg);
        }

        .auth-back {
          position: relative;
          z-index: 1;
          width: fit-content;
          align-self: flex-start;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 0;
          color: var(--text-muted);
          font-size: 13px;
          font-weight: 600;
          line-height: 1;
          transition: color 0.2s;
        }

        .auth-back:hover {
          color: var(--primary);
        }

        .brand-lockup {
          position: relative;
          z-index: 1;
          max-width: 500px;
          display: flex;
          flex-direction: column;
          gap: 42px;
        }

        :global(.auth-logo) {
          width: 214px;
          height: auto;
          filter: drop-shadow(0 10px 20px rgba(15, 76, 117, 0.1));
        }

        .auth-kicker {
          color: var(--accent);
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          margin-bottom: 18px;
        }

        .auth-title {
          font-family: var(--sans);
          color: var(--text-primary);
          font-size: clamp(2.35rem, 4vw, 4.4rem);
          line-height: 1.02;
          letter-spacing: 0;
          font-weight: 600;
          max-width: 560px;
        }

        .auth-proof-row {
          position: relative;
          z-index: 1;
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
        }

        .auth-proof-row div {
          border-top: 1px solid var(--shell-border);
          padding-top: 16px;
        }

        .auth-proof-row span {
          display: block;
          color: var(--text-muted);
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          line-height: 1.2;
          margin-bottom: 8px;
        }

        .auth-proof-row strong {
          color: var(--text-primary);
          font-size: 15px;
          line-height: 1.25;
        }

        .auth-form-panel {
          min-width: 0;
          padding: 52px 58px;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }

        .mobile-auth-header {
          display: none;
        }

        .form-heading {
          margin-bottom: 28px;
        }

        .secure-badge {
          width: fit-content;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          border-radius: 999px;
          background: var(--primary-dim);
          color: var(--primary);
          font-size: 12px;
          font-weight: 600;
          margin-bottom: 22px;
        }

        .form-heading h2 {
          color: var(--text-primary);
          font-size: 34px;
          line-height: 1.1;
          letter-spacing: 0;
          font-weight: 600;
          margin-bottom: 10px;
        }

        .form-heading p {
          color: var(--text-muted);
          font-size: 15px;
          line-height: 1.55;
        }

        .auth-form {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .field-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .field-group label {
          color: var(--text-primary);
          font-size: 13px;
          font-weight: 600;
        }

        .input-wrap {
          height: 52px;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 0 16px;
          background: #f8fafc;
          border: 1px solid var(--shell-border);
          border-radius: 14px;
          color: var(--text-muted);
          transition: border-color 0.2s, background 0.2s, box-shadow 0.2s;
        }

        .input-wrap:focus-within {
          background: #ffffff;
          border-color: rgba(50, 130, 184, 0.72);
          box-shadow: 0 0 0 4px rgba(50, 130, 184, 0.1);
        }

        .input-wrap input {
          width: 100%;
          height: 100%;
          border: 0;
          outline: 0;
          background: transparent;
          color: var(--text-primary);
          font: inherit;
          font-size: 15px;
          min-width: 0;
        }

        .input-wrap input::placeholder {
          color: rgba(100, 116, 139, 0.62);
        }

        .auth-alert {
          padding: 12px 14px;
          border-radius: 12px;
          font-size: 13px;
          font-weight: 600;
          line-height: 1.45;
        }

        .auth-alert.error {
          background: #fff5f4;
          border: 1px solid #ffd4cf;
          color: #b42318;
        }

        .auth-submit {
          height: 54px;
          border-radius: 14px;
          background: var(--primary);
          color: #ffffff;
          font-size: 14px;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          cursor: pointer;
          box-shadow: 0 16px 34px rgba(15, 76, 117, 0.22);
          transition: transform 0.2s, background 0.2s, box-shadow 0.2s;
          margin-top: 4px;
        }

        .auth-submit:hover:not(:disabled) {
          transform: translateY(-1px);
          background: #0d4266;
          box-shadow: 0 18px 40px rgba(15, 76, 117, 0.28);
        }

        .auth-divider {
          height: 1px;
          background: var(--shell-border);
          margin: 24px 0 20px;
        }

        .auth-join {
          color: var(--text-muted);
          font-size: 14px;
          text-align: center;
        }

        .auth-join a {
          color: var(--primary);
          font-weight: 600;
        }

        .auth-footnote {
          color: var(--text-faint);
          font-size: 12px;
          text-align: center;
          margin-top: 18px;
          line-height: 1.5;
        }

        @media (max-width: 880px) {
          .auth-shell {
            min-height: 100dvh;
            padding:
              calc(12px + var(--safe-area-top))
              calc(12px + var(--safe-area-right))
              calc(12px + var(--safe-area-bottom))
              calc(12px + var(--safe-area-left));
            align-items: flex-start;
          }

          .auth-frame {
            min-height: auto;
            grid-template-columns: 1fr;
            border-radius: 20px;
          }

          .auth-brand-panel {
            display: none;
          }

          .mobile-auth-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
            margin-bottom: 30px;
            min-width: 0;
          }

          .mobile-auth-back {
            min-height: 44px;
            display: inline-flex;
            align-items: center;
            gap: 8px;
            color: var(--text-muted);
            font-size: 13px;
            font-weight: 600;
          }

          :global(.mobile-auth-logo) {
            display: block;
            flex: 0 0 auto;
            width: 126px;
            max-width: 42%;
            height: auto;
            object-fit: contain;
          }

          .form-heading {
            margin-bottom: 26px;
          }

          .auth-form-panel {
            padding: 24px;
          }

          .form-heading h2 {
            font-size: 28px;
          }

          .input-wrap input {
            font-size: 16px;
          }
        }
      `}</style>
    </main>
  );
}
