import Application from "../models/Application.js";
import Job from "../models/Job.js";
import User from "../models/user.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { buildResponsivenessSummary } from "../utils/applicationResponsiveness.js";

export const getMarketplaceHealth = asyncHandler(async (_req, res) => {
  const now = new Date();
  const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const next7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [applications, activeJobs, expiringJobs, staleActiveJobs, closureRows, waitingAfterClosure, applicantsInformed, placementRows, placementDisputes] = await Promise.all([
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
    Job.aggregate([
      { $match: { "closureOutcome.closedAt": { $gte: last30Days } } },
      {
        $group: {
          _id: null,
          closed: { $sum: 1 },
          filled: { $sum: { $cond: [{ $eq: ["$closureOutcome.reason", "position_filled"] }, 1, 0] } },
          closedWithoutHire: { $sum: { $cond: [{ $ne: ["$closureOutcome.reason", "position_filled"] }, 1, 0] } },
          averageTimeToHireMs: {
            $avg: {
              $cond: [
                { $and: [{ $eq: ["$closureOutcome.reason", "position_filled"] }, { $ne: ["$publishedAt", null] }] },
                { $subtract: ["$closureOutcome.closedAt", "$publishedAt"] },
                null,
              ],
            },
          },
        },
      },
    ]),
    Application.aggregate([
      { $match: { status: { $in: ["applied", "viewed", "under_review", "shortlisted", "interview_scheduled"] } } },
      { $lookup: { from: Job.collection.name, localField: "job", foreignField: "_id", as: "closedJob" } },
      { $unwind: "$closedJob" },
      { $match: { "closedJob.closureOutcome.closedAt": { $gte: last30Days } } },
      { $count: "total" },
    ]),
    Application.countDocuments({
      "recruiterDecision.source": "job_closure",
      "recruiterDecision.decidedAt": { $gte: last30Days },
    }),
    Application.aggregate([
      { $match: { "placementOutcome.offer.sentAt": { $gte: last30Days } } },
      {
        $group: {
          _id: null,
          offersSent: { $sum: 1 },
          accepted: { $sum: { $cond: [{ $in: ["$placementOutcome.candidateResponse.status", ["accepted"]] }, 1, 0] } },
          verified: { $sum: { $cond: [{ $eq: ["$placementOutcome.status", "verified"] }, 1, 0] } },
          disputed: { $sum: { $cond: [{ $eq: ["$placementOutcome.status", "disputed"] }, 1, 0] } },
          didNotJoin: { $sum: { $cond: [{ $eq: ["$placementOutcome.status", "did_not_join"] }, 1, 0] } },
          averageOfferToVerifiedMs: {
            $avg: {
              $cond: [
                { $and: [{ $eq: ["$placementOutcome.status", "verified"] }, { $ne: ["$placementOutcome.verifiedAt", null] }] },
                { $subtract: ["$placementOutcome.verifiedAt", "$placementOutcome.offer.sentAt"] },
                null,
              ],
            },
          },
        },
      },
    ]),
    Application.find({ "placementOutcome.status": "disputed" })
      .select("jobSnapshot.title jobSnapshot.companyName placementOutcome.disputedAt placementOutcome.candidateJoining.status placementOutcome.recruiterJoining.status")
      .sort({ "placementOutcome.disputedAt": -1 })
      .limit(50)
      .lean(),
  ]);

  const response = buildResponsivenessSummary(applications, now);
  const closure = closureRows[0] || {};
  const placement = placementRows[0] || {};
  const [interviewRows, interviewDisputes] = await Promise.all([
    Application.aggregate([
      { $match: { "interview.scheduledAt": { $gte: last30Days } } },
      {
        $group: {
          _id: null,
          scheduled: { $sum: 1 },
          confirmed: { $sum: { $cond: [{ $eq: ["$interview.candidateResponse.status", "confirmed"] }, 1, 0] } },
          completed: { $sum: { $cond: [{ $eq: ["$interview.coordinationStatus", "completed"] }, 1, 0] } },
          rescheduleRequests: { $sum: { $cond: [{ $eq: ["$interview.coordinationStatus", "reschedule_requested"] }, 1, 0] } },
          noShows: { $sum: { $cond: [{ $in: ["$interview.coordinationStatus", ["candidate_no_show", "recruiter_no_show"]] }, 1, 0] } },
          disputed: { $sum: { $cond: [{ $eq: ["$interview.coordinationStatus", "disputed"] }, 1, 0] } },
          averageScheduleLeadMs: { $avg: { $subtract: ["$interview.scheduledAt", "$appliedAt"] } },
        },
      },
    ]),
    Application.find({ "interview.coordinationStatus": "disputed" })
      .select("jobSnapshot.title jobSnapshot.companyName interview.scheduledAt interview.attendance interview.coordinationStatus")
      .sort({ "interview.scheduledAt": -1 })
      .limit(50)
      .lean(),
  ]);
  const interview = interviewRows[0] || {};
  res.status(200).json({
    success: true,
    data: {
      generatedAt: now,
      periodDays: 30,
      privacy: "Marketplace metrics and operational dispute records exclude candidate names, contact details, messages, private notes and document contents.",
      applications: {
        total: applications.length,
        ...response,
      },
      jobs: {
        active: activeJobs,
        expiringWithin7Days: expiringJobs,
        staleActive: staleActiveJobs,
      },
      outcomes: {
        closedJobs: Number(closure.closed || 0),
        filledJobs: Number(closure.filled || 0),
        closedWithoutHire: Number(closure.closedWithoutHire || 0),
        applicantsInformed: applicantsInformed || 0,
        waitingAfterClosure: Number(waitingAfterClosure[0]?.total || 0),
        averageTimeToHireHours: closure.averageTimeToHireMs
          ? Math.round((closure.averageTimeToHireMs / 3_600_000) * 10) / 10
          : null,
      },
      placements: {
        offersSent: Number(placement.offersSent || 0),
        accepted: Number(placement.accepted || 0),
        verified: Number(placement.verified || 0),
        disputed: Number(placement.disputed || 0),
        didNotJoin: Number(placement.didNotJoin || 0),
        averageOfferToVerifiedHours: placement.averageOfferToVerifiedMs
          ? Math.round((placement.averageOfferToVerifiedMs / 3_600_000) * 10) / 10
          : null,
      },
      interviews: {
        scheduled: Number(interview.scheduled || 0),
        confirmed: Number(interview.confirmed || 0),
        completed: Number(interview.completed || 0),
        rescheduleRequests: Number(interview.rescheduleRequests || 0),
        noShows: Number(interview.noShows || 0),
        disputed: Number(interview.disputed || 0),
        confirmationRate: interview.scheduled ? Math.round((Number(interview.confirmed || 0) / interview.scheduled) * 1000) / 10 : 0,
        completionRate: interview.scheduled ? Math.round((Number(interview.completed || 0) / interview.scheduled) * 1000) / 10 : 0,
        averageScheduleLeadHours: interview.averageScheduleLeadMs
          ? Math.max(0, Math.round((interview.averageScheduleLeadMs / 3_600_000) * 10) / 10)
          : null,
      },
      interviewDisputes: interviewDisputes.map((application) => ({
        applicationId: application._id,
        jobTitle: application.jobSnapshot?.title || "Opportunity",
        companyName: application.jobSnapshot?.companyName || "Employer",
        scheduledAt: application.interview?.scheduledAt,
        candidateResponse: application.interview?.attendance?.candidate?.status || "pending",
        recruiterResponse: application.interview?.attendance?.recruiter?.status || "pending",
      })),
      placementDisputes: placementDisputes.map((application) => ({
        applicationId: application._id,
        jobTitle: application.jobSnapshot?.title || "Opportunity",
        companyName: application.jobSnapshot?.companyName || "Employer",
        disputedAt: application.placementOutcome?.disputedAt,
        candidateResponse: application.placementOutcome?.candidateJoining?.status || "pending",
        recruiterResponse: application.placementOutcome?.recruiterJoining?.status || "pending",
      })),
    },
  });
});
