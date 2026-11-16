import mongoose from "mongoose";

const promotionCouponSchema = new mongoose.Schema({
  code: { type: String, required: true, uppercase: true, trim: true, maxlength: 40, index: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  accountType: { type: String, enum: ["candidate", "recruiter"], default: "candidate" },
  planKey: { type: String, enum: ["pro", "premium", "starter", "growth", "professional"], required: true },
  billingCycle: { type: String, enum: ["monthly", "yearly", "annual"], required: true },
  discountPercent: { type: Number, min: 100, max: 100, default: 100 },
  maxRedemptions: { type: Number, min: 1, max: 50000, default: 100 },
  perUserLimit: { type: Number, min: 1, max: 10, default: 1 },
  durationDays: { type: Number, min: 1, max: 365, default: 30 },
  startsAt: { type: Date, default: Date.now },
  endsAt: Date,
  enabled: { type: Boolean, default: true, index: true },
  featuredOnHomepage: { type: Boolean, default: false, index: true },
  campaignKey: { type: String, required: true, unique: true, trim: true, maxlength: 100 },
  archivedAt: Date,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  emailCampaign: {
    audience: {
      type: String,
      enum: [
        "selected", "all_verified", "verified_free", "verified_expiring",
        "candidate_selected", "all_candidates", "candidate_free", "candidate_expiring",
      ],
    },
    selectedEmails: [{ type: String, lowercase: true, trim: true }],
    subject: { type: String, trim: true, maxlength: 180 },
    message: { type: String, trim: true, maxlength: 1500 },
    scheduledAt: Date,
    reminderEnabled: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ["draft", "scheduled", "running", "paused", "completed", "no_recipients", "cancelled"],
      default: "draft",
      index: true,
    },
    seededAt: Date,
    startedAt: Date,
    completedAt: Date,
    eligibilitySnapshot: {
      eligible: { type: Number, min: 0, default: 0 },
      evaluated: { type: Number, min: 0, default: 0 },
      exclusions: {
        accountInactive: { type: Number, min: 0, default: 0 },
        emailUnverified: { type: Number, min: 0, default: 0 },
        marketingConsentMissing: { type: Number, min: 0, default: 0 },
        profileMissing: { type: Number, min: 0, default: 0 },
        recruiterUnverified: { type: Number, min: 0, default: 0 },
        audienceRuleMismatch: { type: Number, min: 0, default: 0 },
        selectedEmailNotFound: { type: Number, min: 0, default: 0 },
      },
      checkedAt: Date,
    },
  },
}, { timestamps: true });

promotionCouponSchema.index({ enabled: 1, featuredOnHomepage: 1, startsAt: 1, endsAt: 1 });
promotionCouponSchema.index({ accountType: 1, code: 1 }, { unique: true });

export default mongoose.model("PromotionCoupon", promotionCouponSchema);
