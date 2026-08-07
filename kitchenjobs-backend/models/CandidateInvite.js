import mongoose from "mongoose";

const candidateInviteSchema = new mongoose.Schema(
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
    candidateUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: true,
      index: true,
    },
    message: { type: String, trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ["sent", "viewed", "accepted", "declined", "applied"],
      default: "sent",
      index: true,
    },
    sentAt: { type: Date, default: Date.now },
    viewedAt: Date,
    respondedAt: Date,
  },
  { timestamps: true }
);

candidateInviteSchema.index(
  { recruiterUser: 1, candidate: 1, job: 1 },
  { unique: true }
);
candidateInviteSchema.index({ candidateUser: 1, status: 1, sentAt: -1 });

const CandidateInvite = mongoose.model("CandidateInvite", candidateInviteSchema);
export default CandidateInvite;
