import CompaniesPage from "@/app/companies/page";
import PublicPageStructuredData from "@/components/seo/PublicPageStructuredData";
import { getPublicListing } from "@/lib/publicListingData";
import { publicPageMetadata } from "@/lib/publicPageSeo";
import { normalizeLocale } from "@/i18n/localeRegistry";

export const generateMetadata = ({ params }) => publicPageMetadata("companies", params);

export default async function Page({ params, searchParams }) {
  const locale = normalizeLocale((await params).locale);
  const search = await searchParams;
  const initialData = Object.keys(search || {}).length ? null : await getPublicListing("companies", new URLSearchParams({ limit: "24", activelyHiring: "true", language: locale }));
  return <><PublicPageStructuredData page="companies" locale={locale} /><CompaniesPage initialData={initialData} /></>;
}
