import mongoose from "mongoose";

const candidateAssignmentSchema = new mongoose.Schema(
  {
    application: { type: mongoose.Schema.Types.ObjectId, ref: "Application", required: true, index: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true, index: true },
    recruiterUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    candidateUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    instructions: { type: String, required: true, trim: true, maxlength: 5000 },
    dueAt: Date,
    attachment: {
      key: String,
      url: String,
      originalName: { type: String, trim: true, maxlength: 255 },
      fileType: { type: String, trim: true, maxlength: 120 },
      size: Number,
      uploadedAt: Date,
    },
    status: { type: String, enum: ["assigned", "submitted", "reviewed", "closed"], default: "assigned", index: true },
    submission: {
      response: { type: String, trim: true, maxlength: 5000 },
      link: { type: String, trim: true, maxlength: 500 },
      submittedAt: Date,
    },
    review: {
      rating: { type: Number, min: 0, max: 5, default: 0 },
      notes: { type: String, trim: true, maxlength: 2000 },
      reviewedAt: Date,
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    },
  },
  { timestamps: true }
);

candidateAssignmentSchema.index({ application: 1, createdAt: -1 });
candidateAssignmentSchema.index({ candidateUser: 1, status: 1, dueAt: 1 });
export default mongoose.model("CandidateAssignment", candidateAssignmentSchema);
