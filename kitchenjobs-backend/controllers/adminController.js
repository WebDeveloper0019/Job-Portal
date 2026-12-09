import Recruiter from "../models/Recruiter.js";
import crypto from "crypto";
import mongoose from "mongoose";
import { Readable } from "stream";
import User from "../models/user.model.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import RecruiterTransaction from "../models/RecruiterTransaction.js";
import Company from "../models/Company.js";
import CompanyReview from "../models/CompanyReview.js";
import { refreshCompanyActiveJobs, syncCompanyFromRecruiter } from "../utils/companyWorkspace.js";
import EmploymentEndorsement from "../models/EmploymentEndorsement.js";
import Inquiry from "../models/Inquiry.js";
import Candidate from "../models/Candidate.js";
import CandidateTransaction from "../models/CandidateTransaction.js";
import { CANDIDATE_PLAN_CATALOG } from "../utils/candidatePlans.js";
import { getBillingGstRate, loadBillingTaxSettings, SUPPORTED_GST_RATES } from "../utils/billingTax.js";
import Notification from "../models/Notification.js";
import SavedJob from "../models/SavedJob.js";
import AuthOtp from "../models/authOtp.model.js";
import AdminAuditLog from "../models/AdminAuditLog.js";
import AdminProfileChange from "../models/AdminProfileChange.js";
import AdminPasskey from "../models/AdminPasskey.js";
import AdminPasskeyChallenge from "../models/AdminPasskeyChallenge.js";
import RefreshSession from "../models/RefreshSession.js";
import Complaint from "../models/Complaint.js";
import BlogCategory from "../models/BlogCategory.js";
import BlogPost from "../models/BlogPost.js";
import BlogTranslation from "../models/BlogTranslation.js";
import SiteSettings from "../models/SiteSettings.js";
import SupportTicket from "../models/SupportTicket.js";
import { prepareBlogTranslations } from "../services/blogTranslations/service.js";
import DeliveryLog from "../models/DeliveryLog.js";
import AdminAssignment, {
  ADMIN_ASSIGNMENT_MODULES,
  ASSIGNED_ADMIN_MODULES,
  assignmentBelongsToAdmin,
} from "../models/AdminAssignment.js";
import {
  RECRUITER_BILLING_PLANS,
  RECRUITER_PLAN_CATALOG,
} from "../utils/recruiterPlans.js";
import {
  loadRecruiterBillingCatalog,
  saveRecruiterBillingCatalog,
} from "../utils/billingCatalogAdmin.js";
import {
  loadCandidateBillingCatalog,
  saveCandidateBillingCatalog,
} from "../utils/candidateBillingCatalog.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { createNotification } from "../utils/createNotification.js";
import { bumpCacheVersion } from "../utils/cache.js";
import {
  buildJobSocialDestinationUrl,
  buildLinkedInJobCaption,
  jobSocialPromotionEligibility,
  normalizeLinkedInPostUrl,
} from "../utils/jobSocialPromotion.js";
import { enqueueJobMatching } from "../services/jobAlerts/queues.js";
import {
  buildR2Key,
  deleteFromR2,
  getR2Object,
  getR2SignedUrl,
  uploadBufferToR2,
} from "../utils/r2Storage.js";
import { sendEmail, sendEmailSafely } from "../utils/sendEmail.js";
import {
  accountStatusChangedEmail,
  adminAccessEmail,
  adminSecurityChangedEmail,
  opportunityModerationEmail,
  planUpdatedEmail,
  recruiterVerificationApprovedEmail,
  recruiterVerificationRejectedEmail,
  recruiterVerificationUpdateEnabledEmail,
  refundStatusEmail,
} from "../utils/emailTemplates.js";
import { syncRecruiterOnboardingStatus } from "../utils/recruiterOnboarding.js";
import {
  isValidEmail,
  isValidIndianPhone,
  sanitizeEmail,
} from "../utils/sanitizeAuthInput.js";
import { hashPassword } from "../utils/passwordSecurity.js";
import { ENFORCEMENT_ACTIONS } from "../utils/trustSafety.js";
import {
  getSafePagination,
  getSafeSearchRegex,
} from "../utils/querySafety.js";
import { getVerifiedRequestIp } from "../middlewares/verifiedProxyIp.js";
import {
  isMongoTransactionUnsupported,
  runMongoTransaction,
} from "../utils/mongoTransaction.js";
import { recordAdminAuditEvent } from "../utils/adminAudit.js";
import { sanitizeSiteSocialLinks } from "../utils/siteSocialLinks.js";
import {
  cancelScheduledAccountDeletion,
  finalizeAccountDeletion,
  scheduleAccountDeletion,
} from "../utils/accountDeletion.js";
import { notifyGoogleOpportunityIndex } from "../utils/googleIndexing.js";
import {
  normalizeOpportunityTitle,
  validatePublishableJob,
} from "../utils/jobPostingValidation.js";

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


const r2BodyToBuffer = async (body) => {
  if (!body) return Buffer.alloc(0);
  if (Buffer.isBuffer(body)) return body;
  if (body.transformToByteArray) return Buffer.from(await body.transformToByteArray());
  if (body.getReader) {
    const chunks = [];
    for await (const chunk of Readable.fromWeb(body)) chunks.push(Buffer.from(chunk));
    return Buffer.concat(chunks);
  }
  if (body.pipe || body[Symbol.asyncIterator]) {
    const chunks = [];
    for await (const chunk of body) chunks.push(Buffer.from(chunk));
    return Buffer.concat(chunks);
  }
  return Buffer.from(body);
};

const formatCandidateAvatarReview = async (candidate, { includePreview = false } = {}) => {
  const review = candidate.avatarReview || {};
  const payload = {
    status: review.status || "none",
    hasPendingAvatar: review.status === "pending",
    pendingOriginalName: review.pendingOriginalName || "",
    pendingContentType: review.pendingContentType || "",
    pendingSize: review.pendingSize || 0,
    uploadedAt: review.uploadedAt,
    reviewedAt: review.reviewedAt,
    reviewedBy: formatUserSummary(review.reviewedBy),
    rejectionReason: review.rejectionReason || "",
  };

  if (includePreview && review.status === "pending" && review.pendingKey) {
    payload.pendingPreviewUrl = await getR2SignedUrl(review.pendingKey, 60 * 10, {
      access: "private",
    });
  }

  return payload;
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
  consents: user?.consents || {},
  createdAt: user?.createdAt,
  deletionRequestedAt: user?.deletionRequestedAt,
  deletionScheduledAt: user?.deletionScheduledAt,
  deletionCancelledAt: user?.deletionCancelledAt,
  deletionReason: user?.deletionReason || "",
  deletionRequestedBy: user?.deletionRequestedBy || "",
  deletionRequestedByAdmin: user?.deletionRequestedByAdmin,
});

const formatAdminAssignment = (assignment) => ({
  id: assignment._id,
  adminUser: formatUserSummary(assignment.adminUser),
  title: assignment.title || "Operations assignment",
  accessLevel: assignment.isOwner ? "supreme_admin" : "assigned_admin",
  adminRole: assignment.isOwner ? "supreme_admin" : "assigned_admin",
  isOwner: Boolean(assignment.isOwner),
  permissionLevel: assignment.isOwner ? "editor" : assignment.permissionLevel || "editor",
  canDeleteUsers: assignment.isOwner ? true : Boolean(assignment.canDeleteUsers),
  modules: assignment.modules || [],
  notes: assignment.notes || "",
  status: assignment.status || "active",
  assignedBy: formatUserSummary(assignment.assignedBy),
  updatedBy: formatUserSummary(assignment.updatedBy),
  createdAt: assignment.createdAt,
  updatedAt: assignment.updatedAt,
});

const sanitizeAdminMemberName = (value) =>
  String(value || "")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);

const getClientUrl = () =>
  String(process.env.CLIENT_URL || "http://localhost:3000").replace(/\/+$/, "");

const createRandomAdminPasswordHash = async () => {
  const temporaryPassword = `${crypto.randomBytes(32).toString("base64url")}Aa1!`;
  return hashPassword(temporaryPassword);
};

const confirmSupremeAdminPassword = async (req, currentPassword) => {
  const password = typeof currentPassword === "string" ? currentPassword : "";
  if (!password) {
    throw new ApiError(400, "Enter your Supreme Admin password to confirm this change.", {
      code: "SUPREME_PASSWORD_REQUIRED",
      fieldErrors: { currentPassword: "Your Supreme Admin password is required." },
    });
  }

  const actor = await User.findOne({
    _id: req.user?._id,
    role: "admin",
    status: "active",
  }).select("+password");
  const result = actor ? await actor.comparePassword(password) : { valid: false };
  if (!result.valid) {
    throw new ApiError(401, "Your Supreme Admin password is incorrect.", {
      code: "SUPREME_PASSWORD_INVALID",
      fieldErrors: { currentPassword: "The password you entered is incorrect." },
    });
  }
};

const getManageableAssignedAdmin = async (req, userId) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, "Select a valid admin account.");
  }
  if (String(userId) === String(req.user?._id)) {
    throw new ApiError(403, "Use your own profile settings to manage the Supreme Admin account.");
  }

  const user = await User.findOne({ _id: userId, role: "admin" }).select(
    "+tokenVersion +adminTwoFactorEnabled +adminTwoFactorMethod +adminTwoFactorMethods +adminTotpSecret"
  );
  if (!user) throw new ApiError(404, "Assigned Admin account not found.");

  const assignment = await AdminAssignment.findOne({ adminUser: user._id });
  if (!assignment) throw new ApiError(404, "This admin does not have a managed assignment.");
  if (assignment.isOwner) {
    throw new ApiError(403, "The protected Supreme Admin account cannot be controlled from this screen.");
  }
  return { user, assignment };
};

const revokeAdminSessionsAndOtps = async (user) => {
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  await user.save();
  await Promise.all([
    RefreshSession.deleteMany({ user: user._id }),
    AuthOtp.deleteMany({ user: user._id }),
  ]);
};

const ensureOwnerAssignmentForFirstAdmin = async (adminUser) => {
  if (!adminUser?._id || adminUser.role !== "admin") return null;

  const existingOwner = await AdminAssignment.findOne({ isOwner: true }).lean();
  if (existingOwner) {
    return assignmentBelongsToAdmin(existingOwner, adminUser)
      ? existingOwner
      : null;
  }

  const configuredEmail = String(process.env.SUPREME_ADMIN_EMAIL || "").trim().toLowerCase();
  if (!configuredEmail) return null;
  const firstAdmin = await User.findOne({
    role: "admin",
    status: "active",
    email: configuredEmail,
  }).select("_id").lean();

  if (!firstAdmin || String(firstAdmin._id) !== String(adminUser._id)) {
    return null;
  }

  return AdminAssignment.findOneAndUpdate(
    { adminUser: adminUser._id },
    {
      $set: {
        title: "Supreme Admin",
        accessLevel: "supreme_admin",
        isOwner: true,
        modules: ADMIN_ASSIGNMENT_MODULES,
        status: "active",
        updatedBy: adminUser._id,
      },
      $setOnInsert: {
        adminUser: adminUser._id,
        assignedBy: adminUser._id,
      },
    },
    { returnDocument: "after", upsert: true, runValidators: true }
  ).lean();
};

const isOwnerAdminUser = async (user) => {
  if (!user?._id || user.role !== "admin") return false;
  const assignment =
    (await AdminAssignment.findOne({
      adminUser: user._id,
      isOwner: true,
      status: "active",
    }).lean()) || (await ensureOwnerAssignmentForFirstAdmin(user));

  return Boolean(assignment?.isOwner && assignment.status === "active");
};

const assertAdminCanManageUserRole = (req, role) => {
  if (req.adminAssignment?.isOwner) return;
  const modules = new Set(req.adminAssignment?.modules || []);
  const requiredModule = role === "candidate" ? "candidates" : role === "recruiter" ? "recruiters" : "admin_management";
  if (modules.has(requiredModule) || (modules.has("users") && requiredModule !== "admin_management")) return;
  throw new ApiError(403, `You do not have ${requiredModule} permission.`);
};

const assertAdminCanDeleteUsers = (req) => {
  if (req.adminAssignment?.isOwner || req.adminAssignment?.canDeleteUsers) return;
  throw new ApiError(403, "This admin has view/edit access only. Deletion permission is not assigned.");
};

const adminHasModule = (req, moduleName) => {
  if (req.adminAssignment?.isOwner) return true;
  const modules = new Set(req.adminAssignment?.modules || []);
  return modules.has(moduleName) || (modules.has("users") && ["candidates", "recruiters"].includes(moduleName));
};

const formatLocation = (location) => {
  if (!location) return "";
  if (typeof location === "string") return location;
  return [location.city, location.state, location.country].filter(Boolean).join(", ");
};

const formatStatus = (value = "") =>
  String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const writeAdminAuditLog = async (req, { action, entityType, entityId, message, metadata = {} }) => {
  await recordAdminAuditEvent({
    actor: req.user?._id,
    action,
    entityType,
    entityId,
    message,
    metadata,
    ipAddress: getVerifiedRequestIp(req),
    userAgent: req.get?.("user-agent") || "",
  });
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
  canonicalRoleId: job.canonicalRoleId,
  canonicalRoleKey: job.canonicalRoleKey || "",
  canonicalRoleName: job.canonicalRoleName || "",
  titleMode: job.titleMode || (job.canonicalRoleId ? "catalog" : "custom"),
  customTitle: job.customTitle || "",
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
  moderationStatus: job.moderationStatus || "not_submitted",
  moderationNote: job.moderationNote || "",
  riskAssessment: job.riskAssessment || { score: 0, level: "low", requiresReview: false, findings: [] },
  isFeatured: Boolean(job.isFeatured),
  isUrgent: Boolean(job.isUrgent),
  isFilled: Boolean(job.isFilled),
  socialPromotion: {
    allowed: job.socialPromotion?.allowed !== false,
    consentedAt: job.socialPromotion?.consentedAt,
    consentSource: job.socialPromotion?.consentSource || "platform_terms",
    shares: job.socialPromotion?.shares || [],
  },
  internshipDetails: job.internshipDetails || null,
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
  avatarReview: extras.avatarReview || {
    status: candidate.avatarReview?.status || "none",
    hasPendingAvatar: candidate.avatarReview?.status === "pending",
    pendingOriginalName: candidate.avatarReview?.pendingOriginalName || "",
    uploadedAt: candidate.avatarReview?.uploadedAt,
    reviewedAt: candidate.avatarReview?.reviewedAt,
    rejectionReason: candidate.avatarReview?.rejectionReason || "",
  },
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
  placementOutcome: application.placementOutcome || null,
  timeline: application.timeline || [],
  appliedAt: application.appliedAt,
  createdAt: application.createdAt,
  updatedAt: application.updatedAt,
});

const buildRecruiterManagementStats = async () => {
  const [result = {}] = await Recruiter.aggregate([
    { $lookup: { from: User.collection.name, localField: "user", foreignField: "_id", as: "account" } },
    { $unwind: "$account" },
    { $match: { "account.role": "recruiter", "account.status": { $in: ["active", "blocked"] } } },
    {
      $facet: {
        verificationRows: [{ $group: { _id: "$verification.status", count: { $sum: 1 } } }],
        userRows: [{ $group: { _id: "$account.status", count: { $sum: 1 } } }],
        totalRows: [{ $count: "count" }],
      },
    },
  ]);
  const verificationRows = result.verificationRows || [];
  const userRows = result.userRows || [];
  const totalRecruiterProfiles = result.totalRows?.[0]?.count || 0;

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

  const visibleRecruiterUserIds = await User.find({ role: "recruiter", status: { $in: ["active", "blocked"] } }).distinct("_id");
  const filter = { user: { $in: visibleRecruiterUserIds } };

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
      .populate("user", "name email phone role status isEmailVerified isPhoneVerified consents createdAt")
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
    .populate("user", "name email phone role status isEmailVerified isPhoneVerified consents createdAt")
    .lean();

  if (!recruiter || !recruiter.user || !["active", "blocked"].includes(recruiter.user.status)) {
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
        ...(adminHasModule(req, "billing") ? { billing } : {}),
      },
      jobs,
      transactions: adminHasModule(req, "billing") ? transactions.map(formatAdminTransaction) : [],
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
  assertAdminCanManageUserRole(req, user.role);

  user.status = status;
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  await user.save();

  await writeAdminAuditLog(req, {
    action: "user_status_updated",
    entityType: "user",
    entityId: user._id,
    message: `User ${user.email} marked ${status}.`,
    metadata: { status, role: user.role },
  });

  await sendEmailSafely(
    {
      to: user.email,
      subject:
        status === "blocked"
          ? "Your KitchenJobs account has been blocked"
          : "Your KitchenJobs account is active again",
      html: accountStatusChangedEmail({
        name: user.name,
        status,
        loginUrl: `${getClientUrl()}/login`,
      }),
      tags: [{ name: "category", value: `account_${status}` }],
      idempotencyKey: `account-status-${user._id}-${status}-${Date.now()}`,
    },
    "account status email"
  );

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
  const recruiter = await Recruiter.findById(req.params.recruiterId).populate(
    "user",
    "name email"
  );

  if (!recruiter) {
    throw new ApiError(404, "Recruiter not found.");
  }

  if (recruiter.verification?.status === "verified" && !recruiter.verification?.updateAllowed) {
    return res.status(200).json({
      success: true,
      message: "Recruiter verification is already approved.",
      data: {
        verification: recruiter.verification,
      },
    });
  }

  recruiter.verification.status = "verified";
  recruiter.verification.updateAllowed = false;
  recruiter.verification.updateAllowedAt = undefined;
  recruiter.verification.updateAllowedBy = undefined;
  recruiter.verification.verifiedAt = new Date();
  recruiter.verification.rejectionReason = undefined;
  syncRecruiterOnboardingStatus(recruiter);
  await recruiter.save();
  await syncCompanyFromRecruiter(recruiter, recruiter.user);

  await writeAdminAuditLog(req, {
    action: "recruiter_verified",
    entityType: "recruiter",
    entityId: recruiter._id,
    message: "Recruiter verification approved.",
  });

  await createNotification({
    recipient: recruiter.user,
    type: "verification_approved",
    title: "Company verification approved",
    message: "Your recruiter company verification has been approved.",
    entityType: "verification",
    entityId: recruiter._id,
    actionUrl: "/recruiter/dashboard",
    dedupe: true,
  });

  await sendEmailSafely(
    {
      to: recruiter.user?.email || recruiter.contactPerson?.email,
      subject: "Your KitchenJobs recruiter account is verified",
      html: recruiterVerificationApprovedEmail({
        name: recruiter.user?.name || recruiter.contactPerson?.name,
        companyName: recruiter.companyName,
        dashboardUrl: `${getClientUrl()}/recruiter/dashboard`,
      }),
      tags: [{ name: "category", value: "recruiter_verification_approved" }],
      idempotencyKey: `recruiter-verification-approved-${recruiter._id}`,
    },
    "recruiter verification approval email"
  );

  res.status(200).json({
    success: true,
    message: "Recruiter verification approved successfully.",
    data: {
      verification: recruiter.verification,
    },
  });
});

