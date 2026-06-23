import mongoose from "mongoose";

const savedJobSchema = new mongoose.Schema(
  {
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
  },
  { timestamps: true }
);

savedJobSchema.index({ candidateUser: 1, job: 1 }, { unique: true });
savedJobSchema.index({ candidateUser: 1, createdAt: -1 });

const SavedJob = mongoose.model("SavedJob", savedJobSchema);

export default SavedJob;
