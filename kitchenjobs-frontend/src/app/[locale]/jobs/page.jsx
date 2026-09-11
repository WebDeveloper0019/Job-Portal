import JobsPage from "@/app/jobs/page";
import PublicPageStructuredData from "@/components/seo/PublicPageStructuredData";
import { getPublicListing } from "@/lib/publicListingData";
import { normalizeLocale } from "@/i18n/localeRegistry";

export default async function Page({ params, searchParams }) {
  const locale = normalizeLocale((await params).locale);
  const search = await searchParams;
  const initialData = Object.keys(search || {}).length ? null : await getPublicListing("jobs", new URLSearchParams({ limit: "20", sort: "latest", opportunityType: "jobs", jobType: "full_time,part_time,contract,freelance,temporary", language: locale }));
  return <><PublicPageStructuredData page="jobs" locale={locale} /><JobsPage initialData={initialData} /></>;
}
