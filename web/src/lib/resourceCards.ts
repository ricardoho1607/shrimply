import type { ResourceArticle } from '../data/resourceLibrary';

export type ResourceCard = Pick<ResourceArticle, 'slug' | 'title' | 'description' | 'section' | 'label' | 'image' | 'tags' | 'readTime' | 'publishedAt'> & { searchText: string };

/** Build on the server so full article bodies never cross the client boundary. */
export function toResourceCards(articles: ResourceArticle[]): ResourceCard[] {
  return articles.map(article => ({
    slug: article.slug, title: article.title, description: article.description,
    section: article.section, label: article.label, image: article.image,
    tags: article.tags, readTime: article.readTime, publishedAt: article.publishedAt,
    searchText: [article.title, article.description, article.section, article.label,
      article.image?.alt ?? '', ...(article.tags ?? []), ...article.takeaways,
      ...article.checklist, ...article.sections.flatMap(section => [section.heading, ...section.body]),
    ].join(' ').toLowerCase(),
  }));
}
