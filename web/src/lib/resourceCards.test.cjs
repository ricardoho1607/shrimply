const test = require('node:test');
const assert = require('node:assert/strict');
const { gzipSync } = require('node:zlib');
const { toResourceCards } = require('./resourceCards.ts');
for (const suffix of ['', 'ID', 'TH', 'VI']) {
  test(`compact resource cards preserve all display and exact search text (${suffix || 'EN'})`, () => {
    const articles = require(`../data/resourceLibrary${suffix}.ts`)[`resourceArticles${suffix}`];
    const cards = toResourceCards(articles);
    for (let i = 0; i < articles.length; i++) {
      const article = articles[i], card = cards[i];
      for (const field of ['slug', 'title', 'description', 'section', 'label', 'image', 'tags', 'readTime', 'publishedAt']) assert.deepEqual(card[field], article[field]);
      const oldSearch = [article.title, article.description, article.section, article.label, article.image?.alt ?? '', ...(article.tags ?? []), ...article.takeaways, ...article.checklist, ...article.sections.flatMap(section => [section.heading, ...section.body])].join(' ').toLowerCase();
      assert.equal(card.searchText, oldSearch);
      assert.equal(card.sections, undefined);
      assert.equal(card.checklist, undefined);
    }
    const before = gzipSync(JSON.stringify(articles)).length, after = gzipSync(JSON.stringify(cards)).length;
    assert.ok(after < before * 0.7, `${before} -> ${after}`);
    console.log(`${suffix || 'EN'} resource JSON gzip: ${before} -> ${after} bytes (${((1 - after / before) * 100).toFixed(1)}% saved)`);
  });
}
