import mongoose from "mongoose";

const channelSchema = new mongoose.Schema({
  status: { type: String, enum: ["not_queued", "queued", "processing", "sent", "delivered", "failed", "skipped"], default: "not_queued", index: true },
  processingAt: Date,
  sentAt: Date,
  deliveredAt: Date,
  providerMessageId: String,
  error: { type: String, maxlength: 500 },
}, { _id: false });

const jobAlertSchema = new mongoose.Schema({
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: "Candidate", required: true, index: true },
  candidateUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true, index: true },
  notification: { type: mongoose.Schema.Types.ObjectId, ref: "Notification" },
  matchScore: { type: Number, min: 0, max: 100, required: true, index: true },
  matchBreakdown: { type: mongoose.Schema.Types.Mixed, default: {} },
  priorityScore: { type: Number, default: 0, index: true },
  priorityBreakdown: { type: mongoose.Schema.Types.Mixed, default: {} },
  jobCategory: { type: String, trim: true, index: true },
  jobType: { type: String, trim: true, index: true },
  jobRoleTokens: [{ type: String, trim: true, maxlength: 40 }],
  email: { type: channelSchema, default: () => ({}) },
  whatsapp: { type: channelSchema, default: () => ({}) },
  engagement: {
    viewed: { type: Boolean, default: false }, viewedAt: Date,
    applied: { type: Boolean, default: false }, appliedAt: Date,
    saved: { type: Boolean, default: false }, savedAt: Date,
  },
  reminderCount: { type: Number, default: 0, min: 0 },
  nextReminderAt: Date,
  nextEmailAttemptAt: Date,
  status: { type: String, enum: ["queued", "email_sent", "engaged", "reminded", "completed", "cancelled", "failed"], default: "queued", index: true },
}, { timestamps: true });

jobAlertSchema.index({ candidateUser: 1, job: 1 }, { unique: true });
jobAlertSchema.index({ status: 1, nextReminderAt: 1 });

export default mongoose.model("JobAlert", jobAlertSchema);
