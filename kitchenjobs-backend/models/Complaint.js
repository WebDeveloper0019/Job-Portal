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
      enum: ["job", "recruiter", "candidate", "application", "system", "other"],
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
      enum: ["open", "in_review", "resolved", "dismissed"],
      default: "open",
      index: true,
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    resolutionNote: { type: String, trim: true, maxlength: 1000 },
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
