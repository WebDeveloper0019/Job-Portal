import mongoose from "mongoose";
import { liveLocales } from "../config/localeRegistry.js";

const translatedScreeningQuestionSchema = new mongoose.Schema({
  id: { type: String },
  sourceHash: { type: String },
  question: { type: String, trim: true, maxlength: 500 },
  options: [{ type: String, trim: true, maxlength: 160 }],
}, { _id: false });

const translatedContentSchema = new mongoose.Schema({
  title: { type: String, trim: true, maxlength: 300 },
  description: { type: String, trim: true, maxlength: 8000 },
  responsibilities: [{ type: String, trim: true, maxlength: 500 }],
  requirements: [{ type: String, trim: true, maxlength: 500 }],
  benefits: [{ type: String, trim: true, maxlength: 500 }],
  skills: [{ type: String, trim: true, maxlength: 160 }],
  learningOutcomes: [{ type: String, trim: true, maxlength: 500 }],
  aboutCompany: { type: String, trim: true, maxlength: 4000 },
  hiringTimeline: { type: String, trim: true, maxlength: 500 },
  screeningQuestions: [translatedScreeningQuestionSchema],
}, { _id: false });

const opportunityTranslationSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true, index: true },
  locale: { type: String, enum: liveLocales.filter((locale) => locale !== "en"), required: true },
  sourceHash: { type: String, required: true, maxlength: 64 },
  sourceVersion: { type: Number, min: 1, default: 1 },
  status: {
    type: String,
    enum: ["pending", "generated", "reviewed", "outdated", "failed"],
    default: "pending",
    index: true,
  },
  content: { type: translatedContentSchema, default: undefined },
  previousContent: { type: translatedContentSchema, default: undefined },
  contentSourceHash: String,
  generatedAt: Date,
  reviewedAt: Date,
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  retryCount: { type: Number, min: 0, default: 0 },
  lastError: { type: String, trim: true, maxlength: 1000 },
}, { timestamps: true });

opportunityTranslationSchema.index({ job: 1, locale: 1 }, { unique: true });
opportunityTranslationSchema.index({ locale: 1, status: 1, updatedAt: 1 });

export default mongoose.models.OpportunityTranslation || mongoose.model("OpportunityTranslation", opportunityTranslationSchema);
