"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { rememberInvite, syncInvite } from "@/lib/referralInvite";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { LanguageCurrencySync } from "@/contexts/LanguageCurrencySync";
import { LanguageProvider } from "@/contexts/LanguageContext";
import AppDialogHost from './AppDialogHost';

function ReferralInvite() {
  const { user } = useAuth();
  const pathname = usePathname();
  useEffect(() => {
    if (pathname === '/auth/join') rememberInvite(new URLSearchParams(window.location.search).get('ref'));
    if (user?.uid) void syncInvite().catch(() => { /* Retry when billing opens. */ });
  }, [pathname, user?.uid]);
  return null;
}

export default function AppProviders({ children }: { children: ReactNode }) {
  return (
    <LanguageProvider>
      <AuthProvider>
        <ReferralInvite />
        <CurrencyProvider>
          <LanguageCurrencySync />
          {children}
          <AppDialogHost />
        </CurrencyProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
