import mongoose from "mongoose";

const recruiterTransactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    recruiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Recruiter",
      required: true,
      index: true,
    },
    planKey: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    planName: {
      type: String,
      required: true,
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      default: "inr",
    },
    provider: {
      type: String,
      enum: ["stripe", "ccavenue"],
      default: "ccavenue",
    },
    providerSessionId: {
      type: String,
      required: true,
      trim: true,
    },
    providerPaymentIntentId: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ["created", "paid", "failed", "cancelled"],
      default: "created",
      index: true,
    },
    paidAt: Date,
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

recruiterTransactionSchema.index(
  { provider: 1, providerSessionId: 1 },
  { unique: true }
);

const RecruiterTransaction = mongoose.model(
  "RecruiterTransaction",
  recruiterTransactionSchema
);

export default RecruiterTransaction;
