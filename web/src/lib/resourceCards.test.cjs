const test = require('node:test');
const assert = require('node:assert/strict');
const { gzipSync } = require('node:zlib');
const { toResourceCards, buildResourceSearchIndex } = require('./resourceCards.ts');
for (const suffix of ['', 'ID', 'TH', 'VI']) {
  test(`compact resource cards strip body paragraphs while external search index preserves full text (${suffix || 'EN'})`, () => {
    const articles = require(`../data/resourceLibrary${suffix}.ts`)[`resourceArticles${suffix}`];
    const cards = toResourceCards(articles);
    const fullIndex = buildResourceSearchIndex(articles);
    for (let i = 0; i < articles.length; i++) {
      const article = articles[i], card = cards[i];
      for (const field of ['slug', 'title', 'description', 'section', 'label', 'image', 'tags', 'readTime', 'publishedAt']) assert.deepEqual(card[field], article[field]);
      const expectedLightSearch = [
        article.title,
        article.description,
        article.section,
        article.label,
        article.image?.alt ?? '',
        ...(article.tags ?? []),
        ...article.sections.map(section => section.heading),
      ].join(' ').toLowerCase();
      const expectedFullSearch = [
        article.title,
        article.description,
        article.section,
        article.label,
        article.image?.alt ?? '',
        ...(article.tags ?? []),
        ...article.takeaways,
        ...article.checklist,
        ...article.sections.flatMap(section => [section.heading, ...section.body]),
      ].join(' ').toLowerCase();
      assert.equal(card.searchText, expectedLightSearch);
      assert.equal(fullIndex[article.slug], expectedFullSearch);
      assert.equal(card.sections, undefined);
      assert.equal(card.checklist, undefined);
    }
    const before = gzipSync(JSON.stringify(articles)).length, after = gzipSync(JSON.stringify(cards)).length;
    assert.ok(after < before * 0.35, `${before} -> ${after}`);
    console.log(`${suffix || 'EN'} resource JSON gzip: ${before} -> ${after} bytes (${((1 - after / before) * 100).toFixed(1)}% saved)`);
  });
}
