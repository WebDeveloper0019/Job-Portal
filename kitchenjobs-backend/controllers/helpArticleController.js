import HelpArticle from "../models/HelpArticle.js";
import ApiError from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const safeRegex = (value) => String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const publicFields = "title slug summary content category audience keywords faqs coverImage seo relatedArticles publishedAt lastReviewedAt updatedAt";

export const getPublishedHelpArticles = asyncHandler(async (req, res) => {
  const query = { status: "published" };
  const audience = String(req.query.audience || "").trim();
  const category = String(req.query.category || "").trim();
  const search = String(req.query.q || "").trim().slice(0, 100);
  if (["candidate", "recruiter"].includes(audience)) query.audience = { $in: [audience, "both"] };
  if (category) query.category = category;
  if (search) {
    const pattern = new RegExp(safeRegex(search), "i");
    query.$or = [{ title: pattern }, { summary: pattern }, { keywords: pattern }];
  }
  const articles = await HelpArticle.find(query).select(publicFields).sort({ publishedAt: -1, title: 1 }).limit(100).lean();
  res.json({ success: true, data: { articles } });
});

export const getPublishedHelpArticle = asyncHandler(async (req, res) => {
  const article = await HelpArticle.findOne({ slug: req.params.slug, status: "published" })
    .select(publicFields)
    .populate("relatedArticles", "title slug summary category audience")
    .lean();
  if (!article) throw new ApiError(404, "This help article could not be found.", { code: "HELP_ARTICLE_NOT_FOUND" });
  res.json({ success: true, data: { article } });
});
