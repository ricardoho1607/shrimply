import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import postcss from 'postcss';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const compiled = ts.transpileModule(fs.readFileSync(path.join(__dirname, 'publicRoutes.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const exportsObject = {};
new Function('exports', compiled)(exportsObject);
const { publicThemeRoute, landingPath, publicLanguageOptions, authEntryPath, resourceArticlePath, emsResourceSlug } = exportsObject;
const app = path.resolve(__dirname, '../../app');

function pages(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? pages(file) : entry.name === 'page.tsx' ? [file] : [];
  });
}

const pageRoutes = new Set(pages(app).map(file =>
  '/' + path.relative(app, path.dirname(file)).split(path.sep)
    .filter(segment => segment && !segment.startsWith('(')).join('/'),
));

test('every existing public page opts in, while every application page stays outside the theme', () => {
  for (const route of pageRoutes) {
    const protectedPage = /^\/(dashboard|setup|admin|roleselection)(\/|$)/.test(route);
    const independentlyStyled = route === '/auth/verify';
    assert.equal(Boolean(publicThemeRoute(route)), !protectedPage && !independentlyStyled, route);
  }
  for (const route of [null, '/dashboard-copy', '/auth/settings', '/id/auth', '/unknown', '/features/unknown']) {
    assert.equal(publicThemeRoute(route), null, String(route));
  }
});

test('static language options only point to an existing page in the requested language', () => {
  for (const route of pageRoutes) {
    if (!publicThemeRoute(route) || route.includes('[') || route.startsWith('/auth')) continue;
    const { locale, paths } = publicLanguageOptions(route);
    assert.equal(paths[locale], route);
    for (const [language, target] of Object.entries(paths)) {
      assert.ok(pageRoutes.has(target), `${route} → ${target}`);
      assert.equal(publicThemeRoute(target)?.locale, language);
    }
  }
  for (const [software, feature] of [
    ['shrimp-feed-management-software', 'feed-inventory'],
    ['shrimp-water-quality-monitoring-software', 'water-quality-monitoring'],
    ['shrimp-growth-sampling-software', 'growth-sampling'],
  ]) {
    const { paths } = publicLanguageOptions(`/${software}`);
    for (const language of ['id', 'th', 'vi']) {
      assert.equal(paths[language], `/${language}/features/${feature}`);
    }
  }
});

test('an article only offers the translations present in its catalogue', () => {
  const paths = { en: '/resources/example', id: '/id/resources/example' };
  assert.deepEqual(publicLanguageOptions('/id/resources/example', paths), { locale: 'id', paths });
  assert.deepEqual(publicLanguageOptions('/resources/example').paths, {});
});

test('the EMS article offers all four translations at their canonical paths', () => {
  const path = `/resources/${emsResourceSlug}`;
  const paths = { en: path, id: `/id${path}`, th: `/th${path}`, vi: `/vi${path}` };

  for (const [locale, route] of Object.entries(paths)) {
    assert.equal(resourceArticlePath(locale, emsResourceSlug), route);
    assert.deepEqual(publicLanguageOptions(route, paths), { locale, paths });
    assert.ok(pageRoutes.has(route.replace(emsResourceSlug, '[slug]')));
  }
});

test('auth links preserve the chosen language and encode the invite token', () => {
  const url = new URL(authEntryPath('/auth/join', 'th', 'token with + and &'), 'https://example.test');
  assert.equal(url.pathname, '/auth/join');
  assert.equal(url.searchParams.get('lang'), 'th');
  assert.equal(url.searchParams.get('token'), 'token with + and &');
  assert.equal(authEntryPath('/auth'), '/auth');
});

test('localized calls to action retain real marketing and shared authentication routes', () => {
  for (const locale of ['en', 'id', 'th', 'vi']) {
    const copy = JSON.parse(fs.readFileSync(path.join(__dirname, `${locale}.json`), 'utf8'));
    for (const target of [...copy.capabilities.map(item => item.path), ...copy.features.map(item => `/features/${item.path}`), '/orson', '/how-it-works', '/']) {
      const route = landingPath(locale, target);
      assert.equal(publicThemeRoute(route)?.locale, locale, route);
    }
    assert.equal(landingPath(locale, '/auth/join'), '/auth/join');
    assert.equal(landingPath(locale, '/resources'), '/resources');
    assert.equal(copy.features.length, 4);
    assert.equal(copy.pondFocus.length, 3);
    assert.ok(copy.orsonIntro.includes('frontier'));
  }
});

test('theme styles cannot select signed-in application elements', () => {
  for (const file of ['public-theme.css', 'ocean-home.css', 'product-pages.css']) {
    postcss.parse(fs.readFileSync(path.join(__dirname, file), 'utf8')).walkRules(rule => {
      if (rule.parent.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return;
      for (const selector of rule.selectors) {
        assert.match(selector, /^(?:\.ocean-(?:home|theme)(?=[\s.:#\[>+~]|$)|(?:html|body):has\(\.ocean-theme\))/, `${file}: ${selector}`);
      }
    });
  }
});

test('feature showcase advances with page scroll and has no clickable menu tabs', () => {
  const showcase = fs.readFileSync(path.join(__dirname, 'FeatureShowcase.tsx'), 'utf8');

  assert.match(showcase, /className="feature-scroll-stage"/);
  assert.match(showcase, /addEventListener\('scroll'/);
  assert.doesNotMatch(showcase, /feature-scroll-menu/);
  assert.doesNotMatch(showcase, /role="tab(?:list)?"/);
  assert.doesNotMatch(showcase, /className="feature-tab"/);
});

test('the feature stage stays pinned on phones and short screens', () => {
  const css = postcss.parse(fs.readFileSync(path.join(__dirname, 'ocean-home.css'), 'utf8'));
  const positions = [];
  css.walkRules(rule => {
    if (rule.selectors.includes('.ocean-home .feature-scroll-stage')) {
      rule.walkDecls('position', decl => positions.push(decl.value));
    }
  });
  assert.deepEqual([...new Set(positions)], ['sticky']);
});

test('referral pages use localized downloads and follow pricing in each homepage menu', () => {
  const paths = { en: '/earn', id: '/id/earn' };
  for (const [locale, route] of Object.entries(paths)) {
    assert.deepEqual(publicLanguageOptions(route), { locale, paths });
    const pdf = locale === 'id' ? 'komisi-shrimply' : 'earn-with-shrimply';
    const file = fs.readFileSync(path.join(__dirname, '../../../public/pdf', pdf + '.pdf'));
    assert.equal(file.toString('ascii', 0, 5), '%PDF-');
    assert.ok(fs.existsSync(path.join(__dirname, '../../../public/assets', 'earn-' + locale + '.jpg')));
  }
  for (const suffix of ['', 'ID', 'TH', 'VI']) {
    const navbar = fs.readFileSync(path.join(__dirname, '..', 'Navbar' + suffix + '.tsx'), 'utf8');
    const prefix = suffix === 'ID' ? '/id' : '';
    const links = [...navbar.split('export default')[0].matchAll(/href: '([^']+)'/g)].map(match => match[1]);
    assert.equal(links[links.indexOf(prefix + '/pricing') + 1], prefix + '/earn');
  }
});
