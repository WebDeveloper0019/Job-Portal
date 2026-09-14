import CompanyDetailPage from "@/app/companies/[slug]/page";
import { companyStructuredData, getPublicCompanySeoData } from "@/lib/publicContentSeo";
import { serializeStructuredData } from "@/lib/publicOpportunitySeo";

export default async function Page({ params }) {
  const resolved = await params;
  const initialData = await getPublicCompanySeoData(resolved.slug, resolved.locale);
  const structuredData = companyStructuredData({ data: initialData, slug: resolved.slug, locale: resolved.locale });
  return <>{structuredData ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(structuredData) }} /> : null}<CompanyDetailPage params={params} initialData={initialData} /></>;
}
