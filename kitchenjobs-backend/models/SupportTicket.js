import mongoose from "mongoose";

const supportAttachmentSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, select: false },
    originalName: { type: String, required: true, trim: true, maxlength: 180 },
    fileType: { type: String, required: true, trim: true, maxlength: 120 },
    size: { type: Number, required: true, min: 1, max: 5 * 1024 * 1024 },
    securityScan: { type: String, enum: ["clean", "skipped"], required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const supportMessageSchema = new mongoose.Schema(
  {
    body: { type: String, required: true, trim: true, maxlength: 5000 },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    authorRole: { type: String, enum: ["customer", "support"], required: true },
    internal: { type: Boolean, default: false },
    deliveryStatus: {
      type: String,
      enum: ["not_applicable", "queued", "sent", "failed", "unavailable"],
      default: "not_applicable",
    },
    deliveryError: { type: String, trim: true, maxlength: 500 },
    deliveredAt: Date,
    attachments: { type: [supportAttachmentSchema], default: [] },
  },
  { timestamps: true }
);

const supportTicketSchema = new mongoose.Schema(
  {
    ticketNumber: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    accountType: { type: String, enum: ["candidate", "recruiter"], required: true, index: true },
    category: {
      type: String,
      enum: ["account", "job_search", "application", "recruiting", "billing", "technical", "safety", "other"],
      required: true,
      index: true,
    },
    subject: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    impact: { type: String, enum: ["low", "normal", "high"], default: "normal" },
    priority: { type: String, enum: ["normal", "high", "urgent"], default: "normal", index: true },
    status: {
      type: String,
      enum: ["new", "in_progress", "waiting_on_user", "waiting_on_support", "resolved", "closed", "spam"],
      default: "new",
      index: true,
    },
    relatedRecord: {
      kind: { type: String, enum: ["job", "internship", "application", "payment", "profile", "other"] },
      id: { type: String, trim: true, maxlength: 120 },
      label: { type: String, trim: true, maxlength: 180 },
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    responseDueAt: { type: Date, index: true },
    resolutionDueAt: { type: Date, index: true },
    satisfaction: {
      rating: { type: Number, min: 1, max: 5 },
      comment: { type: String, trim: true, maxlength: 500 },
      submittedAt: Date,
    },
    messages: { type: [supportMessageSchema], default: [] },
    firstRespondedAt: Date,
    resolvedAt: Date,
    closedAt: Date,
    lastCustomerMessageAt: Date,
    lastSupportMessageAt: Date,
    requesterState: {
      deliveryAvailable: { type: Boolean, default: true },
      deletedAt: Date,
    },
    retention: {
      anonymizeAt: Date,
      anonymizedAt: Date,
      legalHold: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

supportTicketSchema.index({ user: 1, updatedAt: -1 });
supportTicketSchema.index({ status: 1, priority: -1, updatedAt: -1 });
supportTicketSchema.index({ assignedTo: 1, status: 1, updatedAt: -1 });
supportTicketSchema.index({ "retention.anonymizeAt": 1, "retention.legalHold": 1 });
supportTicketSchema.index({ ticketNumber: "text", subject: "text", description: "text" });

export default mongoose.model("SupportTicket", supportTicketSchema);
