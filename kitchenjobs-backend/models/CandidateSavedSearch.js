import mongoose from "mongoose";

const candidateSavedSearchSchema = new mongoose.Schema(
  {
    candidateUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    opportunityType: {
      type: String,
      enum: ["jobs", "internships"],
      required: true,
    },
    path: {
      type: String,
      required: true,
      maxlength: 1200,
    },
  },
  { timestamps: true }
);

candidateSavedSearchSchema.index(
  { candidateUser: 1, path: 1 },
  { unique: true }
);
candidateSavedSearchSchema.index({ candidateUser: 1, createdAt: -1 });

const CandidateSavedSearch = mongoose.model(
  "CandidateSavedSearch",
  candidateSavedSearchSchema
);

export default CandidateSavedSearch;
