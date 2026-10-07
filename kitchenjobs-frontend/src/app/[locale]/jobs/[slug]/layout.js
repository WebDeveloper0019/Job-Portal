import {
  buildJobPostingJsonLd,
  buildOpportunityMetadata,
  getPublicOpportunity,
  serializeStructuredData,
} from "@/lib/publicOpportunitySeo";

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  const job = await getPublicOpportunity(slug, locale);
  return buildOpportunityMetadata({ job, slug, section: "jobs", locale });
}

export default async function LocalizedJobLayout({ children, params }) {
  const { locale, slug } = await params;
  const job = await getPublicOpportunity(slug, locale);
  const structuredData = buildJobPostingJsonLd({ job, slug, section: "jobs", locale });

  return (
    <>
      {structuredData ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeStructuredData(structuredData) }}
        />
      ) : null}
      {children}
    </>
  );
}
