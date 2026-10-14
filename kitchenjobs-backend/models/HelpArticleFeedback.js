import mongoose from "mongoose";

const helpArticleFeedbackSchema = new mongoose.Schema({
  article: { type: mongoose.Schema.Types.ObjectId, ref: "HelpArticle", required: true, index: true },
  fingerprint: { type: String, required: true, trim: true, maxlength: 64 },
  helpful: { type: Boolean, required: true },
}, { timestamps: true });

helpArticleFeedbackSchema.index({ article: 1, fingerprint: 1 }, { unique: true });

export default mongoose.model("HelpArticleFeedback", helpArticleFeedbackSchema);
