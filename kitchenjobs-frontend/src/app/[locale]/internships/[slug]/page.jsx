import InternshipDetailsPage from "@/app/internships/[slug]/page";
import { getPublicOpportunity } from "@/lib/publicOpportunitySeo";
import { notFound } from "next/navigation";

export default async function Page({ params }) {
  const { locale, slug } = await params;
  const initialInternship = await getPublicOpportunity(slug, locale);
  if (!initialInternship || initialInternship.type !== "Internship") notFound();
  return <InternshipDetailsPage initialInternship={initialInternship} />;
}
