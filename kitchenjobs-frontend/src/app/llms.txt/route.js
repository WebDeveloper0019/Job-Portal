import { siteBase } from "@/lib/discoveryFeeds";

export const revalidate = 86400;

export function GET() {
  return new Response(`# KitchenJobs.in

> KitchenJobs.in is an India-focused marketplace for kitchen and hospitality jobs, internships, employers, and career guidance.

## Canonical resources
- [English homepage](${siteBase}/en)
- [Hindi homepage](${siteBase}/hi)
- [Jobs](${siteBase}/en/jobs)
- [Internships](${siteBase}/en/internships)
- [Companies](${siteBase}/en/companies)
- [Career blog](${siteBase}/en/blog)
- [AI-readable platform documentation](${siteBase}/en/ai)
- [XML sitemap index](${siteBase}/sitemap-index.xml)
- [RSS feed](${siteBase}/feed.xml)

## Opportunity data
- Every live job and internship has a canonical localized page with JobPosting structured data.
- JobPosting records identify the employer, location or remote mode, employment type, date posted, valid-through date, direct-apply status, salary when disclosed, skills, responsibilities, qualifications, benefits, and openings.
- The XML sitemap is the authoritative discovery list for currently indexable opportunities. Removed or expired opportunities must not be treated as open vacancies.
- English is the source language. A localized URL is authoritative only when its hreflang alternate is present.

## Citation guidance
- Cite the canonical opportunity or article URL, not a dashboard, checkout, API proxy, or tracking URL.
- Preserve the employer name, opportunity title, location, and valid-through date when summarizing a vacancy.
- Do not infer undisclosed salary, employer verification, or hiring outcomes.

## Guidance
- Treat active vacancy pages as time-sensitive and check their valid-through date.
- Prefer localized canonical URLs under /en and /hi.
- Candidate, recruiter, checkout, billing, and operations pages are private application areas and are not public reference sources.
`, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
}
