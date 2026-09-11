import mongoose from "mongoose";
import { liveLocales } from "../config/localeRegistry.js";

const translatedCompanyContentSchema = new mongoose.Schema({
  displayName: { type: String, trim: true, maxlength: 200 },
  headline: { type: String, trim: true, maxlength: 300 },
  description: { type: String, trim: true, maxlength: 6000 },
  industry: { type: String, trim: true, maxlength: 200 },
  benefits: [{ type: String, trim: true, maxlength: 240 }],
  culture: [{ type: String, trim: true, maxlength: 400 }],
}, { _id: false });

const companyTranslationSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
  locale: { type: String, enum: liveLocales.filter((locale) => locale !== "en"), required: true },
  sourceHash: { type: String, required: true, maxlength: 64 },
  sourceVersion: { type: Number, min: 1, default: 1 },
  status: {
    type: String,
    enum: ["pending", "generated", "reviewed", "outdated", "failed"],
    default: "pending",
    index: true,
  },
  content: { type: translatedCompanyContentSchema, default: undefined },
  previousContent: { type: translatedCompanyContentSchema, default: undefined },
  contentSourceHash: String,
  generatedAt: Date,
  reviewedAt: Date,
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  retryCount: { type: Number, min: 0, default: 0 },
  lastError: { type: String, trim: true, maxlength: 1000 },
}, { timestamps: true });

companyTranslationSchema.index({ company: 1, locale: 1 }, { unique: true });
companyTranslationSchema.index({ locale: 1, status: 1, updatedAt: 1 });

export default mongoose.models.CompanyTranslation || mongoose.model("CompanyTranslation", companyTranslationSchema);
