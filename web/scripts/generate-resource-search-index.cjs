/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs');
const path = require('node:path');
require('../../scripts/register-typescript.cjs');
const { buildResourceSearchIndex } = require('../src/lib/resourceCards.ts');

const outDir = path.resolve(__dirname, '../public/search-index');
fs.mkdirSync(outDir, { recursive: true });

const locales = [
  { locale: 'en', file: '../src/data/resourceLibrary.ts', exportName: 'resourceArticles' },
  { locale: 'id', file: '../src/data/resourceLibraryID.ts', exportName: 'resourceArticlesID' },
  { locale: 'th', file: '../src/data/resourceLibraryTH.ts', exportName: 'resourceArticlesTH' },
  { locale: 'vi', file: '../src/data/resourceLibraryVI.ts', exportName: 'resourceArticlesVI' },
];

for (const { locale, file, exportName } of locales) {
  const articles = require(path.resolve(__dirname, file))[exportName];
  const index = buildResourceSearchIndex(articles);
  const outPath = path.join(outDir, `${locale}.json`);
  fs.writeFileSync(outPath, JSON.stringify(index));
}

console.log(`Generated resource search indexes for ${locales.map(l => l.locale).join(', ')}`);
