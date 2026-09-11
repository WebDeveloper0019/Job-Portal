import { blogPostMetadata, blogPostStructuredData, getPublicBlogSeoData } from "@/lib/publicContentSeo";
import { serializeStructuredData } from "@/lib/publicOpportunitySeo";

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  return blogPostMetadata({ data: await getPublicBlogSeoData(slug, locale), slug, locale });
}

export default async function BlogPostLayout({ children, params }) {
  const { locale, slug } = await params;
  const structuredData = blogPostStructuredData({ data: await getPublicBlogSeoData(slug, locale), slug, locale });
  return <>{structuredData ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(structuredData) }} /> : null}{children}</>;
}
