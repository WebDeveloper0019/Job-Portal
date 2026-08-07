import mongoose from "mongoose";

const hiringMessageSchema = new mongoose.Schema(
  {
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: "HiringConversation", required: true, index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    senderRole: { type: String, enum: ["candidate", "recruiter"], required: true },
    body: { type: String, required: true, trim: true, maxlength: 3000 },
    readAt: Date,
  },
  { timestamps: true }
);

hiringMessageSchema.index({ conversation: 1, createdAt: 1 });
export default mongoose.model("HiringMessage", hiringMessageSchema);
