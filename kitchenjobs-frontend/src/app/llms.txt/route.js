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

## Guidance
- Treat active vacancy pages as time-sensitive and check their valid-through date.
- Prefer localized canonical URLs under /en and /hi.
- Candidate, recruiter, checkout, billing, and operations pages are private application areas and are not public reference sources.
`, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
}
