import mongoose from "mongoose";

const recruiterCreditUsageSchema = new mongoose.Schema(
  {
    recruiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Recruiter",
      required: true,
      index: true,
    },
    creditField: {
      type: String,
      enum: [
        "candidateUnlocks",
        "aiCredits",
        "endorsementCredits",
        "interviewCredits",
      ],
      required: true,
    },
    usageType: { type: String, required: true, trim: true, maxlength: 80 },
    idempotencyKey: { type: String, required: true, trim: true, maxlength: 160 },
    resourceType: { type: String, trim: true, maxlength: 80 },
    resourceId: { type: String, trim: true, maxlength: 120 },
    amount: { type: Number, min: 1, default: 1 },
    creditsRemaining: { type: Number, min: 0, required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

recruiterCreditUsageSchema.index(
  { recruiter: 1, usageType: 1, idempotencyKey: 1 },
  { unique: true }
);
recruiterCreditUsageSchema.index({ recruiter: 1, createdAt: -1 });

const RecruiterCreditUsage = mongoose.model(
  "RecruiterCreditUsage",
  recruiterCreditUsageSchema
);

export default RecruiterCreditUsage;
