import mongoose from "mongoose";

const candidateBillingConfigSchema = new mongoose.Schema(
  {
    key: { type: String, default: "candidate", unique: true, immutable: true },
    catalog: { type: mongoose.Schema.Types.Mixed, required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    revision: { type: Number, default: 1, min: 1 },
  },
  { timestamps: true }
);

export default mongoose.model("CandidateBillingConfig", candidateBillingConfigSchema);
