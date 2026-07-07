import mongoose from "mongoose";
import slugify from "slugify";

const blogCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 90,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 220,
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
      index: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
      min: 0,
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

blogCategorySchema.pre("validate", function () {
  if (!this.slug && this.name) {
    this.slug = slugify(this.name, { lower: true, strict: true });
  }
});

blogCategorySchema.index({ status: 1, sortOrder: 1, name: 1 });

const BlogCategory = mongoose.model("BlogCategory", blogCategorySchema);

export default BlogCategory;
