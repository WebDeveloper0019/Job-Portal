import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  DEFAULT_BLOG_CATEGORIES,
  isDefaultBlogCategory,
} from "../services/blogCategories.js";

test("the real CMS category seed contains every original blog dropdown category", () => {
  assert.deepEqual(
    DEFAULT_BLOG_CATEGORIES.map(({ slug }) => slug),
    [
      "career_guide",
      "resume_tips",
      "interview_tips",
      "hospitality_news",
      "employer_guide",
      "platform_updates",
    ]
  );
  assert.equal(isDefaultBlogCategory("career_guide"), true);
  assert.equal(isDefaultBlogCategory("custom_category"), false);
});

test("admin category reads initialize real records and the form has no fallback list", async () => {
  const [controller, form] = await Promise.all([
    readFile(new URL("../controllers/adminController.js", import.meta.url), "utf8"),
    readFile(new URL("../../kitchenjobs-frontend/src/app/kj-ops-console/cms/blogs/add/page.jsx", import.meta.url), "utf8"),
  ]);
  assert.match(controller, /await ensureInitialBlogCategories\(\)/);
  assert.doesNotMatch(form, /fallbackCategories/);
});
