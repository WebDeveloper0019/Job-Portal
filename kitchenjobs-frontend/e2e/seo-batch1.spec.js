import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

const routes = ["", "/hiring-solutions", "/jobs", "/companies"];
const catalogues = Object.fromEntries(["en", "hi"].map((locale) => [locale, JSON.parse(readFileSync(new URL(`../src/messages/${locale}/ui.json`, import.meta.url), "utf8")).ui]));

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("kj_language_chosen", location.pathname.split("/")[1] === "hi" ? "hi" : "en");
    localStorage.setItem("kitchenjobs_cookie_preferences_v1", JSON.stringify({ advertising: false }));
  });
  // Keep analytics and other third-party requests out of local regression tests.
  await page.route(/https?:\/\//, (route) => new URL(route.request().url()).hostname === "127.0.0.1"
    ? route.continue() : route.fulfill({ status: 204, body: "" }));
});

for (const locale of ["en", "hi"]) for (const width of [390, 1440]) for (const route of routes) {
  test(`${locale}${route || "/home"} at ${width}px: SEO, content and layout`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const response = await page.goto(`/${locale}${route}`, { waitUntil: "networkidle" });
    expect(response.status()).toBe(200);
    expect(response.headers()["x-robots-tag"] || "").not.toContain("noindex");
    await expect(page.locator("html")).toHaveAttribute("lang", `${locale}-IN`);
    const canonical = `https://kitchenjobs.in/${locale}${route}`;
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", canonical);
    for (const [language, prefix] of [["en", "en"], ["hi", "hi"], ["x-default", "en"]]) {
      await expect(page.locator(`link[rel="alternate"][hreflang="${language}"]`)).toHaveAttribute("href", `https://kitchenjobs.in/${prefix}${route}`);
    }
    expect((await page.title()).length).toBeLessThan(60);
    const description = await page.locator('meta[name="description"]').getAttribute("content");
    expect(description.length).toBeGreaterThan(20);
    expect(description.length).toBeLessThan(155);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", canonical);
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", `${locale}_IN`);
    await expect(page.locator("main h1")).toHaveCount(1);
    const graphs = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) => nodes.flatMap((node) => {
      const value = JSON.parse(node.textContent);
      return value["@graph"] || [value];
    }));
    expect(graphs.some((entry) => entry["@type"] === "Organization")).toBe(true);
    expect(graphs.some((entry) => entry["@type"] === "WebPage")).toBe(true);
    expect(graphs.some((entry) => ["JobPosting", "AggregateRating", "Review", "LocalBusiness"].includes(entry["@type"]))).toBe(false);
    const body = await page.locator("body").textContent();
    for (const graph of graphs.filter((entry) => entry["@type"] === "FAQPage")) for (const question of graph.mainEntity) {
      expect(body).toContain(question.name);
      expect(body).toContain(question.acceptedAnswer.text);
    }
    const dimensions = await page.evaluate(() => ({ client: document.documentElement.clientWidth, document: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
    expect(dimensions.document).toBeLessThanOrEqual(dimensions.client + 1);
    expect(dimensions.body).toBeLessThanOrEqual(dimensions.client + 1);
    expect(await page.locator("img:not([alt])").count()).toBe(0);
    expect(errors).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath(`${locale}-${route.slice(1) || "home"}-${width}.png`), fullPage: true, animations: "disabled" });
  });
}

test("canonical locale redirects, private indexing and filter policy", async ({ request }) => {
  for (const route of routes) {
    const response = await request.get(route || "/", { maxRedirects: 0 });
    expect([307, 308]).toContain(response.status());
    expect(new URL(response.headers().location, response.url()).pathname).toBe(`/en${route}`);
  }
  for (const route of ["/en/login", "/hi/register", "/recruiter", "/recruiter/register", "/en/candidate/dashboard"]) {
    const response = await request.get(route, { maxRedirects: 0 });
    expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  }
  for (const route of ["/en/jobs?keyword=chef", "/hi/jobs/chef-jobs", "/hi/companies?businessType=restaurant"]) {
    const response = await request.get(route);
    expect(response.headers()["x-robots-tag"]).toBe("noindex, follow");
  }
  expect((await request.get("/en/this-page-does-not-exist")).status()).toBe(404);
});

test("sitemap uses public locale URLs and honest modification dates", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.status()).toBe(200);
  const xml = await response.text();
  for (const locale of ["en", "hi"]) for (const route of routes) expect(xml).toContain(`<loc>https://kitchenjobs.in/${locale}${route}</loc>`);
  expect(xml).toContain('hreflang="x-default"');
  expect(xml).not.toMatch(/<loc>[^<]*(?:candidate\/|recruiter\/|recruiter-pricing|login|register|\?)/);
  expect(xml).not.toContain("<lastmod>");
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Sitemap: https://kitchenjobs.in/sitemap.xml");
  expect(robots).not.toContain("Disallow: /candidate/");
});

for (const locale of ["en", "hi"]) {
  test(`${locale}: initial listing HTML contains API data before JavaScript`, async ({ request }) => {
    for (const route of ["/jobs", "/companies", ""]) {
      const html = await (await request.get(`/${locale}${route}`)).text();
      const rendered = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
      expect(rendered).toContain(route === "/companies" ? "SEO Test Company" : locale === "hi" ? "परीक्षण शेफ" : "SEO Test Chef");
    }
  });
  test(`${locale}: companies empty state and jobs API failure remain usable`, async ({ page }) => {
    const t = catalogues[locale];
    await page.goto(`/${locale}/companies`);
    await page.getByRole("textbox", { name: t.searchCompaniesPlaceholder }).fill("no-results");
    await expect(page.getByRole("heading", { name: t.noMatchingCompanies })).toBeVisible();
    await page.route("**/api/proxy/jobs?**", (route) => route.fulfill({ status: 503, json: { success: false } }));
    await page.goto(`/${locale}/jobs`);
    await expect(page.getByRole("button", { name: t.tryAgain, exact: true })).toBeVisible();
  });
  test(`${locale}: narrow mobile layout remains contained`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    for (const route of routes) {
      await page.goto(`/${locale}${route}`, { waitUntil: "networkidle" });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
    }
  });
}
