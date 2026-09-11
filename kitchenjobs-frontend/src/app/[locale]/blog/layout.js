import PublicPageStructuredData from "@/components/seo/PublicPageStructuredData";
import { normalizeLocale } from "@/i18n/localeRegistry";
import { publicPageMetadata } from "@/lib/publicPageSeo";

export const generateMetadata = ({ params }) => publicPageMetadata("blog", params);

export default async function BlogLayout({ children, params }) {
  const locale = normalizeLocale((await params).locale);
  return <><PublicPageStructuredData page="blog" locale={locale} />{children}</>;
}
