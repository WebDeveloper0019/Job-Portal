import mongoose from "mongoose";
import slugify from "slugify";
import { generatePublicJobId } from "../utils/publicJobId.js";

const salarySchema = new mongoose.Schema(
  {
    min: { type: Number, min: 0 },
    max: { type: Number, min: 0 },
    currency: { type: String, default: "INR", trim: true },
    period: {
      type: String,
      enum: ["monthly", "yearly", "daily", "hourly"],
      default: "monthly",
    },
    isDisclosed: { type: Boolean, default: true },
  },
  { _id: false }
);

const experienceSchema = new mongoose.Schema(
  {
    min: { type: Number, min: 0, default: 0 },
    max: { type: Number, min: 0 },
    level: {
      type: String,
      enum: ["fresher", "experienced", "any"],
      default: "any",
    },
  },
  { _id: false }
);

const internshipDetailsSchema = new mongoose.Schema(
  {
    durationMonths: { type: Number, min: 1, max: 24 },
    startDate: Date,
    applicationDeadline: Date,
    certificateProvided: { type: Boolean, default: false },
    letterOfRecommendation: { type: Boolean, default: false },
    prePlacementOffer: { type: Boolean, default: false },
    trainingMode: {
      type: String,
      enum: ["onsite", "remote", "hybrid"],
      default: "onsite",
    },
    learningOutcomes: [{ type: String, trim: true, maxlength: 300 }],
  },
  { _id: false }
);

const companySnapshotSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    logo: { type: String, trim: true },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviewsCount: { type: Number, min: 0, default: 0 },
    description: { type: String, trim: true, maxlength: 2000 },
    industry: { type: String, trim: true, maxlength: 120 },
    website: { type: String, trim: true, maxlength: 500 },
    socialLinks: {
      linkedin: { type: String, trim: true, maxlength: 500 },
      instagram: { type: String, trim: true, maxlength: 500 },
      facebook: { type: String, trim: true, maxlength: 500 },
      twitter: { type: String, trim: true, maxlength: 500 },
    },
  },
  { _id: false }
);

const screeningQuestionSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    type: {
      type: String,
      enum: [
        "short_text",
        "long_text",
        "yes_no",
        "single_select",
        "multi_select",
        "number",
        "date",
      ],
      default: "short_text",
    },
    options: [{ type: String, trim: true, maxlength: 120 }],
    required: { type: Boolean, default: false },
  },
  { _id: true }
);

const socialPromotionShareSchema = new mongoose.Schema(
  {
    channel: { type: String, enum: ["linkedin"], required: true },
    sharedAt: { type: Date, required: true },
    sharedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    postUrl: { type: String, trim: true, maxlength: 1000 },
    destinationUrl: { type: String, trim: true, maxlength: 1000 },
  },
  { _id: true }
);

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      maxlength: 140,
      index: true,
    },
    canonicalRoleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MasterData",
      index: true,
    },
    canonicalRoleKey: {
      type: String,
      lowercase: true,
      trim: true,
      maxlength: 180,
      index: true,
    },
    canonicalRoleName: {
      type: String,
      trim: true,
      maxlength: 180,
    },
    titleMode: {
      type: String,
      enum: ["catalog", "custom"],
      default: "custom",
      index: true,
    },
    customTitle: {
      type: String,
      trim: true,
      maxlength: 140,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    publicId: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
      match: /^(?:job|intern)-(?:\d{3}|[a-f0-9]{10})$/,
    },
    category: {
      type: String,
      enum: [
        "chef",
        "bakery",
        "kitchen_staff",
        "hotel",
        "restaurant",
        "barista",
        "housekeeping",
        "front_office",
        "other",
      ],
      default: "other",
      index: true,
    },
    jobType: {
      type: String,
      enum: ["full_time", "part_time", "contract", "internship", "freelance", "temporary"],
      required: true,
      default: "full_time",
      index: true,
    },
    workMode: {
      type: String,
      enum: ["onsite", "remote", "hybrid"],
      default: "onsite",
    },
    location: {
      city: { type: String, trim: true, maxlength: 80 },
      state: { type: String, trim: true, maxlength: 80 },
      country: { type: String, trim: true, default: "India" },
      address: { type: String, trim: true, maxlength: 240 },
    },
    salary: {
      type: salarySchema,
      default: () => ({}),
    },
    experience: {
      type: experienceSchema,
      default: () => ({}),
    },
    internshipDetails: {
      type: internshipDetailsSchema,
      default: undefined,
    },
    openings: { type: Number, min: 1, default: 1 },
    skills: [{ type: String, trim: true, maxlength: 80 }],
    tags: [{ type: String, trim: true, maxlength: 80 }],
    description: {
      type: String,
      trim: true,
      maxlength: 5000,
    },
    responsibilities: [{ type: String, trim: true, maxlength: 300 }],
    requirements: [{ type: String, trim: true, maxlength: 300 }],
    benefits: [{ type: String, trim: true, maxlength: 300 }],
    screeningQuestions: [screeningQuestionSchema],
    company: {
      type: companySnapshotSchema,
      required: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      index: true,
    },
    outletId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CompanyLocation",
      index: true,
    },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    status: {
      type: String,
      enum: ["draft", "active", "paused", "closed", "expired"],
      default: "active",
      index: true,
    },
    moderationStatus: {
      type: String,
      enum: ["not_submitted", "pending", "approved", "needs_changes", "rejected", "flagged", "suspended"],
      default: "approved",
      index: true,
    },
    moderationNote: { type: String, trim: true, maxlength: 1000 },
    riskAssessment: {
      score: { type: Number, min: 0, max: 20, default: 0 },
      level: { type: String, enum: ["low", "medium", "high", "critical"], default: "low", index: true },
      requiresReview: { type: Boolean, default: false, index: true },
      findings: [{
        code: { type: String, trim: true, maxlength: 80 },
        severity: { type: String, enum: ["low", "medium", "high", "critical"] },
        label: { type: String, trim: true, maxlength: 240 },
      }],
      assessedAt: Date,
      version: { type: Number, min: 1, default: 1 },
    },
    isFilled: { type: Boolean, default: false, index: true },
    closureOutcome: {
      reason: {
        type: String,
        enum: [
          "position_filled",
          "hiring_cancelled",
          "requirement_changed",
          "no_suitable_candidate",
          "closed_without_hiring",
        ],
      },
      hiredApplication: { type: mongoose.Schema.Types.ObjectId, ref: "Application" },
      candidateMessage: { type: String, trim: true, maxlength: 500 },
      closedAt: Date,
      closedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      applicantsFinalizedAt: Date,
      finalizedApplicationCount: { type: Number, min: 0, default: 0 },
    },
    recruiterDescriptionEditedAt: { type: Date },
    recruiterDescriptionEditAttempts: { type: Number, min: 0, default: 1 },
    postingCreditChargedAt: { type: Date },
    postingDurationDays: { type: Number, min: 1, max: 365 },
    seedSource: { type: String, trim: true, index: true },
    isFeatured: { type: Boolean, default: false, index: true },
    isUrgent: { type: Boolean, default: false },
    socialPromotion: {
      allowed: { type: Boolean, default: true },
      consentedAt: { type: Date, default: Date.now },
      consentSource: {
        type: String,
        enum: ["recruiter_job_form", "platform_terms"],
        default: "platform_terms",
      },
      shares: { type: [socialPromotionShareSchema], default: [] },
    },
    views: { type: Number, min: 0, default: 0 },
    applicationsCount: { type: Number, min: 0, default: 0 },
    expiresAt: Date,
    publishedAt: { type: Date, default: Date.now, index: true },
    translationSourceHash: { type: String, trim: true, maxlength: 64 },
    translationSourceVersion: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

