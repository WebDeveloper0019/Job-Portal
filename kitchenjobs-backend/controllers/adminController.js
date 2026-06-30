import Recruiter from "../models/Recruiter.js";
import User from "../models/user.model.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import RecruiterTransaction from "../models/RecruiterTransaction.js";
import Inquiry from "../models/Inquiry.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { createNotification } from "../utils/createNotification.js";
import { getR2SignedUrl } from "../utils/r2Storage.js";
import { sendEmail } from "../utils/sendEmail.js";
import {
  getSafePagination,
  getSafeSearchRegex,
} from "../utils/querySafety.js";

const formatRecruiterVerification = async (recruiter) => {
  const verification = recruiter.verification || {};
  const documents = verification.documents || [];

  return {
    id: recruiter._id,
    user: recruiter.user,
    companyName: recruiter.companyName,
    companyLogo: recruiter.companyLogo,
    businessType: recruiter.businessType,
    address: recruiter.address,
    verification: {
      ...verification,
      documents: await Promise.all(
        documents.map(async (document) => ({
          ...document,
          url: undefined,
          signedUrl: document.key ? await getR2SignedUrl(document.key) : "",
        }))
      ),
    },
    profileCompletion: recruiter.profileCompletion,
    createdAt: recruiter.createdAt,
    updatedAt: recruiter.updatedAt,
  };
};

