import ResourceArticlePage, { generateMetadata as articleMetadata } from "@/app/vi/resources/[slug]/page";
import { emsResourceSlug } from "@/components/landing/publicRoutes";

const articleProps = { params: Promise.resolve({ slug: emsResourceSlug }) };

export function generateMetadata() {
  return articleMetadata(articleProps);
}

export default function EmsResourcePage() {
  return <ResourceArticlePage {...articleProps} />;
}
