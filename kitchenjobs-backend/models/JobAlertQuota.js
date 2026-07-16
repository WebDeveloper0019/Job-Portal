import mongoose from "mongoose";

const schema = new mongoose.Schema({
  candidateUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  dateKey: { type: String, required: true },
  emailCount: { type: Number, default: 0, min: 0 },
  whatsappCount: { type: Number, default: 0, min: 0 },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
}, { timestamps: true });

schema.index({ candidateUser: 1, dateKey: 1 }, { unique: true });

export default mongoose.model("JobAlertQuota", schema);
