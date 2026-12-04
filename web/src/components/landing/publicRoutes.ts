export const LANDING_LOCALES = ['en', 'id', 'th', 'vi'] as const;
export type LandingLocale = typeof LANDING_LOCALES[number];

export const emsResourceSlug = 'ems-ahpnd-vibrio-udang-vaname';
const emsLocalePrefixes = { vi: 'v', th: 't' } as const;

export function resourceArticlePath(locale: LandingLocale, slug: string) {
  const prefix = slug === emsResourceSlug && (locale === 'vi' || locale === 'th')
    ? emsLocalePrefixes[locale]
    : locale;
  return `${locale === 'en' ? '' : `/${prefix}`}/resources/${slug}`;
}

export function localeFromPathname(pathname: string | null): LandingLocale {
  const segments = pathname?.split('/').filter(Boolean) ?? [];
  const [firstSegment, section, slug] = segments;
  if (segments.length === 3 && section === 'resources' && slug === emsResourceSlug) {
    if (firstSegment === emsLocalePrefixes.vi) return 'vi';
    if (firstSegment === emsLocalePrefixes.th) return 'th';
  }
  return LANDING_LOCALES.find(locale => locale === firstSegment) ?? 'en';
}

export function authEntryPath(path: '/auth' | '/auth/join', language?: string | null, token?: string) {
  const params = new URLSearchParams();
  if (language) params.set('lang', language);
  if (token) params.set('token', token);
  return params.size ? `${path}?${params}` : path;
}

const PUBLIC_PAGES = new Set([
  '/', '/about', '/how-it-works', '/orson', '/download', '/tools',
  '/shrimp-farm-management-software', '/vannamei-shrimp-farming-app',
  '/pricing',
]);
const ENGLISH_ONLY_FEATURES = new Map([
  ['/shrimp-feed-management-software', '/features/feed-inventory'],
  ['/shrimp-water-quality-monitoring-software', '/features/water-quality-monitoring'],
  ['/shrimp-growth-sampling-software', '/features/growth-sampling'],
]);

export function isEnglishOnlyFeaturePage(path: string) {
  return ENGLISH_ONLY_FEATURES.has(path);
}

const FEATURES = new Set([
  'shrimp-harvest-tracking', 'disease-alerts', 'feed-inventory', 'feed-management',
  'growth-sampling', 'water-quality-monitoring', 'shrimp-farm-finance',
]);

export function publicThemeRoute(pathname: string | null) {
  if (!pathname) return null;
  const segments = pathname.split('/').filter(Boolean);
  const locale = localeFromPathname(pathname);
  if (locale !== 'en') segments.shift();
  const path = `/${segments.join('/')}`;
  const isPublic = (PUBLIC_PAGES.has(path) && (
    (path !== '/tools' && path !== '/pricing') || locale === 'en' || locale === 'id'
  ))
    || (locale === 'en' && isEnglishOnlyFeaturePage(path))
    || (segments.length === 2 && segments[0] === 'features' && FEATURES.has(segments[1]))
    || (path === '/resources' || (segments.length === 2 && segments[0] === 'resources'))
    || (locale === 'en' && (path === '/auth' || path === '/auth/join'));
  return isPublic ? { locale, page: segments[0] || 'home', path } : null;
}

export function landingPath(locale: LandingLocale, path: string) {
  if (path === '/resources' || path.startsWith('/auth')) return path;
  return locale === 'en' ? path : `/${locale}${path === '/' ? '' : path}`;
}

export type PublicLanguagePaths = Partial<Record<LandingLocale, string>>;

export function publicLanguageOptions(
  pathname: string | null,
  articlePaths?: PublicLanguagePaths,
): { locale: LandingLocale; paths: PublicLanguagePaths } {
  const route = publicThemeRoute(pathname);
  if (!route) return { locale: 'en', paths: {} };

  const { locale, path } = route;
  if (path.startsWith('/resources/')) {
    return { locale, paths: articlePaths ?? {} };
  }

  const paths: PublicLanguagePaths = {};
  for (const target of LANDING_LOCALES) {
    const equivalent = target !== 'en' ? ENGLISH_ONLY_FEATURES.get(path) ?? path : path;
    const href = equivalent === '/resources' && target !== 'en' ? `/${target}/resources` : landingPath(target, equivalent);
    if (publicThemeRoute(href)?.locale === target) paths[target] = href;
  }
  return { locale, paths };
}
