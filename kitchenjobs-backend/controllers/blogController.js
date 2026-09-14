import BlogPost from "../models/BlogPost.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { getSafePagination, getSafeSearchRegex } from "../utils/querySafety.js";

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

const localizePost = (post, language) => {
  const translation = language === "hi" ? post.translations?.hi : null;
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
    categoryLabel: categoryLabel(post.category, language),
    tags: post.tags || [],
    coverImage: {
      ...(post.coverImage || {}),
      alt: translation?.coverImageAlt || post.coverImage?.alt || post.title,
    },
    author: post.author?.name || "KitchenJobs Team",
    seo: post.seo || {},
    views: post.views || 0,
    isFeatured: Boolean(post.isFeatured),
    readTimeMinutes: readingMinutes(translation?.content || post.content),
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
    contentLanguage: translation?.title && translation?.content ? "hi" : "en",
    translationFallback: language === "hi" && !(translation?.title && translation?.content),
  };
};

export const getPublishedBlogPosts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, { defaultLimit: 12, maxLimit: 50 });
  const filter = publishedFilter();
  if (req.query.category) filter.category = String(req.query.category).trim().toLowerCase();
  const keyword = getSafeSearchRegex(req.query.keyword, 80);
  if (keyword) filter.$or = [{ title: keyword }, { excerpt: keyword }, { tags: keyword }];
  const [posts, total, categories] = await Promise.all([
    BlogPost.find(filter).populate("author", "name").sort({ isFeatured: -1, publishedAt: -1 }).skip(skip).limit(limit).lean(),
    BlogPost.countDocuments(filter),
    BlogPost.distinct("category", publishedFilter()),
  ]);
  res.json({ success: true, data: { posts: posts.map((post) => localizePost(post, req.query.language)), categories: categories.sort().map((slug) => ({ slug, name: categoryLabel(slug, req.query.language) })), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } } });
});

export const getPublishedBlogSitemap = asyncHandler(async (_req, res) => {
  const posts = await BlogPost.find(publishedFilter())
    .select("slug publishedAt updatedAt coverImage translations.hi.title translations.hi.content")
    .sort({ publishedAt: -1 })
    .lean();
  res.json({ success: true, data: { posts: posts.map((post) => ({
    slug: post.slug,
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
    coverImage: post.coverImage,
    availableLocales: post.translations?.hi?.title && post.translations?.hi?.content ? ["en", "hi"] : ["en"],
  })) } });
});

export const getPublishedBlogPostBySlug = asyncHandler(async (req, res) => {
  const filter = { slug: req.params.slug, ...publishedFilter() };
  const postQuery = req.query.recordView === "false"
    ? BlogPost.findOne(filter)
    : BlogPost.findOneAndUpdate(filter, { $inc: { views: 1 } }, { new: true });
  const post = await postQuery.populate("author", "name").lean();
  if (!post) throw new ApiError(404, "Blog article not found.");
  const related = await BlogPost.find({ ...publishedFilter(), _id: { $ne: post._id }, category: post.category })
    .populate("author", "name").sort({ isFeatured: -1, publishedAt: -1 }).limit(3).lean();
  res.json({ success: true, data: { post: localizePost(post, req.query.language), related: related.map((item) => localizePost(item, req.query.language)) } });
});
