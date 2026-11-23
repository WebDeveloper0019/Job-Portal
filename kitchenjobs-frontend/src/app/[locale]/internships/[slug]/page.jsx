import InternshipDetailsPage from "@/app/internships/[slug]/page";
import { getPublicOpportunity } from "@/lib/publicOpportunitySeo";
import { notFound } from "next/navigation";
import OpportunityNotFound from "@/components/jobs/OpportunityNotFound";

export default async function Page({ params }) {
  const { locale, slug } = await params;
  const initialInternship = await getPublicOpportunity(slug, locale);
  if (!initialInternship || initialInternship.jobType !== "internship") notFound();
  if (initialInternship.isArchived) {
    return <OpportunityNotFound type="internship" archived={initialInternship} similar={initialInternship.similar || []} />;
  }
  return <InternshipDetailsPage initialInternship={initialInternship} />;
}
