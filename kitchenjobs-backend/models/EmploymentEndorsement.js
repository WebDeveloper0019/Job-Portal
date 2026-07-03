import mongoose from "mongoose";

const employmentEndorsementSchema = new mongoose.Schema(
  {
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
    candidateExperienceId: { type: String, trim: true },
    companyName: { type: String, required: true, trim: true, maxlength: 160 },
    roleTitle: { type: String, required: true, trim: true, maxlength: 120 },
    startDate: Date,
    endDate: Date,
    currentlyWorking: { type: Boolean, default: false },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    note: { type: String, trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    reviewedAt: Date,
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    rejectionReason: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

employmentEndorsementSchema.index({
  recruiterUser: 1,
  candidate: 1,
  candidateExperienceId: 1,
});
employmentEndorsementSchema.index({ status: 1, createdAt: -1 });

const EmploymentEndorsement = mongoose.model(
  "EmploymentEndorsement",
  employmentEndorsementSchema
);

export default EmploymentEndorsement;
