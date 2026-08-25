import mongoose from "mongoose";

const deliveryLogSchema = new mongoose.Schema(
  {
    channel: {
      type: String,
      enum: ["email", "sms", "whatsapp"],
      required: true,
      index: true,
    },
    provider: {
      type: String,
      enum: ["resend", "msg91", "system", "other"],
      default: "system",
      index: true,
    },
    recipient: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
      index: true,
    },
    recipientUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    template: { type: String, trim: true, maxlength: 120 },
    subject: { type: String, trim: true, maxlength: 220 },
    messageType: { type: String, trim: true, maxlength: 120 },
    providerMessageId: { type: String, trim: true, maxlength: 180, index: true },
    status: {
      type: String,
      enum: ["queued", "sent", "delivered", "read", "opened", "clicked", "failed", "bounced", "complained", "skipped"],
      default: "queued",
      index: true,
    },
    errorMessage: { type: String, trim: true, maxlength: 1000 },
    eventAt: Date,
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

deliveryLogSchema.index({ channel: 1, status: 1, createdAt: -1 });
deliveryLogSchema.index({ provider: 1, providerMessageId: 1 });

const DeliveryLog = mongoose.model("DeliveryLog", deliveryLogSchema);

export default DeliveryLog;