jobSchema.index({
  title: "text",
  canonicalRoleName: "text",
  "company.name": "text",
  skills: "text",
  tags: "text",
  description: "text",
});
jobSchema.index({ status: 1, publishedAt: -1, _id: -1 });
jobSchema.index({ companyId: 1, status: 1, moderationStatus: 1, publishedAt: -1 });
jobSchema.index({ canonicalRoleKey: 1, status: 1, moderationStatus: 1, publishedAt: -1 });
jobSchema.index({
  status: 1,
  category: 1,
  jobType: 1,
  publishedAt: -1,
  _id: -1,
});
jobSchema.index({
  status: 1,
  "location.city": 1,
  publishedAt: -1,
  _id: -1,
});
jobSchema.index({
  status: 1,
  workMode: 1,
  publishedAt: -1,
  _id: -1,
});
jobSchema.index({
  status: 1,
  isFeatured: -1,
  applicationsCount: -1,
  publishedAt: -1,
  _id: -1,
});
jobSchema.index({
  status: 1,
  "salary.max": -1,
  publishedAt: -1,
  _id: -1,
});
jobSchema.index({
  status: 1,
  "experience.min": 1,
  "experience.max": 1,
  publishedAt: -1,
});
jobSchema.index({
  status: 1,
  jobType: 1,
  "internshipDetails.durationMonths": 1,
  publishedAt: -1,
});
jobSchema.index({ "closureOutcome.closedAt": -1, "closureOutcome.reason": 1 });
jobSchema.index({ "riskAssessment.requiresReview": 1, "riskAssessment.level": 1, createdAt: -1 });

jobSchema.pre("validate", async function () {
  if (!this.publicId) {
    let publicId;
    do {
      publicId = generatePublicJobId(this.jobType);
    } while (
      await mongoose.models.Job.exists({
        publicId,
        _id: { $ne: this._id },
      })
    );
    this.publicId = publicId;
  }

  if (
    !this.isModified("title") &&
    !this.isModified("location.city") &&
    this.slug?.endsWith(`-${this.publicId}`)
  ) {
    return;
  }

  const seoSlug = slugify(
    `${this.title} ${this.location?.city || ""}`,
    {
      lower: true,
      strict: true,
      trim: true,
    }
  );
  const baseSlug = `${seoSlug || "opportunity"}-${this.publicId}`;

  this.slug = slugify(baseSlug, {
    lower: true,
    strict: true,
    trim: true,
  });
});

const Job = mongoose.model("Job", jobSchema);

export default Job;
