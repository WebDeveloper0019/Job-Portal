import Recruiter from "../models/Recruiter.js";
import User from "../models/user.model.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import RecruiterTransaction from "../models/RecruiterTransaction.js";
import EmploymentEndorsement from "../models/EmploymentEndorsement.js";
import Inquiry from "../models/Inquiry.js";
import Candidate from "../models/Candidate.js";
import Notification from "../models/Notification.js";
import SavedJob from "../models/SavedJob.js";
import AuthOtp from "../models/authOtp.model.js";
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

const formatUserSummary = (user) => ({
  id: user?._id,
  name: user?.name || "",
  email: user?.email || "",
  phone: user?.phone || "",
  role: user?.role || "",
  status: user?.status || "",
  isEmailVerified: Boolean(user?.isEmailVerified),
  isPhoneVerified: Boolean(user?.isPhoneVerified),
  createdAt: user?.createdAt,
});

const formatLocation = (location) => {
  if (!location) return "";
  if (typeof location === "string") return location;
  return [location.city, location.state, location.country].filter(Boolean).join(", ");
};

const formatSalary = (salary = {}) => {
  if (!salary?.isDisclosed && salary?.isDisclosed !== undefined) return "Not disclosed";
  const currency = salary.currency === "INR" || !salary.currency ? "₹" : `${salary.currency} `;
  const period = salary.period ? `/${salary.period}` : "";
  if (salary.min && salary.max) return `${currency}${salary.min} - ${currency}${salary.max}${period}`;
  if (salary.min) return `${currency}${salary.min}+${period}`;
  if (salary.max) return `Up to ${currency}${salary.max}${period}`;
  return "Not disclosed";
};

const formatExperience = (experience = {}) => {
  if (experience.level === "fresher") return "Fresher";
  if (experience.min !== undefined && experience.max !== undefined) {
    return `${experience.min}-${experience.max} years`;
  }
  if (experience.min !== undefined) return `${experience.min}+ years`;
  return "Any";
};

const formatAdminJob = (job) => ({
  id: job._id,
  title: job.title,
  slug: job.slug,
  publicId: job.publicId,
  category: job.category,
  jobType: job.jobType,
  workMode: job.workMode,
  location: job.location,
  locationLabel: formatLocation(job.location),
  salary: job.salary,
  salaryLabel: formatSalary(job.salary),
  experience: job.experience,
  experienceLabel: formatExperience(job.experience),
  company: job.company,
  postedBy: formatUserSummary(job.postedBy),
  status: job.status,
  isFeatured: Boolean(job.isFeatured),
  isUrgent: Boolean(job.isUrgent),
  views: job.views || 0,
  applicationsCount: job.applicationsCount || 0,
  openings: job.openings || 1,
  publishedAt: job.publishedAt,
  expiresAt: job.expiresAt,
  createdAt: job.createdAt,
  updatedAt: job.updatedAt,
});

const formatAdminCandidate = (candidate, extras = {}) => ({
  id: candidate._id,
  user: formatUserSummary(candidate.user),
  headline: candidate.headline || "",
  currentCity: candidate.currentCity || "",
  totalExperienceMonths: candidate.totalExperienceMonths || 0,
  experienceLabel:
    candidate.totalExperienceMonths >= 12
      ? `${Math.floor(candidate.totalExperienceMonths / 12)} yr ${candidate.totalExperienceMonths % 12} mo`
      : `${candidate.totalExperienceMonths || 0} mo`,
  skills: candidate.skills || [],
  languages: candidate.languages || [],
  hospitalityDepartments: candidate.hospitalityDepartments || [],
  openToWork: Boolean(candidate.openToWork),
  profileCompletion: candidate.profileCompletion || 0,
  resume: candidate.resume || {},
  jobPreferences: candidate.jobPreferences || {},
  educationCount: candidate.education?.length || 0,
  experienceCount: candidate.experience?.length || 0,
  createdAt: candidate.createdAt,
  updatedAt: candidate.updatedAt,
  ...extras,
});