export const updateAdminUserContact = asyncHandler(async (req, res) => {
  const name = String(req.body?.name || "").trim();
  const email = sanitizeEmail(req.body?.email);
  const phone = String(req.body?.phone || "").replace(/\D/g, "").slice(-10);

  if (name.length < 2 || name.length > 80) {
    throw new ApiError(400, "Enter a valid recruiter name.");
  }
  if (!isValidEmail(email)) {
    throw new ApiError(400, "Enter a valid email address.");
  }
  if (!isValidIndianPhone(phone)) {
    throw new ApiError(400, "Enter a valid 10-digit mobile number.");
  }

  const user = await User.findById(req.params.userId).select("+tokenVersion");
  if (!user) {
    throw new ApiError(404, "User not found.");
  }

  // Delegated users-module access must never allow an administrator to take
  // over another administrator's recovery email or phone number.
  if (user.role === "admin" && !(await isOwnerAdminUser(req.user))) {
    throw new ApiError(
      403,
      "Only the Supreme Admin can update another admin account."
    );
  }

  const duplicate = await User.findOne({
    _id: { $ne: user._id },
    $or: [{ email }, { phone }],
  }).select("email phone");
  if (duplicate) {
    throw new ApiError(
      409,
      duplicate.email === email
        ? "This email is already used by another account."
        : "This phone number is already used by another account."
    );
  }

  const emailChanged = user.email !== email;
  const phoneChanged = user.phone !== phone;
  user.name = name;
  user.email = email;
  user.phone = phone;
  if (emailChanged) user.isEmailVerified = false;
  if (phoneChanged) user.isPhoneVerified = false;
  if (emailChanged || phoneChanged) {
    user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  }
  await user.save();

  await Recruiter.updateOne(
    { user: user._id },
    {
      $set: {
        "contactPerson.name": name,
        "contactPerson.email": email,
        "contactPerson.phone": phone,
      },
    }
  );

  await writeAdminAuditLog(req, {
    action: "user_contact_updated",
    entityType: "user",
    entityId: user._id,
    message: `Admin updated contact details for ${email}.`,
    metadata: { emailChanged, phoneChanged },
  });

  res.status(200).json({
    success: true,
    message: "Recruiter contact details updated successfully.",
    data: { user: formatUserSummary(user) },
  });
});
export const updateRecruiterVerificationAccess = asyncHandler(async (req, res) => {
  const allowed = req.body?.allowed === true;
  const recruiter = await Recruiter.findById(req.params.recruiterId).populate(
    "user",
    "name email"
  );

  if (!recruiter) {
    throw new ApiError(404, "Recruiter not found.");
  }

  if (allowed && recruiter.verification?.status !== "verified") {
    throw new ApiError(400, "Update access is only required for verified recruiters.");
  }

  recruiter.verification.updateAllowed = allowed;
  recruiter.verification.updateAllowedAt = allowed ? new Date() : undefined;
  recruiter.verification.updateAllowedBy = allowed ? req.user._id : undefined;
  await recruiter.save();

  await writeAdminAuditLog(req, {
    action: allowed ? "recruiter_verification_update_enabled" : "recruiter_verification_update_disabled",
    entityType: "recruiter",
    entityId: recruiter._id,
    message: allowed
      ? "Recruiter verification update access enabled."
      : "Recruiter verification update access disabled.",
  });

  if (allowed) {
    await createNotification({
      recipient: recruiter.user,
      type: "system",
      title: "Verification update enabled",
      message: "You can now update your company verification details and documents, then resubmit them for review.",
      entityType: "verification",
      entityId: recruiter._id,
      actionUrl: "/recruiter/onboarding",
      dedupe: true,
    });

    await sendEmailSafely(
      {
        to: recruiter.user?.email || recruiter.contactPerson?.email,
        subject: "You can update your KitchenJobs verification details",
        html: recruiterVerificationUpdateEnabledEmail({
          name: recruiter.user?.name || recruiter.contactPerson?.name,
          companyName: recruiter.companyName,
          onboardingUrl: `${getClientUrl()}/recruiter/onboarding`,
        }),
        tags: [{ name: "category", value: "recruiter_verification_update_enabled" }],
        idempotencyKey: `recruiter-verification-update-enabled-${recruiter._id}-${Date.now()}`,
      },
      "recruiter verification update access email"
    );
  }

  res.status(200).json({
    success: true,
    message: allowed
      ? "Recruiter can now update verification details and documents."
      : "Recruiter verification updates have been locked.",
    data: { verification: recruiter.verification },
  });
});

export const rejectRecruiterVerification = asyncHandler(async (req, res) => {
  const { reason } = req.body;

  if (!reason) {
    throw new ApiError(400, "Rejection reason is required.");
  }

  const recruiter = await Recruiter.findById(req.params.recruiterId).populate(
    "user",
    "name email"
  );

  if (!recruiter) {
    throw new ApiError(404, "Recruiter not found.");
  }

  recruiter.verification.status = "rejected";
  recruiter.verification.updateAllowed = false;
  recruiter.verification.updateAllowedAt = undefined;
  recruiter.verification.updateAllowedBy = undefined;
  recruiter.verification.verifiedAt = undefined;
  recruiter.verification.rejectionReason = reason;
  syncRecruiterOnboardingStatus(recruiter);
  await recruiter.save();
  await syncCompanyFromRecruiter(recruiter, recruiter.user);

  await writeAdminAuditLog(req, {
    action: "recruiter_rejected",
    entityType: "recruiter",
    entityId: recruiter._id,
    message: "Recruiter verification rejected.",
    metadata: { reason },
  });

  await createNotification({
    recipient: recruiter.user,
    type: "verification_rejected",
    title: "Company verification rejected",
    message: reason,
    entityType: "verification",
    entityId: recruiter._id,
    actionUrl: "/recruiter/onboarding",
    dedupe: true,
  });

  await sendEmailSafely(
    {
      to: recruiter.user?.email || recruiter.contactPerson?.email,
      subject: "Your KitchenJobs recruiter verification needs changes",
      html: recruiterVerificationRejectedEmail({
        name: recruiter.user?.name || recruiter.contactPerson?.name,
        companyName: recruiter.companyName,
        reason,
        onboardingUrl: `${getClientUrl()}/recruiter/onboarding`,
      }),
      tags: [{ name: "category", value: "recruiter_verification_rejected" }],
      idempotencyKey: `recruiter-verification-rejected-${recruiter._id}-${Date.now()}`,
    },
    "recruiter verification rejection email"
  );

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

const formatAdminBillingUser = (user) => {
  if (!user) return { name: "Deleted account", email: "", status: "deleted" };
  const historical = ["deleted", "pending_deletion"].includes(user.status);
  return {
    ...user,
    name: historical ? "Deleted account" : user.name,
    email: historical || String(user.email || "").endsWith("@privacy.invalid") ? "" : user.email,
    historical,
  };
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
  recordType: transaction.recordType || (["created", "processing", "failed", "cancelled", "expired"].includes(transaction.status) ? "checkout_session" : "financial_transaction"),
  paidAt: transaction.paidAt,
  createdAt: transaction.createdAt,
  invoice: {
    number: transaction.invoice?.number || buildAdminInvoiceNumber(transaction),
    generatedAt: transaction.invoice?.generatedAt || transaction.paidAt,
    sentAt: transaction.invoice?.sentAt,
    details: transaction.invoice?.details,
    creditNote: transaction.invoice?.creditNote,
  },
  refund: transaction.refund || {},
  pricing: transaction.metadata?.pricing || {},
  billingRecord: transaction.metadata?.billingSnapshot || transaction.metadata?.request?.billing || transaction.invoice?.details?.customer || {},
  refundEligible: transaction.status === "refund_requested" && transaction.provider !== "promotion" && Number(transaction.amount || 0) > 0,
  recruiter: transaction.recruiter,
  user: formatAdminBillingUser(transaction.user),
  accountType: transaction.accountType || (transaction.recruiter ? "recruiter" : "candidate"),
  candidate: transaction.candidate,
});

const legacyTaxableAmountExpression = () => ({
  $round: [{ $divide: ["$amount", 1 + getBillingGstRate() / 100] }, 0],
});

const transactionStatsPipeline = (match = {}) => [
  { $match: match },
  {
    $group: {
      _id: "$status",
      count: { $sum: 1 },
      amount: { $sum: "$amount" },
      taxableAmount: {
        $sum: {
          $ifNull: [
            "$metadata.pricing.taxableAmount",
            { $ifNull: ["$invoice.details.totals.taxableAmount", legacyTaxableAmountExpression()] },
          ],
        },
      },
      taxAmount: {
        $sum: {
          $ifNull: [
            "$metadata.pricing.taxAmount",
            {
              $ifNull: [
                "$invoice.details.totals.taxAmount",
                { $subtract: ["$amount", legacyTaxableAmountExpression()] },
              ],
            },
          ],
        },
      },
    },
  },
];

const dashboardRevenuePipeline = (paidAt) => [
  {
    $match: {
      status: { $in: ["paid", "succeeded", "completed", "refund_requested", "refund_pending", "refund_rejected"] },
      ...(paidAt ? { paidAt } : {}),
    },
  },
  {
    $group: {
      _id: null,
      total: {
        $sum: {
          $ifNull: [
            "$metadata.pricing.taxableAmount",
            { $ifNull: ["$invoice.details.totals.taxableAmount", legacyTaxableAmountExpression()] },
          ],
        },
      },
    },
  },
];

const PLATFORM_USER_ROLES = ["candidate", "recruiter"];

const escapeEmailHtml = (value = "") => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#39;");

export const searchDirectEmailRecipients = asyncHandler(async (req, res) => {
  const query = String(req.query.q || "").trim();
  if (query.length < 2) {
    return res.json({ success: true, data: { recipients: [] } });
  }
  const pattern = getSafeSearchRegex(query, 80);
  const recipients = await User.find({
    role: { $in: PLATFORM_USER_ROLES },
    status: { $in: ["active", "blocked", "pending_deletion"] },
    $or: [{ name: pattern }, { email: pattern }, { phone: pattern }],
  })
    .select("name email role status")
    .sort({ updatedAt: -1 })
    .limit(20)
    .lean();
  res.json({
    success: true,
    data: {
      recipients: recipients.map((user) => ({
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
      })),
    },
  });
});

export const sendDirectAdminEmail = asyncHandler(async (req, res) => {
  const subject = String(req.body.subject || "").replace(/[\r\n]+/g, " ").trim().slice(0, 180);
  const message = String(req.body.message || "").trim();
  const purpose = ["support", "account", "billing", "other"].includes(req.body.purpose)
    ? req.body.purpose
    : "other";
  if (subject.length < 3) throw new ApiError(400, "Enter an email subject.");
  if (message.length < 10 || message.length > 5000) {
    throw new ApiError(400, "Email message must be between 10 and 5000 characters.");
  }

  let recipientUser;
  let recipientEmail = sanitizeEmail(req.body.email);
  if (req.body.userId) {
    recipientUser = await User.findOne({
      _id: req.body.userId,
      role: { $in: PLATFORM_USER_ROLES },
      status: { $in: ["active", "blocked", "pending_deletion"] },
    }).select("name email role status");
    if (!recipientUser) {
      throw new ApiError(409, "This registered account cannot receive email.", {
        code: "DIRECT_EMAIL_RECIPIENT_UNAVAILABLE",
      });
    }
    recipientEmail = recipientUser.email;
  }
  if (!isValidEmail(recipientEmail) || recipientEmail.endsWith("@privacy.invalid")) {
    throw new ApiError(400, "Enter an available recipient email address.", {
      code: "DIRECT_EMAIL_RECIPIENT_INVALID",
    });
  }

  const result = await sendEmail({
    to: recipientEmail,
    subject,
    text: message,
    html: `<div style="font-family:Arial,sans-serif;line-height:1.65;color:#111827"><p>${escapeEmailHtml(message).replaceAll("\n", "<br />")}</p><p style="margin-top:24px;color:#4b5563">Regards,<br /><strong>KitchenJobs Team</strong></p></div>`,
    replyTo: process.env.EMAIL_SUPPORT_TO?.split(",")[0]?.trim() || process.env.EMAIL_FROM,
    tags: [{ name: "category", value: `admin_direct_${purpose}` }],
    idempotencyKey: `admin-direct-${req.user._id}-${crypto.randomUUID()}`,
  });

  await writeAdminAuditLog(req, {
    action: "admin_direct_email_sent",
    entityType: recipientUser ? "user" : "external_email",
    entityId: recipientUser?._id,
    message: `Supreme Admin sent a direct ${purpose} email.`,
    metadata: {
      recipientUserId: recipientUser ? String(recipientUser._id) : "",
      recipientRole: recipientUser?.role || "external",
      recipientDomain: recipientEmail.split("@")[1] || "",
      subject,
      providerMessageId: result?.id || "",
    },
  });

  res.status(201).json({
    success: true,
    message: "Email accepted for delivery.",
    data: { providerMessageId: result?.id || "", recipientType: recipientUser ? recipientUser.role : "external" },
  });
});

export const getAdminDashboardOverview = asyncHandler(async (req, res) => {
  const today = startOfDay();
  const last7Days = daysAgo(7);
  const last30Days = daysAgo(30);
  const liveAccountFilter = { status: { $in: ["active", "blocked"] } };
  const liveRecruiterUserIds = await User.find({ role: "recruiter", ...liveAccountFilter }).distinct("_id");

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
    recruiterRevenueAgg,
    recruiterRevenue30DaysAgg,
    candidateRevenueAgg,
    candidateRevenue30DaysAgg,
    latestRecruiters,
    latestJobs,
    latestApplications,
  ] = await Promise.all([
    User.countDocuments({ role: { $in: PLATFORM_USER_ROLES }, ...liveAccountFilter }),
    User.countDocuments({ role: "candidate", ...liveAccountFilter }),
    User.countDocuments({ role: "recruiter", ...liveAccountFilter }),
    User.countDocuments({ role: { $in: PLATFORM_USER_ROLES }, status: "blocked" }),
    User.countDocuments({ role: { $in: PLATFORM_USER_ROLES }, ...liveAccountFilter, createdAt: { $gte: today } }),
    User.countDocuments({ role: { $in: PLATFORM_USER_ROLES }, ...liveAccountFilter, createdAt: { $gte: last7Days } }),
    Recruiter.countDocuments({ user: { $in: liveRecruiterUserIds } }),
    Recruiter.countDocuments({ user: { $in: liveRecruiterUserIds }, "verification.status": "pending" }),
    Recruiter.countDocuments({ user: { $in: liveRecruiterUserIds }, "verification.status": "verified" }),
    Recruiter.countDocuments({ user: { $in: liveRecruiterUserIds }, "verification.status": "rejected" }),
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
    RecruiterTransaction.aggregate(dashboardRevenuePipeline()),
    RecruiterTransaction.aggregate(dashboardRevenuePipeline({ $gte: last30Days })),
    CandidateTransaction.aggregate(dashboardRevenuePipeline()),
    CandidateTransaction.aggregate(dashboardRevenuePipeline({ $gte: last30Days })),
    Recruiter.find({ user: { $in: liveRecruiterUserIds } })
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

  const dashboardModules = new Set(req.adminAssignment?.modules || []);
  const canSee = (moduleName) => Boolean(req.adminAssignment?.isOwner || dashboardModules.has(moduleName) || (dashboardModules.has("users") && ["candidates", "recruiters"].includes(moduleName)));

  res.status(200).json({
    success: true,
    data: {
      generatedAt: new Date(),
      users: canSee("candidates") || canSee("recruiters") ? {
        total: totalUsers,
        candidates: totalCandidates,
        recruiters: totalRecruiterUsers,
        blocked: blockedUsers,
        newToday: newUsersToday,
        newLast7Days: newUsers7Days,
      } : undefined,
      recruiters: canSee("recruiters") || canSee("verification") ? {
        total: totalRecruiters,
        pending: pendingRecruiters,
        verified: verifiedRecruiters,
        rejected: rejectedRecruiters,
      } : undefined,
      jobs: canSee("jobs") ? {
        total: totalJobs,
        active: activeJobs,
        draft: draftJobs,
        paused: pausedJobs,
        closed: closedJobs,
      } : undefined,
      internships: canSee("jobs") ? {
        total: totalInternships,
        active: activeInternships,
      } : undefined,
      applications: canSee("applications") ? {
        total: totalApplications,
        today: applicationsToday,
        last7Days: applications7Days,
      } : undefined,
      revenue: canSee("billing") ? {
        total: (recruiterRevenueAgg[0]?.total || 0) + (candidateRevenueAgg[0]?.total || 0),
        last30Days: (recruiterRevenue30DaysAgg[0]?.total || 0) + (candidateRevenue30DaysAgg[0]?.total || 0),
        basis: "taxable_amount_excluding_gst",
      } : undefined,
      latest: {
        recruiters: canSee("recruiters") || canSee("verification") ? latestRecruiters.map((recruiter) => ({
          id: recruiter._id,
          companyName: recruiter.companyName || recruiter.verification?.companyLegalName || "Company profile",
          status: recruiter.verification?.status || "not_started",
          email: recruiter.user?.email || recruiter.contactPerson?.email || "",
          createdAt: recruiter.createdAt,
        })) : [],
        jobs: canSee("jobs") ? latestJobs.map((job) => ({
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
        })) : [],
        applications: canSee("applications") ? latestApplications.map((application) => ({
          id: application._id,
          status: application.status,
          jobTitle: application.jobSnapshot?.title || "Job",
          candidateName: application.candidateSnapshot?.name || "Candidate",
          companyName: application.jobSnapshot?.companyName || "Company",
          appliedAt: application.appliedAt,
        })) : [],
      },
    },
  });
});

const buildCandidateStats = async () => {
  const [result = {}] = await Candidate.aggregate([
    { $lookup: { from: User.collection.name, localField: "user", foreignField: "_id", as: "account" } },
    { $unwind: "$account" },
    { $match: { "account.role": "candidate", "account.status": { $in: ["active", "blocked"] } } },
    {
      $facet: {
        totals: [{ $count: "count" }],
        openToWork: [{ $match: { openToWork: true } }, { $count: "count" }],
        resumeUploaded: [{ $match: { "resume.url": { $exists: true, $ne: "" } } }, { $count: "count" }],
        highCompletion: [{ $match: { profileCompletion: { $gte: 70 } } }, { $count: "count" }],
        pendingAvatarReviews: [{ $match: { "avatarReview.status": "pending" } }, { $count: "count" }],
        userRows: [{ $group: { _id: "$account.status", count: { $sum: 1 } } }],
      },
    },
  ]);
  const value = (key) => result[key]?.[0]?.count || 0;
  const total = value("totals");
  const openToWork = value("openToWork");
  const resumeUploaded = value("resumeUploaded");
  const highCompletion = value("highCompletion");
  const pendingAvatarReviews = value("pendingAvatarReviews");
  const userRows = result.userRows || [];

  const users = userRows.reduce(
    (acc, row) => {
      acc[row._id || "unknown"] = row.count;
      return acc;
    },
    { active: 0, blocked: 0, deleted: 0 }
  );

  return { total, openToWork, resumeUploaded, highCompletion, pendingAvatarReviews, users };
};

export const getAdminCandidates = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 20,
    maxLimit: 100,
  });

  const visibleCandidateUserIds = await User.find({ role: "candidate", status: { $in: ["active", "blocked"] } }).distinct("_id");
  const filter = { user: { $in: visibleCandidateUserIds } };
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
      .select("+avatarReview.pendingKey")
      .populate("user", "name email phone role status avatar isEmailVerified isPhoneVerified consents createdAt deletionRequestedAt deletionScheduledAt deletionCancelledAt deletionReason")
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
    .select("+avatarReview.pendingKey")
    .populate("user", "name email phone role status avatar isEmailVerified isPhoneVerified consents createdAt deletionRequestedAt deletionScheduledAt deletionCancelledAt deletionReason")
    .populate("avatarReview.reviewedBy", "name email phone role status")
    .lean();

  if (!candidate || !candidate.user || !["active", "blocked"].includes(candidate.user.status)) {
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
        avatarReview: await formatCandidateAvatarReview(candidate, { includePreview: true }),
      }),
      applications: applications.map(formatAdminApplication),
    },
  });
});


