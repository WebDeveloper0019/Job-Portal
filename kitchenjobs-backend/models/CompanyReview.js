import mongoose from "mongoose";

const companyReviewSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: "Candidate", required: true, index: true },
  candidateUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  application: { type: mongoose.Schema.Types.ObjectId, ref: "Application", required: true, index: true },
  job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true, index: true },
  outlet: { type: mongoose.Schema.Types.ObjectId, ref: "CompanyLocation" },
  type: { type: String, enum: ["employment", "interview"], required: true, index: true },
  title: { type: String, trim: true, maxlength: 160 },
  review: { type: String, required: true, trim: true, maxlength: 3000 },
  pros: { type: String, trim: true, maxlength: 1200 },
  cons: { type: String, trim: true, maxlength: 1200 },
  ratings: {
    overall: { type: Number, required: true, min: 1, max: 5 },
    culture: { type: Number, min: 1, max: 5 },
    salaryBenefits: { type: Number, min: 1, max: 5 },
    management: { type: Number, min: 1, max: 5 },
    careerGrowth: { type: Number, min: 1, max: 5 },
    interviewExperience: { type: Number, min: 1, max: 5 },
  },
  interview: {
    difficulty: { type: String, enum: ["easy", "medium", "hard", ""] },
    mode: { type: String, enum: ["online", "in_person", "phone", ""] },
    rounds: { type: Number, min: 1, max: 20 },
    durationDays: { type: Number, min: 0, max: 365 },
    offerReceived: Boolean,
  },
  verifiedRelationship: { type: Boolean, default: true, index: true },
  moderationStatus: { type: String, enum: ["pending", "approved", "rejected", "flagged"], default: "pending", index: true },
  moderationNote: { type: String, trim: true, maxlength: 1000 },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  reviewedAt: Date,
}, { timestamps: true });

companyReviewSchema.index({ company: 1, candidateUser: 1, type: 1 }, { unique: true });
companyReviewSchema.index({ company: 1, type: 1, moderationStatus: 1, createdAt: -1 });

const CompanyReview = mongoose.model("CompanyReview", companyReviewSchema);
export default CompanyReview;
