import type { ResourceArticle } from '../data/resourceLibrary';

export type ResourceCard = Pick<ResourceArticle, 'slug' | 'title' | 'description' | 'section' | 'label' | 'image' | 'tags' | 'readTime' | 'publishedAt'> & { searchText: string };

/** Lightweight card search text kept in initial HTML (title, description, section, tags, headings). */
export function toResourceCards(articles: ResourceArticle[]): ResourceCard[] {
  return articles.map(article => ({
    slug: article.slug, title: article.title, description: article.description,
    section: article.section, label: article.label, image: article.image,
    tags: article.tags, readTime: article.readTime, publishedAt: article.publishedAt,
    searchText: [
      article.title,
      article.description,
      article.section,
      article.label,
      article.image?.alt ?? '',
      ...(article.tags ?? []),
      ...article.sections.map(section => section.heading),
    ].join(' ').toLowerCase(),
  }));
}

/** Full-text search index emitted to /public/search-index/{locale}.json and loaded lazily on search. */
export function buildResourceSearchIndex(articles: ResourceArticle[]): Record<string, string> {
  const index: Record<string, string> = {};
  for (const article of articles) {
    index[article.slug] = [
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
  }
  return index;
}
