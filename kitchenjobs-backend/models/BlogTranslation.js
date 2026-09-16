import mongoose from "mongoose";

const blogFaqTranslationSchema = new mongoose.Schema({
  question: { type: String, required: true, trim: true, maxlength: 240 },
  answer: { type: String, required: true, trim: true, maxlength: 2000 },
}, { _id: false });

const translatedBlogContentSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  excerpt: { type: String, trim: true, maxlength: 320 },
  summary: { type: String, trim: true, maxlength: 1000 },
  content: { type: String, required: true, trim: true, maxlength: 30000 },
  finalThought: { type: String, trim: true, maxlength: 2000 },
  coverImageAlt: { type: String, trim: true, maxlength: 160 },
  categoryLabel: { type: String, trim: true, maxlength: 120 },
  seoTitle: { type: String, trim: true, maxlength: 180 },
  seoDescription: { type: String, trim: true, maxlength: 320 },
  faqs: { type: [blogFaqTranslationSchema], default: [] },
}, { _id: false });

const blogTranslationSchema = new mongoose.Schema({
  blog: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "BlogPost",
    required: true,
    index: true,
  },
  locale: { type: String, required: true, lowercase: true, trim: true, index: true },
  sourceHash: { type: String, required: true, trim: true, maxlength: 64 },
  sourceVersion: { type: Number, min: 1, default: 1 },
  contentSourceHash: { type: String, trim: true, maxlength: 64 },
  content: { type: translatedBlogContentSchema, default: undefined },
  previousContent: { type: translatedBlogContentSchema, default: undefined },
  status: {
    type: String,
    enum: ["pending", "generated", "reviewed", "outdated", "failed"],
    default: "pending",
    index: true,
  },
  retryCount: { type: Number, min: 0, default: 0 },
  lastError: { type: String, trim: true, maxlength: 1000 },
  generatedAt: Date,
}, { timestamps: true });

blogTranslationSchema.index({ blog: 1, locale: 1 }, { unique: true });
blogTranslationSchema.index({ locale: 1, status: 1, updatedAt: 1 });

const BlogTranslation = mongoose.model("BlogTranslation", blogTranslationSchema);

export default BlogTranslation;
