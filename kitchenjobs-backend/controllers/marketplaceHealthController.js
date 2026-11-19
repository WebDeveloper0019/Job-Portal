import Application from "../models/Application.js";
import Job from "../models/Job.js";
import User from "../models/user.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { buildResponsivenessSummary } from "../utils/applicationResponsiveness.js";

export const getMarketplaceHealth = asyncHandler(async (_req, res) => {
  const now = new Date();
  const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const next7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [applications, activeJobs, expiringJobs, staleActiveJobs] = await Promise.all([
    Application.aggregate([
      { $match: { appliedAt: { $gte: last30Days }, recruiter: { $ne: null }, privacyAnonymizedAt: { $exists: false } } },
      { $lookup: { from: User.collection.name, localField: "recruiter", foreignField: "_id", as: "marketRecruiter" } },
      { $unwind: "$marketRecruiter" },
      { $match: { "marketRecruiter.role": "recruiter", "marketRecruiter.status": { $nin: ["deleted", "pending_deletion", "blocked"] } } },
      { $project: { status: 1, appliedAt: 1, createdAt: 1, timeline: 1, recruiterActivity: 1, responseTracking: 1 } },
      { $sort: { appliedAt: -1 } },
      { $limit: 10_000 },
    ]),
    Job.countDocuments({ status: "active" }),
    Job.countDocuments({ status: "active", expiresAt: { $gte: now, $lte: next7Days } }),
    Job.countDocuments({ status: "active", expiresAt: { $lt: now } }),
  ]);

  const response = buildResponsivenessSummary(applications, now);
  res.status(200).json({
    success: true,
    data: {
      generatedAt: now,
      periodDays: 30,
      privacy: "Aggregate marketplace operations only. Candidate names, contact details, messages and document contents are excluded.",
      applications: {
        total: applications.length,
        ...response,
      },
      jobs: {
        active: activeJobs,
        expiringWithin7Days: expiringJobs,
        staleActive: staleActiveJobs,
      },
    },
  });
});
