import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import BlogTranslation from "../models/BlogTranslation.js";
import {
  buildBlogTranslationSource,
  getBlogContentHash,
} from "../utils/blogTranslator.js";

const source = (relativePath) =>
  readFile(new URL(relativePath, import.meta.url), "utf8");

test("blog translation source contains every reader-visible translatable field", () => {
  const translatedSource = buildBlogTranslationSource({
    title: "Chef careers",
    excerpt: "Short intro",
    summary: "Summary",
    content: "## Start here",
    finalThought: "Keep learning",
    coverImage: { alt: "Chef in a kitchen" },
    category: "career_guide",
    seo: { title: "Chef career SEO", description: "Learn about chef careers" },
    faqs: [{ question: "How?", answer: "Practice." }],
  });

  assert.deepEqual(translatedSource, {
    title: "Chef careers",
    excerpt: "Short intro",
    summary: "Summary",
    content: "## Start here",
    finalThought: "Keep learning",
    coverImageAlt: "Chef in a kitchen",
    categoryLabel: "Career Guide",
    seoTitle: "Chef career SEO",
    seoDescription: "Learn about chef careers",
    faqs: [{ question: "How?", answer: "Practice." }],
  });
});

test("blog content hashes are deterministic and change with source content", () => {
  const first = buildBlogTranslationSource({ title: "One", content: "Article" });
  const same = buildBlogTranslationSource({ title: "One", content: "Article" });
  const changed = buildBlogTranslationSource({ title: "Two", content: "Article" });
  assert.equal(getBlogContentHash(first), getBlogContentHash(same));
  assert.notEqual(getBlogContentHash(first), getBlogContentHash(changed));
});

test("blog translations have one scalable record per blog and locale", () => {
  assert.ok(BlogTranslation.schema.path("blog"));
  assert.ok(BlogTranslation.schema.path("locale"));
  assert.ok(BlogTranslation.schema.path("content.faqs"));
  const uniqueIndex = BlogTranslation.schema.indexes().find(
    ([fields, options]) => fields.blog === 1 && fields.locale === 1 && options.unique
  );
  assert.ok(uniqueIndex);
});

test("blog posts persist technical SEO controls", async () => {
  const { default: BlogPost } = await import("../models/BlogPost.js");
  assert.ok(BlogPost.schema.path("seo.focusKeyword"));
  assert.ok(BlogPost.schema.path("seo.canonicalUrl"));
  assert.ok(BlogPost.schema.path("seo.robotsIndex"));
  assert.ok(BlogPost.schema.path("seo.robotsFollow"));
});

test("published blogs persist and enforce editorial provenance", async () => {
  const [{ default: BlogPost }, controller] = await Promise.all([
    import("../models/BlogPost.js"),
    source("../controllers/adminController.js"),
  ]);
  assert.ok(BlogPost.schema.path("editorial.authorName"));
  assert.ok(BlogPost.schema.path("editorial.reviewerName"));
  assert.ok(BlogPost.schema.path("editorial.reviewedAt"));
  assert.ok(BlogPost.schema.path("editorial.sources"));
  assert.ok(BlogPost.schema.path("editorial.originalWorkConfirmed"));
  assert.match(controller, /validateBlogPublishingQuality/);
  assert.match(controller, /BLOG_EDITORIAL_REVIEW_REQUIRED/);
  assert.match(controller, /This exact article content is already published/);
});

test("admin saves queue translations for every non-default live locale", async () => {
  const [controller, service, server] = await Promise.all([
    source("../controllers/adminController.js"),
    source("../services/blogTranslations/service.js"),
    source("../server.js"),
  ]);
  assert.match(controller, /prepareBlogTranslations\(post\._id\)/);
  assert.doesNotMatch(controller, /body\.hiTitle|body\.hiContent|body\.hiFaqs/);
  assert.match(service, /liveLocales\.filter\(\(locale\) => locale !== defaultLocale\)/);
  assert.match(server, /startBlogTranslationWorker\(\)/);
});

test("permanent blog deletion removes translations while archive remains separate", async () => {
  const [controller, routes] = await Promise.all([
    source("../controllers/adminController.js"),
    source("../routes/adminRoutes.js"),
  ]);
  assert.match(controller, /BlogTranslation\.deleteMany\(\{ blog: post\._id \}\)/);
  assert.match(controller, /action: "blog_deleted"/);
  assert.match(routes, /blogs\/:postId\/archive", archiveAdminBlogPost/);
  assert.match(routes, /delete\("\/cms\/blogs\/:postId", deleteAdminBlogPost/);
});