export const approveCandidateAvatar = asyncHandler(async (req, res) => {
  const candidate = await Candidate.findById(req.params.candidateId)
    .select("+avatarReview.pendingKey")
    .populate("user", "name email phone role status avatar +avatarKey");

  if (!candidate || !candidate.user) {
    throw new ApiError(404, "Candidate not found.");
  }

  if (candidate.avatarReview?.status !== "pending" || !candidate.avatarReview?.pendingKey) {
    throw new ApiError(400, "No pending profile photo found for this candidate.");
  }

  const pendingKey = candidate.avatarReview.pendingKey;
  const pendingObject = await getR2Object(pendingKey, { access: "private" });
  const pendingBuffer = await r2BodyToBuffer(pendingObject.Body);

  if (!pendingBuffer.length) {
    throw new ApiError(404, "Pending profile photo file is unavailable.");
  }

  const approvedKey = buildR2Key({
    folder: "candidates/avatars",
    ownerId: candidate._id,
    originalName: candidate.avatarReview.pendingOriginalName || "profile-avatar.webp",
  });

  const approvedFile = await uploadBufferToR2({
    key: approvedKey,
    buffer: pendingBuffer,
    contentType: pendingObject.ContentType || candidate.avatarReview.pendingContentType || "image/webp",
    isPublic: true,
    cacheControl: "public, max-age=31536000, immutable",
    metadata: {
      candidateId: String(candidate._id),
      userId: String(candidate.user._id),
      approvedBy: String(req.user._id),
      source: "admin-avatar-approval",
    },
  });

  const previousAvatarKey = candidate.user.avatarKey;
  candidate.user.avatar = approvedFile.url || "/api/v1/candidate/avatar";
  candidate.user.avatarKey = approvedFile.key;
  await candidate.user.save();

  candidate.avatarReview = {
    status: "approved",
    pendingOriginalName: candidate.avatarReview.pendingOriginalName || "",
    pendingContentType: candidate.avatarReview.pendingContentType || "",
    pendingSize: candidate.avatarReview.pendingSize || 0,
    uploadedAt: candidate.avatarReview.uploadedAt,
    reviewedAt: new Date(),
    reviewedBy: req.user._id,
    rejectionReason: "",
  };
  await candidate.save();

  await Promise.allSettled([
    deleteFromR2(pendingKey, { access: "private" }),
    previousAvatarKey && previousAvatarKey !== approvedFile.key
      ? deleteFromR2(previousAvatarKey, { isPublic: true })
      : Promise.resolve(),
  ]);

  await writeAdminAuditLog(req, {
    action: "candidate_avatar_approved",
    entityType: "candidate",
    entityId: candidate._id,
    message: `Profile photo approved for ${candidate.user.email || candidate.user.name || "candidate"}.`,
    metadata: { candidateId: String(candidate._id), userId: String(candidate.user._id) },
  });

  res.status(200).json({
    success: true,
    message: "Candidate profile photo approved.",
    data: {
      candidate: formatAdminCandidate(candidate.toObject(), {
        avatarReview: await formatCandidateAvatarReview(candidate.toObject()),
      }),
      avatar: candidate.user.avatar,
    },
  });
});

export const rejectCandidateAvatar = asyncHandler(async (req, res) => {
  const reason = String(req.body?.reason || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);

  const candidate = await Candidate.findById(req.params.candidateId)
    .select("+avatarReview.pendingKey")
    .populate("user", "name email phone role status avatar");

  if (!candidate || !candidate.user) {
    throw new ApiError(404, "Candidate not found.");
  }

  if (candidate.avatarReview?.status !== "pending" || !candidate.avatarReview?.pendingKey) {
    throw new ApiError(400, "No pending profile photo found for this candidate.");
  }

  const pendingKey = candidate.avatarReview.pendingKey;
  candidate.avatarReview = {
    status: "rejected",
    pendingOriginalName: candidate.avatarReview.pendingOriginalName || "",
    pendingContentType: candidate.avatarReview.pendingContentType || "",
    pendingSize: candidate.avatarReview.pendingSize || 0,
    uploadedAt: candidate.avatarReview.uploadedAt,
    reviewedAt: new Date(),
    reviewedBy: req.user._id,
    rejectionReason: reason || "Profile photo did not meet KitchenJobs guidelines.",
  };
  await candidate.save();

  await deleteFromR2(pendingKey, { access: "private" }).catch((cleanupError) => {
    console.error("Failed to delete rejected candidate avatar:", cleanupError.message);
  });

  await writeAdminAuditLog(req, {
    action: "candidate_avatar_rejected",
    entityType: "candidate",
    entityId: candidate._id,
    message: `Profile photo rejected for ${candidate.user.email || candidate.user.name || "candidate"}.`,
    metadata: {
      candidateId: String(candidate._id),
      userId: String(candidate.user._id),
      reason: candidate.avatarReview.rejectionReason,
    },
  });

  res.status(200).json({
    success: true,
    message: "Candidate profile photo rejected.",
    data: {
      candidate: formatAdminCandidate(candidate.toObject(), {
        avatarReview: await formatCandidateAvatarReview(candidate.toObject()),
      }),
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

  const accessRows = await AdminAssignment.find({ adminUser: { $in: users.map((user) => user._id) } })
    .select("adminUser isOwner accessLevel permissionLevel canDeleteUsers modules status")
    .lean();
  const accessByAdminId = new Map(accessRows.map((row) => [String(row.adminUser), row]));

  res.status(200).json({
    success: true,
    data: {
      admins: users.map((user) => {
        const access = accessByAdminId.get(String(user._id));
        return {
          ...formatUserSummary(user),
          adminRole: access?.isOwner ? "supreme_admin" : "assigned_admin",
          assignmentId: access?._id,
          modules: access?.isOwner ? ADMIN_ASSIGNMENT_MODULES : access?.modules || [],
          permissionLevel: access?.isOwner ? "editor" : access?.permissionLevel || "editor",
          canDeleteUsers: access?.isOwner ? true : Boolean(access?.canDeleteUsers),
          assignmentStatus: access?.status || "unassigned",
        };
      }),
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

export const updateManagedAdminCredentials = asyncHandler(async (req, res) => {
  await confirmSupremeAdminPassword(req, req.body?.currentPassword);
  const { user, assignment } = await getManageableAssignedAdmin(req, req.params.userId);
  const name = sanitizeAdminMemberName(req.body?.name);
  const email = sanitizeEmail(req.body?.email);
  const phone = String(req.body?.phone || "").replace(/\D/g, "").slice(-10);

  const fieldErrors = {};
  if (name.length < 2) fieldErrors.name = "Enter the admin team member's name.";
  if (!isValidEmail(email)) fieldErrors.email = "Enter a valid admin email address.";
  if (!isValidIndianPhone(phone)) fieldErrors.phone = "Enter a valid 10-digit admin mobile number.";
  if (Object.keys(fieldErrors).length) {
    throw new ApiError(400, "Review the highlighted admin credentials.", {
      code: "VALIDATION_FAILED",
      fieldErrors,
    });
  }

  const duplicate = await User.findOne({
    _id: { $ne: user._id },
    $or: [{ email }, { phone }],
  }).select("email phone");
  if (duplicate) {
    throw new ApiError(409, duplicate.email === email
      ? "This email is already used by another account."
      : "This mobile number is already used by another account.");
  }

  const previous = { name: user.name, email: user.email, phone: user.phone || "" };
  const emailChanged = user.email !== email;
  const phoneChanged = user.phone !== phone;
  user.name = name;
  user.email = email;
  user.phone = phone;
  if (emailChanged) {
    user.isEmailVerified = false;
    user.emailOtpVerified = false;
  }
  if (phoneChanged) user.isPhoneVerified = false;
  if (emailChanged || phoneChanged) {
    await revokeAdminSessionsAndOtps(user);
  } else {
    await user.save();
  }
  assignment.updatedBy = req.user._id;
  await assignment.save();

  await writeAdminAuditLog(req, {
    action: "admin_credentials_updated",
    entityType: "user",
    entityId: user._id,
    message: `Assigned Admin credentials updated for ${email}.`,
    metadata: {
      previousEmail: previous.email,
      newEmail: email,
      previousPhone: previous.phone,
      newPhone: phone,
      sessionsRevoked: emailChanged || phoneChanged,
    },
  });

  const notificationHtml = adminSecurityChangedEmail({
    name,
    title: "Your KitchenJobs admin profile was updated",
    message: "The Supreme Admin changed the contact credentials attached to your admin account.",
    details: [["Name", name], ["Email", email], ["Mobile", phone]],
    actionUrl: `${getClientUrl()}/kj-ops-access`,
  });
  await Promise.all([...new Set([previous.email, email].filter(Boolean))].map((recipient) =>
    sendEmailSafely({
      to: recipient,
      subject: "Your KitchenJobs admin credentials were updated",
      html: notificationHtml,
      tags: [{ name: "category", value: "admin_security" }],
    }, "admin credential-change email")
  ));

  res.status(200).json({
    success: true,
    message: emailChanged || phoneChanged
      ? "Admin credentials updated and all existing sessions revoked."
      : "Admin profile updated successfully.",
    data: { admin: formatUserSummary(user) },
  });
});

export const updateManagedAdminStatus = asyncHandler(async (req, res) => {
  await confirmSupremeAdminPassword(req, req.body?.currentPassword);
  const status = String(req.body?.status || "").trim().toLowerCase();
  if (!["active", "blocked"].includes(status)) {
    throw new ApiError(400, "Choose active or blocked status.", {
      code: "VALIDATION_FAILED",
      fieldErrors: { status: "Choose active or blocked status." },
    });
  }
  const { user, assignment } = await getManageableAssignedAdmin(req, req.params.userId);
  user.status = status;
  assignment.status = status === "active" ? "active" : "paused";
  assignment.updatedBy = req.user._id;
  await assignment.save();
  await revokeAdminSessionsAndOtps(user);

  await writeAdminAuditLog(req, {
    action: status === "blocked" ? "admin_member_blocked" : "admin_member_restored",
    entityType: "user",
    entityId: user._id,
    message: `Assigned Admin ${user.email} marked ${status}.`,
    metadata: { status, assignmentStatus: assignment.status },
  });
  await sendEmailSafely({
    to: user.email,
    subject: status === "blocked" ? "Your KitchenJobs admin access was blocked" : "Your KitchenJobs admin access was restored",
    html: accountStatusChangedEmail({
      name: user.name,
      status,
      loginUrl: `${getClientUrl()}/kj-ops-access`,
    }),
    tags: [{ name: "category", value: "admin_security" }],
  }, "admin status email");

  res.status(200).json({
    success: true,
    message: status === "blocked"
      ? "Assigned Admin blocked and all sessions revoked."
      : "Assigned Admin access restored. They must sign in again.",
  });
});

export const revokeManagedAdminSessions = asyncHandler(async (req, res) => {
  await confirmSupremeAdminPassword(req, req.body?.currentPassword);
  const { user } = await getManageableAssignedAdmin(req, req.params.userId);
  await revokeAdminSessionsAndOtps(user);

  await writeAdminAuditLog(req, {
    action: "admin_sessions_revoked",
    entityType: "user",
    entityId: user._id,
    message: `All sessions revoked for Assigned Admin ${user.email}.`,
  });
  await sendEmailSafely({
    to: user.email,
    subject: "Your KitchenJobs admin sessions were revoked",
    html: adminSecurityChangedEmail({
      name: user.name,
      title: "Your admin sessions were signed out",
      message: "The Supreme Admin signed your KitchenJobs admin account out on every device. Your password and MFA methods were not changed.",
      actionUrl: `${getClientUrl()}/kj-ops-access`,
    }),
    tags: [{ name: "category", value: "admin_security" }],
  }, "admin session-revocation email");

  res.status(200).json({ success: true, message: "All Assigned Admin sessions revoked." });
});

export const forceManagedAdminPasswordReset = asyncHandler(async (req, res) => {
  await confirmSupremeAdminPassword(req, req.body?.currentPassword);
  const { user } = await getManageableAssignedAdmin(req, req.params.userId);
  user.password = await createRandomAdminPasswordHash();
  user.passwordAlreadyHashed = true;
  user.hasLocalPassword = true;
  await revokeAdminSessionsAndOtps(user);

  const resetUrl = `${getClientUrl()}/kj-ops-access/reset-password`;
  await writeAdminAuditLog(req, {
    action: "admin_password_reset_forced",
    entityType: "user",
    entityId: user._id,
    message: `Password reset required for Assigned Admin ${user.email}.`,
  });
  const emailSent = await sendEmailSafely({
    to: user.email,
    subject: "Reset your KitchenJobs admin password",
    html: adminSecurityChangedEmail({
      name: user.name,
      title: "A new admin password is required",
      message: "The Supreme Admin invalidated your previous password and signed out every active session. Use your registered mobile number and OTP to create a new password.",
      actionLabel: "Reset admin password",
      actionUrl: resetUrl,
    }),
    tags: [{ name: "category", value: "admin_security" }],
  }, "forced admin password-reset email");

  res.status(200).json({
    success: true,
    message: emailSent
      ? "Previous password invalidated and reset instructions sent."
      : "Previous password invalidated, but the reset email could not be sent.",
  });
});

export const resetManagedAdminMfa = asyncHandler(async (req, res) => {
  await confirmSupremeAdminPassword(req, req.body?.currentPassword);
  const { user } = await getManageableAssignedAdmin(req, req.params.userId);
  if (!isValidIndianPhone(user.phone)) {
    throw new ApiError(409, "Add a valid mobile number before resetting MFA to SMS.");
  }

  user.adminTwoFactorEnabled = true;
  user.adminTwoFactorMethod = "sms";
  user.adminTwoFactorMethods = ["sms"];
  user.adminTotpSecret = undefined;
  await revokeAdminSessionsAndOtps(user);
  await Promise.all([
    AdminPasskey.deleteMany({ user: user._id }),
    AdminPasskeyChallenge.deleteMany({ user: user._id }),
  ]);

  await writeAdminAuditLog(req, {
    action: "admin_mfa_reset",
    entityType: "user",
    entityId: user._id,
    message: `MFA reset to registered SMS for Assigned Admin ${user.email}.`,
    metadata: { method: "sms", passkeysRemoved: true },
  });
  await sendEmailSafely({
    to: user.email,
    subject: "Your KitchenJobs admin MFA was reset",
    html: adminSecurityChangedEmail({
      name: user.name,
      title: "Your admin MFA was reset",
      message: "Authenticator and passkey methods were removed by the Supreme Admin. SMS OTP remains required for sign-in, and you can enroll a new authenticator after signing in.",
      actionUrl: `${getClientUrl()}/kj-ops-access`,
    }),
    tags: [{ name: "category", value: "admin_security" }],
  }, "admin MFA-reset email");

  res.status(200).json({ success: true, message: "Admin MFA reset to SMS and all sessions revoked." });
});

const buildJobStats = async () => {
  const [statusRows, moderationRows, featured, urgent, internshipTotal, jobTotal] = await Promise.all([
    Job.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Job.aggregate([{ $group: { _id: "$moderationStatus", count: { $sum: 1 } } }]),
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

  const byModeration = moderationRows.reduce((acc, row) => {
    acc[row._id || "not_submitted"] = row.count;
    return acc;
  }, { pending: 0, approved: 0, needs_changes: 0, rejected: 0, not_submitted: 0 });

  return { ...byStatus, moderation: byModeration, featured, urgent, internships: internshipTotal, jobs: jobTotal };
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
  if (req.query.moderationStatus && req.query.moderationStatus !== "all") {
    filter.moderationStatus = req.query.moderationStatus;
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
  const previousJob = await Job.findById(req.params.jobId).lean();
  if (!previousJob) throw new ApiError(404, "Job not found.");
  const allowedStatuses = new Set(["draft", "active", "paused", "closed", "expired"]);
  const updates = {};
  const moderationAction = ["approve", "request_changes", "reject"].includes(
    req.body.moderationAction
  )
    ? req.body.moderationAction
    : "";
  const requestedStatus = moderationAction === "approve" ? "active" : req.body.status;

  const titleFieldsSupplied = ["title", "canonicalRoleId", "titleMode", "customTitle"].some(
    (field) => req.body[field] !== undefined
  );
  if (titleFieldsSupplied) {
    Object.assign(
      updates,
      await normalizeOpportunityTitle({
        title: req.body.title ?? previousJob.title,
        canonicalRoleId: req.body.canonicalRoleId,
        titleMode: req.body.titleMode,
        customTitle: req.body.customTitle,
        jobType: previousJob.jobType,
        allowDisplayVariation: true,
      })
    );
  }
  if (req.body.category !== undefined) {
    const allowedCategories = new Set([
      "chef", "bakery", "kitchen_staff", "hotel", "restaurant",
      "barista", "housekeeping", "front_office", "other",
    ]);
    if (!allowedCategories.has(req.body.category)) {
      throw new ApiError(400, "Select a valid category.");
    }
    updates.category = req.body.category;
  }

  if (requestedStatus !== undefined) {
    const status = String(requestedStatus || "").toLowerCase();
    if (!allowedStatuses.has(status)) {
      throw new ApiError(400, "Select a valid job status.");
    }
    updates.status = status;
    if (status === "active") {
      updates.publishedAt = new Date();
      updates.moderationStatus = "approved";
      updates.moderationNote = "";
      if (previousJob.postingDurationDays) {
        const planExpiry = new Date(
          Date.now() + previousJob.postingDurationDays * 24 * 60 * 60 * 1000
        );
        const applicationDeadline = previousJob.jobType === "internship"
          ? previousJob.internshipDetails?.applicationDeadline
          : null;
        updates.expiresAt = applicationDeadline && applicationDeadline < planExpiry
          ? applicationDeadline
          : planExpiry;
      }
    } else if (status === "draft") {
      updates.moderationStatus = "needs_changes";
    } else if (["closed", "expired"].includes(status)) {
      updates.moderationStatus =
        previousJob.status === "draft" ? "rejected" : previousJob.moderationStatus;
    }
  }

  if (moderationAction === "request_changes") {
    updates.status = "draft";
    updates.moderationStatus = "needs_changes";
  } else if (moderationAction === "reject") {
    updates.status = "draft";
    updates.moderationStatus = "rejected";
  }

  if (req.body.isFeatured !== undefined) {
    updates.isFeatured = Boolean(req.body.isFeatured);
  }
  if (req.body.isUrgent !== undefined) {
    updates.isUrgent = Boolean(req.body.isUrgent);
  }
  if (req.body.moderationNote !== undefined && updates.status !== "active") {
    updates.moderationNote = String(req.body.moderationNote || "").trim().slice(0, 1000);
  }
  if (["request_changes", "reject"].includes(moderationAction) && !updates.moderationNote) {
    throw new ApiError(400, "Add a moderation note explaining the decision.");
  }

  if (updates.isFeatured === true && (updates.status || previousJob.status) !== "active") {
    throw new ApiError(400, "Only active jobs can be featured.");
  }

  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, "No job moderation change provided.");
  }

  if (updates.status === "active") {
    validatePublishableJob({ ...previousJob, ...updates });
  }

  const job = await Job.findByIdAndUpdate(req.params.jobId, updates, {
    returnDocument: "after",
    runValidators: true,
  }).populate("postedBy", "name email phone role status");

  if (!job) {
    throw new ApiError(404, "Job not found.");
  }
  if (job.companyId) await refreshCompanyActiveJobs(job.companyId);
  if (updates.status === "active" && previousJob.status !== "active") {
    await enqueueJobMatching(job._id).catch((error) => console.error("[job-alert] Unable to queue matching:", error.message));
  }
  if (updates.status && updates.status !== previousJob.status) {
    await notifyGoogleOpportunityIndex(
      job,
      updates.status === "active" ? "URL_UPDATED" : "URL_DELETED"
    );
  }

  if (updates.status && job.postedBy?._id) {
    const moderationMessage =
      job.moderationStatus === "needs_changes"
        ? `${job.title} needs changes before it can be approved.`
        : job.moderationStatus === "rejected"
          ? `${job.title} was not approved. You can review and resubmit it.`
          : `${job.title} is now ${formatStatus(job.status)}.`;
    await createNotification({
      recipient: job.postedBy._id,
      type: "system",
      title: job.moderationStatus === "approved" ? "Job status updated" : "Job review updated",
      message: moderationMessage,
      entityType: "job",
      entityId: job._id,
      actionUrl: `/recruiter/dashboard/${job._id}`,
    });

    await sendEmailSafely(
      {
        to: job.postedBy.email,
        subject:
          job.moderationStatus === "approved"
            ? `${job.title} is now live on KitchenJobs`
            : job.moderationStatus === "needs_changes"
              ? `${job.title} needs changes before publishing`
              : job.moderationStatus === "rejected"
                ? `${job.title} was not approved`
                : `${job.title} status updated`,
        html: opportunityModerationEmail({
          recruiterName: job.postedBy.name,
          jobTitle: job.title,
          status: job.moderationStatus || job.status,
          note: job.moderationNote,
          dashboardUrl: `${getClientUrl()}/recruiter/dashboard`,
        }),
        tags: [{ name: "category", value: "opportunity_moderation" }],
        idempotencyKey: `opportunity-moderation-${job._id}-${job.moderationStatus || job.status}-${Date.now()}`,
      },
      "opportunity moderation email"
    );
  }

  await writeAdminAuditLog(req, {
    action: "job_updated",
    entityType: "job",
    entityId: job._id,
    message: `Job updated: ${job.title}`,
    metadata: updates,
  });

  res.status(200).json({
    success: true,
    message: "Job updated successfully.",
    data: { job: formatAdminJob(job.toObject()) },
  });
});

export const getPendingCompanyContent = asyncHandler(async (req, res) => {
  const [reviews, companies] = await Promise.all([
    CompanyReview.find({ moderationStatus: "pending" })
      .populate("company", "name slug logo")
      .populate("candidateUser", "name email")
      .populate("job", "title")
      .sort({ createdAt: -1 }).limit(100).lean(),
    Company.find({ $or: [{ "coverImageReview.status": "pending" }, { media: { $elemMatch: { moderationStatus: "pending" } } }] })
      .select("name slug logo coverImage coverImageReview media").sort({ updatedAt: -1 }).limit(100).lean(),
  ]);
  res.json({ success: true, data: { reviews, companies } });
});

export const moderateCompanyReview = asyncHandler(async (req, res) => {
  const action = req.body.action === "approve" ? "approved" : "rejected";
  const review = await CompanyReview.findById(req.params.reviewId);
  if (!review) throw new ApiError(404, "Company review not found.");
  review.moderationStatus = action;
  review.moderationNote = String(req.body.note || "").trim().slice(0, 1000);
  review.reviewedBy = req.user._id;
  review.reviewedAt = new Date();
  await review.save();
  await writeAdminAuditLog(req, { action: `company_review_${action}`, entityType: "CompanyReview", entityId: review._id, message: `Company review ${action}.` });
  await createNotification({ recipient: review.candidateUser, type: "system", title: `Company review ${action}`, message: action === "approved" ? "Your verified company review is now public." : "Your company review was not approved. Check the moderation guidance before resubmitting.", entityType: "company_review", entityId: review._id, actionUrl: "/candidate/applications" });
  res.json({ success: true, message: `Company review ${action}.`, data: { review } });
});

export const moderateCompanyCoverImage = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.companyId);
  if (!company || company.coverImageReview?.status !== "pending") throw new ApiError(404, "Pending company cover image not found.");
  const approve = req.body.action === "approve";
  if (approve) {
    if (company.coverImage?.key) await deleteFromR2(company.coverImage.key, { isPublic: true });
    company.coverImage = { url: company.coverImageReview.pendingUrl, key: company.coverImageReview.pendingKey };
    company.coverImageReview.status = "approved";
  } else {
    if (company.coverImageReview.pendingKey) await deleteFromR2(company.coverImageReview.pendingKey, { isPublic: true });
    company.coverImageReview.status = "rejected";
  }
  company.coverImageReview.moderationNote = String(req.body.note || "").trim().slice(0, 500);
  company.coverImageReview.pendingUrl = undefined;
  company.coverImageReview.pendingKey = undefined;
  await company.save();
  await writeAdminAuditLog(req, { action: `company_cover_${approve ? "approved" : "rejected"}`, entityType: "Company", entityId: company._id, message: `Company cover image ${approve ? "approved" : "rejected"}.` });
  res.json({ success: true, message: `Company cover image ${approve ? "approved" : "rejected"}.` });
});

export const moderateCompanyMedia = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.companyId);
  const media = company?.media?.id(req.params.mediaId);
  if (!media || media.moderationStatus !== "pending") throw new ApiError(404, "Pending company media not found.");
  const approve = req.body.action === "approve";
  media.moderationStatus = approve ? "approved" : "rejected";
  media.moderationNote = String(req.body.note || "").trim().slice(0, 500);
  if (!approve && media.key) await deleteFromR2(media.key, { isPublic: true });
  await company.save();
  await writeAdminAuditLog(req, { action: `company_media_${approve ? "approved" : "rejected"}`, entityType: "Company", entityId: company._id, message: `Company media ${approve ? "approved" : "rejected"}.`, metadata: { mediaId: media._id } });
  res.json({ success: true, message: `Company media ${approve ? "approved" : "rejected"}.` });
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
      hired: 0,
      rejected: 0,
      withdrawn: 0,
    }
  );
};

export const extendAdminJob = asyncHandler(async (req, res) => {
  const days = Math.floor(Number(req.body?.days));
  if (!Number.isFinite(days) || days < 1 || days > 365) {
    throw new ApiError(400, "Extension must be between 1 and 365 days.");
  }
  const job = await Job.findById(req.params.jobId).populate("postedBy", "name email");
  if (!job) throw new ApiError(404, "Job not found.");
  if (!["active", "expired"].includes(job.status)) {
    throw new ApiError(409, "Only active or expired opportunities can be extended. Resume or approve this listing first.");
  }
  if (job.isFilled) throw new ApiError(409, "A filled opportunity cannot be extended.");

  const now = new Date();
  const currentExpiry = job.expiresAt && job.expiresAt > now ? job.expiresAt : now;
  const expiresAt = new Date(currentExpiry.getTime() + days * 86400000);
  const extendApplicationDeadline = req.body?.extendApplicationDeadline !== false;
  if (job.jobType === "internship") {
    const deadline = job.internshipDetails?.applicationDeadline;
    if (!extendApplicationDeadline && deadline && deadline < expiresAt) {
      throw new ApiError(409, "The internship application deadline would end before the extended listing. Enable deadline extension or update the deadline first.");
    }
    if (extendApplicationDeadline) {
      job.internshipDetails ||= {};
      job.internshipDetails.applicationDeadline = expiresAt;
      job.markModified("internshipDetails");
    }
  }
  job.expiresAt = expiresAt;
  job.status = "active";
  job.moderationStatus = "approved";
  job.moderationNote = "";
  await job.save();
  if (job.companyId) await refreshCompanyActiveJobs(job.companyId);
  await notifyGoogleOpportunityIndex(job, "URL_UPDATED");

  if (job.postedBy?._id) {
    const dateLabel = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "long", year: "numeric" }).format(expiresAt);
    await createNotification({
      recipient: job.postedBy._id,
      type: "system",
      title: "Opportunity extended",
      message: `${job.title} is active until ${dateLabel}.`,
      entityType: "job",
      entityId: job._id,
      actionUrl: `/recruiter/dashboard/${job._id}`,
    });
    await sendEmailSafely({
      to: job.postedBy.email,
      subject: `${job.title} has been extended`,
      html: opportunityModerationEmail({ recruiterName: job.postedBy.name, jobTitle: job.title, status: "extended", note: `The new expiry date is ${dateLabel}.`, dashboardUrl: `${getClientUrl()}/recruiter/dashboard` }),
      tags: [{ name: "category", value: "opportunity_extended" }],
      idempotencyKey: `opportunity-extended-${job._id}-${expiresAt.getTime()}`,
    }, "opportunity extension email");
  }
  await writeAdminAuditLog(req, {
    action: "job_extended",
    entityType: "job",
    entityId: job._id,
    message: `Opportunity extended by ${days} days: ${job.title}`,
    metadata: { days, previousExpiresAt: currentExpiry, expiresAt, extendApplicationDeadline },
  });
  res.json({ success: true, message: `Opportunity extended by ${days} days.`, data: { job: formatAdminJob(job.toObject()) } });
});

