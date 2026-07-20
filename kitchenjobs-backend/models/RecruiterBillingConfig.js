import mongoose from "mongoose";

const recruiterBillingConfigSchema = new mongoose.Schema(
  {
    key: { type: String, default: "recruiter", unique: true, immutable: true },
    catalog: { type: mongoose.Schema.Types.Mixed, required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    revision: { type: Number, default: 1, min: 1 },
  },
  { timestamps: true }
);

const RecruiterBillingConfig = mongoose.model(
  "RecruiterBillingConfig",
  recruiterBillingConfigSchema
);

export default RecruiterBillingConfig;
