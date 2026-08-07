import mongoose from "mongoose";

const recruiterSavedSearchSchema = new mongoose.Schema(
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
    name: { type: String, required: true, trim: true, maxlength: 100 },
    filters: {
      keyword: { type: String, trim: true, maxlength: 80 },
      location: { type: String, trim: true, maxlength: 60 },
      skill: { type: String, trim: true, maxlength: 60 },
      department: { type: String, trim: true, maxlength: 60 },
      minExperienceMonths: { type: Number, min: 0, max: 720 },
      maxExperienceMonths: { type: Number, min: 0, max: 720 },
      expectedSalaryMin: { type: Number, min: 0, max: 12000000 },
      expectedSalaryMax: { type: Number, min: 0, max: 12000000 },
      sort: { type: String, trim: true, maxlength: 40 },
      jobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job" },
    },
    lastRunAt: Date,
    sharedWithCompany: { type: Boolean, default: false },
  },
  { timestamps: true }
);

recruiterSavedSearchSchema.index(
  { recruiterUser: 1, name: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } }
);
recruiterSavedSearchSchema.index({ recruiterUser: 1, updatedAt: -1 });

const RecruiterSavedSearch = mongoose.model(
  "RecruiterSavedSearch",
  recruiterSavedSearchSchema
);
export default RecruiterSavedSearch;
