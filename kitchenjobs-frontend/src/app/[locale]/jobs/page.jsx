import JobsPage from "@/app/jobs/page";
import PublicPageStructuredData from "@/components/seo/PublicPageStructuredData";
import { getPublicListing } from "@/lib/publicListingData";
import { normalizeLocale } from "@/i18n/localeRegistry";
import { publicAlternates } from "@/lib/publicPageSeo";
import { getIndexableJobLanding } from "@/lib/opportunityLandingSeo";

export async function generateMetadata({ params, searchParams }) {
  const locale = normalizeLocale((await params).locale);
  const query = await searchParams;
  const prettyPath = String(query?.prettyPath || "");
  const landing = getIndexableJobLanding(prettyPath);
  if (landing) {
    const listingParams = new URLSearchParams(landing.apiParams);
    listingParams.set("limit", "1");
    listingParams.set("language", locale);
    const listing = await getPublicListing("jobs", listingParams);
    if (listing?.jobs?.length) {
      return {
        title: `${landing.heading} | KitchenJobs.in`,
        description: landing.description,
        alternates: publicAlternates(prettyPath, locale),
        robots: { index: true, follow: true },
      };
    }
  }
  return Object.keys(query || {}).length ? { robots: { index: false, follow: true } } : {};
}

export default async function Page({ params, searchParams }) {
  const locale = normalizeLocale((await params).locale);
  const search = await searchParams;
  const landing = getIndexableJobLanding(String(search?.prettyPath || ""));
  const listingParams = landing ? new URLSearchParams(landing.apiParams) : new URLSearchParams({ limit: "20", sort: "latest", opportunityType: "jobs", jobType: "full_time,part_time,contract,freelance,temporary" });
  listingParams.set("language", locale);
  const initialData = landing || !Object.keys(search || {}).length ? await getPublicListing("jobs", listingParams) : null;
  return <><PublicPageStructuredData page="jobs" locale={locale} /><JobsPage initialData={initialData} landingTitle={landing?.heading} landingDescription={landing?.description} /></>;
}
