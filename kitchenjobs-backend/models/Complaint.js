import mongoose from "mongoose";

const complaintTimelineSchema = new mongoose.Schema(
  {
    action: { type: String, required: true, trim: true, maxlength: 80 },
    label: { type: String, required: true, trim: true, maxlength: 160 },
    note: { type: String, trim: true, maxlength: 1000 },
    by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    complainant: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    complainantName: { type: String, trim: true, maxlength: 120 },
    complainantEmail: { type: String, trim: true, lowercase: true, maxlength: 160 },
    complainantPhone: { type: String, trim: true, maxlength: 30 },
    againstUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    againstLabel: { type: String, trim: true, maxlength: 160 },
    entityType: {
      type: String,
      enum: ["job", "recruiter", "candidate", "application", "offer", "message", "system", "other"],
      default: "other",
      index: true,
    },
    entityId: { type: mongoose.Schema.Types.ObjectId, index: true },
    category: {
      type: String,
      enum: [
        "fake_job",
        "payment_request",
        "misleading_salary",
        "fake_profile",
        "interview_issue",
        "harassment",
        "spam",
        "suspicious_contact",
        "job_unavailable",
        "other",
      ],
      default: "other",
      index: true,
    },
    subject: { type: String, required: true, trim: true, maxlength: 180 },
    message: { type: String, required: true, trim: true, maxlength: 3000 },
    severity: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
      index: true,
    },
    status: {
      type: String,
      enum: ["open", "in_review", "appeal_pending", "resolved", "dismissed"],
      default: "open",
      index: true,
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    resolutionNote: { type: String, trim: true, maxlength: 1000 },
    publicReason: { type: String, trim: true, maxlength: 500 },
    evidence: {
      job: { type: mongoose.Schema.Types.ObjectId, ref: "Job" },
      application: { type: mongoose.Schema.Types.ObjectId, ref: "Application" },
      snapshot: { type: mongoose.Schema.Types.Mixed },
      automatedFindings: [{
        code: { type: String, trim: true, maxlength: 80 },
        severity: { type: String, trim: true, maxlength: 20 },
        label: { type: String, trim: true, maxlength: 240 },
      }],
      attachments: [{
        key: { type: String, required: true, trim: true },
        name: { type: String, required: true, trim: true, maxlength: 180 },
        mimeType: { type: String, required: true, trim: true, maxlength: 100 },
        size: { type: Number, min: 1, max: 5 * 1024 * 1024 },
      }],
    },
    decision: {
      outcome: { type: String, enum: ["no_violation", "violation_confirmed", "needs_more_review"] },
      enforcement: { type: String, enum: ["none", "warning", "hide_job", "suspend_posting", "temporary_block", "permanent_block", "escalate"] },
      decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      decidedAt: Date,
    },
    appeal: {
      message: { type: String, trim: true, maxlength: 2000 },
      submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      submittedAt: Date,
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      reviewedAt: Date,
      outcome: { type: String, enum: ["upheld", "overturned"] },
    },
    resolvedAt: Date,
    timeline: [complaintTimelineSchema],
  },
  { timestamps: true }
);

complaintSchema.index({
  subject: "text",
  message: "text",
  complainantEmail: "text",
  againstLabel: "text",
});
complaintSchema.index({ status: 1, severity: 1, createdAt: -1 });

const Complaint = mongoose.model("Complaint", complaintSchema);

export default Complaint;
