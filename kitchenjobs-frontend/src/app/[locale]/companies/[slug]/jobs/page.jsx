import CompanyJobsPage from "@/app/companies/[slug]/jobs/page";
import { getPublicCompanyJobsSeoData } from "@/lib/publicContentSeo";

export default async function Page({ params }) {
  const resolved = await params;
  const initialData = await getPublicCompanyJobsSeoData(resolved.slug, resolved.locale);
  return <CompanyJobsPage params={params} initialData={initialData} />;
}
