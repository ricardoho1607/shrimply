const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const articlePage = fs.readFileSync(path.join(__dirname, '[slug]/page.tsx'), 'utf8');
const globalStyles = fs.readFileSync(path.join(__dirname, '../globals.css'), 'utf8');
const resourceLibrary = fs.readFileSync(path.join(__dirname, '../../data/resourceLibrary.ts'), 'utf8');

test('wide resource tables stay inside a labelled horizontal scroller', () => {
  assert.match(articlePage, /className="resource-article-content"/);
  assert.match(articlePage, /className="resource-table-frame"/);
  assert.match(articlePage, /className="resource-table-scroll-hint"/);
  assert.match(articlePage, /className="resource-table-scroll"/);
  assert.match(articlePage, /role="region"/);
  assert.match(articlePage, /tabIndex=\{section\.table\.compact \? undefined : 0\}/);
  assert.match(articlePage, /aria-label=\{section\.table\.compact \? section\.table\.caption : `\$\{section\.heading\} table, scroll horizontally to see all columns`\}/);

  assert.match(globalStyles, /\.resource-article-content\s*\{[^}]*min-width:\s*0;/s);
  assert.match(globalStyles, /\.resource-table-frame\s*\{[^}]*min-width:\s*0;[^}]*max-width:\s*100%;/s);
  assert.match(globalStyles, /\.resource-table-scroll\s*\{[^}]*width:\s*100%;[^}]*min-width:\s*0;[^}]*overflow-x:\s*auto;[^}]*scrollbar-gutter:\s*stable;/s);
  assert.match(globalStyles, /\.resource-table-scroll::-webkit-scrollbar\s*\{[^}]*height:\s*10px;/s);
});

test('resource page supports inline markdown links in tables and content', () => {
  assert.match(articlePage, /import \{ renderInlineLinks \} from "@\/components\/renderInlineLinks"/);
  assert.match(articlePage, /\{renderInlineLinks\(cell\)\}/);
  assert.match(articlePage, /\{renderInlineLinks\(paragraph\)\}/);
  assert.match(articlePage, /\{renderInlineLinks\(item\)\}/);
});

test('article links keep surrounding text and open external sites in a separate tab', () => {
  const ts = require('typescript');
  const { renderToStaticMarkup } = require('react-dom/server');
  const source = fs.readFileSync(path.join(__dirname, '../../components/renderInlineLinks.tsx'), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  });
  const links = {};
  new Function('exports', 'require', outputText)(links, require);
  const html = renderToStaticMarkup(links.renderInlineLinks('See [one](/resources) or [two](https://example.org) now.'));
  assert.equal(html.replace(/<[^>]*>/g, ''), 'See one or two now.');
  assert.match(html, /<a [^>]*href="\/resources"[^>]*>one<\/a>/);
  assert.match(html, /<a href="https:\/\/example\.org" target="_blank" rel="noopener noreferrer"[^>]*>two<\/a>/);
});

test('Vannamei water-quality guide uses contextual ranges and a dedicated image', () => {
  const start = resourceLibrary.indexOf('slug: "vannamei-water-quality-parameters"');
  const end = resourceLibrary.indexOf('slug: "shrimp-pond-water-colour-algae"', start);
  assert.ok(start >= 0 && end > start);
  const guide = resourceLibrary.slice(start, end);
  const imagePath = '/resources/images/vannamei-water-quality-topic-19.webp';
  assert.ok(guide.includes(imagePath));
  assert.ok(fs.existsSync(path.join(__dirname, '../../../public', imagePath)));
  assert.match(guide, /10 to 25 ppt as a growth reference/);
  assert.match(guide, /5 to 35 ppt can support grow-out if your shrimp are acclimated/);
  assert.match(guide, /Risk changes with shrimp size, temperature, salinity and exposure time/);
  assert.doesNotMatch(guide, /Shrimply automatically calculates toxic un-ionized NH₃/);
  assert.doesNotMatch(guide, /molasses \(5–10 kg\/ha\)/);
});

test('resource articles place author & editorial review at bottom of article before related pages', () => {
  const sourcesIdx = articlePage.indexOf('Sources and Further Reading');
  const authorIdx = articlePage.indexOf('id="article-editorial-details"');
  const relatedIdx = articlePage.indexOf('Related Shrimply Pages');

  assert.ok(sourcesIdx !== -1, 'Sources section exists');
  assert.ok(authorIdx !== -1, 'Author and review status section exists');
  assert.ok(relatedIdx !== -1, 'Related Shrimply Pages section exists');
  assert.ok(authorIdx > sourcesIdx, 'Author section must be located after sources');
  assert.ok(authorIdx < relatedIdx, 'Author section must be located before related pages');
});


test('updated farm guides link to each localised aeration guide by its canonical slug', () => {
  const data = path.join(__dirname, '../../data');
  const slug = fs.readFileSync(path.join(data, 'aerationResource.ts'), 'utf8').match(/slug: "([^"]+)"/)?.[1];
  assert.ok(slug);
  for (const [locale, name] of [
    ['id', 'shrimp-cycle-planning'],
    ['th', 'shrimp-cycle-planning'],
    ['vi', 'shrimp-cycle-planning'],
    ['id', 'shrimp-farm-cogs'],
  ]) {
    const content = fs.readFileSync(path.join(data, locale + '_articles', name + '.ts'), 'utf8');
    assert.ok(fs.existsSync(path.join(data, locale + '_articles', slug + '.ts')), locale + ' guide exists');
    assert.ok(content.includes('(/' + locale + '/resources/' + slug + ')'), name + ' links to the localised guide');
    assert.doesNotMatch(content, /(?:1 HP|1 แรงม้า)[^".]{0,65}400[–-]500/, name + ' does not reinstate the retired aeration sizing rule');
  }
  assert.ok(fs.existsSync(path.join(data, 'en_articles', slug + '.ts')), 'English guide exists');
});