export const getAdminJobSocialPromotion = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.jobId)
    .populate("socialPromotion.shares.sharedBy", "name email")
    .lean();
  if (!job) throw new ApiError(404, "Job not found.");
  const eligibility = jobSocialPromotionEligibility(job);
  const destinationUrl = buildJobSocialDestinationUrl(job);
  const caption = buildLinkedInJobCaption(job, destinationUrl);
  res.json({
    success: true,
    data: {
      ...eligibility,
      caption,
      destinationUrl,
      linkedinShareUrl: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(destinationUrl)}`,
      history: [...(job.socialPromotion?.shares || [])].reverse(),
    },
  });
});

export const confirmAdminJobLinkedInShare = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.jobId);
  if (!job) throw new ApiError(404, "Job not found.");
  const eligibility = jobSocialPromotionEligibility(job);
  if (!eligibility.eligible) throw new ApiError(409, eligibility.reason);
  const postUrl = normalizeLinkedInPostUrl(req.body?.postUrl);
  if (!postUrl) throw new ApiError(400, "Paste the published HTTPS LinkedIn post URL.");
  const destinationUrl = buildJobSocialDestinationUrl(job);
  job.socialPromotion ||= {};
  job.socialPromotion.shares ||= [];
  job.socialPromotion.shares.push({
    channel: "linkedin",
    sharedAt: new Date(),
    sharedBy: req.user._id,
    postUrl,
    destinationUrl,
  });
  if (job.socialPromotion.shares.length > 50) {
    job.socialPromotion.shares = job.socialPromotion.shares.slice(-50);
  }
  await job.save();
  await writeAdminAuditLog(req, {
    action: "job_shared_on_linkedin",
    entityType: "job",
    entityId: job._id,
    message: `LinkedIn promotion recorded for ${job.title}.`,
    metadata: { postUrl, destinationUrl },
  });
  res.json({
    success: true,
    message: "LinkedIn post recorded. The tracked KitchenJobs link remains connected to this opportunity.",
    data: { share: job.socialPromotion.shares.at(-1) },
  });
});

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

  await writeAdminAuditLog(req, {
    action: "application_status_updated",
    entityType: "application",
    entityId: application._id,
    message: `Application status changed to ${status}.`,
    metadata: { status, note },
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
    User.aggregate([
      { $match: { role: { $in: PLATFORM_USER_ROLES }, status: { $in: ["active", "blocked"] } } },
      { $group: { _id: "$role", count: { $sum: 1 } } },
    ]),
    User.aggregate([
      { $match: { role: { $in: PLATFORM_USER_ROLES }, status: { $in: ["active", "blocked"] } } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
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
  const [recruiterStats, candidateStats, recruiterRecent, candidateRecent] = await Promise.all([
    RecruiterTransaction.aggregate(transactionStatsPipeline({})),
    CandidateTransaction.aggregate(transactionStatsPipeline({})),
    RecruiterTransaction.find({})
      .populate("user", "name email phone role status")
      .populate("recruiter", "companyName")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    CandidateTransaction.find({})
      .populate("user", "name email phone role status")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);
  const statsRows = [...recruiterStats, ...candidateStats].reduce((rows, row) => {
    const existing = rows.find((item) => item._id === row._id);
    if (existing) { existing.count += row.count; existing.amount += row.amount; }
    else rows.push({ ...row });
    return rows;
  }, []);
  const recentTransactions = [
    ...recruiterRecent.map((item) => ({ ...item, accountType: "recruiter" })),
    ...candidateRecent.map((item) => ({ ...item, accountType: "candidate" })),
  ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 10);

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

const jsonSafePlanValue = (value) =>
  value === Number.POSITIVE_INFINITY ? "unlimited" : value;

export const getAdminPlanCatalog = asyncHandler(async (req, res) => {
  const [transactionRows, billingCatalog, candidateBillingCatalog] = await Promise.all([
    RecruiterTransaction.aggregate([
      { $group: { _id: "$planKey", transactions: { $sum: 1 }, revenue: { $sum: "$amount" } } },
    ]),
    loadRecruiterBillingCatalog(),
    loadCandidateBillingCatalog(),
  ]);
  const transactionStats = transactionRows.reduce((acc, row) => {
    acc[row._id || "unknown"] = { transactions: row.transactions, revenue: row.revenue };
    return acc;
  }, {});

  const plans = Object.entries(RECRUITER_PLAN_CATALOG).map(([key, plan]) => {
    const billing = RECRUITER_BILLING_PLANS[key] || null;
    return {
      key,
      ...Object.fromEntries(
        Object.entries(plan).map(([field, value]) => [field, jsonSafePlanValue(value)])
      ),
      price: billing?.amountInPaise ? billing.amountInPaise : 0,
      currency: billing?.currency || "inr",
      interval: billing?.interval || (key === "free" ? "free" : "custom"),
      onlineCheckout: Boolean(billing),
      stats: transactionStats[key] || { transactions: 0, revenue: 0 },
    };
  });

  res.status(200).json({
    success: true,
    data: { plans, billingCatalog, candidateBillingCatalog },
  });
});

export const updateAdminPlanCatalog = asyncHandler(async (req, res) => {
  let billingCatalog;
  let candidateBillingCatalog;
  try {
    await runMongoTransaction(async (session) => {
      const previousRecruiterCatalog = await loadRecruiterBillingCatalog({ session });
      const previousCandidateCatalog = await loadCandidateBillingCatalog({ session });

      // Mongoose does not support parallel operations within one transaction.
      billingCatalog = await saveRecruiterBillingCatalog(
        req.body?.billingCatalog,
        req.user?._id,
        { session }
      );
      candidateBillingCatalog = await saveCandidateBillingCatalog(
        req.body?.candidateBillingCatalog,
        req.user?._id,
        { session }
      );

      await AdminAuditLog.create(
        [{
          actor: req.user?._id,
          action: "billing_catalogs_updated",
          entityType: "BillingCatalog",
          message: "Recruiter and candidate plans, pricing, and offers were updated atomically.",
          ipAddress: getVerifiedRequestIp(req),
          userAgent: req.get?.("user-agent") || "",
          metadata: {
            previous: {
              recruiterRevision: previousRecruiterCatalog.revision,
              recruiterPlans: previousRecruiterCatalog.products?.jobPlans?.map(({ key, monthlyAmount, annualAmount, offer }) => ({ key, monthlyAmount, annualAmount, offer })),
              candidateRevision: previousCandidateCatalog.revision,
              candidatePlans: previousCandidateCatalog.plans?.map(({ key, monthlyAmount, yearlyAmount, offer }) => ({ key, monthlyAmount, yearlyAmount, offer })),
            },
            next: {
              recruiterRevision: billingCatalog.revision,
              recruiterPlans: billingCatalog.products?.jobPlans?.map(({ key, monthlyAmount, annualAmount, offer }) => ({ key, monthlyAmount, annualAmount, offer })),
              candidateRevision: candidateBillingCatalog.revision,
              candidatePlans: candidateBillingCatalog.plans?.map(({ key, monthlyAmount, yearlyAmount, offer }) => ({ key, monthlyAmount, yearlyAmount, offer })),
            },
          },
        }],
        { session }
      );
    });
  } catch (error) {
    if (isMongoTransactionUnsupported(error)) {
      throw new ApiError(
        503,
        "Atomic pricing updates require MongoDB replica-set transaction support."
      );
    }
    throw error;
  }

  res.status(200).json({
    success: true,
    message: "Plans, pricing, and offers updated successfully.",
    data: { billingCatalog, candidateBillingCatalog },
  });
});

export const getAdminSubscriptions = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 20,
    maxLimit: 100,
  });
  const subscriptionNow = new Date();

  if (req.query.accountType === "candidate") {
    const candidateFilter = {};
    if (req.query.plan && req.query.plan !== "all") candidateFilter["plan.name"] = String(req.query.plan).toLowerCase();
    const keyword = getSafeSearchRegex(req.query.keyword, 80);
    const userIds = keyword ? await User.find({ role: "candidate", $or: [{ name: keyword }, { email: keyword }, { phone: keyword }] }).distinct("_id") : null;
    if (userIds) candidateFilter.user = { $in: userIds };
    const [candidates, total, rows, refundRequests] = await Promise.all([
      Candidate.find(candidateFilter).populate("user", "name email phone role status").sort({ "plan.expiresAt": -1, updatedAt: -1 }).skip(skip).limit(limit).lean(),
      Candidate.countDocuments(candidateFilter),
      Candidate.aggregate([{ $group: { _id: "$plan.name", count: { $sum: 1 } } }]),
      CandidateTransaction.find({ status: "refund_requested" }).populate("user", "name email phone").sort({ "refund.requestedAt": 1 }).limit(50).lean(),
    ]);
    return res.json({ success: true, data: { accountType: "candidate", subscriptions: candidates.map((candidate) => ({ id: candidate._id, user: formatUserSummary(candidate.user), plan: candidate.plan || { name: "free", billingCycle: "free" }, profileCompletion: candidate.profileCompletion || 0, createdAt: candidate.createdAt, updatedAt: candidate.updatedAt })), refundRequests: refundRequests.map((item) => ({ id: item._id, user: formatUserSummary(item.user), planName: item.planName, amount: item.amount, reason: item.refund?.reason, requestedAt: item.refund?.requestedAt })), stats: { total: rows.reduce((sum, row) => sum + row.count, 0), byPlan: Object.fromEntries(rows.map((row) => [row._id || "free", row.count])) }, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } } });
  }

  const filter = {};
  if (req.query.plan && req.query.plan !== "all") {
    filter["plan.name"] = new RegExp(`^${String(req.query.plan).trim()}$`, "i");
  }
  if (req.query.cancellation && req.query.cancellation !== "all") {
    filter["plan.cancellation.status"] = req.query.cancellation;
  }

  const keyword = getSafeSearchRegex(req.query.keyword, 80);
  if (keyword) {
    filter.$or = [
      { companyName: keyword },
      { "contactPerson.email": keyword },
      { "contactPerson.phone": keyword },
      { "plan.name": keyword },
    ];
  }

  const [subscriptions, total, planRows, expiredCount] = await Promise.all([
    Recruiter.find(filter)
      .populate("user", "name email phone role status")
      .populate("plan.sourceTransactionId")
      .sort({ "plan.expiresAt": -1, updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Recruiter.countDocuments(filter),
    Recruiter.aggregate([
      { $group: { _id: "$plan.name", count: { $sum: 1 } } },
    ]),
    Recruiter.countDocuments({
      "plan.name": { $not: /^free$/i },
      "plan.expiresAt": { $lte: subscriptionNow },
    }),
  ]);

  const stats = planRows.reduce(
    (acc, row) => {
      acc.total += row.count;
      acc.byPlan[row._id || "Free"] = row.count;
      return acc;
    },
    { total: 0, active: 0, expired: expiredCount, byPlan: {} }
  );
  stats.active = Math.max(stats.total - stats.expired, 0);

  res.status(200).json({
    success: true,
    data: {
      subscriptions: subscriptions.map((recruiter) => ({
        id: recruiter._id,
        companyName: recruiter.companyName || recruiter.verification?.companyLegalName || "Company profile",
        user: formatUserSummary(recruiter.user),
        verificationStatus: recruiter.verification?.status || "not_started",
        plan: recruiter.plan || {},
        subscriptionStatus:
          recruiter.plan?.name &&
          !/^free$/i.test(recruiter.plan.name) &&
          recruiter.plan?.expiresAt &&
          new Date(recruiter.plan.expiresAt) <= subscriptionNow
            ? "expired"
            : "active",
        createdAt: recruiter.createdAt,
        updatedAt: recruiter.updatedAt,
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

export const updateAdminCandidateSubscription = asyncHandler(async (req, res) => {
  const candidate = await Candidate.findById(req.params.candidateId).populate(
    "user",
    "name email"
  );
  if (!candidate) throw new ApiError(404, "Candidate subscription not found.");
  const name = String(req.body?.name || "").toLowerCase();
  if (!CANDIDATE_PLAN_CATALOG[name]) throw new ApiError(400, "Select a valid candidate plan.");
  const billingCycle = name === "free" ? "free" : "monthly";
  const now = new Date();
  const suppliedExpiry = req.body?.expiresAt ? new Date(req.body.expiresAt) : null;
  const expiresAt = name === "free" ? null : suppliedExpiry && Number.isFinite(suppliedExpiry.getTime()) ? suppliedExpiry : new Date(now.getTime() + 30 * 86400000);
  candidate.plan = { name, billingCycle, startedAt: name === "free" ? null : now, expiresAt, cancellation: { status: "none" } };
  await candidate.save();
  await writeAdminAuditLog(req, { action: "candidate_subscription_updated", entityType: "Candidate", entityId: candidate._id, message: `Candidate plan changed to ${name}.`, metadata: { billingCycle, expiresAt } });
  await sendEmailSafely(
    {
      to: candidate.user?.email,
      subject: "Your KitchenJobs candidate plan has been updated",
      html: planUpdatedEmail({
        name: candidate.user?.name,
        accountType: "candidate",
        planName: name,
        expiresAt,
        plansUrl: `${getClientUrl()}/candidate/plans`,
      }),
      tags: [{ name: "category", value: "candidate_plan_updated" }],
      idempotencyKey: `candidate-plan-updated-${candidate._id}-${Date.now()}`,
    },
    "candidate plan update email"
  );
  res.json({ success: true, message: "Candidate subscription updated.", data: { plan: candidate.plan } });
});

export const updateAdminCandidateRefund = asyncHandler(async (req, res) => {
  const decision = String(req.body?.decision || "").toLowerCase();
  if (!["approve", "reject", "settle"].includes(decision)) throw new ApiError(400, "Select approve, reject, or settle.");
  const gatewayReference = String(req.body?.gatewayReference || "").trim().slice(0, 120);
  const adminNote = String(req.body?.adminNote || "").trim().slice(0, 500);
  if (decision === "settle" && !gatewayReference) {
    throw new ApiError(400, "Enter the confirmed CCAvenue refund reference before settling this refund.");
  }

  let transaction = await CandidateTransaction.findById(req.params.transactionId);
  if (!transaction) throw new ApiError(404, "Candidate transaction not found.");
  if (transaction.provider === "promotion" || Number(transaction.amount || 0) <= 0) {
    throw new ApiError(400, "Zero-value promotions are not refundable payment transactions.");
  }

  if (decision === "approve") {
    if (transaction.status === "refund_pending") {
      return res.json({ success: true, message: "Candidate refund is already approved and awaiting gateway settlement." });
    }
    transaction = await CandidateTransaction.findOneAndUpdate(
      { _id: transaction._id, status: "refund_requested" },
      {
        $set: {
          status: "refund_pending",
          "refund.reviewedAt": new Date(),
          "refund.reviewedBy": req.user._id,
          "refund.adminNote": adminNote,
        },
      },
      { returnDocument: "after" }
    );
    if (!transaction) throw new ApiError(409, "Candidate refund state changed. Refresh and try again.");
  } else if (decision === "reject") {
    transaction = await CandidateTransaction.findOneAndUpdate(
      { _id: transaction._id, status: "refund_requested" },
      {
        $set: {
          status: "refund_rejected",
          "refund.reviewedAt": new Date(),
          "refund.reviewedBy": req.user._id,
          "refund.adminNote": adminNote,
        },
      },
      { returnDocument: "after" }
    );
    if (!transaction) throw new ApiError(409, "Candidate refund state changed. Refresh and try again.");
  } else if (transaction.status !== "refunded") {
    try {
      await runMongoTransaction(async (session) => {
        transaction = await CandidateTransaction.findOne({
          _id: req.params.transactionId,
          status: "refund_pending",
        }).session(session);
        if (!transaction) throw new ApiError(409, "Only a gateway-pending refund can be settled.");

        const previousPlan = transaction.metadata?.purchase?.previousPlan || {
          name: "free",
          billingCycle: "free",
        };
        const reversal = await Candidate.updateOne(
          { _id: transaction.candidate, "plan.sourceTransactionId": transaction._id },
          { $set: { plan: previousPlan } },
          { session }
        );
        if (!reversal.modifiedCount) {
          throw new ApiError(409, "Candidate entitlements changed after this purchase. Resolve them before settling the refund.");
        }

        transaction.status = "refunded";
        transaction.refund = {
          ...(transaction.refund?.toObject?.() || transaction.refund || {}),
          reviewedAt: transaction.refund?.reviewedAt || new Date(),
          reviewedBy: transaction.refund?.reviewedBy || req.user._id,
          adminNote,
          gatewayReference,
          settledAt: new Date(),
        };
        if (transaction.invoice?.details) {
          transaction.invoice.creditNote = { number: `CN-${transaction.invoice.number}`, issuedAt: new Date(), refundAmount: transaction.amount, gatewayReference };
        }
        await transaction.save({ session });
      });
    } catch (error) {
      if (isMongoTransactionUnsupported(error)) {
        throw new ApiError(503, "Refund settlement requires MongoDB transaction support.");
      }
      throw error;
    }
  }

  const action = decision === "approve" ? "candidate_refund_pending" : decision === "settle" ? "candidate_refund_settled" : "candidate_refund_rejected";
  await writeAdminAuditLog(req, { action, entityType: "CandidateTransaction", entityId: transaction._id, message: `Candidate refund ${decision}.`, metadata: { gatewayReference } });
  const refundUser = await User.findById(transaction.user).select("name email").lean();
  await sendEmailSafely(
    {
      to: refundUser?.email,
      subject:
        decision === "approve"
          ? "Your KitchenJobs refund request is approved"
          : decision === "settle"
            ? "Your KitchenJobs refund has been settled"
            : "Your KitchenJobs refund request was rejected",
      html: refundStatusEmail({
        name: refundUser?.name,
        accountType: "candidate",
        planName: transaction.planName,
        amount: transaction.amount,
        currency: transaction.currency,
        status: decision === "approve" ? "approved" : decision === "settle" ? "settled" : "rejected",
        note: transaction.refund?.adminNote,
        billingUrl: `${getClientUrl()}/candidate/plans`,
      }),
      tags: [{ name: "category", value: `candidate_refund_${decision}` }],
      idempotencyKey: `candidate-refund-${transaction._id}-${decision}-${Date.now()}`,
    },
    "candidate refund status email"
  );
  const message = decision === "approve"
    ? "Candidate refund approved and marked pending. Settle it only after CCAvenue confirms the refund."
    : decision === "settle"
      ? "Candidate refund settlement recorded and entitlements reversed."
      : "Candidate refund rejected.";
  res.json({ success: true, message });
});

export const getAdminInvoiceById = asyncHandler(async (req, res) => {
  const id = String(req.params.invoiceId || "").trim();
  const filter = mongoose.Types.ObjectId.isValid(id)
    ? { _id: id }
    : {
        $or: [
          { providerSessionId: id },
          { providerPaymentIntentId: id },
          { "invoice.number": id },
        ],
      };

  const [recruiterTransaction, candidateTransaction] = await Promise.all([
    RecruiterTransaction.findOne(filter)
      .populate("user", "name email phone role status")
      .populate("recruiter", "companyName contactPerson address verification plan")
      .lean(),
    CandidateTransaction.findOne(filter)
      .populate("user", "name email phone role status")
      .populate("candidate", "headline currentCity plan")
      .lean(),
  ]);
  const transaction = recruiterTransaction
    ? { ...recruiterTransaction, accountType: "recruiter" }
    : candidateTransaction
      ? { ...candidateTransaction, accountType: "candidate" }
      : null;

  if (!transaction) {
    throw new ApiError(404, "Invoice not found.");
  }

  res.status(200).json({
    success: true,
    data: {
      invoice: {
        ...formatAdminTransaction(transaction),
        invoiceStatus:
          transaction.status === "paid"
            ? "generated"
            : transaction.status === "refunded"
              ? "cancelled"
              : "pending",
      },
    },
  });
});

export const getAdminActivityLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 20,
    maxLimit: 100,
  });
  const filter = {};
  if (req.query.entityType && req.query.entityType !== "all") {
    filter.entityType = req.query.entityType;
  }
  if (req.query.action && req.query.action !== "all") {
    filter.action = req.query.action;
  }
  if (
    req.query.actor &&
    req.query.actor !== "all" &&
    mongoose.Types.ObjectId.isValid(String(req.query.actor))
  ) {
    filter.actor = req.query.actor;
  }

  const keyword = getSafeSearchRegex(req.query.keyword, 80);
  if (keyword) {
    filter.$or = [{ action: keyword }, { entityType: keyword }, { message: keyword }];
  }

  const [logs, total, statsRows] = await Promise.all([
    AdminAuditLog.find(filter)
      .populate("actor", "name email role status")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AdminAuditLog.countDocuments(filter),
    AdminAuditLog.aggregate([
      { $group: { _id: "$entityType", count: { $sum: 1 } } },
    ]),
  ]);

  const stats = statsRows.reduce(
    (acc, row) => {
      acc.total += row.count;
      acc.byEntity[row._id || "unknown"] = row.count;
      return acc;
    },
    { total: 0, byEntity: {} }
  );

  res.status(200).json({
    success: true,
    data: {
      logs: logs.map((log) => ({
        id: log._id,
        actor: formatUserSummary(log.actor),
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        message: log.message,
        metadata: log.metadata || {},
        ipAddress: log.ipAddress,
        userAgent: log.userAgent,
        createdAt: log.createdAt,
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

const formatComplaint = (complaint) => ({
  id: complaint._id,
  complainant: formatUserSummary(complaint.complainant),
  complainantName: complaint.complainantName,
  complainantEmail: complaint.complainantEmail,
  complainantPhone: complaint.complainantPhone,
  againstUser: formatUserSummary(complaint.againstUser),
  againstLabel: complaint.againstLabel,
  entityType: complaint.entityType,
  entityId: complaint.entityId,
  category: complaint.category,
  subject: complaint.subject,
  message: complaint.message,
  severity: complaint.severity,
  status: complaint.status,
  assignedTo: formatUserSummary(complaint.assignedTo),
  resolutionNote: complaint.resolutionNote,
  publicReason: complaint.publicReason || "",
  evidence: complaint.evidence ? {
    ...complaint.evidence,
    attachments: (complaint.evidence.attachments || []).map((attachment) => ({
      _id: attachment._id,
      name: attachment.name,
      mimeType: attachment.mimeType,
      size: attachment.size,
    })),
  } : {},
  decision: complaint.decision || {},
  appeal: complaint.appeal || {},
  resolvedAt: complaint.resolvedAt,
  timeline: complaint.timeline || [],
  createdAt: complaint.createdAt,
  updatedAt: complaint.updatedAt,
});

export const getAdminComplaints = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 20,
    maxLimit: 100,
  });
  const filter = {};
  if (req.query.status && req.query.status !== "all") filter.status = req.query.status;
  if (req.query.severity && req.query.severity !== "all") filter.severity = req.query.severity;
  if (req.query.category && req.query.category !== "all") filter.category = req.query.category;

  const keyword = getSafeSearchRegex(req.query.keyword, 80);
  if (keyword) {
    filter.$or = [
      { subject: keyword },
      { message: keyword },
      { complainantEmail: keyword },
      { againstLabel: keyword },
    ];
  }

  const [complaints, total, statsRows, outcomeRows] = await Promise.all([
    Complaint.find(filter)
      .populate("complainant", "name email phone role status")
      .populate("againstUser", "name email phone role status")
      .populate("assignedTo", "name email role status")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Complaint.countDocuments(filter),
    Complaint.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Complaint.aggregate([
      { $match: { "decision.decidedAt": { $exists: true } } },
      { $group: {
        _id: null,
        averageResolutionMs: { $avg: { $subtract: ["$decision.decidedAt", "$createdAt"] } },
        warnings: { $sum: { $cond: [{ $eq: ["$decision.enforcement", "warning"] }, 1, 0] } },
        jobsHidden: { $sum: { $cond: [{ $eq: ["$decision.enforcement", "hide_job"] }, 1, 0] } },
        accountsRestricted: { $sum: { $cond: [{ $in: ["$decision.enforcement", ["suspend_posting", "temporary_block", "permanent_block"]] }, 1, 0] } },
        overturnedAppeals: { $sum: { $cond: [{ $eq: ["$appeal.outcome", "overturned"] }, 1, 0] } },
      } },
    ]),
  ]);

  const stats = statsRows.reduce(
    (acc, row) => {
      acc.total += row.count;
      acc[row._id || "unknown"] = row.count;
      return acc;
    },
    { total: 0, open: 0, in_review: 0, appeal_pending: 0, resolved: 0, dismissed: 0 }
  );
  const outcomes = outcomeRows[0] || {};
  stats.averageResolutionHours = outcomes.averageResolutionMs
    ? Math.round((outcomes.averageResolutionMs / 3_600_000) * 10) / 10
    : 0;
  stats.warnings = outcomes.warnings || 0;
  stats.jobsHidden = outcomes.jobsHidden || 0;
  stats.accountsRestricted = outcomes.accountsRestricted || 0;
  stats.overturnedAppeals = outcomes.overturnedAppeals || 0;

  res.status(200).json({
    success: true,
    data: {
      complaints: complaints.map(formatComplaint),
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

export const getAdminComplaintById = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.complaintId)
    .populate("complainant", "name email phone role status")
    .populate("againstUser", "name email phone role status")
    .populate("assignedTo", "name email role status")
    .lean();

  if (!complaint) throw new ApiError(404, "Complaint not found.");

  res.status(200).json({
    success: true,
    data: { complaint: formatComplaint(complaint) },
  });
});

export const getAdminComplaintAttachment = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.complaintId).lean();
  const attachment = complaint?.evidence?.attachments?.find(
    (item) => String(item._id) === String(req.params.attachmentId)
  );
  if (!attachment) throw new ApiError(404, "Evidence attachment not found.");
  const url = await getR2SignedUrl(attachment.key, 5 * 60, { access: "private" });
  res.status(200).json({ success: true, data: { url, expiresInSeconds: 300 } });
});

export const updateAdminComplaint = asyncHandler(async (req, res) => {
  const allowedStatuses = new Set(["open", "in_review", "appeal_pending", "resolved", "dismissed"]);
  const status = String(req.body?.status || "").trim();
  const note = String(req.body?.note || "").trim().slice(0, 1000);
  const publicReason = String(req.body?.publicReason || "").trim().slice(0, 500);
  const outcome = String(req.body?.outcome || "").trim();
  const enforcement = String(req.body?.enforcement || "none").trim();
  const confirmed = req.body?.confirmed === true;
  const appealOutcome = String(req.body?.appealOutcome || "").trim();

  if (!allowedStatuses.has(status)) {
    throw new ApiError(400, "Select a valid complaint status.");
  }
  if (["resolved", "dismissed"].includes(status) && !note) {
    throw new ApiError(400, "Resolution note is required.");
  }
  if (["resolved", "dismissed"].includes(status) && !publicReason) {
    throw new ApiError(400, "Add a short user-visible reason for the decision.");
  }

  const complaint = await Complaint.findById(req.params.complaintId);
  if (!complaint) throw new ApiError(404, "Complaint not found.");

  if (["resolved", "dismissed"].includes(complaint.status) && complaint.decision?.decidedAt) {
    throw new ApiError(409, "This safety decision is final. The affected user may submit an appeal.");
  }

  if (complaint.status === "appeal_pending" && String(complaint.decision?.decidedBy || "") === String(req.user._id)) {
    throw new ApiError(409, "A different admin must review this appeal.");
  }
  const isAppealReview = complaint.status === "appeal_pending";
  if (enforcement && !ENFORCEMENT_ACTIONS.includes(enforcement)) {
    throw new ApiError(400, "Select a valid enforcement action.");
  }
  if (enforcement !== "none" && enforcement !== "escalate" && !confirmed) {
    throw new ApiError(400, "Confirm the enforcement action after reviewing the evidence.");
  }
  if (!["resolved", "dismissed"].includes(status) && !["none", "escalate"].includes(enforcement)) {
    throw new ApiError(400, "Account or listing enforcement requires a completed investigation decision.");
  }
  if (status === "dismissed" && (outcome !== "no_violation" || enforcement !== "none")) {
    throw new ApiError(400, "A dismissed case must record no violation and no enforcement.");
  }
  if (["resolved", "dismissed"].includes(status) && !["no_violation", "violation_confirmed", "needs_more_review"].includes(outcome)) {
    throw new ApiError(400, "Record the investigation outcome.");
  }
  if (appealOutcome && (complaint.status !== "appeal_pending" || !complaint.appeal?.submittedAt)) {
    throw new ApiError(400, "This case does not have a pending appeal.");
  }
  if (complaint.status === "appeal_pending" && ["resolved", "dismissed"].includes(status) && !["upheld", "overturned"].includes(appealOutcome)) {
    throw new ApiError(400, "Record whether the appeal is upheld or overturned.");
  }

  const targetUser = complaint.againstUser
    ? await User.findById(complaint.againstUser).select("+tokenVersion")
    : null;
  const now = new Date();
  if (appealOutcome === "overturned") {
    const originalEnforcement = complaint.decision?.enforcement;
    const actionBelongsToCase =
      targetUser?.trustSafety?.lastActionAt &&
      complaint.decision?.decidedAt &&
      new Date(targetUser.trustSafety.lastActionAt).getTime() === new Date(complaint.decision.decidedAt).getTime();
    if (targetUser && actionBelongsToCase) {
      if (["temporary_block", "permanent_block"].includes(originalEnforcement) && targetUser.status === "blocked") {
        targetUser.status = "active";
        targetUser.trustSafety.blockType = undefined;
        targetUser.trustSafety.blockedUntil = undefined;
        targetUser.tokenVersion = Number(targetUser.tokenVersion || 0) + 1;
      }
      if (originalEnforcement === "suspend_posting") targetUser.trustSafety.postingRestrictedUntil = undefined;
      if (originalEnforcement === "warning") targetUser.trustSafety.warningCount = Math.max(Number(targetUser.trustSafety.warningCount || 0) - 1, 0);
      targetUser.trustSafety.reason = "Decision overturned on appeal.";
      targetUser.trustSafety.lastActionAt = now;
      targetUser.trustSafety.lastActionBy = req.user._id;
      await targetUser.save();
    }
    if (originalEnforcement === "hide_job") {
      const jobId = complaint.evidence?.job || (complaint.entityType === "job" ? complaint.entityId : null);
      if (jobId) {
        await Job.updateOne(
          { _id: jobId, moderationStatus: "flagged" },
          { $set: { status: "draft", moderationStatus: "pending", moderationNote: "Previous safety decision overturned; fresh review required." } }
        );
        await bumpCacheVersion("jobs");
      }
    }
  } else if (!isAppealReview && targetUser && enforcement !== "none" && enforcement !== "hide_job" && enforcement !== "escalate") {
    targetUser.trustSafety ||= {};
    targetUser.trustSafety.reason = note;
    targetUser.trustSafety.lastActionAt = now;
    targetUser.trustSafety.lastActionBy = req.user._id;
    if (enforcement === "warning") targetUser.trustSafety.warningCount = Number(targetUser.trustSafety.warningCount || 0) + 1;
    if (enforcement === "suspend_posting") targetUser.trustSafety.postingRestrictedUntil = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    if (enforcement === "temporary_block") {
      targetUser.status = "blocked";
      targetUser.trustSafety.blockType = "temporary";
      targetUser.trustSafety.blockedUntil = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      targetUser.tokenVersion = Number(targetUser.tokenVersion || 0) + 1;
    }
    if (enforcement === "permanent_block") {
      targetUser.status = "blocked";
      targetUser.trustSafety.blockType = "permanent";
      targetUser.trustSafety.blockedUntil = undefined;
      targetUser.tokenVersion = Number(targetUser.tokenVersion || 0) + 1;
    }
    await targetUser.save();
  }

  if (!isAppealReview && enforcement === "hide_job") {
    const jobId = complaint.evidence?.job || (complaint.entityType === "job" ? complaint.entityId : null);
    if (!jobId) throw new ApiError(400, "This case is not linked to a job that can be hidden.");
    await Job.updateOne(
      { _id: jobId },
      { $set: { status: "paused", moderationStatus: "flagged", moderationNote: note } }
    );
    await bumpCacheVersion("jobs");
  }

  complaint.status = status;
  complaint.assignedTo = req.user._id;
  complaint.resolutionNote = ["resolved", "dismissed"].includes(status) ? note : complaint.resolutionNote;
  complaint.publicReason = ["resolved", "dismissed"].includes(status) ? publicReason : complaint.publicReason;
  complaint.resolvedAt = status === "resolved" ? new Date() : complaint.resolvedAt;
  if (["resolved", "dismissed"].includes(status) && !isAppealReview) {
    complaint.decision = {
      outcome,
      enforcement,
      decidedBy: req.user._id,
      decidedAt: now,
    };
  }
  if (complaint.appeal?.submittedAt && ["upheld", "overturned"].includes(appealOutcome)) {
    complaint.appeal.reviewedBy = req.user._id;
    complaint.appeal.reviewedAt = now;
    complaint.appeal.outcome = appealOutcome;
  }
  complaint.timeline.push({
    action: "status_changed",
    label: `Status changed to ${formatStatus(status)}`,
    note,
    by: req.user._id,
  });
  await complaint.save();

  if (targetUser && ["resolved", "dismissed"].includes(status)) {
    await createNotification({
      recipient: targetUser._id,
      type: "system",
      title: "Safety review updated",
      message: isAppealReview
        ? `Your safety appeal was ${appealOutcome}. Open your safety cases for the updated reason.`
        : enforcement === "none"
          ? "The safety review is complete. No account restriction was applied."
          : `The safety review is complete. Action: ${enforcement.replaceAll("_", " ")}. Open your safety cases for details or appeal.`,
      entityType: "complaint",
      entityId: complaint._id,
      actionUrl: "/en/safety-cases",
    });
  }

  await writeAdminAuditLog(req, {
    action: "complaint_status_updated",
    entityType: "complaint",
    entityId: complaint._id,
    message: `Complaint status changed to ${status}.`,
    metadata: { outcome, enforcement, appealOutcome, publicReason },
  });

  res.status(200).json({
    success: true,
    message: "Complaint updated.",
    data: { complaint: formatComplaint(complaint.toObject()) },
  });
});

const formatBlogPost = (post) => ({
  id: post._id,
  title: post.title,
  slug: post.slug,
  excerpt: post.excerpt,
  summary: post.summary || "",
  content: post.content,
  finalThought: post.finalThought || "",
  faqs: post.faqs || [],
  category: post.category,
  tags: post.tags || [],
  coverImage: post.coverImage || {},
  status: post.status,
  author: formatUserSummary(post.author),
  editorial: post.editorial || {},
  seo: post.seo || {},
  views: post.views || 0,
  isFeatured: Boolean(post.isFeatured),
  translations: post.translations || {},
  publishedAt: post.publishedAt,
  createdAt: post.createdAt,
  updatedAt: post.updatedAt,
});

const createBlogCategorySlug = (value = "") =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);

const formatBlogCategory = (category) => ({
  id: category._id,
  name: category.name,
  slug: category.slug,
  description: category.description || "",
  status: category.status || "active",
  sortOrder: category.sortOrder || 0,
  createdAt: category.createdAt,
  updatedAt: category.updatedAt,
});

const pickBlogCategoryPayload = (body = {}) => ({
  name: String(body.name || "").trim().slice(0, 80),
  slug: createBlogCategorySlug(body.slug || body.name || ""),
  description: String(body.description || "").trim().slice(0, 220),
  status: ["active", "inactive"].includes(body.status) ? body.status : "active",
  sortOrder: Math.max(0, Number(body.sortOrder || 0)),
});

export const getAdminBlogCategories = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status !== "all") {
    filter.status = ["active", "inactive"].includes(req.query.status)
      ? req.query.status
      : "active";
  }

  const categories = await BlogCategory.find(filter)
    .sort({ sortOrder: 1, name: 1 })
    .lean();

  res.status(200).json({
    success: true,
    data: { categories: categories.map(formatBlogCategory) },
  });
});

export const createAdminBlogCategory = asyncHandler(async (req, res) => {
  const payload = pickBlogCategoryPayload(req.body);
  if (!payload.name || !payload.slug) {
    throw new ApiError(400, "Category name is required.");
  }

  const category = await BlogCategory.create({
    ...payload,
    createdBy: req.user._id,
    updatedBy: req.user._id,
  });

  await writeAdminAuditLog(req, {
    action: "blog_category_created",
    entityType: "blog_category",
    entityId: category._id,
    message: `Blog category created: ${category.name}`,
  });

  res.status(201).json({
    success: true,
    message: "Blog category created.",
    data: { category: formatBlogCategory(category.toObject()) },
  });
});

export const updateAdminBlogCategory = asyncHandler(async (req, res) => {
  const payload = pickBlogCategoryPayload(req.body);
  if (!payload.name || !payload.slug) {
    throw new ApiError(400, "Category name is required.");
  }

  const existingCategory = await BlogCategory.findById(req.params.categoryId).lean();
  if (!existingCategory) throw new ApiError(404, "Blog category not found.");
  if (existingCategory.slug !== payload.slug) {
    const usedByPosts = await BlogPost.countDocuments({ category: existingCategory.slug });
    if (usedByPosts > 0) {
      throw new ApiError(
        409,
        "This category is used by blog posts. Move those posts to another category before changing its slug. You can change the category name without changing the slug."
      );
    }
  }

  const category = await BlogCategory.findByIdAndUpdate(
    req.params.categoryId,
    { ...payload, updatedBy: req.user._id },
    { returnDocument: "after", runValidators: true }
  );

  await writeAdminAuditLog(req, {
    action: "blog_category_updated",
    entityType: "blog_category",
    entityId: category._id,
    message: `Blog category updated: ${category.name}`,
  });

  res.status(200).json({
    success: true,
    message: "Blog category updated.",
    data: { category: formatBlogCategory(category.toObject()) },
  });
});

export const deleteAdminBlogCategory = asyncHandler(async (req, res) => {
  const category = await BlogCategory.findById(req.params.categoryId);
  if (!category) throw new ApiError(404, "Blog category not found.");

  const usedByPosts = await BlogPost.countDocuments({ category: category.slug });
  if (usedByPosts > 0) {
    throw new ApiError(
      409,
      "This category is used by blog posts. Move those posts to another category before deleting it."
    );
  }

  await category.deleteOne();

  await writeAdminAuditLog(req, {
    action: "blog_category_deleted",
    entityType: "blog_category",
    entityId: category._id,
    message: `Blog category deleted: ${category.name}`,
  });

  res.status(200).json({
    success: true,
    message: "Blog category deleted.",
  });
});

export const getAdminBlogPosts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 20,
    maxLimit: 100,
  });
  const filter = {};
  if (req.query.status && req.query.status !== "all") filter.status = req.query.status;
  if (req.query.category && req.query.category !== "all") filter.category = req.query.category;

  const keyword = getSafeSearchRegex(req.query.keyword, 80);
  if (keyword) filter.$or = [{ title: keyword }, { excerpt: keyword }, { tags: keyword }];

  const [posts, total, statsRows] = await Promise.all([
    BlogPost.find(filter)
      .populate("author", "name email role status")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    BlogPost.countDocuments(filter),
    BlogPost.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
  ]);

  const stats = statsRows.reduce(
    (acc, row) => {
      acc.total += row.count;
      acc[row._id || "unknown"] = row.count;
      return acc;
    },
    { total: 0, draft: 0, published: 0, archived: 0 }
  );

  res.status(200).json({
    success: true,
    data: {
      posts: posts.map(formatBlogPost),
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

export const getAdminBlogPostById = asyncHandler(async (req, res) => {
  const post = await BlogPost.findById(req.params.postId)
    .populate("author", "name email role status")
    .lean();
  if (!post) throw new ApiError(404, "Blog post not found.");
  res.status(200).json({ success: true, data: { post: formatBlogPost(post) } });
});

const pickBlogPayload = (body = {}) => {
  const reviewedAtValue = body.editorial?.reviewedAt || body.editorialReviewedAt;
  const reviewedAt = reviewedAtValue && Number.isFinite(Date.parse(reviewedAtValue))
    ? new Date(reviewedAtValue)
    : undefined;
  return ({
  title: String(body.title || "").trim(),
  slug: String(body.slug || "").trim().toLowerCase(),
  excerpt: String(body.excerpt || "").trim(),
  summary: String(body.summary || "").trim(),
  content: String(body.content || "").trim(),
  finalThought: String(body.finalThought || "").trim(),
  faqs: (Array.isArray(body.faqs) ? body.faqs : [])
    .map((item) => ({ question: String(item?.question || "").trim(), answer: String(item?.answer || "").trim() }))
    .filter((item) => item.question && item.answer)
    .slice(0, 12),
  category: String(body.category || "").trim().toLowerCase(),
  tags: Array.isArray(body.tags)
    ? body.tags.map((tag) => String(tag).trim()).filter(Boolean).slice(0, 12)
    : String(body.tags || "")
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean)
        .slice(0, 12),
  status: body.status || "draft",
  isFeatured: Boolean(body.isFeatured),
  coverImage: {
    url: String(body.coverImage?.url || body.coverImageUrl || "").trim(),
    key: String(body.coverImage?.key || body.coverImageKey || "").trim(),
    alt: String(body.coverImage?.alt || body.coverImageAlt || "").trim(),
  },
  editorial: {
    authorName: String(body.editorial?.authorName || body.editorialAuthorName || "").trim().slice(0, 120),
    authorBio: String(body.editorial?.authorBio || body.editorialAuthorBio || "").trim().slice(0, 500),
    reviewerName: String(body.editorial?.reviewerName || body.editorialReviewerName || "").trim().slice(0, 120),
    reviewedAt,
    sources: (Array.isArray(body.editorial?.sources) ? body.editorial.sources : [])
      .map((source) => ({
        title: String(source?.title || "").trim().slice(0, 180),
        url: String(source?.url || "").trim().slice(0, 600),
      }))
      .filter((source) => source.title || source.url),
    originalWorkConfirmed: body.editorial?.originalWorkConfirmed === true || body.originalWorkConfirmed === true,
    correctionNote: String(body.editorial?.correctionNote || body.editorialCorrectionNote || "").trim().slice(0, 1000),
  },
  seo: {
    title: String(body.seo?.title || body.seoTitle || "").trim(),
    description: String(body.seo?.description || body.seoDescription || "").trim(),
    keywords: Array.isArray(body.seo?.keywords || body.seoKeywords)
      ? (body.seo?.keywords || body.seoKeywords)
          .map((keyword) => String(keyword).trim())
          .filter(Boolean)
          .slice(0, 20)
      : String(body.seo?.keywords || body.seoKeywords || "")
          .split(",")
          .map((keyword) => keyword.trim())
          .filter(Boolean)
          .slice(0, 20),
    focusKeyword: String(body.seo?.focusKeyword || body.focusKeyword || "").trim().slice(0, 120),
    canonicalUrl: String(body.seo?.canonicalUrl || body.canonicalUrl || "").trim().slice(0, 600),
    robotsIndex: body.seo?.robotsIndex ?? body.robotsIndex ?? true,
    robotsFollow: body.seo?.robotsFollow ?? body.robotsFollow ?? true,
  },
  });
};

const isPublicHttpsUrl = (value) => {
  try {
    const url = new URL(String(value || "").trim());
    const hostname = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || url.username || url.password || !hostname) return false;
    if (hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".local")) return false;
    if (["::1", "[::1]"].includes(hostname)) return false;
    if (/^(?:127\.|10\.|192\.168\.|169\.254\.)/.test(hostname)) return false;
    const private172 = hostname.match(/^172\.(\d{1,3})\./);
    return !(private172 && Number(private172[1]) >= 16 && Number(private172[1]) <= 31);
  } catch {
    return false;
  }
};

const validateBlogLinks = (payload) => {
  const fieldErrors = {};
  const sources = payload.editorial.sources;
  if (sources.length > 20) {
    fieldErrors.editorialSources = "Add no more than 20 sources.";
  } else if (sources.some((source) => !source.title || !source.url)) {
    fieldErrors.editorialSources = "Complete both the source title and HTTPS URL, or remove the incomplete source.";
  } else if (sources.some((source) => !isPublicHttpsUrl(source.url))) {
    fieldErrors.editorialSources = "Every source must use a complete public HTTPS URL.";
  } else if (new Set(sources.map((source) => source.url.toLowerCase())).size !== sources.length) {
    fieldErrors.editorialSources = "Remove duplicate source URLs.";
  }

  if (payload.seo.canonicalUrl) {
    try {
      const canonical = new URL(payload.seo.canonicalUrl);
      if (canonical.protocol !== "https:" || !["kitchenjobs.in", "www.kitchenjobs.in"].includes(canonical.hostname.toLowerCase())) {
        fieldErrors.canonicalUrl = "Use an HTTPS KitchenJobs URL, or leave this advanced field blank for the automatic canonical URL.";
      }
    } catch {
      fieldErrors.canonicalUrl = "Use an HTTPS KitchenJobs URL, or leave this advanced field blank for the automatic canonical URL.";
    }
  }

  if (Object.keys(fieldErrors).length) {
    throw new ApiError(400, "Correct the invalid blog links before saving.", {
      code: "BLOG_LINK_VALIDATION_FAILED",
      fieldErrors,
    });
  }
};

const validateBlogPublishingQuality = async (payload, excludedPostId = null) => {
  if (payload.status !== "published") return;
  const fieldErrors = {};
  const readableContent = payload.content.replace(/<[^>]+>/g, " ").replace(/[#*_`>\[\]()~-]/g, " ").replace(/\s+/g, " ").trim();
  if (payload.excerpt.length < 80) fieldErrors.excerpt = "Write a specific article preview of at least 80 characters.";
  if (payload.summary.length < 120) fieldErrors.summary = "Add an original summary of at least 120 characters.";
  if (readableContent.length < 1200) fieldErrors.content = "A published guide must contain at least 1,200 characters of useful reader content.";
  if (!payload.coverImage.url || !payload.coverImage.alt) fieldErrors.coverImageAlt = "Upload a cover image and describe it accurately.";
  if (!payload.editorial.authorName) fieldErrors.editorialAuthorName = "Identify the responsible author or editorial team.";
  if (!payload.editorial.authorBio) fieldErrors.editorialAuthorBio = "Explain the author or editorial team's relevant responsibility.";
  if (!payload.editorial.reviewerName) fieldErrors.editorialReviewerName = "Identify the person responsible for editorial review.";
  else if (payload.editorial.reviewerName.toLowerCase() === payload.editorial.authorName.toLowerCase()) fieldErrors.editorialReviewerName = "The editorial reviewer must be different from the responsible author or team.";
  if (!payload.editorial.reviewedAt || !Number.isFinite(Date.parse(payload.editorial.reviewedAt))) fieldErrors.editorialReviewedAt = "Enter the date this article was reviewed.";
  else if (payload.editorial.reviewedAt > new Date()) fieldErrors.editorialReviewedAt = "The manual review date cannot be in the future.";
  if (!payload.editorial.sources.length) fieldErrors.editorialSources = "Add at least one relevant supporting source with a public HTTPS URL.";
  if (!payload.editorial.originalWorkConfirmed) fieldErrors.originalWorkConfirmed = "Confirm that the article is original and has been manually reviewed.";
  const duplicate = await BlogPost.exists({
    ...(excludedPostId ? { _id: { $ne: excludedPostId } } : {}),
    status: "published",
    content: payload.content,
  });
  if (duplicate) fieldErrors.content = "This exact article content is already published.";
  if (Object.keys(fieldErrors).length) {
    throw new ApiError(400, "Complete the editorial quality review before publishing.", {
      code: "BLOG_EDITORIAL_REVIEW_REQUIRED",
      fieldErrors,
    });
  }
};

