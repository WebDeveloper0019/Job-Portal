import mongoose from "mongoose";

const socialLinksSchema = new mongoose.Schema({
  linkedin: { type: String, trim: true, maxlength: 500 },
  instagram: { type: String, trim: true, maxlength: 500 },
  facebook: { type: String, trim: true, maxlength: 500 },
  twitter: { type: String, trim: true, maxlength: 500 },
}, { _id: false });

const companySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 160 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  legalName: { type: String, trim: true, maxlength: 200 },
  headline: { type: String, trim: true, maxlength: 200 },
  description: { type: String, trim: true, maxlength: 5000 },
  industry: { type: String, trim: true, maxlength: 120, default: "Hospitality" },
  businessType: {
    type: String,
    enum: ["hotel", "restaurant", "cloud_kitchen", "cafe_bakery", "catering", "resort", "hospitality_group", "recruitment_agency", "other"],
    default: "other",
    index: true,
  },
  accountMode: { type: String, enum: ["normal", "enterprise", "agency"], default: "normal", index: true },
  companySize: { type: String, enum: ["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+", ""], default: "" },
  foundedYear: { type: Number, min: 1800, max: 2200 },
  logo: { url: String, key: String },
  coverImage: { url: String, key: String },
  website: { type: String, trim: true, maxlength: 500 },
  socialLinks: { type: socialLinksSchema, default: () => ({}) },
  benefits: [{ type: String, trim: true, maxlength: 160 }],
  culture: [{ type: String, trim: true, maxlength: 300 }],
  media: [{
    type: { type: String, enum: ["image", "video"], required: true },
    url: { type: String, required: true, trim: true },
    key: String,
    caption: { type: String, trim: true, maxlength: 200 },
    moderationStatus: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    uploadedAt: { type: Date, default: Date.now },
    moderationNote: { type: String, trim: true, maxlength: 500 },
  }],
  coverImageReview: {
    pendingUrl: String,
    pendingKey: String,
    status: { type: String, enum: ["none", "pending", "approved", "rejected"], default: "none" },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    uploadedAt: Date,
    moderationNote: { type: String, trim: true, maxlength: 500 },
  },
  headquarters: {
    line1: { type: String, trim: true },
    line2: { type: String, trim: true },
    city: { type: String, trim: true, index: true },
    state: { type: String, trim: true },
    country: { type: String, trim: true, default: "India" },
    pincode: { type: String, trim: true },
  },
  verification: {
    status: {
      type: String,
      enum: ["not_started", "draft", "submitted", "pending_review", "needs_changes", "verified", "rejected", "suspended", "expired"],
      default: "not_started",
      index: true,
    },
    method: { type: String, enum: ["gstin", "manual"], default: "gstin" },
    gstin: { type: String, trim: true, uppercase: true },
    registrationNumber: { type: String, trim: true },
    verifiedAt: Date,
    rejectionReason: { type: String, trim: true, maxlength: 1000 },
    sourceRecruiter: { type: mongoose.Schema.Types.ObjectId, ref: "Recruiter" },
  },
  visibility: { type: String, enum: ["draft", "public", "hidden"], default: "draft", index: true },
  moderationStatus: { type: String, enum: ["approved", "pending", "flagged", "suspended"], default: "approved", index: true },
  profileCompletion: { type: Number, default: 0, min: 0, max: 100 },
  metrics: {
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewsCount: { type: Number, default: 0, min: 0 },
    activeJobsCount: { type: Number, default: 0, min: 0 },
    followersCount: { type: Number, default: 0, min: 0 },
    hiresCount: { type: Number, default: 0, min: 0 },
    responseRate: { type: Number, default: 0, min: 0, max: 100 },
    medianResponseHours: { type: Number, default: 0, min: 0 },
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  legacyRecruiter: { type: mongoose.Schema.Types.ObjectId, ref: "Recruiter", unique: true, sparse: true, index: true },
}, { timestamps: true });

companySchema.index({ name: "text", legalName: "text", description: "text", industry: "text" });
companySchema.index({ visibility: 1, moderationStatus: 1, "verification.status": 1, "metrics.activeJobsCount": -1 });

const Company = mongoose.model("Company", companySchema);
export default Company;
