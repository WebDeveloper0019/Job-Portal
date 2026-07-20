import mongoose from "mongoose";

const adminAuditOutboxSchema = new mongoose.Schema(
  {
    eventId: { type: String, required: true, unique: true, index: true },
    event: { type: mongoose.Schema.Types.Mixed, required: true },
    status: {
      type: String,
      enum: ["pending", "processing", "failed"],
      default: "pending",
      index: true,
    },
    attempts: { type: Number, default: 0, min: 0 },
    nextAttemptAt: { type: Date, default: Date.now, index: true },
    lockedAt: Date,
    lastError: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

adminAuditOutboxSchema.index({ status: 1, nextAttemptAt: 1 });

export default mongoose.model("AdminAuditOutbox", adminAuditOutboxSchema);