export const scheduleAdminUserDeletion = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.userId).select("role status name email");
  if (!user) throw new ApiError(404, "User not found.");
  if (!['candidate', 'recruiter'].includes(user.role)) {
    throw new ApiError(403, "Admin accounts use immediate permanent deletion from Admin Management.");
  }
  if (user.role !== "admin") assertAdminCanManageUserRole(req, user.role);
  assertAdminCanManageUserRole(req, user.role);
  assertAdminCanDeleteUsers(req);

  const { deletionScheduledAt } = await scheduleAccountDeletion({
    userId: user._id,
    expectedRole: user.role,
    reason: req.body?.reason || "Deleted by Supreme Admin",
    graceDays: 10,
    requestedBy: "admin",
    requestedByAdmin: req.user._id,
  });

  await writeAdminAuditLog(req, {
    action: "user_deletion_scheduled",
    entityType: "user",
    entityId: user._id,
    message: `${user.role} ${user.email} moved to Deletion Recovery for 10 days.`,
    metadata: { role: user.role, deletionScheduledAt },
  });

  res.status(200).json({
    success: true,
    message: "User moved to Deletion Recovery. It can be restored for 10 days.",
    data: { userId: user._id, deletionScheduledAt },
  });
});

const assertNoOpenSupportTickets = async (userId) => {
  const openTicket = await SupportTicket.findOne({
    user: userId,
    status: { $in: ["new", "in_progress", "waiting_on_user", "waiting_on_support"] },
  }).select("ticketNumber status").lean();
  if (openTicket) {
    throw new ApiError(
      409,
      `Resolve support request ${openTicket.ticketNumber} before permanently deleting this account.`,
      {
        code: "OPEN_SUPPORT_TICKET_REQUIRES_RESOLUTION",
        details: { ticketId: openTicket._id, ticketNumber: openTicket.ticketNumber, status: openTicket.status },
      }
    );
  }
};

