import mongoose from "mongoose";

const inquiryTimelineSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ["created", "email_sent", "email_failed", "status_changed", "note_added", "reply_sent"],
      required: true,
    },
    label: { type: String, required: true, trim: true, maxlength: 140 },
    note: { type: String, trim: true, maxlength: 1000 },
    by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const inquiryReplySchema = new mongoose.Schema(
  {
    message: { type: String, required: true, trim: true, maxlength: 4000 },
    subject: { type: String, trim: true, maxlength: 180 },
    recipient: { type: String, trim: true, lowercase: true, maxlength: 160 },
    provider: {
      type: String,
      enum: ["resend", "system", "other"],
      default: "resend",
    },
    providerMessageId: { type: String, trim: true, maxlength: 180 },
    deliveryStatus: {
      type: String,
      enum: ["queued", "sent", "delivered", "opened", "clicked", "failed", "bounced", "complained"],
      default: "sent",
    },
    sentBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    sentAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const inquirySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["contact", "sales"],
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160, index: true },
    phone: { type: String, trim: true, maxlength: 24 },
    subject: { type: String, trim: true, maxlength: 140 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    companyName: { type: String, trim: true, maxlength: 160 },
    hiringRequirement: { type: String, trim: true, maxlength: 80 },
    source: {
      type: String,
      enum: ["contact_page", "contact_sales", "help_center", "unknown"],
      default: "unknown",
      index: true,
    },
    status: {
      type: String,
      enum: ["new", "in_progress", "resolved", "spam"],
      default: "new",
      index: true,
    },
    priority: {
      type: String,
      enum: ["normal", "high"],
      default: "normal",
      index: true,
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    firstRespondedAt: Date,
    resolvedAt: Date,
    lastAdminActionAt: Date,
    emailDelivery: {
      internalSentAt: Date,
      confirmationSentAt: Date,
      lastError: { type: String, trim: true, maxlength: 500 },
    },
    timeline: [inquiryTimelineSchema],
    replies: [inquiryReplySchema],
  },
  { timestamps: true }
);

inquirySchema.index({ createdAt: -1, _id: -1 });
inquirySchema.index({ status: 1, createdAt: -1 });
inquirySchema.index({ type: 1, createdAt: -1 });
inquirySchema.index({ name: "text", email: "text", subject: "text", message: "text", companyName: "text" });

const Inquiry = mongoose.model("Inquiry", inquirySchema);

export default Inquiry;
