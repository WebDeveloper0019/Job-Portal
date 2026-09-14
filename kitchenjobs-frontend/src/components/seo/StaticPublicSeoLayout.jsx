import PublicPageStructuredData from "@/components/seo/PublicPageStructuredData";

export default async function StaticPublicSeoLayout({ children, params, page }) {
  const { locale } = await params;
  return <><PublicPageStructuredData page={page} locale={locale} />{children}</>;
}
