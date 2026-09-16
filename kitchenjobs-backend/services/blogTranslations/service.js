import BlogPost from "../../models/BlogPost.js";
import BlogTranslation from "../../models/BlogTranslation.js";
import { defaultLocale, liveLocales } from "../../config/localeRegistry.js";
import {
  buildBlogTranslationSource,
  generateBlogTranslation,
  getBlogContentHash,
} from "../../utils/blogTranslator.js";
import { enqueueBlogTranslation } from "./queues.js";

const targetLocales = liveLocales.filter((locale) => locale !== defaultLocale);

export const prepareBlogTranslations = async (blogId) => {
  const post = await BlogPost.findById(blogId).lean();
  if (!post) return;
  const sourceHash = getBlogContentHash(buildBlogTranslationSource(post));

  await Promise.all(targetLocales.map(async (locale) => {
    const existing = await BlogTranslation.findOne({ blog: post._id, locale }).lean();
    if (existing?.sourceHash === sourceHash) {
      if (["generated", "reviewed"].includes(existing.status) || existing.retryCount >= 4) return;
      await enqueueBlogTranslation({ blogId: post._id, locale, sourceHash });
      return;
    }

    await BlogTranslation.updateOne(
      { blog: post._id, locale },
      {
        $set: {
          sourceHash,
          sourceVersion: Number(existing?.sourceVersion || 0) + 1,
          status: existing?.content ? "outdated" : "pending",
          lastError: "",
          retryCount: 0,
        },
      },
      { upsert: true }
    );
    await enqueueBlogTranslation({ blogId: post._id, locale, sourceHash });
  }));
};

export const processBlogTranslation = async ({ blogId, locale, sourceHash }) => {
  const post = await BlogPost.findById(blogId).lean();
  if (!post || !targetLocales.includes(locale)) return;

  const currentHash = getBlogContentHash(buildBlogTranslationSource(post));
  if (currentHash !== sourceHash) return prepareBlogTranslations(blogId);

  try {
    const content = await generateBlogTranslation(post, locale);
    if (!content) throw new Error("Translation provider returned no valid blog content");

    const latest = await BlogPost.findById(blogId).lean();
    if (!latest || getBlogContentHash(buildBlogTranslationSource(latest)) !== sourceHash) {
      return prepareBlogTranslations(blogId);
    }

    const existing = await BlogTranslation.findOne({ blog: blogId, locale }).lean();
    await BlogTranslation.updateOne(
      { blog: blogId, locale, sourceHash },
      {
        $set: {
          content,
          contentSourceHash: sourceHash,
          ...(existing?.content ? { previousContent: existing.content } : {}),
          status: "generated",
          generatedAt: new Date(),
          lastError: "",
          retryCount: 0,
        },
      }
    );
  } catch (error) {
    await BlogTranslation.updateOne(
      { blog: blogId, locale, sourceHash },
      {
        $set: {
          status: "failed",
          lastError: String(error.message || error).slice(0, 1000),
        },
        $inc: { retryCount: 1 },
      }
    );
    throw error;
  }
};

const usableContent = (record) => {
  if (!record) return null;
  if (["generated", "reviewed", "outdated", "failed"].includes(record.status) && record.content) {
    return record.content;
  }
  return record.previousContent || null;
};

export const getStoredBlogTranslations = async (posts, locale) => {
  if (!targetLocales.includes(locale) || !Array.isArray(posts) || posts.length === 0) {
    return new Map();
  }
  const blogIds = posts.map((post) => post?._id || post).filter(Boolean);
  const records = await BlogTranslation.find({ blog: { $in: blogIds }, locale }).lean();
  return new Map(
    records
      .map((record) => [String(record.blog), usableContent(record)])
      .filter(([, content]) => content)
  );
};

let reconciliationCursor = null;
export const reconcileBlogTranslations = async () => {
  if (!process.env.GEMINI_API_KEY) return;
  const posts = await BlogPost.find(
    reconciliationCursor ? { _id: { $gt: reconciliationCursor } } : {}
  ).sort({ _id: 1 }).limit(50).select("_id").lean();
  for (const post of posts) await prepareBlogTranslations(post._id);
  reconciliationCursor = posts.length === 50 ? posts.at(-1)._id : null;
};