export const getRecruiterVerifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query);

  const filter = {};

  if (req.query.status && req.query.status !== "all") {
    filter["verification.status"] = req.query.status;
  }

  const keyword = getSafeSearchRegex(req.query.keyword);
  if (keyword) {
    filter.$or = [
      { companyName: keyword },
      { "verification.companyLegalName": keyword },
      { "contactPerson.email": keyword },
      { "contactPerson.phone": keyword },
    ];
  }

  const [recruiters, total] = await Promise.all([
    Recruiter.find(filter)
      .populate("user", "name email phone role status")
      .sort({ "verification.submittedAt": -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Recruiter.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      recruiters: await Promise.all(recruiters.map(formatRecruiterVerification)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

export const getRecruiterVerificationById = asyncHandler(async (req, res) => {
  const recruiter = await Recruiter.findById(req.params.recruiterId)
    .populate("user", "name email phone role status")
    .lean();

  if (!recruiter) {
    throw new ApiError(404, "Recruiter not found.");
  }

  res.status(200).json({
    success: true,
    data: {
      recruiter: await formatRecruiterVerification(recruiter),
    },
  });
});

export const approveRecruiterVerification = asyncHandler(async (req, res) => {
  const recruiter = await Recruiter.findById(req.params.recruiterId);

  if (!recruiter) {
    throw new ApiError(404, "Recruiter not found.");
  }

  recruiter.verification.status = "verified";
  recruiter.verification.verifiedAt = new Date();
  recruiter.verification.rejectionReason = undefined;
  await recruiter.save();

  await createNotification({
    recipient: recruiter.user,
    type: "verification_approved",
    title: "Company verification approved",
    message: "Your recruiter company verification has been approved.",
    entityType: "verification",
    entityId: recruiter._id,
    actionUrl: "/recruiter/verification",
  });

  res.status(200).json({
    success: true,
    message: "Recruiter verification approved successfully.",
    data: {
      verification: recruiter.verification,
    },
  });
});

export const rejectRecruiterVerification = asyncHandler(async (req, res) => {
  const { reason } = req.body;

  if (!reason) {
    throw new ApiError(400, "Rejection reason is required.");
  }

  const recruiter = await Recruiter.findById(req.params.recruiterId);

  if (!recruiter) {
    throw new ApiError(404, "Recruiter not found.");
  }

  recruiter.verification.status = "rejected";
  recruiter.verification.verifiedAt = undefined;
  recruiter.verification.rejectionReason = reason;
  await recruiter.save();

  await createNotification({
    recipient: recruiter.user,
    type: "verification_rejected",
    title: "Company verification rejected",
    message: reason,
    entityType: "verification",
    entityId: recruiter._id,
    actionUrl: "/recruiter/verification",
  });

  res.status(200).json({
    success: true,
    message: "Recruiter verification rejected successfully.",
    data: {
      verification: recruiter.verification,
    },
  });
});

const startOfDay = (date = new Date()) => {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
};

const daysAgo = (days) => {
  const value = startOfDay();
  value.setDate(value.getDate() - days);
  return value;
};

export const getAdminDashboardOverview = asyncHandler(async (req, res) => {
  const today = startOfDay();
  const last7Days = daysAgo(7);
  const last30Days = daysAgo(30);

  const [
    totalUsers,
    totalCandidates,
    totalRecruiterUsers,
    blockedUsers,
    newUsersToday,
    newUsers7Days,
    totalRecruiters,
    pendingRecruiters,
    verifiedRecruiters,
    rejectedRecruiters,
    totalJobs,
    activeJobs,
    draftJobs,
    pausedJobs,
    closedJobs,
    totalInternships,
    activeInternships,
    totalApplications,
    applicationsToday,
    applications7Days,
    totalRevenueAgg,
    revenue30DaysAgg,
    latestRecruiters,
    latestJobs,
    latestApplications,
  ] = await Promise.all([
    User.countDocuments({ role: { $in: ["candidate", "recruiter", "admin"] } }),
    User.countDocuments({ role: "candidate" }),
    User.countDocuments({ role: "recruiter" }),
    User.countDocuments({ status: "blocked" }),
    User.countDocuments({ createdAt: { $gte: today } }),
    User.countDocuments({ createdAt: { $gte: last7Days } }),
    Recruiter.countDocuments({}),
    Recruiter.countDocuments({ "verification.status": "pending" }),
    Recruiter.countDocuments({ "verification.status": "verified" }),
    Recruiter.countDocuments({ "verification.status": "rejected" }),
    Job.countDocuments({ jobType: { $ne: "internship" } }),
    Job.countDocuments({ jobType: { $ne: "internship" }, status: "active" }),
    Job.countDocuments({ jobType: { $ne: "internship" }, status: "draft" }),
    Job.countDocuments({ jobType: { $ne: "internship" }, status: "paused" }),
    Job.countDocuments({ jobType: { $ne: "internship" }, status: { $in: ["closed", "expired"] } }),
    Job.countDocuments({ jobType: "internship" }),
    Job.countDocuments({ jobType: "internship", status: "active" }),
    Application.countDocuments({}),
    Application.countDocuments({ appliedAt: { $gte: today } }),
    Application.countDocuments({ appliedAt: { $gte: last7Days } }),
    RecruiterTransaction.aggregate([
      { $match: { status: { $in: ["paid", "succeeded", "completed"] } } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    RecruiterTransaction.aggregate([
      {
        $match: {
          status: { $in: ["paid", "succeeded", "completed"] },
          createdAt: { $gte: last30Days },
        },
      },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    Recruiter.find({})
      .populate("user", "name email phone status")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Job.find({})
      .select("title slug publicId jobType status company location applicationsCount publishedAt createdAt")
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    Application.find({})
      .select("status appliedAt jobSnapshot candidateSnapshot")
      .sort({ appliedAt: -1 })
      .limit(6)
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      generatedAt: new Date(),
      users: {
        total: totalUsers,
        candidates: totalCandidates,
        recruiters: totalRecruiterUsers,
        blocked: blockedUsers,
        newToday: newUsersToday,
        newLast7Days: newUsers7Days,
      },
      recruiters: {
        total: totalRecruiters,
        pending: pendingRecruiters,
        verified: verifiedRecruiters,
        rejected: rejectedRecruiters,
      },
      jobs: {
        total: totalJobs,
        active: activeJobs,
        draft: draftJobs,
        paused: pausedJobs,
        closed: closedJobs,
      },
      internships: {
        total: totalInternships,
        active: activeInternships,
      },
      applications: {
        total: totalApplications,
        today: applicationsToday,
        last7Days: applications7Days,
      },
      revenue: {
        total: totalRevenueAgg[0]?.total || 0,
        last30Days: revenue30DaysAgg[0]?.total || 0,
      },
      latest: {
        recruiters: latestRecruiters.map((recruiter) => ({
          id: recruiter._id,
          companyName: recruiter.companyName || recruiter.verification?.companyLegalName || "Company profile",
          status: recruiter.verification?.status || "not_started",
          email: recruiter.user?.email || recruiter.contactPerson?.email || "",
          createdAt: recruiter.createdAt,
        })),
        jobs: latestJobs.map((job) => ({
          id: job._id,
          title: job.title,
          slug: job.slug,
          publicId: job.publicId,
          jobType: job.jobType,
          status: job.status,
          companyName: job.company?.name || "Company",
          city: job.location?.city || "",
          applicationsCount: job.applicationsCount || 0,
          createdAt: job.createdAt,
        })),
        applications: latestApplications.map((application) => ({
          id: application._id,
          status: application.status,
          jobTitle: application.jobSnapshot?.title || "Job",
          candidateName: application.candidateSnapshot?.name || "Candidate",
          companyName: application.jobSnapshot?.companyName || "Company",
          appliedAt: application.appliedAt,
        })),
      },
    },
  });
});


const inquiryStatusLabels = {
  new: "New",
  in_progress: "In progress",
  resolved: "Resolved",
  spam: "Spam",
};

const formatInquiry = (inquiry) => ({
  id: inquiry._id,
  type: inquiry.type,
  name: inquiry.name,
  email: inquiry.email,
  phone: inquiry.phone || "",
  subject: inquiry.subject || (inquiry.type === "sales" ? "Sales enquiry" : "Support enquiry"),
  message: inquiry.message,
  companyName: inquiry.companyName || "",
  hiringRequirement: inquiry.hiringRequirement || "",
  source: inquiry.source,
  status: inquiry.status,
  priority: inquiry.priority,
  assignedTo: inquiry.assignedTo,
  firstRespondedAt: inquiry.firstRespondedAt,
  resolvedAt: inquiry.resolvedAt,
  lastAdminActionAt: inquiry.lastAdminActionAt,
  emailDelivery: inquiry.emailDelivery || {},
  timeline: inquiry.timeline || [],
  replies: inquiry.replies || [],
  createdAt: inquiry.createdAt,
  updatedAt: inquiry.updatedAt,
});

export const getAdminInquiries = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 20,
    maxLimit: 100,
  });

  const filter = {};
  if (req.query.status && req.query.status !== "all") {
    filter.status = req.query.status;
  }
  if (req.query.type && req.query.type !== "all") {
    filter.type = req.query.type;
  }
  if (req.query.priority && req.query.priority !== "all") {
    filter.priority = req.query.priority;
  }

  const keyword = getSafeSearchRegex(req.query.keyword, 80);
  if (keyword) {
    filter.$or = [
      { name: keyword },
      { email: keyword },
      { phone: keyword },
      { subject: keyword },
      { message: keyword },
      { companyName: keyword },
    ];
  }

  const [items, total, statsAgg] = await Promise.all([
    Inquiry.find(filter)
      .populate("assignedTo", "name email role")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Inquiry.countDocuments(filter),
    Inquiry.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          new: { $sum: { $cond: [{ $eq: ["$status", "new"] }, 1, 0] } },
          inProgress: { $sum: { $cond: [{ $eq: ["$status", "in_progress"] }, 1, 0] } },
          resolved: { $sum: { $cond: [{ $eq: ["$status", "resolved"] }, 1, 0] } },
          spam: { $sum: { $cond: [{ $eq: ["$status", "spam"] }, 1, 0] } },
          sales: { $sum: { $cond: [{ $eq: ["$type", "sales"] }, 1, 0] } },
          contact: { $sum: { $cond: [{ $eq: ["$type", "contact"] }, 1, 0] } },
          highPriority: { $sum: { $cond: [{ $eq: ["$priority", "high"] }, 1, 0] } },
        },
      },
    ]),
  ]);

  const stats = statsAgg[0] || {
    total: 0,
    new: 0,
    inProgress: 0,
    resolved: 0,
    spam: 0,
    sales: 0,
    contact: 0,
    highPriority: 0,
  };

  res.status(200).json({
    success: true,
    data: {
      inquiries: items.map(formatInquiry),
      stats,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

export const getAdminInquiryById = asyncHandler(async (req, res) => {
  const inquiry = await Inquiry.findById(req.params.inquiryId)
    .populate("assignedTo", "name email role")
    .populate("timeline.by", "name email role")
    .populate("replies.sentBy", "name email role")
    .lean();

  if (!inquiry) {
    throw new ApiError(404, "Enquiry not found.");
  }

  res.status(200).json({
    success: true,
    data: { inquiry: formatInquiry(inquiry) },
  });
});

export const updateAdminInquiryStatus = asyncHandler(async (req, res) => {
  const allowedStatuses = new Set(["new", "in_progress", "resolved", "spam"]);
  const status = String(req.body.status || "").trim();
  const note = String(req.body.note || "").trim().slice(0, 1000);

  if (!allowedStatuses.has(status)) {
    throw new ApiError(400, "Select a valid enquiry status.");
  }

  const inquiry = await Inquiry.findById(req.params.inquiryId);
  if (!inquiry) {
    throw new ApiError(404, "Enquiry not found.");
  }

  inquiry.status = status;
  inquiry.assignedTo = req.user._id;
  inquiry.lastAdminActionAt = new Date();
  if (status === "resolved") inquiry.resolvedAt = new Date();
  if (status !== "resolved") inquiry.resolvedAt = undefined;
  inquiry.timeline.push({
    action: "status_changed",
    label: `Status changed to ${inquiryStatusLabels[status]}`,
    note,
    by: req.user._id,
  });

  await inquiry.save();

  res.status(200).json({
    success: true,
    message: "Enquiry status updated.",
    data: { inquiry: formatInquiry(inquiry.toObject()) },
  });
});

export const addAdminInquiryNote = asyncHandler(async (req, res) => {
  const note = String(req.body.note || "").trim();
  if (note.length < 2 || note.length > 1000) {
    throw new ApiError(400, "Note must be between 2 and 1000 characters.");
  }

  const inquiry = await Inquiry.findById(req.params.inquiryId);
  if (!inquiry) {
    throw new ApiError(404, "Enquiry not found.");
  }

  inquiry.assignedTo = req.user._id;
  inquiry.lastAdminActionAt = new Date();
  inquiry.timeline.push({
    action: "note_added",
    label: "Internal note added",
    note,
    by: req.user._id,
  });

  await inquiry.save();

  res.status(200).json({
    success: true,
    message: "Internal note added.",
    data: { inquiry: formatInquiry(inquiry.toObject()) },
  });
});

export const replyAdminInquiry = asyncHandler(async (req, res) => {
  const message = String(req.body.message || "").trim();
  const subject = String(req.body.subject || "KitchenJobs support update").trim().slice(0, 180);

  if (message.length < 10 || message.length > 4000) {
    throw new ApiError(400, "Reply must be between 10 and 4000 characters.");
  }

  const inquiry = await Inquiry.findById(req.params.inquiryId);
  if (!inquiry) {
    throw new ApiError(404, "Enquiry not found.");
  }

  await sendEmail({
    to: inquiry.email,
    subject,
    text: message,
    html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827"><p>${message
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\n/g, "<br />")}</p></div>`,
    replyTo: process.env.EMAIL_SUPPORT_TO?.split(",")[0]?.trim() || process.env.EMAIL_FROM,
    tags: [{ name: "category", value: "admin_inquiry_reply" }],
  });

  const now = new Date();
  inquiry.status = inquiry.status === "new" ? "in_progress" : inquiry.status;
  inquiry.assignedTo = req.user._id;
  inquiry.firstRespondedAt = inquiry.firstRespondedAt || now;
  inquiry.lastAdminActionAt = now;
  inquiry.replies.push({ message, subject, sentBy: req.user._id, sentAt: now });
  inquiry.timeline.push({
    action: "reply_sent",
    label: "Reply sent to user",
    note: subject,
    by: req.user._id,
    at: now,
  });

  await inquiry.save();

  res.status(200).json({
    success: true,
    message: "Reply sent successfully.",
    data: { inquiry: formatInquiry(inquiry.toObject()) },
  });
});
