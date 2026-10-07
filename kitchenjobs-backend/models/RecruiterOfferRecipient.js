import mongoose from "mongoose";

const recruiterOfferRecipientSchema = new mongoose.Schema({
  coupon: { type: mongoose.Schema.Types.ObjectId, ref: "PromotionCoupon", required: true, index: true },
  accountType: { type: String, enum: ["candidate", "recruiter"], default: "recruiter", required: true, index: true },
  recruiter: { type: mongoose.Schema.Types.ObjectId, ref: "Recruiter", index: true },
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: "Candidate", index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  email: { type: String, required: true, lowercase: true, trim: true, index: true },
  name: { type: String, trim: true, maxlength: 100 },
  status: { type: String, enum: ["pending", "sent", "failed", "skipped", "claimed"], default: "pending", index: true },
  sentAt: Date,
  reminderSentAt: Date,
  claimedAt: Date,
  failedAt: Date,
  failureReason: { type: String, trim: true, maxlength: 500 },
}, { timestamps: true });

recruiterOfferRecipientSchema.index({ coupon: 1, user: 1 }, { unique: true });
recruiterOfferRecipientSchema.index({ coupon: 1, status: 1, createdAt: 1 });

export default mongoose.model("RecruiterOfferRecipient", recruiterOfferRecipientSchema);
