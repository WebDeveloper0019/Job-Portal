import mongoose from "mongoose";

const socialLinksSchema = new mongoose.Schema(
  {
    linkedin: { type: String, trim: true, maxlength: 500, default: "" },
    instagram: { type: String, trim: true, maxlength: 500, default: "" },
    facebook: { type: String, trim: true, maxlength: 500, default: "" },
    twitter: { type: String, trim: true, maxlength: 500, default: "" },
    youtube: { type: String, trim: true, maxlength: 500, default: "" },
  },
  { _id: false }
);

const featureSettingsSchema = new mongoose.Schema(
  {
    chatbotEnabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const billingTaxSettingsSchema = new mongoose.Schema(
  {
    gstRate: { type: Number, enum: [0, 5, 12, 18, 28], default: 18 },
    taxMode: { type: String, enum: ["exclusive"], default: "exclusive" },
    revision: { type: Number, min: 1, default: 1 },
    changedAt: { type: Date },
  },
  { _id: false }
);

const siteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: "default" },
    socialLinks: { type: socialLinksSchema, default: () => ({}) },
    features: { type: featureSettingsSchema, default: () => ({}) },
    billingTax: { type: billingTaxSettingsSchema, default: () => ({}) },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export default mongoose.model("SiteSettings", siteSettingsSchema);
