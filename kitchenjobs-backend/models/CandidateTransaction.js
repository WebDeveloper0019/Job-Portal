import mongoose from "mongoose";

const candidateTransactionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: "Candidate", required: true, index: true },
  planKey: { type: String, enum: ["pro", "premium"], required: true },
  planName: { type: String, required: true, trim: true },
  billingCycle: { type: String, enum: ["monthly", "yearly"], required: true },
  amount: { type: Number, required: true, min: 1 },
  currency: { type: String, default: "inr", lowercase: true, trim: true },
  provider: { type: String, enum: ["ccavenue"], default: "ccavenue" },
  providerSessionId: { type: String, required: true, trim: true },
  providerPaymentIntentId: { type: String, trim: true },
  status: { type: String, enum: ["created", "paid", "failed", "cancelled", "refund_requested", "refunded", "refund_rejected"], default: "created", index: true },
  paidAt: Date,
  invoice: { number: { type: String, trim: true, index: true }, generatedAt: Date },
  refund: { requestedAt: Date, requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, reason: { type: String, trim: true, maxlength: 500 }, reviewedAt: Date, reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, adminNote: { type: String, trim: true, maxlength: 500 } },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

candidateTransactionSchema.index({ provider: 1, providerSessionId: 1 }, { unique: true });

export default mongoose.model("CandidateTransaction", candidateTransactionSchema);
