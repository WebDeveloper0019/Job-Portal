import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, existsSync } from "node:fs";
import { isPrivateSeoPath, sitemapPublicPaths } from "./publicSeoPolicy.js";

test("private SEO policy covers both languages without matching employer marketing", () => {
  for (const prefix of ["", "/en", "/hi"]) {
    for (const path of ["/candidate/dashboard", "/candidate/checkout", "/recruiter", "/recruiter/register", "/kj-ops-console/dashboard", "/login", "/reset-password", "/verify-email", "/notifications"]) {
      assert.equal(isPrivateSeoPath(`${prefix}${path}`), true, `${prefix}${path}`);
    }
    for (const path of ["/", "/jobs", "/companies", "/hiring-solutions", "/recruiter-pricing", "/recruiter-faqs"]) {
      assert.equal(isPrivateSeoPath(`${prefix}${path}`), false, `${prefix}${path}`);
    }
  }
});

test("sitemap static URLs are unique public routes with implemented locale pages", () => {
  assert.equal(new Set(sitemapPublicPaths).size, sitemapPublicPaths.length);
  assert.ok(sitemapPublicPaths.includes("/recruiter-pricing"));
  assert.ok(sitemapPublicPaths.includes("/success-stories"));
  for (const path of sitemapPublicPaths) {
    assert.equal(isPrivateSeoPath(path), false);
    assert.ok(!path.includes("?") && !path.includes("/in-"));
    const route = new URL(`../app/[locale]${path}/page`, import.meta.url);
    assert.ok([".js", ".jsx"].some((extension) => existsSync(`${route.pathname.replace(/^\/(?:([A-Za-z]:))/, "$1")}${extension}`)), path);
  }
});

test("public metadata has complete English and Hindi messages and concise lengths", () => {
  const catalogues = ["en", "hi"].map((locale) => JSON.parse(readFileSync(new URL(`../messages/${locale}/seo.json`, import.meta.url), "utf8")).seo);
  assert.deepEqual(Object.keys(catalogues[0]), Object.keys(catalogues[1]));
  for (const messages of catalogues) for (const [page, entry] of Object.entries(messages)) {
    assert.ok(`${entry.title} | KitchenJobs.in`.length < 60, `${page} title`);
    assert.ok(entry.description.length < 155, `${page} description`);
    assert.ok(entry.title.trim() && entry.description.trim());
  }
});

test("Batch 2 starts with localized internship metadata", () => {
  for (const locale of ["en", "hi"]) {
    const messages = JSON.parse(readFileSync(new URL(`../messages/${locale}/seo.json`, import.meta.url), "utf8")).seo;
    assert.ok(messages.internships?.title.trim());
    assert.ok(messages.internships?.description.trim());
  }
});

test("Batch 3 public pages have route-specific metadata layouts", () => {
  const routes = ["about", "contact", "contact-sales", "pricing", "recruiter-pricing", "career-guide", "resume-tips", "interview-tips", "employer-guide", "recruiter-faqs", "help-center", "fraud-alert", "success-stories", "privacy-policy", "terms-conditions", "cookie-policy", "cancellation-refund-policy", "sitemap"];
  for (const route of routes) {
    const layout = new URL(`../app/[locale]/${route}/layout.js`, import.meta.url);
    assert.ok(existsSync(layout.pathname.replace(/^\/(?:([A-Za-z]:))/, "$1")), route);
  }
});

test("employer FAQ translations contain matching complete answers", () => {
  for (const locale of ["en", "hi"]) {
    const entry = JSON.parse(readFileSync(new URL(`../messages/${locale}/seo.json`, import.meta.url), "utf8")).seo["hiring-solutions"];
    for (const key of ["post", "verify", "price", "hire"]) {
      assert.ok(entry[`${key}Question`]?.trim());
      assert.ok(entry[`${key}Answer`]?.trim());
    }
  }
});
