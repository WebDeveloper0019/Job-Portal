import test from "node:test";
import assert from "node:assert/strict";
import {
  BLOG_FIELD_LIMITS,
  normalizeBlogFieldErrors,
  validateBlogForm,
} from "./blogFormValidation.js";

test("blog form clearly identifies a value exceeding its database limit", () => {
  const errors = validateBlogForm({
    title: "Kitchen helper guide",
    slug: "kitchen-helper-guide",
    content: "Useful article",
    excerpt: "x".repeat(BLOG_FIELD_LIMITS.excerpt + 1),
  });
  assert.equal(errors.excerpt, "Excerpt must be 320 characters or fewer; currently 321.");
});

test("blog form maps nested backend paths to their visible fields", () => {
  assert.deepEqual(
    normalizeBlogFieldErrors({ "seo.title": "Too long", "coverImage.alt": "Required" }),
    { seoTitle: "Too long", coverImageAlt: "Required" }
  );
});

test("publishing requires valid content but not a perfect SEO score", () => {
  assert.deepEqual(validateBlogForm({
    title: "A real article",
    slug: "a-real-article",
    category: "career_guide",
    excerpt: "A".repeat(80),
    summary: "A".repeat(120),
    content: "Useful article content ".repeat(70),
    status: "published",
    coverImageUrl: "https://media.kitchenjobs.in/blog-cover.webp",
    coverImageAlt: "Chefs working in a professional restaurant kitchen",
    editorialAuthorName: "KitchenJobs Editorial Team",
    editorialAuthorBio: "KitchenJobs editors review practical hospitality career guidance.",
    editorialReviewerName: "Raju Kumar",
    editorialReviewedAt: "2026-12-02",
    editorialSources: [{ title: "National Career Service", url: "https://www.ncs.gov.in/" }],
    originalWorkConfirmed: true,
  }), {});
});

test("publishing identifies malformed, duplicate and incomplete source rows", () => {
  const shared = {
    title: "A real article",
    slug: "a-real-article",
    category: "career_guide",
    content: "Draft content",
    status: "draft",
  };
  assert.equal(
    validateBlogForm({ ...shared, editorialSources: [{ title: "Government guidance", url: "www.example.gov.in" }] }).editorialSources,
    "Every source must use a complete public HTTPS URL."
  );
  assert.equal(
    validateBlogForm({ ...shared, editorialSources: [{ title: "", url: "https://example.gov.in/" }] }).editorialSources,
    "Complete both the source title and HTTPS URL, or remove the incomplete source."
  );
  assert.equal(
    validateBlogForm({ ...shared, editorialSources: [
      { title: "Source one", url: "https://example.gov.in/guide" },
      { title: "Source two", url: "https://example.gov.in/guide" },
    ] }).editorialSources,
    "Remove duplicate source URLs."
  );
});

test("blog canonicals stay on KitchenJobs and editorial review is independent", () => {
  const errors = validateBlogForm({
    title: "A real article",
    slug: "a-real-article",
    category: "career_guide",
    excerpt: "A".repeat(80),
    summary: "A".repeat(120),
    content: "Useful article content ".repeat(70),
    status: "published",
    coverImageUrl: "https://media.kitchenjobs.in/blog-cover.webp",
    coverImageAlt: "Chefs working in a professional restaurant kitchen",
    editorialAuthorName: "KitchenJobs Editorial Team",
    editorialAuthorBio: "KitchenJobs editors review practical hospitality career guidance.",
    editorialReviewerName: "KitchenJobs Editorial Team",
    editorialReviewedAt: "2999-01-01",
    editorialSources: [{ title: "National Career Service", url: "https://www.ncs.gov.in/" }],
    originalWorkConfirmed: true,
    canonicalUrl: "https://example.com/copied-article",
  });
  assert.equal(errors.canonicalUrl, "Use an HTTPS KitchenJobs URL, or leave this advanced field blank for the automatic canonical URL.");
  assert.equal(errors.editorialReviewerName, "The editorial reviewer must be different from the responsible author or team.");
  assert.equal(errors.editorialReviewedAt, "The manual review date cannot be in the future.");
});
