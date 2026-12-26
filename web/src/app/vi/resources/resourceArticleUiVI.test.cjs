/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const articlePageVI = fs.readFileSync(path.join(__dirname, '[slug]/page.tsx'), 'utf8');
const navbarVI = fs.readFileSync(path.join(__dirname, '../../../components/NavbarVI.tsx'), 'utf8');
const footerVI = fs.readFileSync(path.join(__dirname, '../../../components/FooterVI.tsx'), 'utf8');
const resourceLibraryEN = fs.readFileSync(path.join(__dirname, '../../../data/resourceLibrary.ts'), 'utf8');
const importedEnglishArticles = [...resourceLibraryEN.matchAll(/from "\.\/(en_articles\/[^"]+)"/g)]
  .map(([, file]) => fs.readFileSync(path.join(__dirname, '../../../data', file + '.ts'), 'utf8'));
const resourceLibraryVI = fs.readFileSync(path.join(__dirname, '../../../data/resourceLibraryVI.ts'), 'utf8');

test('Vietnamese resource library has exact slug parity with English resource library', () => {
  const enSlugs = [...[resourceLibraryEN, ...importedEnglishArticles].join("\n").matchAll(/slug:\s*"([^"]+)"/g)].map(m => m[1]);
  
  const viArticlesDir = path.join(__dirname, '../../../data/vi_articles');
  const viArticleFiles = fs.readdirSync(viArticlesDir).filter(f => f.endsWith('.ts') && f !== 'metadata.ts');
  const viSlugsMap = new Map();
  viArticleFiles.forEach(file => {
    const content = fs.readFileSync(path.join(viArticlesDir, file), 'utf8');
    const match = content.match(/slug:\s*"([^"]+)"/);
    if (match) {
      viSlugsMap.set(match[1], true);
    }
  });

  assert.deepEqual([...viSlugsMap.keys()].sort(), enSlugs.sort());

  assert.match(resourceLibraryVI, /export const resourceArticlesVI: ResourceArticle\[\] = \[/);
});

test('Vietnamese wide resource tables stay inside a labelled horizontal scroller', () => {
  assert.match(articlePageVI, /className="resource-article-content"/);
  assert.match(articlePageVI, /className="resource-table-frame"/);
  assert.match(articlePageVI, /className="resource-table-scroll-hint"/);
  assert.match(articlePageVI, /className="resource-table-scroll"/);
  assert.match(articlePageVI, /role="region"/);
  assert.match(articlePageVI, /tabIndex=\{section\.table\.compact \? undefined : 0\}/);
  assert.match(articlePageVI, /aria-label=\{section\.table\.compact \? section\.table\.caption : `Bảng \$\{section\.heading\}, cuộn ngang để xem toàn bộ các cột`\}/);
});

test('Vietnamese resource page supports inline markdown links in tables and content', () => {
  assert.match(articlePageVI, /import \{ renderInlineLinks \} from "@\/components\/renderInlineLinks"/);
  assert.match(articlePageVI, /\{renderInlineLinks\(cell\)\}/);
  assert.match(articlePageVI, /\{renderInlineLinks\(paragraph\)\}/);
  assert.match(articlePageVI, /\{renderInlineLinks\(item\)\}/);
});

test('Vietnamese resource articles place author & editorial review at bottom of article before related pages', () => {
  const sourcesIdx = articlePageVI.indexOf('Tài liệu tham khảo học thuật');
  const authorIdx = articlePageVI.indexOf('id="article-editorial-details"');
  const relatedIdx = articlePageVI.indexOf('Nội dung liên quan trong Shrimply');

  assert.ok(sourcesIdx !== -1, 'Sources section exists in Vietnamese article page');
  assert.ok(authorIdx !== -1, 'Author and review status section exists in Vietnamese article page');
  assert.ok(relatedIdx !== -1, 'Related Shrimply Pages section exists in Vietnamese article page');
  assert.ok(authorIdx > sourcesIdx, 'Author section must be located after sources');
  assert.ok(authorIdx < relatedIdx, 'Author section must be located before related pages');
});

test('Vietnamese navbar and footer include Cẩm nang resources links', () => {
  assert.match(navbarVI, /href:\s*["']\/vi\/resources["']/);
  assert.match(navbarVI, /label:\s*["']Cẩm nang["']/);
  assert.match(footerVI, /href:\s*["']\/vi\/resources["']/);
});

test('localized articles pass the actual translation paths to the navbar', () => {
  assert.match(articlePageVI, /<NavbarVI articlePaths=\{resourceLanguagePaths\(article.slug\)\}/);
});
