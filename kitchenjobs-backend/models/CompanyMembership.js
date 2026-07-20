import mongoose from "mongoose";

export const COMPANY_ROLES = ["owner", "admin", "hr_admin", "recruiter", "hiring_manager", "interviewer", "billing", "viewer"];

const companyMembershipSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  role: { type: String, enum: COMPANY_ROLES, required: true, default: "recruiter" },
  status: { type: String, enum: ["invited", "active", "suspended", "removed"], default: "invited", index: true },
  outletScope: [{ type: mongoose.Schema.Types.ObjectId, ref: "CompanyLocation" }],
  invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  joinedAt: Date,
}, { timestamps: true });

companyMembershipSchema.index({ company: 1, user: 1 }, { unique: true });
companyMembershipSchema.index(
  { company: 1, role: 1 },
  { unique: true, partialFilterExpression: { role: "owner" } }
);
companyMembershipSchema.index({ user: 1, status: 1, updatedAt: -1 });

const CompanyMembership = mongoose.model("CompanyMembership", companyMembershipSchema);
export default CompanyMembership;
