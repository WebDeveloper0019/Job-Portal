import JobDetailsPage from "@/app/jobs/[slug]/page";
import { getPublicOpportunity } from "@/lib/publicOpportunitySeo";
import { notFound } from "next/navigation";
import OpportunityNotFound from "@/components/jobs/OpportunityNotFound";

export default async function Page({ params }) {
  const { locale, slug } = await params;
  const initialJob = await getPublicOpportunity(slug, locale);
  if (!initialJob || initialJob.jobType === "internship") notFound();
  if (initialJob.isArchived) {
    return <OpportunityNotFound type="job" archived={initialJob} similar={initialJob.similar || []} />;
  }
  return <JobDetailsPage initialJob={initialJob} />;
}
