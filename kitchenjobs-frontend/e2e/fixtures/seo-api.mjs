import { createServer } from "node:http";

// Synthetic records exist only in this isolated test server, never in application data.
const server = createServer((request, response) => {
  const url = new URL(request.url, "http://127.0.0.1:5310");
  const hi = url.searchParams.get("language") === "hi";
  const company = { id: "seo-company", slug: "seo-test-company", name: "SEO Test Company", businessType: "restaurant", industry: "Restaurant", verified: false, headline: hi ? "केवल परीक्षण के लिए कंपनी" : "Company fixture for automated tests only", headquarters: { city: "Test City" }, metrics: { activeJobsCount: 1, reviewsCount: 0 }, logo: "", contentLanguage: hi ? "hi" : "en", translationFallback: false };
  const outlet = { _id: "seo-location", name: hi ? "परीक्षण आउटलेट" : "SEO Test Outlet", type: "restaurant", address: { line1: "Test Road", city: "Test City", state: "Delhi", pincode: "110001" }, cuisines: ["Indian"], facilities: [] };
  const job = { id: "seo-job", publicId: "job-123", slug: "seo-test-chef-job-123", title: hi ? "परीक्षण शेफ" : "SEO Test Chef", company: company.name, companySlug: company.slug, location: "Test City", locationDetails: { city: "Test City", state: "Delhi" }, type: "Full Time", jobType: "job", experience: "1 Year", salary: "Not disclosed", salaryDetails: { isDisclosed: false }, tags: [], skills: [], description: hi ? "केवल परीक्षण के लिए नौकरी" : "Job fixture for automated tests only", publishedAt: "2026-09-01T00:00:00.000Z", expiresAt: "2099-01-01T00:00:00.000Z", openings: 1, companyLinks: [], contentLanguage: hi ? "hi" : "en", translationFallback: false };
  const internship = { ...job, id: "seo-internship", publicId: "intern-123", slug: "seo-test-kitchen-intern-123", title: hi ? "परीक्षण किचन इंटर्न" : "SEO Test Kitchen Intern", type: "Internship", jobType: "internship", internship: { duration: 3, durationUnit: "months" } };
  const post = { id: "seo-post", slug: "seo-test-kitchen-guide", title: hi ? "परीक्षण किचन मार्गदर्शिका" : "SEO Test Kitchen Guide", excerpt: hi ? "केवल स्वचालित परीक्षण के लिए लेख" : "Article fixture for automated tests only", summary: "Fixture summary", content: "## Test section\n\nFixture article content.", faqs: [{ question: hi ? "यह परीक्षण सवाल है?" : "Is this a test question?", answer: hi ? "हां, केवल स्वचालित परीक्षण के लिए।" : "Yes, only for automated testing." }], category: "career_guide", categoryLabel: hi ? "करियर मार्गदर्शिका" : "Career Guide", author: "KitchenJobs Team", coverImage: {}, readTimeMinutes: 1, publishedAt: "2026-09-01T00:00:00.000Z", updatedAt: "2026-09-02T00:00:00.000Z", contentLanguage: hi ? "hi" : "en" };
  const fallbackPost = { ...post, id: "seo-fallback-post", slug: "seo-test-untranslated-guide", title: "SEO Test Untranslated Guide", contentLanguage: "en", translationFallback: true };
  let status = 200;
  let data = {};
  if (request.method !== "GET") status = 405;
  else if (url.pathname.endsWith("/auth/me")) status = 401;
  else if (url.pathname.endsWith("/jobs/sitemap")) data = { jobs: [{ ...job, availableLocales: ["en", "hi"] }, { ...internship, availableLocales: ["en", "hi"] }] };
  else if (url.pathname.endsWith(`/jobs/${job.slug}`)) data = { job };
  else if (url.pathname.endsWith(`/jobs/${internship.slug}`)) data = { job: internship };
  else if (url.pathname.endsWith("/jobs") && !url.pathname.includes("/companies/public/")) {
    const empty = url.searchParams.get("keyword") === "no-results";
    const item = url.searchParams.get("opportunityType") === "internships" || url.searchParams.get("jobType") === "internship" ? internship : job;
    data = { jobs: empty ? [] : [item], pagination: { hasMore: false, nextCursor: null, total: empty ? 0 : 1 } };
  } else if (url.pathname.endsWith("/companies/public/sitemap")) {
    data = { companies: [{ id: company.id, slug: company.slug, updatedAt: "2026-09-02T00:00:00.000Z", activeJobsCount: 1, availableLocales: ["en", "hi"] }], locations: [{ id: outlet._id, companyId: company.id, updatedAt: "2026-09-02T00:00:00.000Z" }] };
  } else if (url.pathname.endsWith(`/companies/public/${company.slug}/jobs`)) {
    data = { company, jobs: [job], pagination: { page: 1, total: 1, totalPages: 1 } };
  } else if (url.pathname.endsWith(`/companies/public/${company.slug}/locations/${outlet._id}`)) {
    data = { company, outlet, jobs: [job] };
  } else if (url.pathname.endsWith(`/companies/public/${company.slug}/reviews`)) {
    data = { reviews: [] };
  } else if (url.pathname.endsWith(`/companies/public/${company.slug}/salary-insights`)) {
    data = { insights: [] };
  } else if (url.pathname.endsWith(`/companies/public/${company.slug}/similar`)) {
    data = { companies: [] };
  } else if (url.pathname.endsWith(`/companies/public/${company.slug}`)) {
    data = { company, locations: [], jobs: [job] };
  } else if (url.pathname.endsWith("/companies")) {
    data = { companies: url.searchParams.get("keyword") === "no-results" ? [] : [company] };
  } else if (url.pathname.endsWith("/blogs/sitemap")) {
    data = { posts: [{ slug: post.slug, publishedAt: post.publishedAt, updatedAt: post.updatedAt, availableLocales: ["en", "hi"] }, { slug: fallbackPost.slug, publishedAt: fallbackPost.publishedAt, updatedAt: fallbackPost.updatedAt, availableLocales: ["en"] }] };
  } else if (url.pathname.endsWith(`/blogs/${fallbackPost.slug}`)) {
    data = { post: fallbackPost, related: [] };
  } else if (url.pathname.endsWith(`/blogs/${post.slug}`)) {
    data = { post, related: [] };
  } else if (url.pathname.endsWith("/blogs")) {
    data = { posts: [post], categories: [{ slug: post.category, name: post.categoryLabel }], pagination: { page: 1, total: 1, totalPages: 1 } };
  } else if (url.pathname.endsWith("/promotions/featured")) data = { promotions: {} };
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify({ success: status === 200, data }));
});
server.listen(5310, "127.0.0.1");
