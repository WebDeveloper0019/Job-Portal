import mongoose from "mongoose";

const invoiceDeliverySchema = new mongoose.Schema(
  {
    accountType: { type: String, enum: ["candidate", "recruiter"], required: true },
    transactionId: { type: mongoose.Schema.Types.ObjectId, required: true },
    recipient: { type: String, required: true, lowercase: true, trim: true },
    invoice: { type: mongoose.Schema.Types.Mixed, required: true },
    status: { type: String, enum: ["pending", "processing", "sent", "failed", "cancelled"], default: "pending", index: true },
    attempts: { type: Number, default: 0, min: 0 },
    nextAttemptAt: { type: Date, default: Date.now, index: true },
    lockedAt: Date,
    sentAt: Date,
    cancelledAt: Date,
    cancellationReason: { type: String, trim: true, maxlength: 300 },
    lastError: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

invoiceDeliverySchema.index({ accountType: 1, transactionId: 1 }, { unique: true });

export default mongoose.model("InvoiceDelivery", invoiceDeliverySchema);