const formatAdminApplication = (application) => ({
  id: application._id,
  status: application.status,
  candidate: application.candidate
    ? formatAdminCandidate(application.candidate)
    : undefined,
  candidateUser: formatUserSummary(application.candidateUser),
  recruiter: formatUserSummary(application.recruiter),
  job: application.job ? formatAdminJob(application.job) : undefined,
  jobSnapshot: application.jobSnapshot || {},
  candidateSnapshot: application.candidateSnapshot || {},
  resumeSnapshot: application.resumeSnapshot || {},
  screeningAnswers: application.screeningAnswers || [],
  coverNote: application.coverNote || "",
  interview: application.interview || {},
  timeline: application.timeline || [],
  appliedAt: application.appliedAt,
  createdAt: application.createdAt,
  updatedAt: application.updatedAt,
});

const buildRecruiterManagementStats = async () => {
  const [verificationRows, userRows, totalRecruiterProfiles] = await Promise.all([
    Recruiter.aggregate([
      {
        $group: {
          _id: "$verification.status",
          count: { $sum: 1 },
        },
      },
    ]),
    User.aggregate([
      { $match: { role: "recruiter" } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]),
    Recruiter.countDocuments({}),
  ]);

  const verification = verificationRows.reduce(
    (acc, row) => {
      acc[row._id || "not_started"] = row.count;
      return acc;
    },
    { not_started: 0, pending: 0, verified: 0, rejected: 0 }
  );
  const users = userRows.reduce(
    (acc, row) => {
      acc[row._id || "unknown"] = row.count;
      return acc;
    },
    { active: 0, blocked: 0, deleted: 0 }
  );

  return {
    total: totalRecruiterProfiles,
    verification,
    users,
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

  const [recruiters, total, stats] = await Promise.all([
    Recruiter.find(filter)
      .populate("user", "name email phone role status isEmailVerified isPhoneVerified createdAt")
      .sort({ "verification.submittedAt": -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Recruiter.countDocuments(filter),
    buildRecruiterManagementStats(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      recruiters: await Promise.all(recruiters.map(formatRecruiterVerification)),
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

export const getRecruiterVerificationById = asyncHandler(async (req, res) => {
  const recruiter = await Recruiter.findById(req.params.recruiterId)
    .populate("user", "name email phone role status isEmailVerified isPhoneVerified createdAt")
    .lean();

  if (!recruiter) {
    throw new ApiError(404, "Recruiter not found.");
  }

  const [jobs, jobStatsRows, applicationStats, transactions] = await Promise.all([
    Job.find({ postedBy: recruiter.user?._id })
      .select("title slug publicId jobType status location applicationsCount views createdAt publishedAt expiresAt")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
    Job.aggregate([
      { $match: { postedBy: recruiter.user?._id } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          applications: { $sum: "$applicationsCount" },
          views: { $sum: "$views" },
        },
      },
    ]),
    Application.aggregate([
      { $match: { recruiter: recruiter.user?._id } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]),
    RecruiterTransaction.find({ recruiter: recruiter._id })
      .select("planName amount currency status providerSessionId providerPaymentIntentId paidAt createdAt invoice refund")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  const jobStats = jobStatsRows.reduce(
    (acc, row) => {
      acc.byStatus[row._id || "unknown"] = row.count;
      acc.total += row.count;
      acc.applications += row.applications || 0;
      acc.views += row.views || 0;
      return acc;
    },
    { total: 0, applications: 0, views: 0, byStatus: {} }
  );
  const applicationStatus = applicationStats.reduce((acc, row) => {
    acc[row._id || "unknown"] = row.count;
    acc.total += row.count;
    return acc;
  }, { total: 0 });
  const billing = transactions.reduce(
    (acc, transaction) => {
      if (transaction.status === "paid") {
        acc.paid += 1;
        acc.revenue += Number(transaction.amount || 0);
      }
      return acc;
    },
    { paid: 0, revenue: 0 }
  );

  res.status(200).json({
    success: true,
    data: {
      recruiter: await formatRecruiterVerification(recruiter),
      user: formatUserSummary(recruiter.user),
      stats: {
        jobs: jobStats,
        applications: applicationStatus,
        billing,
      },
      jobs,
      transactions: transactions.map(formatAdminTransaction),
    },
  });
});

export const updateAdminUserStatus = asyncHandler(async (req, res) => {
  const status = String(req.body?.status || "").toLowerCase();

  if (!["active", "blocked"].includes(status)) {
    throw new ApiError(400, "Choose active or blocked status.");
  }

  if (String(req.params.userId) === String(req.user._id)) {
    throw new ApiError(400, "You cannot change your own admin account status.");
  }

  const user = await User.findById(req.params.userId).select("+tokenVersion");
  if (!user) {
    throw new ApiError(404, "User not found.");
  }

  if (user.role === "admin") {
    throw new ApiError(403, "Admin accounts cannot be blocked from this screen.");
  }

  user.status = status;
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  await user.save();

  res.status(200).json({
    success: true,
    message:
      status === "blocked"
        ? "User blocked and active sessions revoked."
        : "User unblocked successfully.",
    data: {
      user: formatUserSummary(user),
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

const formatCurrencyAmount = (amount = 0) => Number(amount || 0);

const buildAdminInvoiceNumber = (transaction) => {
  const date = transaction.paidAt || transaction.createdAt || new Date();
  const year = new Date(date).getFullYear();
  const suffix = String(transaction.providerSessionId || transaction._id)
    .replace(/[^A-Za-z0-9]/g, "")
    .slice(-8)
    .toUpperCase();

  return `INV-KJ-${year}-${suffix}`;
};

const formatAdminTransaction = (transaction) => ({
  id: transaction._id,
  orderId: transaction.providerSessionId,
  paymentReference: transaction.providerPaymentIntentId || "",
  planKey: transaction.planKey,
  planName: transaction.planName,
  amount: formatCurrencyAmount(transaction.amount),
  currency: transaction.currency,
  provider: transaction.provider,
  status: transaction.status,
  paidAt: transaction.paidAt,
  createdAt: transaction.createdAt,
  invoice: {
    number: transaction.invoice?.number || buildAdminInvoiceNumber(transaction),
    generatedAt: transaction.invoice?.generatedAt || transaction.paidAt,
    sentAt: transaction.invoice?.sentAt,
  },
  refund: transaction.refund || {},
  recruiter: transaction.recruiter,
  user: transaction.user,
});

const transactionStatsPipeline = (match = {}) => [
  { $match: match },
  {
    $group: {
      _id: "$status",
      count: { $sum: 1 },
      amount: { $sum: "$amount" },
    },
  },
];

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

const buildCandidateStats = async () => {
  const [total, openToWork, resumeUploaded, highCompletion, userRows] = await Promise.all([
    Candidate.countDocuments({}),
    Candidate.countDocuments({ openToWork: true }),
    Candidate.countDocuments({ "resume.url": { $exists: true, $ne: "" } }),
    Candidate.countDocuments({ profileCompletion: { $gte: 70 } }),
    User.aggregate([
      { $match: { role: "candidate" } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
  ]);

  const users = userRows.reduce(
    (acc, row) => {
      acc[row._id || "unknown"] = row.count;
      return acc;
    },
    { active: 0, blocked: 0, deleted: 0 }
  );

  return { total, openToWork, resumeUploaded, highCompletion, users };
};

export const getAdminCandidates = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 20,
    maxLimit: 100,
  });

  const filter = {};
  if (req.query.openToWork && req.query.openToWork !== "all") {
    filter.openToWork = req.query.openToWork === "true";
  }

  const keyword = getSafeSearchRegex(req.query.keyword, 80);
  if (keyword) {
    const matchingUsers = await User.find({
      role: "candidate",
      $or: [{ name: keyword }, { email: keyword }, { phone: keyword }],
    })
      .select("_id")
      .limit(500)
      .lean();

    filter.$or = [
      { user: { $in: matchingUsers.map((user) => user._id) } },
      { headline: keyword },
      { currentCity: keyword },
      { skills: keyword },
      { hospitalityDepartments: keyword },
      { cuisineSpecializations: keyword },
    ];
  }

  const [candidates, total, stats] = await Promise.all([
    Candidate.find(filter)
      .populate("user", "name email phone role status avatar isEmailVerified isPhoneVerified createdAt")
      .sort({ updatedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Candidate.countDocuments(filter),
    buildCandidateStats(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      candidates: candidates.map(formatAdminCandidate),
      stats,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    },
  });
});

export const getAdminCandidateById = asyncHandler(async (req, res) => {
  const candidate = await Candidate.findById(req.params.candidateId)
    .populate("user", "name email phone role status avatar isEmailVerified isPhoneVerified createdAt")
    .lean();

  if (!candidate) {
    throw new ApiError(404, "Candidate not found.");
  }

  const [applications, savedJobsCount] = await Promise.all([
    Application.find({ candidate: candidate._id })
      .populate("job", "title slug publicId status jobType company location")
      .populate("recruiter", "name email phone status")
      .sort({ appliedAt: -1 })
      .limit(20)
      .lean(),
    SavedJob.countDocuments({ candidateUser: candidate.user?._id || candidate.user }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      candidate: formatAdminCandidate(candidate, {
        applicationsCount: applications.length,
        savedJobsCount,
      }),
      applications: applications.map(formatAdminApplication),
    },
  });
});

export const getAdminUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 20,
    maxLimit: 100,
  });

  const filter = { role: "admin" };
  if (req.query.status && req.query.status !== "all") {
    filter.status = req.query.status;
  }

  const keyword = getSafeSearchRegex(req.query.keyword, 80);
  if (keyword) {
    filter.$or = [{ name: keyword }, { email: keyword }, { phone: keyword }];
  }

  const [users, total, statusRows] = await Promise.all([
    User.find(filter)
      .select("name email phone role status isEmailVerified isPhoneVerified createdAt updatedAt")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
    User.aggregate([
      { $match: { role: "admin" } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
  ]);

  const stats = statusRows.reduce(
    (acc, row) => {
      acc[row._id || "unknown"] = row.count;
      acc.total += row.count;
      return acc;
    },
    { total: 0, active: 0, blocked: 0, deleted: 0 }
  );

  res.status(200).json({
    success: true,
    data: {
      admins: users.map(formatUserSummary),
      stats,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    },
  });
});

const buildJobStats = async () => {
  const [statusRows, featured, urgent, internshipTotal, jobTotal] = await Promise.all([
    Job.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Job.countDocuments({ isFeatured: true }),
    Job.countDocuments({ isUrgent: true }),
    Job.countDocuments({ jobType: "internship" }),
    Job.countDocuments({ jobType: { $ne: "internship" } }),
  ]);

  const byStatus = statusRows.reduce(
    (acc, row) => {
      acc[row._id || "unknown"] = row.count;
      acc.total += row.count;
      return acc;
    },
    { total: 0, active: 0, draft: 0, paused: 0, closed: 0, expired: 0 }
  );

  return { ...byStatus, featured, urgent, internships: internshipTotal, jobs: jobTotal };
};

export const getAdminJobs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 20,
    maxLimit: 100,
  });

  const filter = {};
  if (req.query.status && req.query.status !== "all") {
    filter.status = req.query.status;
  }
  if (req.query.featured === "true") {
    filter.isFeatured = true;
  }
  if (req.query.kind === "job") {
    filter.jobType = { $ne: "internship" };
  }
  if (req.query.kind === "internship") {
    filter.jobType = "internship";
  }

  const keyword = getSafeSearchRegex(req.query.keyword, 80);
  if (keyword) {
    filter.$or = [
      { title: keyword },
      { publicId: keyword },
      { "company.name": keyword },
      { "location.city": keyword },
      { skills: keyword },
      { tags: keyword },
    ];
  }

  const [jobs, total, stats] = await Promise.all([
    Job.find(filter)
      .populate("postedBy", "name email phone role status")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Job.countDocuments(filter),
    buildJobStats(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      jobs: jobs.map(formatAdminJob),
      stats,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    },
  });
});

export const getAdminJobById = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.jobId)
    .populate("postedBy", "name email phone role status")
    .lean();

  if (!job) {
    throw new ApiError(404, "Job not found.");
  }

  const [applications, applicationRows] = await Promise.all([
    Application.find({ job: job._id })
      .populate("candidate", "headline currentCity totalExperienceMonths profileCompletion skills resume")
      .populate("candidateUser", "name email phone status")
      .sort({ appliedAt: -1 })
      .limit(25)
      .lean(),
    Application.aggregate([
      { $match: { job: job._id } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
  ]);

  const applicationStats = applicationRows.reduce((acc, row) => {
    acc[row._id || "unknown"] = row.count;
    acc.total += row.count;
    return acc;
  }, { total: 0 });

  res.status(200).json({
    success: true,
    data: {
      job: formatAdminJob(job),
      applications: applications.map(formatAdminApplication),
      stats: { applications: applicationStats },
    },
  });
});

export const updateAdminJob = asyncHandler(async (req, res) => {
  const allowedStatuses = new Set(["draft", "active", "paused", "closed", "expired"]);
  const updates = {};

  if (req.body.status !== undefined) {
    const status = String(req.body.status || "").toLowerCase();
    if (!allowedStatuses.has(status)) {
      throw new ApiError(400, "Select a valid job status.");
    }
    updates.status = status;
    if (status === "active") updates.publishedAt = new Date();
  }

  if (req.body.isFeatured !== undefined) {
    updates.isFeatured = Boolean(req.body.isFeatured);
  }
  if (req.body.isUrgent !== undefined) {
    updates.isUrgent = Boolean(req.body.isUrgent);
  }

  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, "No job moderation change provided.");
  }

  const job = await Job.findByIdAndUpdate(req.params.jobId, updates, {
    new: true,
    runValidators: true,
  }).populate("postedBy", "name email phone role status");

  if (!job) {
    throw new ApiError(404, "Job not found.");
  }

  if (updates.status && job.postedBy?._id) {
    await createNotification({
      recipient: job.postedBy._id,
      type: "system",
      title: "Job status updated",
      message: `${job.title} is now ${formatStatus(job.status)}.`,
      entityType: "job",
      entityId: job._id,
      actionUrl: `/recruiter/dashboard/${job._id}`,
    });
  }

  res.status(200).json({
    success: true,
    message: "Job updated successfully.",
    data: { job: formatAdminJob(job.toObject()) },
  });
});

const buildApplicationStats = async () => {
  const rows = await Application.aggregate([
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);
  return rows.reduce(
    (acc, row) => {
      acc[row._id || "unknown"] = row.count;
      acc.total += row.count;
      return acc;
    },
    {
      total: 0,
      applied: 0,
      viewed: 0,
      under_review: 0,
      shortlisted: 0,
      interview_scheduled: 0,
      offer: 0,
      hired: 0,
      rejected: 0,
      withdrawn: 0,
    }
  );
};

export const getAdminApplications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 20,
    maxLimit: 100,
  });

  const filter = {};
  if (req.query.status && req.query.status !== "all") {
    filter.status = req.query.status;
  }

  const keyword = getSafeSearchRegex(req.query.keyword, 80);
  if (keyword) {
    filter.$or = [
      { "jobSnapshot.title": keyword },
      { "jobSnapshot.companyName": keyword },
      { "candidateSnapshot.name": keyword },
      { "candidateSnapshot.email": keyword },
      { "candidateSnapshot.phone": keyword },
    ];
  }

  const [applications, total, stats] = await Promise.all([
    Application.find(filter)
      .populate({
        path: "candidate",
        populate: { path: "user", select: "name email phone role status avatar" },
      })
      .populate("candidateUser", "name email phone role status")
      .populate("recruiter", "name email phone role status")
      .populate({ path: "job", populate: { path: "postedBy", select: "name email phone role status" } })
      .sort({ appliedAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Application.countDocuments(filter),
    buildApplicationStats(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      applications: applications.map(formatAdminApplication),
      stats,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    },
  });
});

export const getAdminApplicationById = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.applicationId)
    .populate({
      path: "candidate",
      populate: { path: "user", select: "name email phone role status avatar isEmailVerified isPhoneVerified" },
    })
    .populate("candidateUser", "name email phone role status")
    .populate("recruiter", "name email phone role status")
    .populate({ path: "job", populate: { path: "postedBy", select: "name email phone role status" } })
    .lean();

  if (!application) {
    throw new ApiError(404, "Application not found.");
  }

  res.status(200).json({
    success: true,
    data: { application: formatAdminApplication(application) },
  });
});

export const updateAdminApplicationStatus = asyncHandler(async (req, res) => {
  const allowedStatuses = new Set([
    "applied",
    "viewed",
    "under_review",
    "shortlisted",
    "interview_scheduled",
    "offer",
    "hired",
    "rejected",
    "withdrawn",
  ]);
  const status = String(req.body?.status || "").toLowerCase();
  const note = String(req.body?.note || "").trim().slice(0, 500);

  if (!allowedStatuses.has(status)) {
    throw new ApiError(400, "Select a valid application status.");
  }

  const application = await Application.findById(req.params.applicationId);
  if (!application) {
    throw new ApiError(404, "Application not found.");
  }

  application.status = status;
  application.timeline.push({
    status,
    label: `Admin changed status to ${formatStatus(status)}`,
    note,
    by: req.user._id,
  });
  await application.save();

  await createNotification({
    recipient: application.candidateUser,
    type: "application_status_updated",
    title: "Application status updated",
    message: `Your application is now ${formatStatus(status)}.`,
    entityType: "application",
    entityId: application._id,
    actionUrl: "/candidate/applications",
  });

  res.status(200).json({
    success: true,
    message: "Application status updated.",
    data: { application: formatAdminApplication(application.toObject()) },
  });
});

export const getAdminNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 20,
    maxLimit: 100,
  });

  const filter = {};
  if (req.query.type && req.query.type !== "all") {
    filter.type = req.query.type;
  }
  if (req.query.read === "true") filter.isRead = true;
  if (req.query.read === "false") filter.isRead = false;

  const [notifications, total, statsRows] = await Promise.all([
    Notification.find(filter)
      .populate("recipient", "name email phone role status")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments(filter),
    Notification.aggregate([
      {
        $group: {
          _id: "$type",
          count: { $sum: 1 },
          unread: { $sum: { $cond: [{ $eq: ["$isRead", false] }, 1, 0] } },
        },
      },
    ]),
  ]);

  const stats = statsRows.reduce(
    (acc, row) => {
      acc.total += row.count;
      acc.unread += row.unread;
      acc.byType[row._id || "unknown"] = row.count;
      return acc;
    },
    { total: 0, unread: 0, byType: {} }
  );

  res.status(200).json({
    success: true,
    data: {
      notifications: notifications.map((notification) => ({
        id: notification._id,
        recipient: formatUserSummary(notification.recipient),
        type: notification.type,
        title: notification.title,
        message: notification.message,
        entityType: notification.entityType,
        actionUrl: notification.actionUrl,
        isRead: notification.isRead,
        readAt: notification.readAt,
        createdAt: notification.createdAt,
      })),
      stats,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    },
  });
});

export const getAdminOtpLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 20,
    maxLimit: 100,
  });

  const filter = {};
  if (req.query.purpose && req.query.purpose !== "all") {
    filter.purpose = req.query.purpose;
  }

  const keyword = getSafeSearchRegex(req.query.keyword, 40);
  if (keyword) {
    filter.phone = keyword;
  }

  const [otps, total, purposeRows] = await Promise.all([
    AuthOtp.find(filter)
      .select("purpose phone user otpExpiresAt attempts createdAt updatedAt")
      .populate("user", "name email phone role status")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AuthOtp.countDocuments(filter),
    AuthOtp.aggregate([
      {
        $group: {
          _id: "$purpose",
          count: { $sum: 1 },
          attempts: { $sum: "$attempts" },
        },
      },
    ]),
  ]);

  const now = Date.now();
  const stats = purposeRows.reduce(
    (acc, row) => {
      acc.total += row.count;
      acc.attempts += row.attempts || 0;
      acc.byPurpose[row._id || "unknown"] = row.count;
      return acc;
    },
    { total: 0, attempts: 0, byPurpose: {} }
  );

  res.status(200).json({
    success: true,
    data: {
      otpLogs: otps.map((otp) => ({
        id: otp._id,
        purpose: otp.purpose,
        phone: otp.phone,
        user: formatUserSummary(otp.user),
        attempts: otp.attempts || 0,
        expiresAt: otp.otpExpiresAt,
        isExpired: otp.otpExpiresAt ? new Date(otp.otpExpiresAt).getTime() <= now : true,
        createdAt: otp.createdAt,
        updatedAt: otp.updatedAt,
      })),
      stats,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    },
  });
});

