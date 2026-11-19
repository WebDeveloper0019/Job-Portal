import Application from "../models/Application.js";
import Candidate from "../models/Candidate.js";
import Job from "../models/Job.js";
import Recruiter from "../models/Recruiter.js";
import User from "../models/user.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { buildFunnelStages } from "../utils/activationFunnel.js";

const activeUserMatch = (role) => ({
  "funnelUser.role": role,
  "funnelUser.status": { $nin: ["deleted", "pending_deletion"] },
});

const countDistinctActive = async (Model, match, field, role) => {
  const [result] = await Model.aggregate([
    { $match: { ...match, [field]: { $ne: null } } },
    { $group: { _id: `$${field}` } },
    { $lookup: { from: User.collection.name, localField: "_id", foreignField: "_id", as: "funnelUser" } },
    { $unwind: "$funnelUser" },
    { $match: activeUserMatch(role) },
    { $count: "total" },
  ]);
  return Number(result?.total || 0);
};

const countProfilesForActiveUsers = async (Model, match, role) => {
  const [result] = await Model.aggregate([
    { $match: match },
    { $lookup: { from: User.collection.name, localField: "user", foreignField: "_id", as: "funnelUser" } },
    { $unwind: "$funnelUser" },
    { $match: activeUserMatch(role) },
    { $count: "total" },
  ]);
  return Number(result?.total || 0);
};

const dailyCounts = async (Model, match, dateField, days = 30) => {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  return Model.aggregate([
    { $match: { ...match, [dateField]: { $gte: start } } },
    { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: `$${dateField}`, timezone: "Asia/Kolkata" } }, count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, date: "$_id", count: 1 } },
  ]);
};

export const getActivationFunnel = asyncHandler(async (_req, res) => {
  const activeUser = { status: { $nin: ["deleted", "pending_deletion"] } };
  const candidateProgressStatuses = ["shortlisted", "interview_scheduled", "hired"];
  const recruiterResponseStatuses = ["viewed", "under_review", "shortlisted", "interview_scheduled", "hired", "rejected"];

  const [
    candidateRegistrations,
    candidateProfilesReady,
    candidateApplicants,
    shortlistedCandidates,
    hiredCandidates,
    recruiterRegistrations,
    verifiedRecruiters,
    publishingRecruiters,
    respondingRecruiters,
    hiringRecruiters,
    registrationTrend,
    applicationTrend,
    jobTrend,
  ] = await Promise.all([
    User.countDocuments({ role: "candidate", ...activeUser }),
    countProfilesForActiveUsers(Candidate, { profileCompletion: { $gte: 80 } }, "candidate"),
    countDistinctActive(Application, {}, "candidateUser", "candidate"),
    countDistinctActive(Application, { status: { $in: candidateProgressStatuses } }, "candidateUser", "candidate"),
    countDistinctActive(Application, { status: "hired" }, "candidateUser", "candidate"),
    User.countDocuments({ role: "recruiter", ...activeUser }),
    countProfilesForActiveUsers(Recruiter, { "verification.status": "verified" }, "recruiter"),
    countDistinctActive(Job, { status: { $ne: "draft" }, moderationStatus: { $in: ["approved", null] } }, "postedBy", "recruiter"),
    countDistinctActive(Application, { status: { $in: recruiterResponseStatuses } }, "recruiter", "recruiter"),
    countDistinctActive(Application, { status: "hired" }, "recruiter", "recruiter"),
    dailyCounts(User, { role: { $in: ["candidate", "recruiter"] }, ...activeUser }, "createdAt"),
    dailyCounts(Application, {}, "appliedAt"),
    dailyCounts(Job, { status: { $ne: "draft" } }, "publishedAt"),
  ]);

  res.status(200).json({
    success: true,
    data: {
      generatedAt: new Date(),
      privacy: "Aggregate operational counts only. No personal profiles or message content are included.",
      candidates: buildFunnelStages([
        { key: "registered", label: "Registered", count: candidateRegistrations },
        { key: "profile_ready", label: "Profile 80%+", count: candidateProfilesReady },
        { key: "applied", label: "Applied at least once", count: candidateApplicants },
        { key: "progressed", label: "Shortlisted or beyond", count: shortlistedCandidates },
        { key: "hired", label: "Hired", count: hiredCandidates },
      ]),
      recruiters: buildFunnelStages([
        { key: "registered", label: "Registered", count: recruiterRegistrations },
        { key: "verified", label: "Verified", count: verifiedRecruiters },
        { key: "published", label: "Published a job", count: publishingRecruiters },
        { key: "responded", label: "Acted on an application", count: respondingRecruiters },
        { key: "hired", label: "Recorded a hire", count: hiringRecruiters },
      ]),
      last30Days: {
        registrations: registrationTrend,
        applications: applicationTrend,
        publishedJobs: jobTrend,
      },
    },
  });
});

