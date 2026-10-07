import JobDetailsPage from "@/app/jobs/[slug]/page";
import { getPublicOpportunity } from "@/lib/publicOpportunitySeo";
import { notFound } from "next/navigation";

export default async function Page({ params }) {
  const { locale, slug } = await params;
  const initialJob = await getPublicOpportunity(slug, locale);
  if (!initialJob || initialJob.type === "Internship") notFound();
  return <JobDetailsPage initialJob={initialJob} />;
}
