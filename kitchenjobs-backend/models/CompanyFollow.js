import mongoose from "mongoose";

const companyFollowSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: "Candidate", required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  alerts: {
    newJobs: { type: Boolean, default: true },
    internships: { type: Boolean, default: true },
    preferredLocationsOnly: { type: Boolean, default: false },
    categories: [{ type: String, trim: true, maxlength: 80 }],
  },
}, { timestamps: true });

companyFollowSchema.index({ company: 1, user: 1 }, { unique: true });
companyFollowSchema.index({ user: 1, updatedAt: -1 });

const CompanyFollow = mongoose.model("CompanyFollow", companyFollowSchema);
export default CompanyFollow;
