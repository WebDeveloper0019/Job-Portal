import { companyMetadata, getPublicCompanySeoData } from "@/lib/publicContentSeo";

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  return companyMetadata({ data: await getPublicCompanySeoData(slug, locale), slug, locale });
}

export default async function CompanyLayout({ children, params }) {
  return children;
}
