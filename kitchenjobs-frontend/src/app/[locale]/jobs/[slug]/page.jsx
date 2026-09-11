import JobDetailsPage from "@/app/jobs/[slug]/page";
import { getPublicOpportunity } from "@/lib/publicOpportunitySeo";

export default async function Page({ params }) {
  const { locale, slug } = await params;
  const initialJob = await getPublicOpportunity(slug, locale);
  return <JobDetailsPage initialJob={initialJob} />;
}
