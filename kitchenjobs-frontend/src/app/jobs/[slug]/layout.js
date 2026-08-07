import {
  buildJobPostingJsonLd,
  buildOpportunityMetadata,
  getPublicOpportunity,
  serializeStructuredData,
} from "@/lib/publicOpportunitySeo";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const job = await getPublicOpportunity(slug);
  return buildOpportunityMetadata({ job, slug, section: "jobs" });
}

export default async function PublicJobLayout({ children, params }) {
  const { slug } = await params;
  const job = await getPublicOpportunity(slug);
  const structuredData = buildJobPostingJsonLd({ job, slug, section: "jobs" });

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
