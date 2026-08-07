import mongoose from "mongoose";

const recruiterCandidateSchema = new mongoose.Schema(
  {
    recruiterUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    recruiterProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Recruiter",
      required: true,
      index: true,
    },
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Candidate",
      required: true,
      index: true,
    },
    saved: { type: Boolean, default: false },
    unlocked: { type: Boolean, default: false },
    viewedAt: Date,
    viewCountedAt: Date,
    unlockedAt: Date,
    downloadedAt: Date,
    notes: { type: String, trim: true, maxlength: 1500 },
    tags: [{ type: String, trim: true, maxlength: 50 }],
    rating: { type: Number, min: 0, max: 5, default: 0 },
    lastInvitedJob: { type: mongoose.Schema.Types.ObjectId, ref: "Job" },
    lastInvitedAt: Date,
    lastInviteStatus: {
      type: String,
      enum: ["", "sent", "viewed", "accepted", "declined", "applied"],
      default: "",
    },
  },
  { timestamps: true }
);

recruiterCandidateSchema.index(
  { recruiterUser: 1, candidate: 1 },
  { unique: true }
);
recruiterCandidateSchema.index({ recruiterUser: 1, saved: 1, updatedAt: -1 });
recruiterCandidateSchema.index({ recruiterUser: 1, unlocked: 1, updatedAt: -1 });

const RecruiterCandidate = mongoose.model(
  "RecruiterCandidate",
  recruiterCandidateSchema
);

export default RecruiterCandidate;
