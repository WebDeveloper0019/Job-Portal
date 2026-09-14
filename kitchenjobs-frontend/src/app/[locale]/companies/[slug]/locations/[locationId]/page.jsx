import CompanyLocationPage from "@/app/companies/[slug]/locations/[locationId]/page";
import { getPublicCompanyOutletSeoData } from "@/lib/publicContentSeo";

export default async function Page({ params }) {
  const resolved = await params;
  const initialData = await getPublicCompanyOutletSeoData(resolved.slug, resolved.locationId, resolved.locale);
  return <CompanyLocationPage params={params} initialData={initialData} />;
}
