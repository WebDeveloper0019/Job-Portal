import { expect, test } from "@playwright/test";

const staticRoutes = [
  "about", "contact", "contact-sales", "pricing", "recruiter-pricing",
  "career-guide", "resume-tips", "interview-tips", "employer-guide",
  "recruiter-faqs", "help-center", "fraud-alert", "success-stories",
  "privacy-policy", "terms-conditions", "cookie-policy",
  "cancellation-refund-policy", "sitemap",
];

for (const locale of ["en", "hi"]) for (const route of staticRoutes) {
  test(`${locale}/${route} has complete localized page SEO`, async ({ request }) => {
    const path = `/${locale}/${route}`;
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain(`rel="canonical" href="https://kitchenjobs.in${path}"`);
    expect(html).toContain(`property="og:url" content="https://kitchenjobs.in${path}"`);
    expect(html).toContain('name="twitter:card"');
    expect(html).toMatch(new RegExp(`hrefLang=["']${locale}["']`, "i"));
    expect(html).toContain('"@type":"WebPage"');
    expect(html).toContain('"@type":"Organization"');
    expect(html).toContain('"@type":"BreadcrumbList"');
  });
}

test("company job and outlet pages have route-specific SEO and server content", async ({ request }) => {
  const cases = [
    ["/en/companies/seo-test-company/jobs", "SEO Test Chef", "CollectionPage"],
    ["/hi/companies/seo-test-company/jobs", "परीक्षण शेफ", "CollectionPage"],
    ["/en/companies/seo-test-company/locations/seo-location", "SEO Test Outlet", "Place"],
    ["/hi/companies/seo-test-company/locations/seo-location", "परीक्षण आउटलेट", "Place"],
  ];
  for (const [path, text, schema] of cases) {
    const html = await (await request.get(path)).text();
    expect(html).toContain(text);
    expect(html).toContain(`rel="canonical" href="https://kitchenjobs.in${path}"`);
    expect(html).toContain(`"@type":"${schema}"`);
    expect(html).toContain('"@type":"BreadcrumbList"');
  }
});

test("blog FAQs are visible and emit matching FAQ structured data", async ({ request }) => {
  const html = await (await request.get("/en/blog/seo-test-kitchen-guide")).text();
  expect(html).toContain("Is this a test question?");
  expect(html).toContain("Yes, only for automated testing.");
  expect(html).toContain('"@type":"FAQPage"');
  expect(html).toContain('"@type":"Question"');
});

test("main XML sitemap automatically includes published dynamic content", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const path of [
    "/en/blog/seo-test-kitchen-guide",
    "/hi/blog/seo-test-kitchen-guide",
    "/en/companies/seo-test-company",
    "/en/companies/seo-test-company/jobs",
    "/en/companies/seo-test-company/locations/seo-location",
    "/en/jobs/seo-test-chef-job-123",
    "/en/internships/seo-test-kitchen-intern-123",
  ]) expect(xml).toContain(`https://kitchenjobs.in${path}`);
  expect(xml).toContain("https://kitchenjobs.in/en/blog/seo-test-untranslated-guide");
  expect(xml).not.toContain("https://kitchenjobs.in/hi/blog/seo-test-untranslated-guide");
});

test("untranslated Hindi fallback content is protected from duplicate indexing", async ({ request }) => {
  const html = await (await request.get("/hi/blog/seo-test-untranslated-guide")).text();
  expect(html).toContain('name="robots" content="noindex, follow"');
  expect(html).not.toContain('hrefLang="hi"');
  expect(html).toContain('hrefLang="en"');
});
