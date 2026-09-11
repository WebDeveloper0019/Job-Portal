import { createServer } from "node:http";

// Synthetic records exist only in this isolated test server, never in application data.
const server = createServer((request, response) => {
  const url = new URL(request.url, "http://127.0.0.1:5310");
  const hi = url.searchParams.get("language") === "hi";
  const company = { id: "seo-company", slug: "seo-test-company", name: "SEO Test Company", businessType: "restaurant", industry: "Restaurant", verified: false, headline: hi ? "केवल परीक्षण के लिए कंपनी" : "Company fixture for automated tests only", headquarters: { city: "Test City" }, metrics: { activeJobsCount: 1, reviewsCount: 0 }, logo: "" };
  const job = { id: "seo-job", publicId: "KJ-12345", slug: "chef-job-KJ-12345", title: hi ? "परीक्षण शेफ" : "SEO Test Chef", company: company.name, companySlug: company.slug, location: "Test City", type: "Full Time", jobType: "job", experience: "1 Year", salary: "Not disclosed", tags: [], skills: [], description: hi ? "केवल परीक्षण के लिए नौकरी" : "Job fixture for automated tests only", publishedAt: "2026-09-01T00:00:00.000Z", expiresAt: "2099-01-01T00:00:00.000Z" };
  let status = 200;
  let data = {};
  if (request.method !== "GET") status = 405;
  else if (url.pathname.endsWith("/auth/me")) status = 401;
  else if (url.pathname.endsWith("/jobs/sitemap")) data = { jobs: [] };
  else if (url.pathname.endsWith("/jobs")) {
    const empty = url.searchParams.get("keyword") === "no-results" || url.searchParams.get("opportunityType") === "internships";
    data = { jobs: empty ? [] : [job], pagination: { hasMore: false, nextCursor: null, total: empty ? 0 : 1 } };
  } else if (url.pathname.endsWith("/companies")) {
    data = { companies: url.searchParams.get("keyword") === "no-results" ? [] : [company] };
  } else if (url.pathname.endsWith("/promotions/featured")) data = { promotions: {} };
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify({ success: status === 200, data }));
});
server.listen(5310, "127.0.0.1");
