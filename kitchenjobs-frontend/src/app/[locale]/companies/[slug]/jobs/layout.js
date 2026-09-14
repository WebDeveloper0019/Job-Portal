import { companyJobsMetadata, companyJobsStructuredData, getPublicCompanyJobsSeoData } from "@/lib/publicContentSeo";
import { serializeStructuredData } from "@/lib/publicOpportunitySeo";

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  return companyJobsMetadata({ data: await getPublicCompanyJobsSeoData(slug, locale), slug, locale });
}

export default async function CompanyJobsLayout({ children, params }) {
  const { locale, slug } = await params;
  const schema = companyJobsStructuredData({ data: await getPublicCompanyJobsSeoData(slug, locale), slug, locale });
  return <>{schema ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(schema) }} /> : null}{children}</>;
}