export const getAdminUsersReport = asyncHandler(async (req, res) => {
  const [roleRows, statusRows, candidateStats, recruiterStats] = await Promise.all([
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
    User.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    buildCandidateStats(),
    buildRecruiterManagementStats(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      roles: roleRows,
      statuses: statusRows,
      candidates: candidateStats,
      recruiters: recruiterStats,
    },
  });
});

export const getAdminJobsReport = asyncHandler(async (req, res) => {
  const [jobStats, topJobs, cityRows] = await Promise.all([
    buildJobStats(),
    Job.find({})
      .select("title publicId status jobType company location applicationsCount views createdAt")
      .sort({ applicationsCount: -1, views: -1 })
      .limit(10)
      .lean(),
    Job.aggregate([
      { $group: { _id: "$location.city", count: { $sum: 1 }, applications: { $sum: "$applicationsCount" } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
  ]);

  res.status(200).json({
    success: true,
    data: {
      stats: jobStats,
      topJobs: topJobs.map(formatAdminJob),
      cities: cityRows,
    },
  });
});

export const getAdminRevenueReport = asyncHandler(async (req, res) => {
  const [statsRows, recentTransactions] = await Promise.all([
    RecruiterTransaction.aggregate(transactionStatsPipeline({})),
    RecruiterTransaction.find({})
      .populate("user", "name email phone role status")
      .populate("recruiter", "companyName")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  const stats = statsRows.reduce(
    (acc, row) => {
      acc.totalTransactions += row.count;
      acc.byStatus[row._id || "unknown"] = { count: row.count, amount: row.amount };
      if (["paid", "succeeded", "completed"].includes(row._id)) {
        acc.revenue += row.amount;
        acc.paid += row.count;
      }
      if (row._id === "refunded") acc.refunded += row.amount;
      return acc;
    },
    { revenue: 0, refunded: 0, paid: 0, totalTransactions: 0, byStatus: {} }
  );

  res.status(200).json({
    success: true,
    data: {
      stats,
      recentTransactions: recentTransactions.map(formatAdminTransaction),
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

export const getAdminPaymentTransactions = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 20,
    maxLimit: 100,
  });
  const filter = {};

  if (req.query.status && req.query.status !== "all") {
    filter.status = req.query.status;
  }

  const keyword = getSafeSearchRegex(req.query.keyword);
  if (keyword) {
    filter.$or = [
      { providerSessionId: keyword },
      { providerPaymentIntentId: keyword },
      { planName: keyword },
      { "invoice.number": keyword },
    ];
  }

  const [transactions, total, statsRows] = await Promise.all([
    RecruiterTransaction.find(filter)
      .populate("user", "name email phone role status")
      .populate("recruiter", "companyName contactPerson plan")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    RecruiterTransaction.countDocuments(filter),
    RecruiterTransaction.aggregate(transactionStatsPipeline(filter)),
  ]);

  const stats = statsRows.reduce(
    (acc, row) => {
      acc.byStatus[row._id || "unknown"] = {
        count: row.count,
        amount: row.amount,
      };
      acc.total += row.count;
      if (row._id === "paid") acc.successful += row.count;
      if (row._id === "failed") acc.failed += row.count;
      if (["paid", "refunded", "refund_requested"].includes(row._id)) {
        acc.revenue += row.amount;
      }
      return acc;
    },
    { total: 0, successful: 0, failed: 0, revenue: 0, byStatus: {} }
  );

  res.status(200).json({
    success: true,
    data: {
      transactions: transactions.map(formatAdminTransaction),
      stats,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    },
  });
});

export const getAdminInvoices = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 20,
    maxLimit: 100,
  });
  const filter = {};

  if (req.query.status && req.query.status !== "all") {
    filter.status = req.query.status;
  }

  const keyword = getSafeSearchRegex(req.query.keyword);
  if (keyword) {
    filter.$or = [
      { providerSessionId: keyword },
      { planName: keyword },
      { "invoice.number": keyword },
    ];
  }

  const [transactions, total, statsRows] = await Promise.all([
    RecruiterTransaction.find(filter)
      .populate("user", "name email phone role status")
      .populate("recruiter", "companyName contactPerson address verification")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    RecruiterTransaction.countDocuments(filter),
    RecruiterTransaction.aggregate(transactionStatsPipeline(filter)),
  ]);

  const stats = statsRows.reduce(
    (acc, row) => {
      acc.total += row.count;
      if (row._id === "paid") {
        acc.paid += row.count;
        acc.revenue += row.amount;
      }
      if (row._id === "created") acc.pending += row.count;
      return acc;
    },
    { total: 0, paid: 0, pending: 0, revenue: 0 }
  );

  res.status(200).json({
    success: true,
    data: {
      invoices: transactions.map((transaction) => ({
        ...formatAdminTransaction(transaction),
        invoiceStatus:
          transaction.status === "paid"
            ? "generated"
            : transaction.status === "refunded"
              ? "cancelled"
              : "pending",
      })),
      stats,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    },
  });
});

export const updateAdminTransactionRefund = asyncHandler(async (req, res) => {
  const action = String(req.body?.action || "").toLowerCase();
  const adminNote = String(req.body?.adminNote || "").trim().slice(0, 500);
  const gatewayReference = String(req.body?.gatewayReference || "").trim().slice(0, 120);

  if (!["approve", "reject"].includes(action)) {
    throw new ApiError(400, "Choose approve or reject for refund action.");
  }

  const transaction = await RecruiterTransaction.findById(req.params.transactionId);

  if (!transaction) {
    throw new ApiError(404, "Transaction not found.");
  }

  if (!["paid", "refund_requested"].includes(transaction.status)) {
    throw new ApiError(400, "Only paid or refund-requested transactions can be reviewed.");
  }

  transaction.status = action === "approve" ? "refunded" : "refund_rejected";
  transaction.refund = {
    ...(transaction.refund?.toObject?.() || transaction.refund || {}),
    reviewedAt: new Date(),
    reviewedBy: req.user._id,
    adminNote,
    gatewayReference,
  };

  await transaction.save();

  res.status(200).json({
    success: true,
    message:
      action === "approve"
        ? "Refund marked as approved. Complete settlement in the payment gateway if required."
        : "Refund request rejected.",
    data: {
      transaction: formatAdminTransaction(transaction.toObject()),
    },
  });
});

export const getAdminEmploymentEndorsements = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 20,
    maxLimit: 100,
  });
  const filter = {};

  if (req.query.status && req.query.status !== "all") {
    filter.status = req.query.status;
  }

  const keyword = getSafeSearchRegex(req.query.keyword);
  if (keyword) {
    filter.$or = [{ companyName: keyword }, { roleTitle: keyword }, { note: keyword }];
  }

  const [endorsements, total] = await Promise.all([
    EmploymentEndorsement.find(filter)
      .populate("candidateUser", "name email phone status")
      .populate("recruiterUser", "name email phone status")
      .populate("recruiterProfile", "companyName verification")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    EmploymentEndorsement.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      endorsements,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    },
  });
});