export const getAdminDeletedUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  const assignedModules = new Set(req.adminAssignment?.modules || []);
  const visibleRoles = req.adminAssignment?.isOwner || assignedModules.has("users")
    ? ["candidate", "recruiter"]
    : [
        ...(assignedModules.has("candidates") ? ["candidate"] : []),
        ...(assignedModules.has("recruiters") ? ["recruiter"] : []),
      ];
  const filter = { role: { $in: visibleRoles }, status: "pending_deletion" };
  if (visibleRoles.includes(req.query.role)) filter.role = req.query.role;
  const keyword = getSafeSearchRegex(req.query.keyword, 80);
  if (keyword) filter.$or = [{ name: keyword }, { email: keyword }, { phone: keyword }];

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("name email phone role status deletionRequestedAt deletionScheduledAt deletionReason deletionRequestedBy deletionRequestedByAdmin createdAt")
      .populate("deletionRequestedByAdmin", "name email role status")
      .sort({ deletionScheduledAt: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      users: users.map(formatUserSummary),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    },
  });
});

export const restoreAdminDeletedUser = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    _id: req.params.userId,
    role: { $in: ["candidate", "recruiter"] },
    status: "pending_deletion",
  }).select("+tokenVersion +deletionFailure");
  if (!user) throw new ApiError(404, "Recoverable deleted user not found.");
  assertAdminCanManageUserRole(req, user.role);
  if (!user.deletionScheduledAt || new Date(user.deletionScheduledAt) <= new Date()) {
    await finalizeAccountDeletion(user);
    throw new ApiError(410, "The 10-day recovery period has expired.");
  }
  const restored = await cancelScheduledAccountDeletion(user);
  if (!restored) throw new ApiError(409, "This user can no longer be restored.");

  await writeAdminAuditLog(req, {
    action: "user_deletion_restored",
    entityType: "user",
    entityId: user._id,
    message: `${user.role} ${user.email} restored from Deletion Recovery.`,
    metadata: { role: user.role },
  });

  res.status(200).json({ success: true, message: "User restored successfully.", data: { user: formatUserSummary(user) } });
});

export const permanentlyDeleteAdminDeletedUser = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    _id: req.params.userId,
    role: { $in: ["candidate", "recruiter"] },
    status: "pending_deletion",
  }).select("+tokenVersion +deletionFailure");

  if (!user) throw new ApiError(404, "Recoverable deleted user not found.");

  // The route is protected by requireSupremeAdmin; keep this explicit guard here
  // so the controller remains safe if it is reused by another route later.
  if (!req.adminAssignment?.isOwner) {
    throw new ApiError(403, "Only the Supreme Admin can permanently delete users.");
  }

  await assertNoOpenSupportTickets(user._id);

  const now = new Date();
  user.deletionScheduledAt = now;
  user.deletionCancelledAt = undefined;
  await user.save();

  const deleted = await finalizeAccountDeletion(user._id, { now });
  if (!deleted) throw new ApiError(409, "User deletion could not be finalized.");

  await writeAdminAuditLog(req, {
    action: "user_permanently_deleted",
    entityType: "user",
    entityId: user._id,
    message: `${user.role} permanently deleted by the Supreme Admin.`,
    metadata: { role: user.role },
  });

  res.status(200).json({
    success: true,
    message: "User permanently deleted and personal data erased.",
    data: { userId: user._id },
  });
});

export const uploadAdminBlogCoverImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, "Please select a blog cover image.");
  }

  const key = buildR2Key({
    folder: "cms/blog-covers",
    ownerId: req.user._id,
    originalName: req.file.originalname,
  });

  const uploadedFile = await uploadBufferToR2({
    key,
    buffer: req.file.buffer,
    contentType: req.file.mimetype,
    isPublic: true,
    cacheControl: "public, max-age=31536000, immutable",
    metadata: {
      uploadedBy: String(req.user._id),
      purpose: "blog-cover",
    },
  });

  if (!uploadedFile.url) {
    await deleteFromR2(uploadedFile.key, { isPublic: true }).catch(() => {});
    throw new ApiError(503, "Blog image storage has no public URL configured. Check R2_PUBLIC_URL and try again.", {
      code: "BLOG_IMAGE_PUBLIC_URL_MISSING",
    });
  }

  await writeAdminAuditLog(req, {
    action: "blog_cover_uploaded",
    entityType: "blog",
    message: "Blog cover image uploaded.",
    metadata: { key: uploadedFile.key },
  });

  res.status(201).json({
    success: true,
    message: "Cover image uploaded.",
    data: {
      coverImage: {
        url: uploadedFile.url,
        key: uploadedFile.key,
      },
    },
  });
});

export const createAdminBlogPost = asyncHandler(async (req, res) => {
  const payload = pickBlogPayload(req.body);
  if (!payload.title || !payload.content || !payload.category) {
    throw new ApiError(400, "Blog title, category and content are required.", {
      code: "VALIDATION_FAILED",
      fieldErrors: {
        ...(!payload.title && { title: "Enter the article title." }),
        ...(!payload.category && { category: "Select a blog category." }),
        ...(!payload.content && { content: "Write the article content before saving." }),
      },
    });
  }
  validateBlogLinks(payload);
  const categoryExists = await BlogCategory.exists({ slug: payload.category, status: "active" });
  if (!categoryExists) throw new ApiError(400, "Select an active blog category.", { code: "VALIDATION_FAILED", fieldErrors: { category: "Select an active blog category." } });
  if (payload.slug && await BlogPost.exists({ slug: payload.slug })) {
    throw new ApiError(409, "A blog already uses this URL slug.", {
      code: "BLOG_SLUG_CONFLICT",
      fieldErrors: { slug: "Choose a unique URL slug for this article." },
    });
  }
  await validateBlogPublishingQuality(payload);
  const post = await BlogPost.create({ ...payload, author: req.user._id, ...(payload.status === "published" ? { publishedAt: new Date() } : {}) });
  void prepareBlogTranslations(post._id).catch((error) =>
    console.error("[blog-translation] enqueue failed:", error.message)
  );

  await writeAdminAuditLog(req, {
    action: "blog_created",
    entityType: "blog",
    entityId: post._id,
    message: `Blog created: ${post.title}`,
  });

  res.status(201).json({
    success: true,
    message: "Blog post created.",
    data: { post: formatBlogPost(post.toObject()) },
  });
});

export const updateAdminBlogPost = asyncHandler(async (req, res) => {
  const payload = pickBlogPayload(req.body);
  if (!payload.title || !payload.content || !payload.category) {
    throw new ApiError(400, "Blog title, category and content are required.", {
      code: "VALIDATION_FAILED",
      fieldErrors: {
        ...(!payload.title && { title: "Enter the article title." }),
        ...(!payload.category && { category: "Select a blog category." }),
        ...(!payload.content && { content: "Write the article content before saving." }),
      },
    });
  }

  validateBlogLinks(payload);

  const categoryExists = await BlogCategory.exists({ slug: payload.category, status: "active" });
  if (!categoryExists) throw new ApiError(400, "Select an active blog category.", { code: "VALIDATION_FAILED", fieldErrors: { category: "Select an active blog category." } });

  const existingPost = await BlogPost.findById(req.params.postId).select("status publishedAt").lean();
  if (!existingPost) throw new ApiError(404, "Blog post not found.");
  if (payload.slug && await BlogPost.exists({ slug: payload.slug, _id: { $ne: existingPost._id } })) {
    throw new ApiError(409, "A blog already uses this URL slug.", {
      code: "BLOG_SLUG_CONFLICT",
      fieldErrors: { slug: "Choose a unique URL slug for this article." },
    });
  }
  await validateBlogPublishingQuality(payload, existingPost._id);
  if (payload.status === "published" && !existingPost.publishedAt) payload.publishedAt = new Date();
  const post = await BlogPost.findByIdAndUpdate(req.params.postId, payload, {
    returnDocument: "after",
    runValidators: true,
  }).populate("author", "name email role status");

  if (!post) throw new ApiError(404, "Blog post not found.");
  void prepareBlogTranslations(post._id).catch((error) =>
    console.error("[blog-translation] enqueue failed:", error.message)
  );

  await writeAdminAuditLog(req, {
    action: "blog_updated",
    entityType: "blog",
    entityId: post._id,
    message: `Blog updated: ${post.title}`,
  });

  res.status(200).json({
    success: true,
    message: "Blog post updated.",
    data: { post: formatBlogPost(post.toObject()) },
  });
});

export const archiveAdminBlogPost = asyncHandler(async (req, res) => {
  const post = await BlogPost.findByIdAndUpdate(
    req.params.postId,
    { status: "archived" },
    { returnDocument: "after", runValidators: true }
  );
  if (!post) throw new ApiError(404, "Blog post not found.");

  await writeAdminAuditLog(req, {
    action: "blog_archived",
    entityType: "blog",
    entityId: post._id,
    message: `Blog archived: ${post.title}`,
  });

  res.status(200).json({
    success: true,
    message: "Blog post archived.",
    data: { post: formatBlogPost(post.toObject()) },
  });
});

export const deleteAdminBlogPost = asyncHandler(async (req, res) => {
  const post = await BlogPost.findById(req.params.postId).select("title coverImage").lean();
  if (!post) throw new ApiError(404, "Blog post not found.");

  await Promise.all([
    BlogTranslation.deleteMany({ blog: post._id }),
    BlogPost.deleteOne({ _id: post._id }),
  ]);

  if (post.coverImage?.key) {
    await deleteFromR2(post.coverImage.key, { isPublic: true }).catch((error) => {
      console.error("[blog-delete] cover cleanup failed:", error.message);
    });
  }

  await writeAdminAuditLog(req, {
    action: "blog_deleted",
    entityType: "blog",
    entityId: post._id,
    message: `Blog permanently deleted: ${post.title}`,
  });

  res.status(200).json({
    success: true,
    message: "Blog post permanently deleted.",
  });
});

