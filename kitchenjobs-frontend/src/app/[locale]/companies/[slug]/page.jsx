import CompanyDetailPage from "@/app/companies/[slug]/page";
import { getPublicCompanySeoData } from "@/lib/publicContentSeo";

export default async function Page({ params }) {
  const resolved = await params;
  const initialData = await getPublicCompanySeoData(resolved.slug, resolved.locale);
  return <CompanyDetailPage params={params} initialData={initialData} />;
}
