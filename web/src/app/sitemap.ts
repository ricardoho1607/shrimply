import type { MetadataRoute } from "next";
import { canonicalUrl, sitemapPages } from "@/config/seo";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const billingPages = ['/pricing', '/id/pricing'].map(path => ({ path, priority: 0.9, changeFrequency: 'monthly' as const, lastModified: '2026-09-09' }));
  const referralPages = ['/earn', '/id/earn'].map(path => ({ path, priority: 0.8, changeFrequency: 'monthly' as const, lastModified: '2026-12-22' }));
  const legalPages = [{ path: '/privacy', priority: 0.5, changeFrequency: 'monthly' as const, lastModified: '2026-09-11' }];
  const toolPages = ['/tools', '/id/tools'].map(path => ({ path, priority: 0.9, changeFrequency: 'monthly' as const, lastModified: '2026-10-27' }));
  return [...sitemapPages, ...billingPages, ...referralPages, ...legalPages, ...toolPages].map(({ path, priority, changeFrequency, lastModified }) => ({
    url: canonicalUrl(path),
    lastModified: new Date(lastModified),
    changeFrequency,
    priority,
  }));
}
