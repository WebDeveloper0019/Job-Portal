import mongoose from "mongoose";
import slugify from "slugify";

const blogFaqSchema = new mongoose.Schema({
  question: { type: String, required: true, trim: true, maxlength: 240 },
  answer: { type: String, required: true, trim: true, maxlength: 2000 },
}, { _id: false });

const blogSourceSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  url: { type: String, required: true, trim: true, maxlength: 600 },
}, { _id: false });

const localizedBlogContentSchema = new mongoose.Schema({
  title: { type: String, trim: true, maxlength: 180 },
  excerpt: { type: String, trim: true, maxlength: 320 },
  summary: { type: String, trim: true, maxlength: 1000 },
  content: { type: String, trim: true, maxlength: 30000 },
  finalThought: { type: String, trim: true, maxlength: 2000 },
  coverImageAlt: { type: String, trim: true, maxlength: 160 },
  faqs: { type: [blogFaqSchema], default: undefined },
}, { _id: false });

const blogPostSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
      index: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    excerpt: { type: String, trim: true, maxlength: 320 },
    summary: { type: String, trim: true, maxlength: 1000 },
    content: { type: String, required: true, trim: true, maxlength: 30000 },
    finalThought: { type: String, trim: true, maxlength: 2000 },
    faqs: { type: [blogFaqSchema], default: [] },
    category: {
      type: String,
      default: "career_guide",
      trim: true,
      lowercase: true,
      maxlength: 80,
      index: true,
    },
    tags: [{ type: String, trim: true, maxlength: 60 }],
    coverImage: {
      url: { type: String, trim: true, maxlength: 600 },
      key: { type: String, trim: true },
      alt: { type: String, trim: true, maxlength: 160 },
    },
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
      index: true,
    },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    editorial: {
      authorName: { type: String, trim: true, maxlength: 120 },
      authorBio: { type: String, trim: true, maxlength: 500 },
      reviewerName: { type: String, trim: true, maxlength: 120 },
      reviewedAt: Date,
      sources: { type: [blogSourceSchema], default: [] },
      originalWorkConfirmed: { type: Boolean, default: false },
      correctionNote: { type: String, trim: true, maxlength: 1000 },
    },
    seo: {
      title: { type: String, trim: true, maxlength: 180 },
      description: { type: String, trim: true, maxlength: 320 },
      keywords: [{ type: String, trim: true, maxlength: 60 }],
      focusKeyword: { type: String, trim: true, maxlength: 120 },
      canonicalUrl: { type: String, trim: true, maxlength: 600 },
      robotsIndex: { type: Boolean, default: true },
      robotsFollow: { type: Boolean, default: true },
    },
    views: { type: Number, min: 0, default: 0 },
    isFeatured: { type: Boolean, default: false, index: true },
    translations: {
      hi: { type: localizedBlogContentSchema, default: undefined },
    },
    publishedAt: Date,
  },
  { timestamps: true }
);

blogPostSchema.pre("validate", function () {
  if (!this.slug && this.title) {
    this.slug = slugify(this.title, { lower: true, strict: true });
  }
  if (this.status === "published" && !this.publishedAt) {
    this.publishedAt = new Date();
  }
});

blogPostSchema.index({ title: "text", excerpt: "text", content: "text", tags: "text" });
blogPostSchema.index({ status: 1, publishedAt: -1 });
blogPostSchema.index({ status: 1, isFeatured: -1, publishedAt: -1 });

const BlogPost = mongoose.model("BlogPost", blogPostSchema);

export default BlogPost;