export const getAdminDeliveryLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 20,
    maxLimit: 100,
  });
  const filter = {};
  if (req.query.channel && req.query.channel !== "all") filter.channel = req.query.channel;
  if (req.query.status && req.query.status !== "all") filter.status = req.query.status;

  const keyword = getSafeSearchRegex(req.query.keyword, 80);
  if (keyword) {
    filter.$or = [{ recipient: keyword }, { subject: keyword }, { providerMessageId: keyword }];
  }

  const [logs, total, statsRows] = await Promise.all([
    DeliveryLog.find(filter)
      .populate("recipientUser", "name email phone role status")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    DeliveryLog.countDocuments(filter),
    DeliveryLog.aggregate([
      { $group: { _id: { channel: "$channel", status: "$status" }, count: { $sum: 1 } } },
    ]),
  ]);

  const stats = statsRows.reduce(
    (acc, row) => {
      acc.total += row.count;
      acc.byStatus[row._id?.status || "unknown"] =
        (acc.byStatus[row._id?.status || "unknown"] || 0) + row.count;
      acc.byChannel[row._id?.channel || "unknown"] =
        (acc.byChannel[row._id?.channel || "unknown"] || 0) + row.count;
      return acc;
    },
    { total: 0, byStatus: {}, byChannel: {} }
  );

  res.status(200).json({
    success: true,
    data: {
      deliveryLogs: logs.map((log) => ({
        id: log._id,
        channel: log.channel,
        provider: log.provider,
        recipient: log.recipient,
        recipientUser: formatUserSummary(log.recipientUser),
        template: log.template,
        subject: log.subject,
        messageType: log.messageType,
        providerMessageId: log.providerMessageId,
        status: log.status,
        errorMessage: log.errorMessage,
        eventAt: log.eventAt,
        createdAt: log.createdAt,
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

export const getAdminSettings = asyncHandler(async (req, res) => {
  const [siteSettings, billingTax] = await Promise.all([
    SiteSettings.findOne({ key: "default" })
      .select("socialLinks features billingTax")
      .lean(),
    loadBillingTaxSettings(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      platform: {
        name: "KitchenJobs",
        supportEmail: process.env.EMAIL_SUPPORT_TO || process.env.EMAIL_FROM || "",
        emailFrom: process.env.EMAIL_FROM || "",
        smsProvider: "MSG91",
        paymentProvider: "CCAvenue",
        cacheProvider: "Valkey",
      },
      security: {
        adminAuthProtected: true,
        jwtRevocation: true,
        rateLimiting: true,
        cspEnabled: true,
      },
      features: {
        recruiterBilling: true,
        recruiterVerification: true,
        candidateApplications: true,
        resumeBuilder: true,
        cms: true,
        chatbotEnabled: siteSettings?.features?.chatbotEnabled !== false,
      },
      socialMedia: siteSettings?.socialLinks || {},
      billingTax,
    },
  });
});

export const updateAdminBillingTax = asyncHandler(async (req, res) => {
  const gstRate = Number(req.body?.gstRate);
  const expectedRevision = Number(req.body?.revision);
  if (!SUPPORTED_GST_RATES.includes(gstRate)) {
    throw new ApiError(400, "Choose a supported GST rate.", {
      code: "GST_RATE_INVALID",
      fieldErrors: { gstRate: "Choose 0%, 5%, 12%, 18% or 28%." },
    });
  }
  if (!Number.isInteger(expectedRevision) || expectedRevision < 1) {
    throw new ApiError(400, "Reload the tax settings before saving.", {
      code: "GST_REVISION_REQUIRED",
    });
  }

  const existing = await SiteSettings.findOneAndUpdate(
    { key: "default" },
    { $setOnInsert: { key: "default" } },
    { returnDocument: "after", upsert: true, setDefaultsOnInsert: true }
  ).lean();
  const previousRate = SUPPORTED_GST_RATES.includes(Number(existing?.billingTax?.gstRate))
    ? Number(existing.billingTax.gstRate)
    : getBillingGstRate();
  const currentRevision = Math.max(1, Number(existing?.billingTax?.revision || 1));
  if (currentRevision !== expectedRevision) {
    throw new ApiError(409, "Tax settings changed in another admin session. Reload before saving.", {
      code: "GST_SETTINGS_CONFLICT",
    });
  }

  if (previousRate === gstRate) {
    return res.status(200).json({
      success: true,
      message: `GST remains ${gstRate}%.`,
      data: { gstRate, taxMode: "exclusive", revision: currentRevision, changedAt: existing?.billingTax?.changedAt || null },
    });
  }

  const changedAt = new Date();
  const revision = currentRevision + 1;
  const settings = await SiteSettings.findOneAndUpdate(
    {
      _id: existing._id,
      $or: [
        { "billingTax.revision": currentRevision },
        { "billingTax.revision": { $exists: false } },
      ],
    },
    {
      $set: {
        billingTax: { gstRate, taxMode: "exclusive", revision, changedAt },
        updatedBy: req.user?._id,
      },
    },
    { returnDocument: "after", runValidators: true }
  );
  if (!settings) {
    throw new ApiError(409, "Tax settings changed in another admin session. Reload before saving.", {
      code: "GST_SETTINGS_CONFLICT",
    });
  }

  await writeAdminAuditLog(req, {
    action: "billing_gst_rate_updated",
    entityType: "site_settings",
    entityId: settings._id,
    message: `GST rate for future checkouts changed from ${previousRate}% to ${gstRate}%.`,
    metadata: { previousRate, gstRate, taxMode: "exclusive", revision },
  });

  res.status(200).json({
    success: true,
    message: `GST updated to ${gstRate}% for future checkouts. Existing transactions and invoices were not changed.`,
    data: { gstRate, taxMode: "exclusive", revision, changedAt },
  });
});

export const updateAdminChatbotVisibility = asyncHandler(async (req, res) => {
  if (typeof req.body?.enabled !== "boolean") {
    throw new ApiError(400, "Choose whether the chatbot should be shown or hidden.", {
      code: "CHATBOT_VISIBILITY_REQUIRED",
      fieldErrors: { enabled: "Select on or off." },
    });
  }

  const enabled = req.body.enabled;
  const settings = await SiteSettings.findOneAndUpdate(
    { key: "default" },
    { $set: { "features.chatbotEnabled": enabled, updatedBy: req.user?._id } },
    { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  await writeAdminAuditLog(req, {
    action: enabled ? "site_chatbot_enabled" : "site_chatbot_disabled",
    entityType: "site_settings",
    entityId: settings._id,
    message: `KitchenJobs chatbot was turned ${enabled ? "on" : "off"}.`,
    metadata: { chatbotEnabled: enabled },
  });

  res.status(200).json({
    success: true,
    message: `KitchenJobs chatbot is now ${enabled ? "visible" : "hidden"}.`,
    data: { chatbotEnabled: enabled },
  });
});

export const updateAdminSocialMedia = asyncHandler(async (req, res) => {
  const { links, errors } = sanitizeSiteSocialLinks(req.body?.socialLinks);
  if (Object.keys(errors).length) {
    throw new ApiError(400, "Review the highlighted social-media links.", {
      code: "SOCIAL_LINKS_INVALID",
      fieldErrors: errors,
    });
  }

  const settings = await SiteSettings.findOneAndUpdate(
    { key: "default" },
    { $set: { socialLinks: links, updatedBy: req.user?._id } },
    { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  await writeAdminAuditLog(req, {
    action: "site_social_media_updated",
    entityType: "site_settings",
    entityId: settings._id,
    message: "KitchenJobs social-media links were updated.",
    metadata: {
      configuredNetworks: Object.entries(links)
        .filter(([, value]) => Boolean(value))
        .map(([network]) => network),
    },
  });

  res.status(200).json({
    success: true,
    message: "KitchenJobs social-media links saved.",
    data: { socialLinks: links },
  });
});

export const getAdminAssignments = asyncHandler(async (req, res) => {
  const [assignments, admins, statsRows] = await Promise.all([
    AdminAssignment.find({})
      .populate("adminUser", "name email phone role status isEmailVerified isPhoneVerified")
      .populate("assignedBy", "name email role status")
      .populate("updatedBy", "name email role status")
      .sort({ updatedAt: -1 })
      .lean(),
    User.find({ role: "admin" })
      .select("name email phone role status isEmailVerified isPhoneVerified createdAt")
      .sort({ name: 1 })
      .lean(),
    AdminAssignment.aggregate([
      { $unwind: { path: "$modules", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: "$modules",
          total: { $sum: 1 },
          active: {
            $sum: {
              $cond: [{ $eq: ["$status", "active"] }, 1, 0],
            },
          },
        },
      },
    ]),
  ]);

  const moduleStats = statsRows.reduce((acc, row) => {
    if (row._id) {
      acc[row._id] = {
        total: row.total,
        active: row.active,
      };
    }
    return acc;
  }, {});

  res.status(200).json({
    success: true,
    data: {
      assignments: assignments.map(formatAdminAssignment),
      admins: admins.map(formatUserSummary),
      modules: ASSIGNED_ADMIN_MODULES,
      allModules: ADMIN_ASSIGNMENT_MODULES,
      stats: {
        totalAssignments: assignments.length,
        activeAssignments: assignments.filter((item) => item.status === "active").length,
        moduleStats,
      },
    },
  });
});

export const saveAdminAssignment = asyncHandler(async (req, res) => {
  const adminUserId = String(req.body?.adminUserId || "").trim();
  const requestedAccessLevel = String(req.body?.accessLevel || "assigned_admin").trim();
  if (["supreme_admin", "administrative"].includes(requestedAccessLevel)) {
    throw new ApiError(409, "A Supreme Admin already exists. New and existing staff must use Assigned Admin access.");
  }
  const accessLevel = "assigned_admin";
  const modules = Array.isArray(req.body?.modules)
    ? [...new Set(req.body.modules.map((item) => String(item || "").trim()))]
    : [];
  const canDeleteUsers = Boolean(req.body?.canDeleteUsers);
  const permissionLevel = String(req.body?.permissionLevel || "viewer").trim().toLowerCase();
  const invalidModules = modules.filter(
    (moduleName) => !ASSIGNED_ADMIN_MODULES.includes(moduleName)
  );
  const title = String(req.body?.title || "Operations assignment").trim().slice(0, 120);
  const notes = String(req.body?.notes || "").trim().slice(0, 500);
  const status = String(req.body?.status || "active").trim();
  const name = sanitizeAdminMemberName(req.body?.name);
  const email = sanitizeEmail(req.body?.email);
  const phone = String(req.body?.phone || "").replace(/\D/g, "").slice(-10);
  const shouldCreateAdmin = !adminUserId;
  const requesterIsOwner = await isOwnerAdminUser(req.user);

  if (!shouldCreateAdmin && !mongoose.Types.ObjectId.isValid(adminUserId)) {
    throw new ApiError(400, "Select a valid admin team member.");
  }

  if (!requesterIsOwner) throw new ApiError(403, "Only the Supreme Admin can manage admin assignments.");

  if (shouldCreateAdmin) {
    if (name.length < 2) {
      throw new ApiError(400, "Enter the admin team member's name.");
    }
    if (!isValidEmail(email)) {
      throw new ApiError(400, "Enter a valid admin email address.");
    }
    if (!isValidIndianPhone(phone)) {
      throw new ApiError(400, "Enter a valid 10-digit admin mobile number.");
    }
  }

  if (modules.length === 0 || invalidModules.length > 0) {
    throw new ApiError(400, "Select one or more valid work modules.");
  }

  if (!["viewer", "editor"].includes(permissionLevel)) {
    throw new ApiError(400, "Select Viewer or Editor access.");
  }

  if (!["active", "paused"].includes(status)) {
    throw new ApiError(400, "Select a valid assignment status.");
  }

  let createdAdmin = false;
  let restoredExistingAdmin = false;
  let adminUser = null;

  if (shouldCreateAdmin) {
    const existingUser = await User.findOne({
      $or: [{ email }, { phone }],
    }).select("email phone role status");

    if (existingUser) {
      if (existingUser.role !== "admin") {
        throw new ApiError(
          409,
          existingUser.email === email
            ? "This email is already linked to a non-admin account."
            : "This mobile number is already linked to a non-admin account."
        );
      }

      if (existingUser.email !== email || existingUser.phone !== phone) {
        throw new ApiError(
          409,
          "This admin already exists with different contact details. Select the existing admin from the list or use the same email and phone."
        );
      }

      if (existingUser.status !== "active") {
        existingUser.status = "active";
        await existingUser.save();
      }

      adminUser = existingUser;
      restoredExistingAdmin = true;
    }

    if (!adminUser) {
      adminUser = await User.create({
        name,
        email,
        phone,
        role: "admin",
        status: "active",
        isEmailVerified: true,
        isPhoneVerified: false,
        password: await createRandomAdminPasswordHash(),
        passwordAlreadyHashed: true,
      });
      createdAdmin = true;
    }
  } else {
    adminUser = await User.findOne({
      _id: adminUserId,
      role: "admin",
      status: "active",
    });
  }

  if (!adminUser) {
    throw new ApiError(404, "Active admin team member not found.");
  }

  const targetIsOwner = await isOwnerAdminUser(adminUser);
  if (targetIsOwner) throw new ApiError(403, "The Supreme Admin cannot be changed through staff assignments.");

  const assignment = await AdminAssignment.findOneAndUpdate(
    { adminUser: adminUser._id },
    {
      $set: {
        adminUser: adminUser._id,
        title: title || "Operations assignment",
        accessLevel,
        isOwner: false,
        permissionLevel,
        canDeleteUsers: permissionLevel === "editor" && canDeleteUsers,
        modules,
        notes,
        status,
        updatedBy: req.user._id,
      },
      $setOnInsert: {
        assignedBy: req.user._id,
      },
    },
    { returnDocument: "after", upsert: true, runValidators: true }
  )
    .populate("adminUser", "name email phone role status isEmailVerified isPhoneVerified")
    .populate("assignedBy", "name email role status")
    .populate("updatedBy", "name email role status");

  // Permission changes revoke existing sessions so stale access cannot survive.
  await User.updateOne({ _id: adminUser._id }, { $inc: { tokenVersion: 1 } });

  await writeAdminAuditLog(req, {
    action: createdAdmin
      ? "admin_member_created"
      : restoredExistingAdmin
        ? "admin_assignment_restored"
        : "admin_assignment_saved",
    entityType: "system",
    entityId: assignment._id,
    message: createdAdmin
      ? `Admin team member created: ${adminUser.email}.`
      : restoredExistingAdmin
        ? `Admin assignment restored for ${adminUser.email}.`
      : `Admin assignment saved for ${adminUser.email}.`,
    metadata: { adminUserId: adminUser._id, modules, status, accessLevel, permissionLevel, canDeleteUsers: permissionLevel === "editor" && canDeleteUsers },
  });

  await createNotification({
    recipient: adminUser._id,
    type: "system",
    title: "Admin work assignment updated",
    message: `You are assigned to ${modules.join(", ")}.`,
    entityType: "system",
    entityId: assignment._id,
    actionUrl: "/admin/settings",
  });

  const clientUrl = getClientUrl();
  const emailResult = await sendEmailSafely(
    {
      to: adminUser.email,
      subject: createdAdmin
        ? "Your KitchenJobs admin access is ready"
        : "Your KitchenJobs admin assignment was updated",
      html: adminAccessEmail({
        name: adminUser.name,
        position: title || "Assigned Admin",
        modules,
        assignedBy: req.user?.name || req.user?.email,
        loginUrl: `${clientUrl}/kj-ops-access`,
        resetUrl: `${clientUrl}/kj-ops-access/reset-password`,
      }),
      text: `Your KitchenJobs admin access is ready. Position: ${title || "Admin team member"}. Sign in: ${clientUrl}/kj-ops-access. Set or reset password: ${clientUrl}/kj-ops-access/reset-password`,
      tags: [{ name: "category", value: "admin_access" }],
    },
    "admin access email"
  );

  res.status(200).json({
    success: true,
    message: createdAdmin
      ? emailResult
        ? "Admin team member created and access email sent."
        : "Admin team member created, but access email could not be sent."
      : restoredExistingAdmin
        ? "Existing admin assignment restored successfully."
      : "Admin assignment saved successfully.",
    data: {
      assignment: formatAdminAssignment(assignment.toObject()),
      createdAdmin,
      emailSent: Boolean(emailResult),
    },
  });
});

export const deleteAdminAssignment = asyncHandler(async (req, res) => {
  const { assignmentId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
    throw new ApiError(400, "Invalid assignment selected.");
  }

  const assignment = await AdminAssignment.findById(assignmentId).populate(
    "adminUser",
    "name email phone role status"
  );

  if (!assignment) {
    throw new ApiError(404, "Admin member assignment not found.");
  }

  const adminUser = assignment.adminUser;
  if (!adminUser || adminUser.role !== "admin") {
    await AdminAssignment.deleteOne({ _id: assignment._id });
    throw new ApiError(404, "Assigned admin user not found.");
  }

  const requesterIsOwner = await isOwnerAdminUser(req.user);
  const assignedIsOwner = Boolean(assignment.isOwner) || (await isOwnerAdminUser(adminUser));

  if (assignedIsOwner) {
    throw new ApiError(403, "The Supreme Admin cannot be deleted.");
  }

  if (String(adminUser._id) === String(req.user._id)) {
    throw new ApiError(403, "You cannot delete your own admin account.");
  }

  if (!requesterIsOwner) throw new ApiError(403, "Only the Supreme Admin can permanently delete an Assigned Admin.");

  await Promise.all([
    AdminAssignment.deleteMany({ adminUser: adminUser._id }),
    AdminProfileChange.deleteMany({ adminUser: adminUser._id }),
    AdminPasskey.deleteMany({ user: adminUser._id }),
    AdminPasskeyChallenge.deleteMany({ user: adminUser._id }),
    RefreshSession.deleteMany({ user: adminUser._id }),
    AuthOtp.deleteMany({ user: adminUser._id }),
    Notification.deleteMany({ recipient: adminUser._id }),
    User.deleteOne({ _id: adminUser._id, role: "admin" }),
  ]);

  await writeAdminAuditLog(req, {
    action: "admin_member_deleted",
    entityType: "system",
    entityId: assignment._id,
    message: `Admin member deleted from database: ${adminUser.email}.`,
    metadata: {
      adminUserId: adminUser._id,
      email: adminUser.email,
      phone: adminUser.phone,
      assignmentId: assignment._id,
    },
  });

  res.status(200).json({
    success: true,
    message: "Admin member deleted from database successfully.",
  });
});

export const getAdminRoles = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      roles: [
        {
          key: "supreme_admin",
          name: "Supreme Admin",
          description: "Single protected platform owner with unrestricted access.",
          modules: ADMIN_ASSIGNMENT_MODULES,
        },
        {
          key: "assigned_admin",
          name: "Assigned Admin",
          description: "Staff administrator with explicit module permissions only.",
          modules: ASSIGNED_ADMIN_MODULES,
        },
      ],
      note: "Module permissions are enforced by backend middleware. Settings and Admin Management remain Supreme Admin only.",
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

  const [recruiterTransactions, candidateTransactions, recruiterTotal, candidateTotal, recruiterStats, candidateStats] = await Promise.all([
    RecruiterTransaction.find(filter)
      .populate("user", "name email phone role status")
      .populate("recruiter", "companyName contactPerson plan")
      .sort({ createdAt: -1 })
      .limit(skip + limit)
      .lean(),
    CandidateTransaction.find(filter)
      .populate("user", "name email phone role status")
      .sort({ createdAt: -1 })
      .limit(skip + limit)
      .lean(),
    RecruiterTransaction.countDocuments(filter),
    CandidateTransaction.countDocuments(filter),
    RecruiterTransaction.aggregate(transactionStatsPipeline(filter)),
    CandidateTransaction.aggregate(transactionStatsPipeline(filter)),
  ]);
  const transactions = [
    ...recruiterTransactions.map((item) => ({ ...item, accountType: "recruiter" })),
    ...candidateTransactions.map((item) => ({ ...item, accountType: "candidate" })),
  ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(skip, skip + limit);
  const total = recruiterTotal + candidateTotal;
  const statsRows = [...recruiterStats, ...candidateStats];

  const stats = statsRows.reduce(
    (acc, row) => {
      const status = row._id || "unknown";
      const current = acc.byStatus[status] || { count: 0, amount: 0, taxableAmount: 0, taxAmount: 0 };
      acc.byStatus[status] = {
        count: current.count + row.count,
        amount: current.amount + row.amount,
        taxableAmount: current.taxableAmount + Number(row.taxableAmount || 0),
        taxAmount: current.taxAmount + Number(row.taxAmount || 0),
      };
      acc.total += row.count;
      if (["paid", "refund_requested", "refund_pending", "refund_rejected", "refunded"].includes(status)) acc.successful += row.count;
      if (row._id === "failed") acc.failed += row.count;
      if (["created", "processing"].includes(status)) acc.open += row.count;
      if (["cancelled", "expired"].includes(status)) acc.incomplete += row.count;
      if (["paid", "refund_requested", "refund_pending", "refund_rejected"].includes(status)) {
        acc.revenue += Number(row.taxableAmount || row.amount || 0);
        acc.taxCollected += Number(row.taxAmount || 0);
        acc.grossCollected += Number(row.amount || 0);
      }
      if (row._id === "refunded") acc.refunded += row.amount;
      return acc;
    },
    { total: 0, successful: 0, failed: 0, open: 0, incomplete: 0, revenue: 0, taxCollected: 0, grossCollected: 0, refunded: 0, byStatus: {} }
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

  filter.status = filter.status || { $in: ["paid", "refund_requested", "refund_pending", "refunded", "refund_rejected"] };
  const [recruiterTransactions, candidateTransactions, recruiterTotal, candidateTotal, recruiterStats, candidateStats] = await Promise.all([
    RecruiterTransaction.find(filter)
      .populate("user", "name email phone role status")
      .populate("recruiter", "companyName contactPerson address verification")
      .sort({ createdAt: -1 })
      .limit(skip + limit)
      .lean(),
    CandidateTransaction.find(filter)
      .populate("user", "name email phone role status")
      .sort({ createdAt: -1 })
      .limit(skip + limit)
      .lean(),
    RecruiterTransaction.countDocuments(filter),
    CandidateTransaction.countDocuments(filter),
    RecruiterTransaction.aggregate(transactionStatsPipeline(filter)),
    CandidateTransaction.aggregate(transactionStatsPipeline(filter)),
  ]);
  const transactions = [
    ...recruiterTransactions.map((item) => ({ ...item, accountType: "recruiter" })),
    ...candidateTransactions.map((item) => ({ ...item, accountType: "candidate" })),
  ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(skip, skip + limit);
  const total = recruiterTotal + candidateTotal;
  const statsRows = [...recruiterStats, ...candidateStats];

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

  if (!["approve", "reject", "settle"].includes(action)) {
    throw new ApiError(400, "Choose approve, reject, or settle for refund action.");
  }
  if (action === "settle" && !gatewayReference) {
    throw new ApiError(400, "Enter the confirmed CCAvenue refund reference before settling this refund.");
  }

  let transaction = await RecruiterTransaction.findById(req.params.transactionId);

  if (!transaction) {
    throw new ApiError(404, "Transaction not found.");
  }
  if (transaction.provider === "promotion" || Number(transaction.amount || 0) <= 0) {
    throw new ApiError(400, "Zero-value promotions are not refundable payment transactions.");
  }

  if (action === "approve") {
    if (transaction.status === "refund_pending") {
      return res.status(200).json({ success: true, message: "Refund is already approved and awaiting gateway settlement.", data: { transaction: formatAdminTransaction(transaction.toObject()) } });
    }
    transaction = await RecruiterTransaction.findOneAndUpdate(
      { _id: transaction._id, status: "refund_requested" },
      {
        $set: {
          status: "refund_pending",
          "refund.reviewedAt": new Date(),
          "refund.reviewedBy": req.user._id,
          "refund.adminNote": adminNote,
        },
      },
      { returnDocument: "after" }
    );
    if (!transaction) throw new ApiError(409, "Refund state changed. Refresh and try again.");
  } else if (action === "reject") {
    transaction = await RecruiterTransaction.findOneAndUpdate(
      { _id: transaction._id, status: "refund_requested" },
      {
        $set: {
          status: "refund_rejected",
          "refund.reviewedAt": new Date(),
          "refund.reviewedBy": req.user._id,
          "refund.adminNote": adminNote,
        },
      },
      { returnDocument: "after" }
    );
    if (!transaction) throw new ApiError(409, "Only a requested refund can be rejected.");
  } else if (transaction.status !== "refunded") {
    try {
      await runMongoTransaction(async (session) => {
        transaction = await RecruiterTransaction.findOne({
          _id: req.params.transactionId,
          status: "refund_pending",
        }).session(session);
        if (!transaction) throw new ApiError(409, "Only a gateway-pending refund can be settled.");

        const recruiter = await Recruiter.findById(transaction.recruiter).session(session);
        const grantedItems = transaction.metadata?.purchase?.grantedItems || transaction.items || [];
        const planItem = grantedItems.find((item) => item.type === "job_plan");
        if (recruiter && planItem) {
          const appliedIds = (recruiter.plan?.appliedTransactionIds || []).map(String);
          const appliedIndex = appliedIds.indexOf(String(transaction._id));
          const hasLaterActivity = appliedIndex < 0 || appliedIds.slice(appliedIndex + 1).length > 0;
          if (String(recruiter.plan?.sourceTransactionId || "") !== String(transaction._id) || hasLaterActivity) {
            throw new ApiError(409, "This plan has later entitlement activity. Reverse it before settling the refund.");
          }
          recruiter.plan = transaction.metadata?.purchase?.previousPlan || recruiter.plan;
          await recruiter.save({ session });
        } else if (recruiter) {
          const appliedIds = (recruiter.plan?.appliedTransactionIds || []).map(String);
          if (!appliedIds.includes(String(transaction._id))) {
            throw new ApiError(409, "The purchased entitlements are no longer attached to this account.");
          }
          const decrement = grantedItems.reduce((acc, item) => {
            if (item.type === "custom_job") {
              acc.availableJobCredits += Number(item.entitlements?.jobCredits || 0);
              acc.featuredJobCredits += Number(item.entitlements?.featuredCredits || 0);
            } else if (item.type === "resume_addon") {
              acc.resumeSearchCredits += Number(item.entitlements?.searches || 0);
              acc.candidateUnlocks += Number(item.entitlements?.unlocks || 0);
            } else if (item.type === "ai_addon") acc.aiCredits += Number(item.entitlements?.credits || 0);
            return acc;
          }, { availableJobCredits: 0, featuredJobCredits: 0, resumeSearchCredits: 0, candidateUnlocks: 0, aiCredits: 0 });
          for (const [field, value] of Object.entries(decrement)) {
            if (Number(recruiter.plan?.[field] || 0) < value) {
              throw new ApiError(409, "Some purchased credits have already been consumed. Resolve the entitlement balance before settling the refund.");
            }
            recruiter.plan[field] = Number(recruiter.plan[field] || 0) - value;
          }
          recruiter.plan.appliedTransactionIds = (recruiter.plan.appliedTransactionIds || []).filter((id) => String(id) !== String(transaction._id));
          await recruiter.save({ session });
        }

        transaction.status = "refunded";
        transaction.refund = {
          ...(transaction.refund?.toObject?.() || transaction.refund || {}),
          reviewedAt: transaction.refund?.reviewedAt || new Date(),
          reviewedBy: transaction.refund?.reviewedBy || req.user._id,
          adminNote,
          gatewayReference,
          settledAt: new Date(),
        };
        if (transaction.invoice?.details) {
          transaction.invoice.creditNote = { number: `CN-${transaction.invoice.number}`, issuedAt: new Date(), refundAmount: transaction.amount, gatewayReference };
        }
        await transaction.save({ session });
      });
    } catch (error) {
      if (isMongoTransactionUnsupported(error)) {
        throw new ApiError(503, "Refund settlement requires MongoDB transaction support.");
      }
      throw error;
    }
  }

  await writeAdminAuditLog(req, {
    action: action === "approve" ? "refund_pending" : action === "settle" ? "refund_settled" : "refund_rejected",
    entityType: "transaction",
    entityId: transaction._id,
    message:
      action === "approve"
        ? "Refund approved and marked pending gateway settlement."
        : action === "settle"
          ? "Refund settlement recorded and entitlements reversed."
          : "Refund request rejected.",
    metadata: { adminNote, gatewayReference },
  });

  const refundUser = await User.findById(transaction.user).select("name email").lean();
  await sendEmailSafely(
    {
      to: refundUser?.email,
      subject:
        action === "approve"
          ? "Your KitchenJobs refund request is approved"
          : action === "settle"
            ? "Your KitchenJobs refund has been settled"
            : "Your KitchenJobs refund request was rejected",
      html: refundStatusEmail({
        name: refundUser?.name,
        accountType: "recruiter",
        planName: transaction.planName,
        amount: transaction.amount,
        currency: transaction.currency,
        status: action === "approve" ? "approved" : action === "settle" ? "settled" : "rejected",
        note: transaction.refund?.adminNote,
        billingUrl: `${getClientUrl()}/recruiter/billing`,
      }),
      tags: [{ name: "category", value: `recruiter_refund_${action}` }],
      idempotencyKey: `recruiter-refund-${transaction._id}-${action}-${Date.now()}`,
    },
    "recruiter refund status email"
  );

  res.status(200).json({
    success: true,
    message:
      action === "approve"
        ? "Refund approved and marked pending. Settle it only after CCAvenue confirms the refund."
        : action === "settle"
          ? "Refund settlement recorded and entitlements reversed."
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

  await writeAdminAuditLog(req, {
    action: action === "approve" ? "endorsement_approved" : "endorsement_rejected",
    entityType: "endorsement",
    entityId: endorsement._id,
    message:
      action === "approve"
        ? "Employment endorsement approved."
        : "Employment endorsement rejected.",
    metadata: { rejectionReason },
  });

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

  const providerMessageIds = (inquiry.replies || [])
    .map((reply) => reply.providerMessageId)
    .filter(Boolean);

  if (providerMessageIds.length) {
    const deliveryLogs = await DeliveryLog.find({
      channel: "email",
      providerMessageId: { $in: providerMessageIds },
    })
      .sort({ eventAt: -1, createdAt: -1 })
      .select("providerMessageId status eventAt createdAt")
      .lean();
    const latestStatusByMessage = new Map();

    deliveryLogs.forEach((log) => {
      if (!latestStatusByMessage.has(log.providerMessageId)) {
        latestStatusByMessage.set(log.providerMessageId, log.status);
      }
    });

    inquiry.replies = inquiry.replies.map((reply) => ({
      ...reply,
      deliveryStatus: latestStatusByMessage.get(reply.providerMessageId) || reply.deliveryStatus || "sent",
    }));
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

  await writeAdminAuditLog(req, {
    action: "inquiry_status_updated",
    entityType: "inquiry",
    entityId: inquiry._id,
    message: `Enquiry status changed to ${status}.`,
    metadata: { status, note },
  });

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

  await writeAdminAuditLog(req, {
    action: "inquiry_note_added",
    entityType: "inquiry",
    entityId: inquiry._id,
    message: "Internal enquiry note added.",
  });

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

  const emailResult = await sendEmail({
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
  inquiry.replies.push({
    message,
    subject,
    recipient: inquiry.email,
    provider: "resend",
    providerMessageId: emailResult?.id || "",
    deliveryStatus: "sent",
    sentBy: req.user._id,
    sentAt: now,
  });
  inquiry.timeline.push({
    action: "reply_sent",
    label: "Reply sent to user",
    note: subject,
    by: req.user._id,
    at: now,
  });

  await inquiry.save();

  await writeAdminAuditLog(req, {
    action: "inquiry_reply_sent",
    entityType: "inquiry",
    entityId: inquiry._id,
    message: "Admin reply sent to enquiry.",
    metadata: { subject },
  });

  const updatedInquiry = await Inquiry.findById(inquiry._id)
    .populate("assignedTo", "name email role")
    .populate("timeline.by", "name email role")
    .populate("replies.sentBy", "name email role")
    .lean();

  res.status(200).json({
    success: true,
    message: "Reply sent successfully.",
    data: { inquiry: formatInquiry(updatedInquiry) },
  });
});

export const forceDeleteAdminCandidate = asyncHandler(async (req, res) => {
  const candidate = await Candidate.findById(req.params.candidateId).populate(
    "user",
    "name email phone role status +tokenVersion deletionRequestedAt deletionScheduledAt deletionReason"
  );

  if (!candidate || !candidate.user) {
    throw new ApiError(404, "Candidate not found.");
  }

  if (candidate.user.role !== "candidate") {
    throw new ApiError(400, "Only candidate accounts can be deleted from this action.");
  }

  await assertNoOpenSupportTickets(candidate.user._id);

  await writeAdminAuditLog(req, {
    action: "candidate_force_delete_started",
    entityType: "candidate",
    entityId: candidate._id,
    message: "Candidate force-deletion and anonymization started.",
    metadata: { userId: candidate.user._id },
  });

  const now = new Date();
  candidate.user.deletionRequestedAt = candidate.user.deletionRequestedAt || now;
  candidate.user.deletionScheduledAt = now;
  candidate.user.deletionCancelledAt = undefined;
  await candidate.user.save();

  const deleted = await finalizeAccountDeletion(candidate.user._id, { now });
  if (!deleted) {
    throw new ApiError(409, "Candidate deletion could not be finalized.");
  }

  await writeAdminAuditLog(req, {
    action: "candidate_force_deleted",
    entityType: "candidate",
    entityId: candidate._id,
    message: "Candidate account force deleted and personal data anonymized.",
    metadata: {
      userId: candidate.user._id,
    },
  });

  const deletedCandidate = await Candidate.findById(candidate._id).populate(
    "user",
    "name email phone role status"
  );

  res.status(200).json({
    success: true,
    message: "Candidate account deleted and personal data anonymized immediately.",
    data: {
      candidate: deletedCandidate
        ? formatAdminCandidate(deletedCandidate.toObject())
        : { id: candidate._id, status: "deleted" },
    },
  });
});
