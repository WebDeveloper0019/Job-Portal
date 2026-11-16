import BlogPost from "../models/BlogPost.js";
import BlogTranslation from "../models/BlogTranslation.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { getSafePagination, getSafeSearchRegex } from "../utils/querySafety.js";
import { getStoredBlogTranslations } from "../services/blogTranslations/service.js";
import { getPublicBlogAuthor } from "../services/blogPublicIdentity.js";

const publishedFilter = () => ({
  status: "published",
  publishedAt: { $lte: new Date() },
});

const hindiCategoryLabels = {
  resume_tips: "रिज्यूमे सुझाव",
  interview_guide: "इंटरव्यू मार्गदर्शिका",
  interview_tips: "इंटरव्यू सुझाव",
  career_advice: "करियर सलाह",
  career_guide: "करियर मार्गदर्शिका",
  bakery_jobs: "बेकरी नौकरियां",
  chef_jobs: "शेफ नौकरियां",
  hiring_tips: "भर्ती सुझाव",
};
const categoryLabel = (category = "", language = "en") => language === "hi" && hindiCategoryLabels[category]
  ? hindiCategoryLabels[category]
  : String(category).replaceAll("_", " ").replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

const readingMinutes = (content = "") => Math.max(1, Math.ceil(String(content).trim().split(/\s+/).filter(Boolean).length / 200));

const localizePost = (post, language, storedTranslation = null) => {
  const translation = storedTranslation || (language === "hi" ? post.translations?.hi : null);
  const hasTranslation = Boolean(translation?.title && translation?.content);
  const faqs = (post.faqs || []).map((faq, index) => ({
    question: translation?.faqs?.[index]?.question || faq.question,
    answer: translation?.faqs?.[index]?.answer || faq.answer,
  }));
  return {
    id: post._id,
    title: translation?.title || post.title,
    slug: post.slug,
    excerpt: translation?.excerpt || post.excerpt,
    summary: translation?.summary || post.summary || "",
    content: translation?.content || post.content,
    finalThought: translation?.finalThought || post.finalThought || "",
    faqs,
    category: post.category,
    categoryLabel: translation?.categoryLabel || categoryLabel(post.category, language),
    tags: post.tags || [],
    coverImage: {
      ...(post.coverImage || {}),
      alt: translation?.coverImageAlt || post.coverImage?.alt || post.title,
    },
    // The linked admin user is retained privately for ownership and audit logs.
    // Public readers see the stable KitchenJobs editorial identity instead.
    author: getPublicBlogAuthor(),
    editorial: {
      authorName: post.editorial?.authorName || getPublicBlogAuthor(),
      authorBio: post.editorial?.authorBio || "",
      reviewerName: post.editorial?.reviewerName || "",
      reviewedAt: post.editorial?.reviewedAt || null,
      sources: post.editorial?.sources || [],
      correctionNote: post.editorial?.correctionNote || "",
    },
    seo: {
      ...(post.seo || {}),
      title: translation?.seoTitle || post.seo?.title || "",
      description: translation?.seoDescription || post.seo?.description || "",
    },
    views: post.views || 0,
    isFeatured: Boolean(post.isFeatured),
    readTimeMinutes: readingMinutes(translation?.content || post.content),
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
    contentLanguage: hasTranslation ? String(language || "en").toLowerCase() : "en",
    translationFallback: Boolean(language && language !== "en" && !hasTranslation),
  };
};

export const getPublishedBlogPosts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, { defaultLimit: 12, maxLimit: 50 });
  const filter = publishedFilter();
  if (req.query.category) filter.category = String(req.query.category).trim().toLowerCase();
  const keyword = getSafeSearchRegex(req.query.keyword, 80);
  if (keyword) filter.$or = [{ title: keyword }, { excerpt: keyword }, { tags: keyword }];
  const [posts, total, categories] = await Promise.all([
    BlogPost.find(filter).sort({ isFeatured: -1, publishedAt: -1 }).skip(skip).limit(limit).lean(),
    BlogPost.countDocuments(filter),
    BlogPost.distinct("category", publishedFilter()),
  ]);
  const translations = await getStoredBlogTranslations(posts, req.query.language);
  res.json({ success: true, data: { posts: posts.map((post) => localizePost(post, req.query.language, translations.get(String(post._id)))), categories: categories.sort().map((slug) => ({ slug, name: categoryLabel(slug, req.query.language) })), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } } });
});

export const getPublishedBlogSitemap = asyncHandler(async (_req, res) => {
  const posts = await BlogPost.find(publishedFilter())
    .select("slug publishedAt updatedAt coverImage translations.hi.title translations.hi.content")
    .sort({ publishedAt: -1 })
    .lean();
  const translatedRows = await BlogTranslation.find({
    blog: { $in: posts.map((post) => post._id) },
    status: { $in: ["generated", "reviewed"] },
    "content.title": { $nin: [null, ""] },
    "content.content": { $nin: [null, ""] },
  }).select("blog locale").lean();
  const localesByBlog = translatedRows.reduce((map, row) => {
    const key = String(row.blog);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(row.locale);
    return map;
  }, new Map());
  res.json({ success: true, data: { posts: posts.map((post) => ({
    slug: post.slug,
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
    coverImage: post.coverImage,
    availableLocales: [...new Set([
      "en",
      ...(post.translations?.hi?.title && post.translations?.hi?.content ? ["hi"] : []),
      ...(localesByBlog.get(String(post._id)) || []),
    ])],
  })) } });
});

export const getPublishedBlogPostBySlug = asyncHandler(async (req, res) => {
  const filter = { slug: req.params.slug, ...publishedFilter() };
  const postQuery = req.query.recordView === "false"
    ? BlogPost.findOne(filter)
    : BlogPost.findOneAndUpdate(filter, { $inc: { views: 1 } }, { returnDocument: "after" });
  const post = await postQuery.lean();
  if (!post) throw new ApiError(404, "Blog article not found.");
  const related = await BlogPost.find({ ...publishedFilter(), _id: { $ne: post._id }, category: post.category })
    .sort({ isFeatured: -1, publishedAt: -1 }).limit(3).lean();
  const translations = await getStoredBlogTranslations([post, ...related], req.query.language);
  res.json({ success: true, data: { post: localizePost(post, req.query.language, translations.get(String(post._id))), related: related.map((item) => localizePost(item, req.query.language, translations.get(String(item._id)))) } });
});
