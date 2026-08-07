import mongoose from "mongoose";

const offerLetterSchema = new mongoose.Schema(
  {
    application: { type: mongoose.Schema.Types.ObjectId, ref: "Application", required: true, unique: true, index: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true, index: true },
    recruiterUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    candidateUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    terms: { type: String, required: true, trim: true, maxlength: 8000 },
    salaryAmount: { type: Number, min: 0, max: 120000000 },
    salaryPeriod: { type: String, enum: ["monthly", "yearly", "daily", "hourly"], default: "monthly" },
    startDate: Date,
    expiresAt: Date,
    status: { type: String, enum: ["sent", "accepted", "declined", "withdrawn", "expired"], default: "sent", index: true },
    sentAt: { type: Date, default: Date.now },
    respondedAt: Date,
    responseNote: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

offerLetterSchema.index({ candidateUser: 1, status: 1, sentAt: -1 });
export default mongoose.model("OfferLetter", offerLetterSchema);
