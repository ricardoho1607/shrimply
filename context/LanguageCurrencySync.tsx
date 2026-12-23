// context/LanguageCurrencySync.tsx
// This component syncs currency with language changes when auto-sync is enabled
import { useEffect } from 'react';
import { useLanguage } from './LanguageContext';
import { useCurrency } from './CurrencyContext';

export const LanguageCurrencySync = ({ children }: { children: React.ReactNode }) => {
  const { currentLanguage, isLanguageLoaded } = useLanguage();
  const { syncCurrencyWithLanguage, isCurrencyLoaded } = useCurrency();

  useEffect(() => {
    if (!isLanguageLoaded || !isCurrencyLoaded) return;
    // Sync currency when language changes
    void syncCurrencyWithLanguage(currentLanguage);
  }, [currentLanguage, isLanguageLoaded, isCurrencyLoaded, syncCurrencyWithLanguage]);

  return <>{children}</>;
};
