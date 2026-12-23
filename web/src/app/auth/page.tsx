"use client";
import { getUserErrorMessage } from '@/lib/userError';
import './sign-in.css';
import React, { Suspense, useEffect, useRef, useState } from 'react';
import { LogIn, ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/authContextStore';
import { useAuthLanguage } from '@/contexts/LanguageContext';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { getRequiredSetupRoute, ROUTES } from '@/config/routes';
import { authEntryPath, landingPath, LANDING_LOCALES, type LandingLocale } from '@/components/landing/publicRoutes';

const getErrorCode = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;

// Only the URL reader needs client-side rendering in the static export.
function AuthQuery({ onChange }: { onChange: (query: string) => void }) {
  const query = useSearchParams().toString();
  useEffect(() => { onChange(query); }, [onChange, query]);
  return null;
}

export default function AuthPage() {
  const emailInput = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState<string | null>(null);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loginRequested, setLoginRequested] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loginError, setLoginError] = useState<'networkError' | 'invalidLogin' | 'loginError' | null>(null);
  const router = useRouter();
  const searchParams = new URLSearchParams(query ?? '');
  const returnToReferrals = searchParams.get('from') === 'referrals';
  const inviteToken = searchParams.get('token') || undefined;
  const { t, language, pending } = useAuthLanguage(searchParams.get('lang'));
  const home = LANDING_LOCALES.includes(language as LandingLocale) ? landingPath(language as LandingLocale, '/') : '/';
  const joinHref = authEntryPath(ROUTES.join, language, inviteToken);

  const {
    signIn,
    signInWithGoogle,
    resetPassword,
    isAuthenticated,
    emailVerified,
    needsRoleSelection,
    needsSetup,
    user,
    loading: authLoading,
    companyLoading,
  } = useAuth();

  useEffect(() => {
    if (!loginRequested || !isAuthenticated) return;

    if (!emailVerified) {
      router.replace('/auth/verify');
      return;
    }

    if (authLoading || companyLoading) return;

    if (needsRoleSelection) {
      router.replace(ROUTES.roleSelection);
      return;
    }

    if (needsSetup) {
      router.replace(returnToReferrals && user?.role === 'technician'
        ? '/setup/search?tab=referrals' : getRequiredSetupRoute(user?.role));
      return;
    }

    if (returnToReferrals) {
      router.replace('/dashboard/settings?tab=referrals');
      return;
    }
    router.replace(ROUTES.dashboard);
  }, [
    authLoading,
    companyLoading,
    emailVerified,
    isAuthenticated,
    loginRequested,
    needsRoleSelection,
    needsSetup,
    returnToReferrals,
    router,
    user?.role,
  ]);
  
  const handleLogin = async (credentials: FormData) => {
    setLoading(true);
    setError('');
    setLoginError(null);
    setSuccess('');
    
    try {
      // A submit queued before hydration can run before AuthQuery's effect.
      const submittedQuery = new URLSearchParams(window.location.search);
      if (query === null) setQuery(submittedQuery.toString());
      const token = submittedQuery.get('token') || undefined;
      await signIn(String(credentials.get('email') ?? ''), String(credentials.get('password') ?? ''), token);
      setLoginRequested(true);
    } catch (err: unknown) {
      const code = getErrorCode(err);
      const invalidCredentials = code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found';
      if (code === 'auth/network-request-failed') setLoginError('networkError');
      else if (invalidCredentials) setLoginError('invalidLogin');
      else if (language === 'en' && !pending) setError(getUserErrorMessage(err, t.auth.loginError));
      else setLoginError('loginError');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    setError('');
    setLoginError(null);
    setSuccess('');

    const email = emailInput.current?.value.trim();
    if (!email) {
      setError(t.auth.resetNeedsEmail);
      return;
    }

    setResetLoading(true);
    try {
      await resetPassword(email);
      setSuccess(t.auth.resetSent);
    } catch (err: unknown) {
      setError(language === 'en' ? getUserErrorMessage(err, t.auth.resetFailed) : t.auth.resetFailed);
    } finally {
      setResetLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setError('');
    setLoginError(null);
    try {
      await signInWithGoogle(inviteToken);
      setLoginRequested(true);
    } catch (err: unknown) {
      setError(language === 'en' ? getUserErrorMessage(err, t.auth.googleFailed) : t.auth.googleFailed);
    } finally {
      setGoogleLoading(false);
    }
  };

  const queryReady = query !== null;
  const errorMessage = loginError ? t.auth[loginError] : error;

  return (
    <main className="auth-shell sign-in-page" lang={pending ? 'en' : language}>
      <Suspense fallback={null}><AuthQuery onChange={setQuery} /></Suspense>
      <div className="auth-frame">
        <section className="auth-brand-panel" aria-label={t.auth.portalNote}>
          <Link prefetch={false} href={home} className="auth-back">
            <ArrowLeft size={16} />
            {t.auth.backToHome || 'Back to Home'}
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
              <p className="auth-kicker">{t.auth.portalNote || 'Official Shrimply Portal'}</p>
              <h1 className="auth-title">{t.auth.workspace}</h1>
            </div>
          </div>

          <div className="auth-proof-row">
            <div>
              <span>{t.auth.realtime}</span>
              <strong>{t.auth.farmData}</strong>
            </div>
            <div>
              <span>{t.auth.protected}</span>
              <strong>{t.auth.teamAccess}</strong>
            </div>
            <div>
              <span>Orson</span>
              <strong>{t.auth.aiInsights}</strong>
            </div>
          </div>
        </section>

        <section className="auth-form-panel" aria-labelledby="login-heading">
          <div className="mobile-auth-header">
            <Link prefetch={false} href={home} className="mobile-auth-back">
              <ArrowLeft size={17} />
              {t.auth.backToHome || 'Back to Home'}
            </Link>
            <Image
              src="/assets/shrimplylogoweb.webp?v=3"
              width={480}
              height={253}
              alt="Shrimply"
              className="mobile-auth-logo"
              priority
              fetchPriority="high"
            />
          </div>

          <div className="form-heading">
            <div className="secure-label">
              <ShieldCheck size={16} aria-hidden="true" />
              {t.auth.secureLogin}
            </div>
            <h2 id="login-heading">{t.auth.loginTitle || 'Welcome back'}</h2>
            <p>{t.auth.loginSubtitle || "Access your farm's intelligent command center"}</p>
          </div>

          <form action={handleLogin} onReset={event => event.preventDefault()} className="auth-form">
            <div className="field-group">
              <label htmlFor="login-email">{t.auth.email || 'Email Address'}</label>
              <div className="input-wrap">
                <Mail size={18} />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder={t.auth.emailPlaceholder}
                  ref={emailInput}
                  required
                />
              </div>
            </div>

            <div className="field-group">
              <div className="field-label-row">
                <label htmlFor="login-password">{t.auth.password || 'Password'}</label>
                <button type="button" onClick={handlePasswordReset} disabled={resetLoading} className="reset-link">
                  {resetLoading ? t.auth.sending : t.auth.forgotPassword || 'Forgot password?'}
                </button>
              </div>
              <div className="input-wrap">
                <Lock size={18} />
                <input
                  id="login-password"
                  name="password"
                  type={passwordVisible ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder={t.auth.passwordPlaceholder}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-controls="login-password"
                  aria-label={passwordVisible ? t.auth.hidePassword : t.auth.showPassword}
                  onClick={() => setPasswordVisible((visible) => !visible)}
                >
                  {passwordVisible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
            </div>

            {errorMessage && <div className="auth-alert error" role="alert">{errorMessage}</div>}
            {success && <div className="auth-alert success" role="status">{success}</div>}

            <button type="submit" disabled={loading} className="auth-submit">
              {/* Keep translated text inside a stable element during loading changes. */}
              <span>{loading
                ? (t.auth.authenticating || 'Authenticating...')
                : (t.auth.enterDashboard || 'Enter Dashboard')}</span>
              {!loading && <LogIn size={18} />}
            </button>
          </form>

          <div className="auth-divider" />

          <button type="button" onClick={handleGoogleSignIn} disabled={googleLoading || loading || !queryReady} className="auth-submit" style={{ background: '#FFFFFF', color: '#0F4C75', border: '1px solid #BBE1FA', marginBottom: '18px' }}>
            <span>{googleLoading ? t.auth.googleConnecting : t.auth.googleContinue}</span>
          </button>

          <div className="auth-join">
            {t.auth.noAccount || "Don't have an account?"}{' '}
            {queryReady ? (
              <Link prefetch={false} href={joinHref}>{t.auth.joinUs || 'Join Us'}</Link>
            ) : <span>{t.auth.joinUs || 'Join Us'}</span>}
          </div>

          <p className="auth-footnote">
            {t.auth.secureNote || 'Securely powered by Firebase Enterprise.'}
          </p>
        </section>
      </div>

    </main>
  );
}
