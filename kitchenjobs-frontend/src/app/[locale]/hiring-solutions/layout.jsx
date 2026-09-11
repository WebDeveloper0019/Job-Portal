import { publicPageMetadata } from "@/lib/publicPageSeo";
import PublicPageStructuredData from "@/components/seo/PublicPageStructuredData";
import { normalizeLocale } from "@/i18n/localeRegistry";

export const generateMetadata = ({ params }) => publicPageMetadata("hiring-solutions", params);

export default async function PublicPageLayout({ children, params }) {
  const locale = normalizeLocale((await params).locale);
  return <><PublicPageStructuredData page="hiring-solutions" locale={locale} />{children}</>;
}
