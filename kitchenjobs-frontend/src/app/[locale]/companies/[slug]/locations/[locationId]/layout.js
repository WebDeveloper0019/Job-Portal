import { companyOutletMetadata, companyOutletStructuredData, getPublicCompanyOutletSeoData } from "@/lib/publicContentSeo";
import { serializeStructuredData } from "@/lib/publicOpportunitySeo";

export async function generateMetadata({ params }) {
  const { locale, slug, locationId } = await params;
  return companyOutletMetadata({ data: await getPublicCompanyOutletSeoData(slug, locationId, locale), slug, locationId, locale });
}

export default async function CompanyOutletLayout({ children, params }) {
  const { locale, slug, locationId } = await params;
  const schema = companyOutletStructuredData({ data: await getPublicCompanyOutletSeoData(slug, locationId, locale), slug, locationId, locale });
  return <>{schema ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(schema) }} /> : null}{children}</>;
}
