import {
  buildJobPostingJsonLd,
  buildOpportunityMetadata,
  getPublicOpportunity,
  serializeStructuredData,
} from "@/lib/publicOpportunitySeo";

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  const job = await getPublicOpportunity(slug, locale);
  return buildOpportunityMetadata({ job, slug, section: "internships", locale });
}

export default async function PublicInternshipLayout({ children, params }) {
  const { locale, slug } = await params;
  const job = await getPublicOpportunity(slug, locale);
  const structuredData = buildJobPostingJsonLd({
    job,
    slug,
    section: "internships",
    locale,
  });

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
