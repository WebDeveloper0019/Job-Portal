import mongoose from "mongoose";
import slugify from "slugify";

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
    content: { type: String, required: true, trim: true, maxlength: 30000 },
    category: {
      type: String,
      enum: [
        "career_guide",
        "resume_tips",
        "interview_tips",
        "hospitality_news",
        "employer_guide",
        "platform_updates",
      ],
      default: "career_guide",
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
    seo: {
      title: { type: String, trim: true, maxlength: 180 },
      description: { type: String, trim: true, maxlength: 320 },
    },
    views: { type: Number, min: 0, default: 0 },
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

const BlogPost = mongoose.model("BlogPost", blogPostSchema);

export default BlogPost;
