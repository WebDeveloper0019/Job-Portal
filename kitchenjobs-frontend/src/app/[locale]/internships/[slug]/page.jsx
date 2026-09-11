import InternshipDetailsPage from "@/app/internships/[slug]/page";
import { getPublicOpportunity } from "@/lib/publicOpportunitySeo";

export default async function Page({ params }) {
  const { locale, slug } = await params;
  const initialInternship = await getPublicOpportunity(slug, locale);
  return <InternshipDetailsPage initialInternship={initialInternship} />;
}
