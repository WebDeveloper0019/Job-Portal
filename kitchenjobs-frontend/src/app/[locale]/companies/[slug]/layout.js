import { companyMetadata, companyStructuredData, getPublicCompanySeoData } from "@/lib/publicContentSeo";
import { serializeStructuredData } from "@/lib/publicOpportunitySeo";

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  return companyMetadata({ data: await getPublicCompanySeoData(slug, locale), slug, locale });
}

export default async function CompanyLayout({ children, params }) {
  const { locale, slug } = await params;
  const structuredData = companyStructuredData({ data: await getPublicCompanySeoData(slug, locale), slug, locale });
  return <>{structuredData ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(structuredData) }} /> : null}{children}</>;
}
