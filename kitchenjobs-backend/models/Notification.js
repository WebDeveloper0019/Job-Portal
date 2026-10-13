import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "application_received",
        "application_status_updated",
        "interview_reminder",
        "verification_approved",
        "verification_rejected",
        "job_alert",
        "candidate_invite",
        "hiring_message",
        "candidate_assignment",
        "plan_expiry",
        "support_ticket",
        "system",
      ],
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    eventCode: { type: String, maxlength: 80 },
    eventVersion: { type: Number, min: 1 },
    eventData: { jobTitle: String, companyName: String, status: String, scheduledAt: String },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    entityType: {
      type: String,
      enum: ["application", "job", "recruiter", "candidate", "verification", "company_review", "support_ticket", "system"],
      default: "system",
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    actionUrl: {
      type: String,
      trim: true,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: Date,
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

const Notification = mongoose.model("Notification", notificationSchema);

export default Notification;
