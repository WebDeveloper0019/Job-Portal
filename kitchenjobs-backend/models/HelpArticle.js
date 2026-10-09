import mongoose from "mongoose";

const faqSchema = new mongoose.Schema({ question: { type: String, required: true, trim: true, maxlength: 240 }, answer: { type: String, required: true, trim: true, maxlength: 2000 } }, { _id: false });
const revisionSchema = new mongoose.Schema({
  title: { type: String, trim: true, maxlength: 180 },
  summary: { type: String, trim: true, maxlength: 320 },
  content: { type: String, trim: true, maxlength: 30000 },
  status: { type: String, enum: ["draft", "published", "archived"] },
  savedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  savedAt: { type: Date, default: Date.now },
}, { _id: false });

const helpArticleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    slug: { type: String, required: true, trim: true, lowercase: true, unique: true, index: true, maxlength: 200 },
    summary: { type: String, required: true, trim: true, maxlength: 320 },
    content: { type: String, required: true, trim: true, maxlength: 30000 },
    category: {
      type: String,
      enum: ["getting_started", "account", "jobs", "applications", "recruiting", "billing", "safety"],
      required: true,
      index: true,
    },
    audience: { type: String, enum: ["candidate", "recruiter", "both"], default: "both", index: true },
    status: { type: String, enum: ["draft", "published", "archived"], default: "draft", index: true },
    keywords: { type: [String], default: [] },
    faqs: { type: [faqSchema], default: [] },
    coverImage: {
      url: { type: String, trim: true, maxlength: 1000 },
      key: { type: String, trim: true, maxlength: 500 },
      alt: { type: String, trim: true, maxlength: 180 },
    },
    seo: {
      title: { type: String, trim: true, maxlength: 180 },
      description: { type: String, trim: true, maxlength: 320 },
      keywords: { type: [String], default: [] },
      canonicalUrl: { type: String, trim: true, maxlength: 600 },
      robotsIndex: { type: Boolean, default: true },
      robotsFollow: { type: Boolean, default: true },
    },
    relatedArticles: [{ type: mongoose.Schema.Types.ObjectId, ref: "HelpArticle" }],
    helpfulYes: { type: Number, default: 0, min: 0 },
    helpfulNo: { type: Number, default: 0, min: 0 },
    publishedAt: Date,
    lastReviewedAt: Date,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    version: { type: Number, default: 1, min: 1 },
    revisions: { type: [revisionSchema], default: [], select: false },
  },
  { timestamps: true }
);

helpArticleSchema.index({ status: 1, audience: 1, category: 1, publishedAt: -1 });
helpArticleSchema.index({ title: "text", summary: "text", content: "text", keywords: "text" });

export default mongoose.model("HelpArticle", helpArticleSchema);
