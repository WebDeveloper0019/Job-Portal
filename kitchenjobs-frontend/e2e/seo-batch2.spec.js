import { expect, test } from "@playwright/test";

const cases = [
  { path: "/internships", text: { en: "SEO Test Kitchen Intern", hi: "परीक्षण किचन इंटर्न" }, schema: "WebPage" },
  { path: "/jobs/seo-test-chef-job-123", text: { en: "SEO Test Chef", hi: "परीक्षण शेफ" }, schema: "JobPosting" },
  { path: "/internships/seo-test-kitchen-intern-123", text: { en: "SEO Test Kitchen Intern", hi: "परीक्षण किचन इंटर्न" }, schema: "JobPosting" },
  { path: "/companies/seo-test-company", text: { en: "SEO Test Company", hi: "SEO Test Company" }, schema: "Organization" },
  { path: "/blog", text: { en: "SEO Test Kitchen Guide", hi: "परीक्षण किचन मार्गदर्शिका" }, schema: "WebPage" },
  { path: "/blog/seo-test-kitchen-guide", text: { en: "SEO Test Kitchen Guide", hi: "परीक्षण किचन मार्गदर्शिका" }, schema: "BlogPosting" },
];

for (const locale of ["en", "hi"]) for (const entry of cases) {
  test(`${locale}${entry.path} has localized SEO and server content`, async ({ request }) => {
    const route = `/${locale}${entry.path}`;
    const response = await request.get(route);
    expect(response.status()).toBe(200);
    const html = await response.text();
    const rendered = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
    expect(rendered).toContain(entry.text[locale]);
    expect(html).toContain(`rel="canonical" href="https://kitchenjobs.in${route}"`);
    expect(html).toMatch(new RegExp(`hrefLang=["']${locale}["']`, "i"));
    expect(html).toContain(`"@type":"${entry.schema}"`);
    expect(html).toContain('"@type":"BreadcrumbList"');
  });
}

test("filtered internships remain noindex while canonical listings are indexable", async ({ request }) => {
  expect((await request.get("/en/internships")).headers()["x-robots-tag"] || "").not.toContain("noindex");
  expect((await request.get("/en/internships?location=Delhi")).headers()["x-robots-tag"]).toBe("noindex, follow");
});

test("homepage publishes SearchAction, social metadata, FAQ and organization schema", async ({ request }) => {
  const html = await (await request.get("/en")).text();
  expect(html).toContain('"@type":"SearchAction"');
  expect(html).toContain('"@type":"FAQPage"');
  expect(html).toContain('"@type":"Organization"');
  expect(html).toContain('name="twitter:card"');
  expect(html).toContain('rel="manifest"');
});

test("discovery endpoints are public and machine-readable", async ({ request }) => {
  const expected = [
    ["/sitemap.xml", "<urlset"],
    ["/sitemap-index.xml", "<sitemapindex"],
    ["/image-sitemap.xml", "xmlns:image="],
    ["/video-sitemap.xml", "xmlns:video="],
    ["/feed.xml", "<rss version="],
    ["/rss.xml", "<rss version="],
    ["/llms.txt", "# KitchenJobs.in"],
    ["/humans.txt", "KitchenJobs.in"],
    ["/.well-known/security.txt", "Contact: mailto:"],
    ["/manifest.webmanifest", '"name":"KitchenJobs.in'],
  ];
  for (const [path, marker] of expected) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(await response.text(), path).toContain(marker);
  }
});

test("AI documentation is localized, canonical and indexable", async ({ request }) => {
  const html = await (await request.get("/hi/ai")).text();
  expect(html).toContain("KitchenJobs.in प्लेटफ़ॉर्म दस्तावेज़");
  expect(html).toContain('rel="canonical" href="https://kitchenjobs.in/hi/ai"');
  expect(html).toContain('"@type":"TechArticle"');
  expect(html).toContain('"@type":"BreadcrumbList"');
});
