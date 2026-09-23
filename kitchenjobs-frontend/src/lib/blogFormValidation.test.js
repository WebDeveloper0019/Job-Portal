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
    content: "Article body",
    status: "published",
  }), {});
});
