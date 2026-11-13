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
    purchaseType: {
      type: String,
      enum: ["plan", "cart"],
      default: "plan",
    },
    items: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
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
      enum: ["stripe", "ccavenue", "promotion"],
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
    recordType: {
      type: String,
      enum: ["checkout_session", "financial_transaction"],
      default: "checkout_session",
      index: true,
    },
    status: {
      type: String,
      enum: [
        "created",
        "processing",
        "paid",
        "failed",
        "cancelled",
        "expired",
        "refund_requested",
        "refund_pending",
        "refunded",
        "refund_rejected",
      ],
      default: "created",
      index: true,
    },
    paidAt: Date,
    processingAt: Date,
    invoice: {
      number: { type: String, trim: true, index: true },
      generatedAt: Date,
      sentAt: Date,
      details: mongoose.Schema.Types.Mixed,
      creditNote: mongoose.Schema.Types.Mixed,
    },
    refund: {
      requestedAt: Date,
      requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      reason: { type: String, trim: true, maxlength: 500 },
      reviewedAt: Date,
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      adminNote: { type: String, trim: true, maxlength: 500 },
      gatewayReference: { type: String, trim: true, maxlength: 120 },
      settledAt: Date,
    },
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
recruiterTransactionSchema.index({ recordType: 1, status: 1, createdAt: -1 });

const RecruiterTransaction = mongoose.model(
  "RecruiterTransaction",
  recruiterTransactionSchema
);

export default RecruiterTransaction;
