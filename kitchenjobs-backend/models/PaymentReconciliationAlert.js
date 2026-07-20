import mongoose from "mongoose";

const paymentReconciliationAlertSchema = new mongoose.Schema(
  {
    accountType: {
      type: String,
      enum: ["candidate", "recruiter"],
      required: true,
      index: true,
    },
    transactionId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    providerSessionId: { type: String, trim: true, index: true },
    status: {
      type: String,
      enum: ["open", "resolved"],
      default: "open",
      index: true,
    },
    severity: {
      type: String,
      enum: ["warning", "critical"],
      default: "warning",
    },
    attempts: { type: Number, default: 0, min: 0 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    firstSeenAt: { type: Date, default: Date.now },
    lastSeenAt: { type: Date, default: Date.now },
    resolvedAt: Date,
  },
  { timestamps: true }
);

paymentReconciliationAlertSchema.index(
  { accountType: 1, transactionId: 1 },
  { unique: true }
);

export default mongoose.model(
  "PaymentReconciliationAlert",
  paymentReconciliationAlertSchema
);
