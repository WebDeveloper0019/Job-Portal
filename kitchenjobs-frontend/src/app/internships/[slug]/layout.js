import {
  buildJobPostingJsonLd,
  buildOpportunityMetadata,
  getPublicOpportunity,
  serializeStructuredData,
} from "@/lib/publicOpportunitySeo";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const job = await getPublicOpportunity(slug);
  return buildOpportunityMetadata({ job, slug, section: "internships" });
}

export default async function PublicInternshipLayout({ children, params }) {
  const { slug } = await params;
  const job = await getPublicOpportunity(slug);
  const structuredData = buildJobPostingJsonLd({
    job,
    slug,
    section: "internships",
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
