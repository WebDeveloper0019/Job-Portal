import mongoose from "mongoose";

const candidateTransactionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: "Candidate", required: true, index: true },
  planKey: { type: String, enum: ["pro", "premium"], required: true },
  planName: { type: String, required: true, trim: true },
  billingCycle: { type: String, enum: ["monthly", "yearly"], required: true },
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, default: "inr", lowercase: true, trim: true },
  provider: { type: String, enum: ["ccavenue", "promotion"], default: "ccavenue" },
  providerSessionId: { type: String, required: true, trim: true },
  providerPaymentIntentId: { type: String, trim: true },
  recordType: { type: String, enum: ["checkout_session", "financial_transaction"], default: "checkout_session", index: true },
  status: { type: String, enum: ["created", "processing", "paid", "failed", "cancelled", "expired", "refund_requested", "refund_pending", "refunded", "refund_rejected"], default: "created", index: true },
  paidAt: Date,
  processingAt: Date,
  invoice: { number: { type: String, trim: true, index: true }, generatedAt: Date, sentAt: Date, details: mongoose.Schema.Types.Mixed, creditNote: mongoose.Schema.Types.Mixed },
  refund: { requestedAt: Date, requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, reason: { type: String, trim: true, maxlength: 500 }, reviewedAt: Date, reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, adminNote: { type: String, trim: true, maxlength: 500 }, gatewayReference: { type: String, trim: true, maxlength: 120 }, settledAt: Date },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

candidateTransactionSchema.index({ provider: 1, providerSessionId: 1 }, { unique: true });
candidateTransactionSchema.index({ recordType: 1, status: 1, createdAt: -1 });

export default mongoose.model("CandidateTransaction", candidateTransactionSchema);
