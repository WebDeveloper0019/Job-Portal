import mongoose from "mongoose";

const hiringConversationSchema = new mongoose.Schema(
  {
    application: { type: mongoose.Schema.Types.ObjectId, ref: "Application", required: true, unique: true, index: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true, index: true },
    recruiterUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    candidateUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    lastMessageAt: { type: Date, default: Date.now, index: true },
    recruiterUnreadCount: { type: Number, min: 0, default: 0 },
    candidateUnreadCount: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

hiringConversationSchema.index({ recruiterUser: 1, lastMessageAt: -1 });
hiringConversationSchema.index({ candidateUser: 1, lastMessageAt: -1 });

export default mongoose.model("HiringConversation", hiringConversationSchema);
