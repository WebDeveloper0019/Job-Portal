import InternshipsPage from "@/app/internships/page";
import PublicPageStructuredData from "@/components/seo/PublicPageStructuredData";
import { normalizeLocale } from "@/i18n/localeRegistry";
import { getPublicListing } from "@/lib/publicListingData";

export default async function Page({ params, searchParams }) {
  const locale = normalizeLocale((await params).locale);
  const search = await searchParams;
  const initialData = Object.keys(search || {}).length
    ? null
    : await getPublicListing("jobs", new URLSearchParams({
        limit: "20",
        sort: "latest",
        opportunityType: "internships",
        jobType: "internship",
        language: locale,
      }));

  return (
    <>
      <PublicPageStructuredData page="internships" locale={locale} />
      <InternshipsPage initialData={initialData} />
    </>
  );
}