export const updateAdminEmploymentEndorsement = asyncHandler(async (req, res) => {
  const action = String(req.body?.action || "").toLowerCase();
  const rejectionReason = String(req.body?.reason || "").trim().slice(0, 500);

  if (!["approve", "reject"].includes(action)) {
    throw new ApiError(400, "Choose approve or reject.");
  }

  if (action === "reject" && !rejectionReason) {
    throw new ApiError(400, "Rejection reason is required.");
  }

  const endorsement = await EmploymentEndorsement.findById(req.params.endorsementId);
  if (!endorsement) {
    throw new ApiError(404, "Employment endorsement not found.");
  }

  endorsement.status = action === "approve" ? "approved" : "rejected";
  endorsement.reviewedAt = new Date();
  endorsement.reviewedBy = req.user._id;
  endorsement.rejectionReason = action === "reject" ? rejectionReason : undefined;
  await endorsement.save();

  await createNotification({
    recipient: endorsement.candidateUser,
    type: "employment_endorsement_reviewed",
    title:
      action === "approve"
        ? "Employment endorsement approved"
        : "Employment endorsement rejected",
    message:
      action === "approve"
        ? "An employment endorsement has been added to your KitchenJobs profile."
        : rejectionReason,
    entityType: "employment_endorsement",
    entityId: endorsement._id,
    actionUrl: "/candidate/profile",
  });

  res.status(200).json({
    success: true,
    message:
      action === "approve"
        ? "Employment endorsement approved."
        : "Employment endorsement rejected.",
    data: { endorsement },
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
