import BlogCategory from "../models/BlogCategory.js";
import BlogPost from "../models/BlogPost.js";

export const DEFAULT_BLOG_CATEGORIES = Object.freeze([
  { name: "Career guide", slug: "career_guide", sortOrder: 10 },
  { name: "Resume tips", slug: "resume_tips", sortOrder: 20 },
  { name: "Interview tips", slug: "interview_tips", sortOrder: 30 },
  { name: "Hospitality news", slug: "hospitality_news", sortOrder: 40 },
  { name: "Employer guide", slug: "employer_guide", sortOrder: 50 },
  { name: "Platform updates", slug: "platform_updates", sortOrder: 60 },
]);

const defaultCategorySlugs = new Set(
  DEFAULT_BLOG_CATEGORIES.map((category) => category.slug)
);

export const isDefaultBlogCategory = (slug) => defaultCategorySlugs.has(slug);

const categoryName = (slug = "") =>
  String(slug)
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

let initializationPromise = null;

export const ensureInitialBlogCategories = async () => {
  if (initializationPromise) return initializationPromise;

  initializationPromise = (async () => {
    const usedSlugs = await BlogPost.distinct("category", {
      category: { $nin: [null, ""] },
    });
    const initialBySlug = new Map(
      DEFAULT_BLOG_CATEGORIES.map((category) => [category.slug, category])
    );

    usedSlugs.forEach((slug, index) => {
      if (!initialBySlug.has(slug)) {
        initialBySlug.set(slug, {
          name: categoryName(slug),
          slug,
          sortOrder: 100 + index,
        });
      }
    });

    await Promise.all(
      [...initialBySlug.values()].map((category) =>
        BlogCategory.updateOne(
          { slug: category.slug },
          { $setOnInsert: { ...category, status: "active" } },
          { upsert: true }
        )
      )
    );
  })().finally(() => {
    initializationPromise = null;
  });

  return initializationPromise;
};
