import slugify from "slugify";
import Candidate from "../models/Candidate.js";
import mongoose from "mongoose";
import EmploymentEndorsement from "../models/EmploymentEndorsement.js";
import Recruiter from "../models/Recruiter.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import RecruiterCandidate from "../models/RecruiterCandidate.js";
import RecruiterTransaction from "../models/RecruiterTransaction.js";
import CompanyLocation from "../models/CompanyLocation.js";
import CompanyMembership from "../models/CompanyMembership.js";
import Company from "../models/Company.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { normalizeLocale } from "../config/localeRegistry.js";
import {
  buildR2Key,
  deleteFromR2,
  getR2SignedUrl,
  uploadBufferToR2,
} from "../utils/r2Storage.js";
import { createNotification } from "../utils/createNotification.js";
import { consumeRecruiterCredit } from "../utils/consumeRecruiterCredit.js";
import { bumpCacheVersion } from "../utils/cache.js";
import {
  getSafePagination,
  getSafeSearchRegex,
} from "../utils/querySafety.js";
import { sendEmailSafely } from "../utils/sendEmail.js";
import {
  applicationStatusEmail,
  interviewScheduledEmail,
} from "../utils/emailTemplates.js";
import {
  sendApplicationStatusWhatsapp,
  sendInterviewScheduledWhatsapp,
} from "../utils/whatsappNotifications.js";
import {
  assertRecruiterCanPublishJob,
  assertRecruiterCanScheduleInterview,
  assertRecruiterScreeningQuestionLimit,
  getActiveRecruiterCreditFilter,
  getActiveRecruiterPlan,
} from "../utils/recruiterPlans.js";
import {
  normalizeGstin,
  verifyGstinLive,
} from "../utils/gstVerifyClient.js";
import {
  buildCompanyJobAccessFilter,
  membershipCan,
  membershipCanAccessJob,
  refreshCompanyActiveJobs,
  syncCompanyFromRecruiter,
} from "../utils/companyWorkspace.js";
import {
  normalizeOpportunityTitle,
  validatePublishableJob,
} from "../utils/jobPostingValidation.js";
import {
  assertApplicationTransition,
  getAllowedApplicationTransitions,
} from "../utils/applicationStateMachine.js";
import { notifyGoogleOpportunityIndex } from "../utils/googleIndexing.js";
import {
  getRequiredRecruiterProfileErrors,
  getPincodeError,
  syncRecruiterOnboardingStatus,
} from "../utils/recruiterOnboarding.js";
import { prepareOpportunityTranslations } from "../services/opportunityTranslations/service.js";
import {
  buildResponsivenessSummary,
  getApplicationResponsiveness,
} from "../utils/applicationResponsiveness.js";
import { runMongoTransaction } from "../utils/mongoTransaction.js";
import {
  APPLICATION_REJECTION_REASONS,
  JOB_CLOSURE_REASONS,
  getCandidateOutcomeMessage,
  getRemainingApplicationReason,
  normalizeCandidateMessage,
  normalizeInternalNote,
} from "../utils/hiringOutcomes.js";
import {
  FINAL_PLACEMENT_STATUSES,
  RECRUITER_JOINING_RESPONSES,
  RECRUITER_PLACEMENT_ACTIONS,
  derivePlacementStatus,
  normalizeJoiningDate,
  normalizePlacementNote,
} from "../utils/placementOutcomes.js";
import { assessJobRisk } from "../utils/trustSafety.js";
import {
  RECRUITER_INTERVIEW_ATTENDANCE_ACTIONS,
  applyInterviewSchedule,
  deriveInterviewCoordinationStatus,
  normalizeInterviewNote,
} from "../utils/interviewCoordination.js";

const allowedProfileFields = [
  "companyName",
  "industry",
  "businessType",
  "website",
  "socialLinks",
  "description",
  "contactPerson",
  "address",
];

const hiringUseCaseToAccountMode = Object.freeze({
  own_business: "normal",
  company_team: "enterprise",
  client_hiring: "agency",
});

const allowedJobFields = [
  "title",
  "canonicalRoleId",
  "titleMode",
  "customTitle",
  "category",
  "jobType",
  "workMode",
  "location",
  "salary",
  "experience",
  "openings",
  "skills",
  "tags",
  "description",
  "responsibilities",
  "requirements",
  "benefits",
  "screeningQuestions",
  "internshipDetails",
  "expiresAt",
];

const allowedScreeningQuestionTypes = new Set([
  "short_text",
  "long_text",
  "yes_no",
  "single_select",
  "multi_select",
  "number",
  "date",
]);

const recruiterApplicationStatuses = [
  "viewed",
  "under_review",
  "shortlisted",
  "interview_scheduled",
  "hired",
  "rejected",
];

const interviewModes = ["online", "in_person", "phone"];
const interviewRecommendations = ["", "strong_hire", "hire", "hold", "reject"];
const verificationDocumentTypes = new Set([
  "registration",
  "license",
  "authorization",
  "address_proof",
  "other",
]);
const MAX_OTHER_VERIFICATION_DOCUMENTS = 5;

const countOtherVerificationDocuments = (documents = []) =>
  documents.filter(
    (document) => (document?.documentType || "other") === "other"
  ).length;

const safeDownloadName = (value = "file") =>
  String(value || "file")
    .replace(/["\\\r\n]/g, "_")
    .replace(/[^\x20-\x7E]/g, "_")
    .slice(0, 180) || "file";

const fileDisposition = (mode, fileName) =>
  `${mode}; filename="${safeDownloadName(fileName)}"`;

const normalizeVerificationDocumentType = (value) => {
  const documentType = String(value || "other").trim().toLowerCase();
  return verificationDocumentTypes.has(documentType) ? documentType : "other";
};

const statusLabels = {
  applied: "Applied",
  viewed: "Viewed",
  under_review: "Under Review",
  shortlisted: "Shortlisted",
  interview_scheduled: "Interview Scheduled",
  hired: "Hired",
  rejected: "Rejected",
};

const atsPipelineStages = [
  {
    key: "applied",
    label: "Applied",
    description: "New candidates waiting for recruiter review.",
  },
  {
    key: "under_review",
    label: "Screening",
    description: "Candidates being screened for fit.",
  },
  {
    key: "shortlisted",
    label: "Shortlisted",
    description: "Profiles selected for next step.",
  },
  {
    key: "interview_scheduled",
    label: "Interview",
    description: "Candidates with interview action.",
  },
  {
    key: "hired",
    label: "Hired",
    description: "Candidates successfully hired.",
  },
  {
    key: "rejected",
    label: "Rejected",
    description: "Candidates no longer moving forward.",
  },
];

const analyticsRangeOptions = {
  "7d": { days: 7, label: "Last 7 days" },
  "30d": { days: 30, label: "Last 30 days" },
  "90d": { days: 90, label: "Last 90 days" },
  "180d": { days: 180, label: "Last 180 days" },
  "365d": { days: 365, label: "Last 12 months" },
};

const sanitizeStringArray = (items, maxItems = 30) => {
  if (!Array.isArray(items)) return [];

  return [
    ...new Set(
      items
        .filter(Boolean)
        .map((item) => String(item).trim())
        .filter(Boolean)
    ),
  ].slice(0, maxItems);
};

const normalizeScreeningQuestions = (questions) => {
  if (!Array.isArray(questions)) return [];

  return questions
    .map((question) => {
      const text = sanitizeText(question?.question, 300);
      if (!text) return null;

      const type = allowedScreeningQuestionTypes.has(question?.type)
        ? question.type
        : "short_text";
      const options = sanitizeStringArray(question?.options, 12).slice(0, 12);

      return {
        question: text,
        type,
        options:
          ["single_select", "multi_select"].includes(type) && options.length
            ? options
            : type === "yes_no"
              ? ["Yes", "No"]
              : [],
        required: Boolean(question?.required),
      };
    })
    .filter(Boolean)
    .slice(0, 15);
};

const defaultScreeningQuestionText = {
  job: [
    "How many years of relevant hospitality experience do you have?",
    "When can you join?",
    "Are you comfortable with rotational or late shifts?",
    "What is your expected salary?",
  ],
  internship: [
    "What are you currently studying or recently completed?",
    "When can you start the internship?",
    "How long are you available for this internship?",
    "Why do you want this internship?",
  ],
};

const normalizeQuestionText = (value) => String(value || "")
  .trim()
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, " ")
  .trim();

const assertUniqueScreeningQuestions = (questions, jobType) => {
  const key = jobType === "internship" ? "internship" : "job";
  const seen = new Set(defaultScreeningQuestionText[key].map(normalizeQuestionText));
  for (const question of questions || []) {
    const normalized = normalizeQuestionText(question?.question);
    if (!normalized) continue;
    if (seen.has(normalized)) {
      throw new ApiError(400, "Custom application questions must be different from the default questions and from each other.");
    }
    seen.add(normalized);
  }
};

const pickAllowedFields = (body, allowedFields) => {
  const data = {};

  allowedFields.forEach((field) => {
    if (body[field] !== undefined) data[field] = body[field];
  });

  return data;
};

const getAnalyticsRange = (value) => {
  const key = analyticsRangeOptions[value] ? value : "30d";
  const option = analyticsRangeOptions[key];
  const toDate = new Date();
  const fromDate = new Date(toDate);
  fromDate.setDate(fromDate.getDate() - option.days + 1);
  fromDate.setHours(0, 0, 0, 0);

  return {
    key,
    label: option.label,
    days: option.days,
    interval: option.days <= 45 ? "day" : "month",
    fromDate,
    toDate,
  };
};

const getDateBucketKey = (date, interval) => {
  const iso = new Date(date).toISOString();
  return interval === "month" ? iso.slice(0, 7) : iso.slice(0, 10);
};

const getDateBucketLabel = (date, interval) => {
  const formatter =
    interval === "month"
      ? new Intl.DateTimeFormat("en-IN", { month: "short", year: "2-digit" })
      : new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short" });

  return formatter.format(new Date(date));
};

const buildDateBuckets = ({ fromDate, toDate, interval }) => {
  const buckets = [];
  const cursor =
    interval === "month"
      ? new Date(fromDate.getFullYear(), fromDate.getMonth(), 1)
      : new Date(fromDate);

  while (cursor <= toDate) {
    buckets.push({
      key: getDateBucketKey(cursor, interval),
      label: getDateBucketLabel(cursor, interval),
      value: 0,
    });

    if (interval === "month") {
      cursor.setMonth(cursor.getMonth() + 1);
    } else {
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  return buckets;
};

const fillDateBuckets = (baseBuckets, rows = [], valueField = "count") => {
  const rowMap = rows.reduce((acc, row) => {
    acc[row._id] = Number(row[valueField] || 0);
    return acc;
  }, {});

  return baseBuckets.map((bucket) => ({
    ...bucket,
    value: rowMap[bucket.key] || 0,
  }));
};

const countMapFromAggregate = (rows = []) =>
  rows.reduce((acc, row) => {
    acc[row._id || "unknown"] = Number(row.count || 0);
    return acc;
  }, {});

const currencySumMapFromAggregate = (rows = []) =>
  rows.reduce((acc, row) => {
    acc[row._id || "unknown"] = {
      count: Number(row.count || 0),
      amount: Number(row.amount || 0),
    };
    return acc;
  }, {});

const safeRate = (part, total) => {
  const numerator = Number(part || 0);
  const denominator = Number(total || 0);
  if (!denominator) return 0;
  return Math.round((numerator / denominator) * 1000) / 10;
};

const normalizeHttpsUrl = (value, allowedHosts = []) => {
  if (!value) return "";
  try {
    const url = new URL(String(value).trim());
    if (url.protocol !== "https:") {
      throw new Error("HTTPS is required.");
    }
    const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
    if (
      allowedHosts.length &&
      !allowedHosts.some(
        (host) => hostname === host || hostname.endsWith(`.${host}`)
      )
    ) {
      throw new Error("Unexpected social network.");
    }
    return url.toString();
  } catch {
    throw new ApiError(400, "Enter valid HTTPS company and social links.");
  }
};

const normalizeCompanyLinks = (data) => {
  if (data.website !== undefined) {
    data.website = normalizeHttpsUrl(data.website);
  }
  if (data.socialLinks !== undefined) {
    const socialLinks = data.socialLinks || {};
    data.socialLinks = {
      linkedin: normalizeHttpsUrl(socialLinks.linkedin, ["linkedin.com"]),
      instagram: normalizeHttpsUrl(socialLinks.instagram, ["instagram.com"]),
      facebook: normalizeHttpsUrl(socialLinks.facebook, ["facebook.com"]),
      twitter: normalizeHttpsUrl(socialLinks.twitter, ["x.com", "twitter.com"]),
    };
  }
  return data;
};

const calculateRecruiterCompletion = (profile) => {
  const verification = profile.verification || {};
  const gstLookup = verification.gstLookup || {};
  const contact = profile.contactPerson || {};
  const address = profile.address || {};
  const verificationAddress = verification.address || {};
  const instagram = profile.socialLinks?.instagram || verification.socialLinks?.instagram;
  const hasValue = (value) => Boolean(String(value || "").trim());
  let score = 0;

  if (hasValue(profile.companyName || verification.companyName || gstLookup.tradeName)) score += 10;
  if (hasValue(verification.companyLegalName || gstLookup.legalName)) score += 10;
  if (hasValue(verification.registrationNumber || gstLookup.gstin)) score += 10;
  if (hasValue(profile.description)) score += 10;
  if (hasValue(contact.name || profile.user?.name)) score += 10;
  if (hasValue(contact.email || profile.user?.email)) score += 5;
  if (profile.user?.emailOtpVerified) score += 5;
  if (hasValue(contact.phone || profile.user?.phone)) score += 10;
  if (hasValue(contact.designation || verification.designation)) score += 5;
  if (hasValue(address.line1 || verificationAddress.line1)) score += 2;
  if (hasValue(address.city || verificationAddress.city)) score += 2;
  if (hasValue(address.state || verificationAddress.state)) score += 2;
  if (hasValue(address.country || verificationAddress.country)) score += 2;
  if (hasValue(address.pincode || verificationAddress.pincode)) score += 2;
  if (hasValue(profile.companyLogo?.url)) score += 5;
  if (hasValue(profile.website || verification.website)) score += 5;
  if (hasValue(instagram)) score += 5;

  return score;
};

const assertRecruiterCanEditVerification = (recruiter) => {
  if (
    recruiter.verification?.status === "verified" &&
    !recruiter.verification?.updateAllowed
  ) {
    throw new ApiError(
      403,
      "Your verified details are locked. Contact KitchenJobs to request an update.",
      { code: "VERIFICATION_UPDATE_NOT_ALLOWED" }
    );
  }
};

const extractIndianPincode = (address = "") =>
  String(address).match(/\b[1-9][0-9]{5}\b/)?.[0] || "";

const syncGstDetailsToRecruiter = (recruiter, gstDetails) => {
  const companyName = gstDetails.tradeName || gstDetails.legalName;
  const pincode = extractIndianPincode(gstDetails.address);

  recruiter.companyName = companyName;
  recruiter.companySlug = slugify(companyName, {
    lower: true,
    strict: true,
    trim: true,
  });
  recruiter.address.line1 = gstDetails.address || recruiter.address.line1;
  recruiter.address.state = gstDetails.state || recruiter.address.state;
  recruiter.address.country = "India";
  recruiter.address.pincode = pincode || recruiter.address.pincode;
  recruiter.profileCompletion = calculateRecruiterCompletion(recruiter);
};

const getOrCreateRecruiter = async (user) => {
  let recruiter = await Recruiter.findOne({ user: user._id }).populate(
    "user",
    "name email phone role avatar isEmailVerified emailOtpVerified isPhoneVerified"
  );

  if (!recruiter) {
    recruiter = await Recruiter.create({
      user: user._id,
      contactPerson: {
        name: user.name,
        email: user.email,
        phone: user.phone,
      },
    });
    recruiter = await recruiter.populate("user", "name email phone role avatar authProvider hasLocalPassword isEmailVerified emailOtpVerified isPhoneVerified");
  }

  const currentCompletion = calculateRecruiterCompletion(recruiter);
  const onboardingStatus = syncRecruiterOnboardingStatus(recruiter);
  if (recruiter.profileCompletion !== currentCompletion || onboardingStatus.changed) {
    recruiter.profileCompletion = currentCompletion;
    await recruiter.save();
  }

  if (!recruiter.company) {
    await syncCompanyFromRecruiter(recruiter, user);
  }

  return recruiter;
};

const buildCompanySnapshot = (recruiter) => ({
  name: recruiter.companyName || recruiter.user?.name || "KitchenJobs Employer",
  logo: recruiter.companyLogo?.url,
  rating: recruiter.rating || 0,
  reviewsCount: recruiter.reviewsCount || 0,
  description: recruiter.description,
  industry: recruiter.industry,
  website: recruiter.website,
  socialLinks: recruiter.socialLinks,
});

const buildCanonicalCompanySnapshot = (company, recruiter) => ({
  name: company?.name || recruiter.companyName || recruiter.user?.name || "KitchenJobs Employer",
  logo: company?.logo?.url || recruiter.companyLogo?.url,
  rating: company?.metrics?.rating || recruiter.rating || 0,
  reviewsCount: company?.metrics?.reviewsCount || recruiter.reviewsCount || 0,
  description: company?.description || recruiter.description,
  industry: company?.industry || recruiter.industry,
  website: company?.website || recruiter.website,
  socialLinks: company?.socialLinks || recruiter.socialLinks,
});

const getEntitlementRecruiter = async (recruiter) => {
  if (!recruiter?.company) return recruiter;
  const company = await Company.findById(recruiter.company).select("accountMode legacyRecruiter").lean();
  if (!company || company.accountMode === "normal" || !company.legacyRecruiter || String(company.legacyRecruiter) === String(recruiter._id)) return recruiter;
  return (await Recruiter.findById(company.legacyRecruiter)) || recruiter;
};

const requireActiveCompanyPermission = async (recruiter, userId, permission) => {
  if (!recruiter?.company) {
    throw new ApiError(403, "An active company workspace is required.");
  }
  const membership = await CompanyMembership.findOne({
    company: recruiter.company,
    user: userId,
    status: "active",
  });
  if (!membershipCan(membership, permission)) {
    throw new ApiError(
      403,
      "Your active company role does not allow updating the company profile."
    );
  }
  return membership;
};

const normalizeJobData = (data) => {
  const jobData = { ...data };

  const titleCase = (value) =>
    String(value || "")
      .trim()
      .toLowerCase()
      .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());

  if (jobData.skills) jobData.skills = sanitizeStringArray(jobData.skills, 40).map(titleCase);
  if (jobData.tags) jobData.tags = sanitizeStringArray(jobData.tags, 20).map(titleCase);
  if (jobData.responsibilities) {
    jobData.responsibilities = sanitizeStringArray(jobData.responsibilities, 30);
  }
  if (jobData.requirements) {
    jobData.requirements = sanitizeStringArray(jobData.requirements, 30);
  }
  if (jobData.benefits) {
    jobData.benefits = sanitizeStringArray(jobData.benefits, 30);
  }
  if (jobData.screeningQuestions) {
    jobData.screeningQuestions = normalizeScreeningQuestions(
      jobData.screeningQuestions
    );
  }
  if (jobData.internshipDetails) {
    jobData.internshipDetails = {
      ...jobData.internshipDetails,
      learningOutcomes: sanitizeStringArray(
        jobData.internshipDetails.learningOutcomes,
        20
      ),
    };
  }

  return jobData;
};

const ensureRecruiterOwnsJob = async (
  jobId,
  recruiterId,
  requiredPermissions = "job:manage"
) => {
  const job = await Job.findById(jobId);

  if (!job) {
    throw new ApiError(404, "Job not found.");
  }

  if (job.companyId) {
    const membership = await CompanyMembership.findOne({
      company: job.companyId,
      user: recruiterId,
      status: "active",
    });
    if (!membershipCanAccessJob(membership, job, requiredPermissions)) {
      throw new ApiError(404, "Job not found.");
    }
  } else if (String(job.postedBy) !== String(recruiterId)) {
    throw new ApiError(404, "Job not found.");
  }

  return job;
};

const getRecruiterApplicationOrThrow = async (
  applicationId,
  recruiterId,
  requiredPermissions = "application:view"
) => {
  const application = await Application.findById(applicationId).populate("candidate");

  if (!application) {
    throw new ApiError(404, "Application not found.");
  }

  const job = await Job.findById(application.job)
    .select("companyId outletId postedBy")
    .lean();
  if (job?.companyId) {
    const membership = await CompanyMembership.findOne({
      company: job.companyId,
      user: recruiterId,
      status: "active",
    });
    if (!membershipCanAccessJob(membership, job, requiredPermissions)) {
      throw new ApiError(404, "Application not found.");
    }
  } else if (String(application.recruiter) !== String(recruiterId)) {
    throw new ApiError(404, "Application not found.");
  }

  return application;
};

const buildLegacyRecruiterJobFilter = (userId) => ({
  postedBy: userId,
  $or: [{ companyId: null }, { companyId: { $exists: false } }],
});

const buildApplicationCounts = async (jobId) => {
  const counts = await Application.aggregate([
    { $match: { job: jobId } },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
      },
    },
  ]);

  const countMap = counts.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});

  return {
    received: Object.values(countMap).reduce((sum, count) => sum + count, 0),
    applied: countMap.applied || 0,
    viewed: countMap.viewed || 0,
    underReview: countMap.under_review || 0,
    shortlisted: countMap.shortlisted || 0,
    interviews: countMap.interview_scheduled || 0,
    hired: countMap.hired || 0,
    rejected: countMap.rejected || 0,
  };
};

const formatRecruiterApplication = (application) => ({
  id: application._id,
  status: application.status,
  statusLabel: statusLabels[application.status] || application.status,
  appliedAt: application.appliedAt,
  coverNote: application.coverNote,
  candidate: {
    name: application.candidateSnapshot.name,
    email: application.candidateSnapshot.email,
    phone: application.candidateSnapshot.phone,
    headline: application.candidateSnapshot.headline,
    currentCity: application.candidateSnapshot.currentCity,
    totalExperienceMonths: application.candidateSnapshot.totalExperienceMonths,
    skills: application.candidateSnapshot.skills || [],
  },
  resume: {
    hasResume: Boolean(
      application.resumeSnapshot?.publicId || application.resumeSnapshot?.url
    ),
    originalName: application.resumeSnapshot?.originalName || "",
    fileType: application.resumeSnapshot?.fileType || "",
    size: application.resumeSnapshot?.size || 0,
    uploadedAt: application.resumeSnapshot?.uploadedAt || null,
    aiAssisted: Boolean(application.resumeSnapshot?.aiAssisted),
  },
  screeningAnswers: application.screeningAnswers || [],
  job: application.jobSnapshot,
  recruiterActivity: application.recruiterActivity,
  interview: application.interview,
  timeline: application.timeline,
  recruiterDecision: application.recruiterDecision,
  placementOutcome: application.placementOutcome,
  allowedNextStatuses: getAllowedApplicationTransitions(application.status),
});

const formatRecruiterApplicationDetail = (application) => {
  const formattedApplication = formatRecruiterApplication(application);
  const candidate = application.candidate;

  if (!candidate || typeof candidate === "string") {
    return formattedApplication;
  }

  return {
    ...formattedApplication,
    candidate: {
      ...formattedApplication.candidate,
      bio: candidate.bio,
      country: candidate.country,
      languages: candidate.languages || [],
      languageProficiencies: candidate.languageProficiencies || [],
      englishLevel: candidate.englishLevel,
      hospitalityDepartments: candidate.hospitalityDepartments || [],
      cuisineSpecializations: candidate.cuisineSpecializations || [],
      certificates: candidate.certificates || [],
      certifications: candidate.certifications || [],
      projects: candidate.projects || [],
      workSamples: candidate.workSamples || [],
      achievements: candidate.achievements || [],
      education: candidate.education || [],
      experience: (candidate.experience || []).filter((item) => item?.title || item?.company),
      jobPreferences: candidate.jobPreferences || {},
    },
  };
};

const formatRecentRecruiterJob = (job) => ({
  id: job._id,
  slug: job.slug,
  title: job.title,
  status: job.status,
  views: job.views,
  applicationsCount: job.applicationsCount,
  location: job.location?.city,
  jobType: job.jobType,
  publishedAt: job.publishedAt,
  createdAt: job.createdAt,
});

const formatRecentRecruiterApplication = (application) => ({
  id: application._id,
  status: application.status,
  candidateName: application.candidateSnapshot?.name,
  candidateCity: application.candidateSnapshot?.currentCity,
  jobTitle: application.jobSnapshot?.title,
  appliedAt: application.appliedAt,
});

const formatRecruiterInterview = (application) => ({
  id: application._id,
  status: application.status,
  statusLabel: statusLabels[application.status] || application.status,
  appliedAt: application.appliedAt,
  candidate: {
    name: application.candidateSnapshot?.name,
    email: application.candidateSnapshot?.email,
    phone: application.candidateSnapshot?.phone,
    headline: application.candidateSnapshot?.headline,
    currentCity: application.candidateSnapshot?.currentCity,
    totalExperienceMonths: application.candidateSnapshot?.totalExperienceMonths,
    skills: application.candidateSnapshot?.skills || [],
  },
  job: application.jobSnapshot,
  interview: application.interview ? {
    ...application.interview,
    coordinationStatus: application.interview.coordinationStatus || deriveInterviewCoordinationStatus(application.interview),
  } : null,
  recruiterActivity: application.recruiterActivity,
});

const sanitizeText = (value, maxLength = 500) =>
  String(value || "").trim().slice(0, maxLength);

const normalizeInterviewPayload = (payload = {}) => {
  const mode = interviewModes.includes(payload.mode) ? payload.mode : "online";
  const scheduledAt = payload.scheduledAt ? new Date(payload.scheduledAt) : null;

  if (!scheduledAt || Number.isNaN(scheduledAt.getTime())) {
    throw new ApiError(400, "Choose a valid interview date and time.");
  }

  return {
    scheduledAt,
    mode,
    location: sanitizeText(payload.location, 300),
    meetingLink: sanitizeText(payload.meetingLink, 500),
    notes: sanitizeText(payload.notes, 1000),
    contactName: sanitizeText(payload.contactName, 120),
    contactInstructions: sanitizeText(payload.contactInstructions, 500),
  };
};

const tokenizeForMatch = (values = []) =>
  [
    ...new Set(
      values
        .flat()
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .map((item) => item.trim())
        .filter((item) => item.length >= 3)
    ),
  ];

const debitRecruiterPlanCredit = async ({
  recruiterId,
  field,
  emptyMessage,
}) => {
  const recruiter = await Recruiter.findById(recruiterId);
  if (!recruiter) throw new ApiError(404, "Recruiter profile not found.");

  const currentValue = Number(recruiter.plan?.[field] || 0);
  if (currentValue <= 0) {
    throw new ApiError(402, emptyMessage);
  }

  const updatedRecruiter = await Recruiter.findOneAndUpdate(
    {
      _id: recruiterId,
      ...getActiveRecruiterCreditFilter(field),
    },
    { $inc: { [`plan.${field}`]: -1 } },
    { returnDocument: "after" }
  );

  if (!updatedRecruiter) {
    throw new ApiError(402, emptyMessage);
  }

  return updatedRecruiter;
};

const buildCandidateMatchInsight = ({ job, application }) => {
  const candidateProfile = application.candidate?.skills ? application.candidate : {};
  const candidate = { ...(application.candidateSnapshot || {}), ...candidateProfile };
  const candidateSkills = candidate.skills || [];
  const jobSkillTokens = tokenizeForMatch([job?.skills || [], job?.tags || [], job?.requirements || []]);
  const candidateSkillTokens = tokenizeForMatch([candidateSkills, candidate.cuisineSpecializations || [], candidate.hospitalityDepartments || [], candidate.certificates || []]);
  const matchedTokens = jobSkillTokens.filter((token) => candidateSkillTokens.includes(token));
  const missingTokens = jobSkillTokens.filter((token) => !candidateSkillTokens.includes(token));
  const skillsScore = jobSkillTokens.length ? Math.round((matchedTokens.length / jobSkillTokens.length) * 30) : 15;

  const jobRoleTokens = tokenizeForMatch([
    job?.canonicalRoleName,
    job?.canonicalRoleKey,
    job?.title,
    job?.category,
  ]);
  const candidateRoleTokens = tokenizeForMatch([candidate.headline, candidate.jobPreferences?.preferredRoles || [], candidate.experience?.map((item) => item.title) || []]);
  const roleMatches = jobRoleTokens.filter((token) => candidateRoleTokens.includes(token));
  const roleScore = jobRoleTokens.length ? Math.round((roleMatches.length / jobRoleTokens.length) * 15) : 8;

  const experienceMonths = Number(candidate.totalExperienceMonths || 0);
  const requiredExperienceMonths = Number(job?.experience?.min || 0) * 12;
  const experienceScore =
    !requiredExperienceMonths || experienceMonths >= requiredExperienceMonths
      ? 10
      : Math.max(2, Math.round((experienceMonths / requiredExperienceMonths) * 10));

  const jobCity = String(job?.location?.city || "").trim().toLowerCase();
  const candidateCities = [candidate.currentCity, ...(candidate.jobPreferences?.preferredLocations || [])].map((value) => String(value || "").trim().toLowerCase());
  const locationScore = !jobCity || candidateCities.includes(jobCity)
    ? 10
    : candidate.jobPreferences?.willingToRelocate ? 6 : 0;

  const salaryMultiplier = job?.salary?.period === "yearly" ? 1 : job?.salary?.period === "monthly" ? 12 : 365;
  const expectedMultiplier = candidate.jobPreferences?.salaryPeriod === "yearly" ? 1 : 12;
  const offeredMin = Number(job?.salary?.min || 0) * salaryMultiplier;
  const offeredMax = Number(job?.salary?.max || 0) * salaryMultiplier;
  const expectedMin = Number(candidate.jobPreferences?.expectedSalaryMin || 0) * expectedMultiplier;
  const expectedMax = Number(candidate.jobPreferences?.expectedSalaryMax || 0) * expectedMultiplier;
  const hasSalaryData = Boolean((offeredMin || offeredMax) && (expectedMin || expectedMax));
  const salaryOverlap = !hasSalaryData || (offeredMax >= expectedMin && (!expectedMax || offeredMin <= expectedMax));
  const salaryScore = hasSalaryData ? (salaryOverlap ? 8 : 0) : 4;

  const availableFrom = candidate.jobPreferences?.availableFrom ? new Date(candidate.jobPreferences.availableFrom) : null;
  const availabilityScore = candidate.jobPreferences?.availabilityStatus === "not_looking"
    ? 0
    : !availableFrom || availableFrom <= new Date(Date.now() + 30 * 86400000) ? 8 : 4;
  const requiredQuestions = (job?.screeningQuestions || []).filter((question) => question.required);
  const answeredQuestions = (application.screeningAnswers || []).filter((answer) => answer.answer !== "" && answer.answer !== null && answer.answer !== undefined);
  const screeningScore = requiredQuestions.length ? Math.round(Math.min(answeredQuestions.length / requiredQuestions.length, 1) * 4) : 4;
  const certificationTokens = tokenizeForMatch([candidate.certificates || []]);
  const certificationScore = jobSkillTokens.some((token) => certificationTokens.includes(token)) ? 6 : certificationTokens.length ? 3 : 0;
  const profileScore = Math.round(Math.min(Number(candidate.profileCompletion || 50), 100) * 0.05);
  const activityAgeDays = candidate.updatedAt ? (Date.now() - new Date(candidate.updatedAt).getTime()) / 86400000 : 180;
  const activityScore = activityAgeDays <= 30 ? 4 : activityAgeDays <= 90 ? 2 : 0;
  const matchScore = Math.min(100, Math.max(5, skillsScore + roleScore + experienceScore + locationScore + salaryScore + availabilityScore + certificationScore + profileScore + activityScore + screeningScore));
  const confidenceInputs = [jobSkillTokens.length > 0, Boolean(candidate.headline), Boolean(candidate.totalExperienceMonths), Boolean(candidate.currentCity), Boolean(candidate.jobPreferences), Boolean(application.resumeSnapshot?.url)];
  const confidenceRatio = confidenceInputs.filter(Boolean).length / confidenceInputs.length;
  const displayMatches = matchedTokens.slice(0, 8);
  const displayGaps = missingTokens.slice(0, 8);

  return {
    matchScore,
    confidence: confidenceRatio >= 0.75 ? "high" : confidenceRatio >= 0.45 ? "medium" : "low",
    scoreBreakdown: {
      skills: skillsScore,
      role: roleScore,
      experience: experienceScore,
      location: locationScore,
      salary: salaryScore,
      availability: availabilityScore,
      certifications: certificationScore,
      profileQuality: profileScore,
      recentActivity: activityScore,
      screening: screeningScore,
    },
    resumeSummary: `${candidate.name || "This candidate"} is a ${candidate.headline || "hospitality candidate"} with ${Math.max(
      Math.round(experienceMonths / 12),
      0
    )} year(s) of relevant experience and ${candidateSkills.length} listed skill(s).`,
    strengths: displayMatches.length
      ? displayMatches.map((token) => `Matches ${token.replace(/_/g, " ")} requirement`)
      : ["Profile has basic hospitality fit based on application details."],
    skillGaps: displayGaps.length
      ? displayGaps.map((token) => token.replace(/_/g, " "))
      : ["No major skill gap detected from the available job data."],
    rankingReasons: [
      `${displayMatches.length} relevant skill match(es) found.`,
      application.resumeSnapshot?.url
        ? "Resume is available; it increases match confidence but not suitability points."
        : "Resume is not attached, so confidence is lower without reducing suitability points.",
      locationScore >= 6 ? "Location or relocation preference is compatible." : "Location preference may not match this workplace.",
      salaryOverlap ? "Available salary information is compatible." : "Candidate salary expectation may be outside the offered range.",
      experienceMonths >= requiredExperienceMonths
        ? "Experience meets or exceeds the role requirement."
        : "Experience may be below the preferred requirement.",
    ],
    suggestedQuestions: [
      `Tell us about your most relevant experience for ${job?.title || "this role"}.`,
      "Which kitchen/hospitality tools, cuisines, or service workflows are you strongest in?",
      "What is your joining availability and preferred shift pattern?",
    ],
  };
};

const debitInterviewCreditIfNeeded = async ({ application, recruiterUser }) => {
  const shouldConsumeInterviewCredit =
    application.status !== "interview_scheduled" &&
    !application.interview?.scheduledAt;

  if (!shouldConsumeInterviewCredit) return null;

  const recruiterForInterview = await getOrCreateRecruiter(recruiterUser);
  const entitlementRecruiter = await getEntitlementRecruiter(recruiterForInterview);
  const { entitlements } = assertRecruiterCanScheduleInterview(entitlementRecruiter);

  if (entitlements.interviewCredits === Number.POSITIVE_INFINITY) {
    return null;
  }

  const creditUpdate = await Recruiter.findOneAndUpdate(
    {
      _id: entitlementRecruiter._id,
      ...getActiveRecruiterCreditFilter("interviewCredits"),
    },
    { $inc: { "plan.interviewCredits": -1 } },
    { returnDocument: "after" }
  );

  if (!creditUpdate) {
    throw new ApiError(
      402,
      "You do not have interview scheduling credits left. Upgrade your recruiter plan to schedule more interviews."
    );
  }

  return entitlementRecruiter;
};

export const getMyRecruiterProfile = asyncHandler(async (req, res) => {
  const recruiter = await getOrCreateRecruiter(req.user);
  const entitlementRecruiter = await getEntitlementRecruiter(recruiter);
  const recruiterData = recruiter.toObject();
  recruiterData.plan = getActiveRecruiterPlan(
    entitlementRecruiter.plan?.toObject?.() || entitlementRecruiter.plan
  );

  res.status(200).json({
    success: true,
    data: { recruiter: recruiterData },
  });
});

export const updateMyRecruiterProfile = asyncHandler(async (req, res) => {
  const currentRecruiter = await getOrCreateRecruiter(req.user);
  await requireActiveCompanyPermission(
    currentRecruiter,
    req.user._id,
    "company:update"
  );
  const updateData = normalizeCompanyLinks(
    pickAllowedFields(req.body, allowedProfileFields)
  );

  if (updateData.contactPerson) {
    updateData.contactPerson = {
      ...(currentRecruiter.contactPerson?.toObject?.() || currentRecruiter.contactPerson || {}),
      ...updateData.contactPerson,
      email: currentRecruiter.contactPerson?.email || req.user.email,
      phone: currentRecruiter.contactPerson?.phone || req.user.phone,
    };
  }

  if (updateData.companyName) {
    updateData.companySlug = slugify(updateData.companyName, {
      lower: true,
      strict: true,
      trim: true,
    });
  }

  const profileCandidate = {
    ...currentRecruiter.toObject(),
    ...updateData,
    contactPerson: updateData.contactPerson || currentRecruiter.contactPerson,
    address: updateData.address || currentRecruiter.address,
  };
  const requiredProfileErrors = getRequiredRecruiterProfileErrors(profileCandidate);
  if (Object.keys(requiredProfileErrors).length) {
    throw new ApiError(400, "Complete the required recruiter profile fields.", {
      code: "VALIDATION_FAILED",
      fieldErrors: requiredProfileErrors,
    });
  }

  let recruiter = await Recruiter.findOneAndUpdate(
    { user: req.user._id },
    { $set: updateData },
    { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).populate("user", "name email phone role avatar");

  recruiter.profileCompletion = calculateRecruiterCompletion(recruiter);
  syncRecruiterOnboardingStatus(recruiter);
  await recruiter.save();
  const company = await syncCompanyFromRecruiter(recruiter, req.user);

  await Job.updateMany(
    { $or: [{ postedBy: req.user._id }, { companyId: company._id }] },
    {
      $set: {
        "company.name": recruiter.companyName,
        "company.description": recruiter.description,
        "company.industry": recruiter.industry,
        "company.website": recruiter.website,
        "company.socialLinks": recruiter.socialLinks,
      },
    }
  );
  await bumpCacheVersion("jobs");

  res.status(200).json({
    success: true,
    message: "Recruiter profile updated successfully.",
    data: { recruiter },
  });
});

export const uploadRecruiterCompanyLogo = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, "Company logo file is required.");
  }

  const recruiter = await getOrCreateRecruiter(req.user);
  await requireActiveCompanyPermission(recruiter, req.user._id, "company:update");
  const oldLogoKey = recruiter.companyLogo?.key;

  const key = buildR2Key({
    folder: "recruiters/company-logos",
    ownerId: recruiter._id,
    originalName: req.file.originalname,
  });

  const uploadedFile = await uploadBufferToR2({
    key,
    buffer: req.file.buffer,
    contentType: req.file.mimetype,
    isPublic: true,
    cacheControl: "public, max-age=31536000, immutable",
    metadata: {
      recruiterId: String(recruiter._id),
      userId: String(req.user._id),
      originalName: req.file.originalname,
      securityScan: req.file.securityScan || "unknown",
    },
  });

  if (oldLogoKey) {
    await deleteFromR2(oldLogoKey, { isPublic: true });
  }

  const logoUrl = uploadedFile.url;

  recruiter.companyLogo = {
    url: logoUrl,
    key: uploadedFile.key,
  };
  recruiter.profileCompletion = calculateRecruiterCompletion(recruiter);
  await recruiter.save();
  const company = await syncCompanyFromRecruiter(recruiter, req.user);

  const companyJobFilter = {
    $or: [{ postedBy: req.user._id }, { companyId: company._id }],
  };
  const companyJobIds = await Job.distinct("_id", companyJobFilter);

  await Job.updateMany(
    companyJobFilter,
    {
      $set: {
        "company.logo": logoUrl,
      },
    }
  );
  if (companyJobIds.length) {
    await Application.updateMany(
      { job: { $in: companyJobIds } },
      { $set: { "jobSnapshot.companyLogo": logoUrl } }
    );
  }
  await bumpCacheVersion("jobs");

  res.status(200).json({
    success: true,
    message: "Company logo uploaded successfully.",
    data: {
      companyLogo: recruiter.companyLogo,
      profileCompletion: recruiter.profileCompletion,
    },
  });
});

export const deleteRecruiterCompanyLogo = asyncHandler(async (req, res) => {
  const recruiter = await getOrCreateRecruiter(req.user);
  await requireActiveCompanyPermission(recruiter, req.user._id, "company:update");

  if (recruiter.companyLogo?.key) {
    await deleteFromR2(recruiter.companyLogo.key, { isPublic: true });
  }

  recruiter.companyLogo = {};
  recruiter.profileCompletion = calculateRecruiterCompletion(recruiter);
  await recruiter.save();
  const company = await syncCompanyFromRecruiter(recruiter, req.user);

  const companyJobFilter = {
    $or: [{ postedBy: req.user._id }, { companyId: company._id }],
  };
  const companyJobIds = await Job.distinct("_id", companyJobFilter);

  await Job.updateMany(
    companyJobFilter,
    {
      $unset: {
        "company.logo": "",
      },
    }
  );
  if (companyJobIds.length) {
    await Application.updateMany(
      { job: { $in: companyJobIds } },
      { $unset: { "jobSnapshot.companyLogo": "" } }
    );
  }
  await bumpCacheVersion("jobs");

  res.status(200).json({
    success: true,
    message: "Company logo removed successfully.",
    data: {
      profileCompletion: recruiter.profileCompletion,
    },
  });
});

export const getRecruiterVerification = asyncHandler(async (req, res) => {
  const recruiter = await getOrCreateRecruiter(req.user);
  const verification = recruiter.verification.toObject();
  verification.documents = await Promise.all(
    verification.documents.map(async (document) => ({
      ...document,
      url: undefined,
      signedUrl: document.key
        ? await getR2SignedUrl(document.key, 60 * 10, {
            access: "private",
            responseContentDisposition: fileDisposition(
              "inline",
              document.originalName || "verification-document"
            ),
            responseContentType: document.fileType || undefined,
          })
        : "",
    }))
  );

  res.status(200).json({
    success: true,
    data: {
      verification,
      recruiter: {
        website: recruiter.website,
        socialLinks: recruiter.socialLinks,
      },
    },
  });
});

export const verifyRecruiterGstin = asyncHandler(async (req, res) => {
  const recruiter = await getOrCreateRecruiter(req.user);
  assertRecruiterCanEditVerification(recruiter);
  const gstin = normalizeGstin(req.body?.gstin);
  const existingLookup = recruiter.verification?.gstLookup;
  const existingVerifiedAt = existingLookup?.verifiedAt
    ? new Date(existingLookup.verifiedAt).getTime()
    : 0;
  const localCacheMs = Number(
    process.env.GSTVERIFY_LOCAL_CACHE_MS || 30 * 24 * 60 * 60 * 1000
  );
  const canUseLocalResult =
    existingLookup?.gstin === gstin &&
    existingVerifiedAt > 0 &&
    Date.now() - existingVerifiedAt < localCacheMs;

  let gstDetails;
  let source = "live";

  if (canUseLocalResult) {
    gstDetails = existingLookup.toObject
      ? existingLookup.toObject()
      : existingLookup;
    source = "kitchenjobs_cache";
  } else {
    gstDetails = await verifyGstinLive(gstin);
  }

  if (String(gstDetails.status).trim().toLowerCase() !== "active") {
    throw new ApiError(400, `This GSTIN is ${gstDetails.status || "not active"}.`, {
      code: "GSTIN_NOT_ACTIVE",
    });
  }

  const previousGstin = recruiter.verification?.gstLookup?.gstin;
  const verifiedAt = canUseLocalResult
    ? recruiter.verification.gstLookup.verifiedAt
    : new Date();
  const pincode = extractIndianPincode(gstDetails.address);

  recruiter.verification.gstLookup = {
    provider: "gstverify",
    gstin: gstDetails.gstin,
    legalName: gstDetails.legalName,
    tradeName: gstDetails.tradeName,
    status: gstDetails.status,
    constitution: gstDetails.constitution,
    taxpayerType: gstDetails.taxpayerType,
    registrationDate: gstDetails.registrationDate,
    state: gstDetails.state,
    pan: gstDetails.pan,
    address: gstDetails.address,
    natureOfBusiness: gstDetails.natureOfBusiness || [],
    providerCached: Boolean(gstDetails.cached),
    verifiedAt,
  };
  recruiter.verification.verificationMethod = "gstin";
  recruiter.verification.companyName =
    gstDetails.tradeName || gstDetails.legalName;
  recruiter.verification.companyLegalName = gstDetails.legalName;
  recruiter.verification.registrationNumber = gstDetails.gstin;
  recruiter.verification.address.line1 =
    gstDetails.address || recruiter.verification.address.line1;
  recruiter.verification.address.state =
    gstDetails.state || recruiter.verification.address.state;
  recruiter.verification.address.country = "India";
  recruiter.verification.address.countryCode = "IN";
  recruiter.verification.address.pincode =
    pincode || recruiter.verification.address.pincode;

  if (previousGstin && previousGstin !== gstDetails.gstin) {
    recruiter.verification.status = "not_started";
    recruiter.verification.submittedAt = undefined;
    recruiter.verification.verifiedAt = undefined;
    recruiter.verification.rejectionReason = undefined;
  }

  syncGstDetailsToRecruiter(recruiter, gstDetails);
  await recruiter.save();

  await Job.updateMany(
    { postedBy: req.user._id },
    { $set: { "company.name": recruiter.companyName } }
  );

  res.status(200).json({
    success: true,
    message:
      source === "live"
        ? "GSTIN verified with live GST data."
        : "GSTIN loaded from the recent KitchenJobs verification.",
    data: {
      gst: recruiter.verification.gstLookup,
      verification: recruiter.verification,
      recruiter: {
        companyName: recruiter.companyName,
        address: recruiter.address,
        profileCompletion: recruiter.profileCompletion,
      },
      source,
    },
  });
});

export const uploadRecruiterVerificationDocument = asyncHandler(
  async (req, res) => {
    if (!req.file) {
      throw new ApiError(400, "Verification document is required.");
    }

    const recruiter = await getOrCreateRecruiter(req.user);
    assertRecruiterCanEditVerification(recruiter);
    const documentType = normalizeVerificationDocumentType(req.body?.documentType);

    if (
      documentType === "other" &&
      countOtherVerificationDocuments(recruiter.verification?.documents) >=
        MAX_OTHER_VERIFICATION_DOCUMENTS
    ) {
      throw new ApiError(
        400,
        `You can upload a maximum of ${MAX_OTHER_VERIFICATION_DOCUMENTS} other documents. Delete an existing other document before uploading another.`,
        {
          code: "OTHER_DOCUMENT_LIMIT_REACHED",
          fieldErrors: {
            otherDocuments: `Maximum ${MAX_OTHER_VERIFICATION_DOCUMENTS} other documents allowed.`,
          },
        }
      );
    }

    const key = buildR2Key({
      folder: "recruiters/verification",
      ownerId: recruiter._id,
      originalName: req.file.originalname,
    });

    const uploadedFile = await uploadBufferToR2({
      key,
      buffer: req.file.buffer,
      contentType: req.file.mimetype,
      contentDisposition: `attachment; filename="${req.file.originalname}"`,
      metadata: {
        recruiterId: String(recruiter._id),
        userId: String(req.user._id),
        originalName: req.file.originalname,
        securityScan: req.file.securityScan || "unknown",
        documentType,
      },
    });

    const signedUrl = await getR2SignedUrl(uploadedFile.key, 60 * 10, {
      access: "private",
      responseContentDisposition: fileDisposition(
        "inline",
        req.file.originalname
      ),
      responseContentType: req.file.mimetype,
    });

    const document = {
      _id: new mongoose.Types.ObjectId(),
      url: "",
      key: uploadedFile.key,
      documentType,
      originalName: req.file.originalname,
      fileType: req.file.mimetype,
      size: req.file.size,
      uploadedAt: new Date(),
    };

    const updateFilter = { _id: recruiter._id };
    if (documentType === "other") {
      updateFilter.$expr = {
        $lt: [
          {
            $size: {
              $filter: {
                input: { $ifNull: ["$verification.documents", []] },
                as: "document",
                cond: {
                  $eq: [
                    { $ifNull: ["$$document.documentType", "other"] },
                    "other",
                  ],
                },
              },
            },
          },
          MAX_OTHER_VERIFICATION_DOCUMENTS,
        ],
      };
    }

    const updatedRecruiter = await Recruiter.findOneAndUpdate(
      updateFilter,
      { $push: { "verification.documents": document } },
      { returnDocument: "after", runValidators: true }
    );

    if (!updatedRecruiter) {
      await deleteFromR2(uploadedFile.key).catch(() => {});
      throw new ApiError(
        409,
        `You can upload a maximum of ${MAX_OTHER_VERIFICATION_DOCUMENTS} other documents. Delete an existing other document before uploading another.`,
        {
          code: "OTHER_DOCUMENT_LIMIT_REACHED",
          fieldErrors: {
            otherDocuments: `Maximum ${MAX_OTHER_VERIFICATION_DOCUMENTS} other documents allowed.`,
          },
        }
      );
    }

    res.status(200).json({
      success: true,
      message: "Verification document uploaded successfully.",
      data: {
        document: {
          ...document,
          signedUrl,
        },
      },
    });
  }
);

export const deleteRecruiterVerificationDocument = asyncHandler(
  async (req, res) => {
    const recruiter = await getOrCreateRecruiter(req.user);
    assertRecruiterCanEditVerification(recruiter);
    const document = recruiter.verification.documents.id(req.params.documentId);

    if (!document) {
      throw new ApiError(404, "Verification document not found.");
    }

    if (document.key) {
      await deleteFromR2(document.key);
    }

    document.deleteOne();
    await recruiter.save();

    res.status(200).json({
      success: true,
      message: "Verification document deleted successfully.",
    });
  }
);

export const submitRecruiterVerification = asyncHandler(async (req, res) => {
  const recruiter = await getOrCreateRecruiter(req.user);
  assertRecruiterCanEditVerification(recruiter);
  const otherDocumentCount = countOtherVerificationDocuments(
    recruiter.verification?.documents
  );
  if (otherDocumentCount > MAX_OTHER_VERIFICATION_DOCUMENTS) {
    throw new ApiError(
      400,
      `Keep no more than ${MAX_OTHER_VERIFICATION_DOCUMENTS} other documents before submitting verification.`,
      {
        code: "OTHER_DOCUMENT_LIMIT_EXCEEDED",
        fieldErrors: {
          otherDocuments: `Delete ${
            otherDocumentCount - MAX_OTHER_VERIFICATION_DOCUMENTS
          } other document${
            otherDocumentCount - MAX_OTHER_VERIFICATION_DOCUMENTS === 1
              ? ""
              : "s"
          } to continue.`,
        },
      }
    );
  }
  const {
    verificationMethod,
    companyName,
    companyLegalName,
    registrationNumber,
    designation,
    website,
    socialLinks,
    address,
  } = req.body;
  const method = verificationMethod === "gstin" ? "gstin" : "manual";
  const linkErrors = {};
  let normalizedWebsite = "";
  const normalizedSocialLinks = {};
  try {
    normalizedWebsite = normalizeHttpsUrl(String(website || "").trim());
  } catch {
    linkErrors.website = "Enter a valid HTTPS company website.";
  }
  const socialHosts = {
    linkedin: ["linkedin.com"],
    instagram: ["instagram.com"],
    facebook: ["facebook.com"],
    twitter: ["x.com", "twitter.com"],
  };
  for (const [network, allowedHosts] of Object.entries(socialHosts)) {
    try {
      normalizedSocialLinks[network] = normalizeHttpsUrl(
        socialLinks?.[network],
        allowedHosts
      );
    } catch {
      linkErrors[`socialLinks.${network}`] = `Enter a valid HTTPS ${network === "twitter" ? "X / Twitter" : network} link.`;
    }
  }
  const normalizedCompanyLinks = {
    website: normalizedWebsite,
    socialLinks: normalizedSocialLinks,
  };

  const normalizedAddress = {
    line1: String(address?.line1 || "").trim(),
    line2: String(address?.line2 || "").trim(),
    city: String(address?.city || "").trim(),
    state: String(address?.state || "").trim(),
    country: String(address?.country || "").trim(),
    countryCode: String(address?.countryCode || "").trim().toUpperCase(),
    pincode: String(address?.pincode || "").trim(),
  };

  const verifiedGst = recruiter.verification?.gstLookup;
  const submittedGstin = normalizeGstin(registrationNumber);

  if (method === "gstin") {
    if (
      !verifiedGst?.verifiedAt ||
      verifiedGst.gstin !== submittedGstin ||
      String(verifiedGst.status).toLowerCase() !== "active"
    ) {
      throw new ApiError(400, "Verify this GSTIN with the live GST service first.", {
        code: "GSTIN_LIVE_VERIFICATION_REQUIRED",
        fieldErrors: { registrationNumber: "Verify this GSTIN with the live GST service first." },
      });
    }

    if (
      String(companyName || "").trim().toLowerCase() !==
      String(verifiedGst.tradeName || verifiedGst.legalName || "").trim().toLowerCase()
    ) {
      throw new ApiError(400, "Company name must match the GST trade name.", {
        code: "GSTIN_TRADE_NAME_MISMATCH",
        fieldErrors: { companyName: "Company name must match the verified GST trade name." },
      });
    }

    if (
      String(companyLegalName || "").trim().toLowerCase() !==
      String(verifiedGst.legalName || "").trim().toLowerCase()
    ) {
      throw new ApiError(400, "Company legal name must match the live GST record.", {
        code: "GSTIN_COMPANY_NAME_MISMATCH",
        fieldErrors: { companyLegalName: "Legal name must match the verified GST record." },
      });
    }

    normalizedAddress.line1 = verifiedGst.address || normalizedAddress.line1;
    normalizedAddress.state = verifiedGst.state || normalizedAddress.state;
    normalizedAddress.country = "India";
    normalizedAddress.countryCode = "IN";
    normalizedAddress.pincode =
      extractIndianPincode(verifiedGst.address) || normalizedAddress.pincode;
  }

  const validationErrors = { ...linkErrors };
  if (!String(companyName || "").trim()) validationErrors.companyName = "Company name is required.";
  if (!String(companyLegalName || "").trim()) validationErrors.companyLegalName = "Registered legal name is required.";
  if (method === "gstin" && !String(registrationNumber || "").trim()) {
    validationErrors.registrationNumber = "GSTIN is required for live GST verification.";
  }
  if (!String(designation || "").trim()) validationErrors.designation = "Recruiter designation is required.";
  if (!normalizedSocialLinks.instagram && !linkErrors["socialLinks.instagram"]) {
    validationErrors["socialLinks.instagram"] = "Instagram link is required.";
  }
  if (!normalizedAddress.line1) validationErrors["address.line1"] = "Complete business address is required.";
  if (!normalizedAddress.city) validationErrors["address.city"] = "Company city is required.";
  if (!normalizedAddress.state) validationErrors["address.state"] = "Company state is required.";
  if (!normalizedAddress.country) validationErrors["address.country"] = "Company country is required.";
  if (!normalizedAddress.countryCode) validationErrors["address.countryCode"] = "Country code is required.";
  const pincodeError = getPincodeError(normalizedAddress.pincode, normalizedAddress.country);
  if (pincodeError) validationErrors["address.pincode"] = pincodeError;

  const hasAddressProof = recruiter.verification.documents.some(
    (document) => (document.documentType || "other") === "address_proof"
  );
  if (!hasAddressProof) validationErrors.addressProof = "Upload a business address proof before submitting.";

  if (Object.keys(validationErrors).length) {
    throw new ApiError(400, "Review the highlighted verification fields.", {
      code: "VALIDATION_FAILED",
      fieldErrors: validationErrors,
    });
  }

  recruiter.verification.verificationMethod = method;
  recruiter.verification.companyName =
    method === "gstin"
      ? verifiedGst.tradeName || verifiedGst.legalName
      : String(companyName || "").trim();
  recruiter.verification.companyLegalName =
    method === "gstin"
      ? verifiedGst.legalName
      : String(companyLegalName || "").trim();
  recruiter.verification.registrationNumber =
    method === "gstin"
      ? verifiedGst.gstin
      : String(registrationNumber || "").trim();
  recruiter.verification.designation = String(designation || "").trim();
  recruiter.verification.website = normalizedCompanyLinks.website;
  recruiter.verification.socialLinks = normalizedCompanyLinks.socialLinks;
  recruiter.verification.address = normalizedAddress;
  recruiter.verification.status = "pending";
  recruiter.verification.updateAllowed = false;
  recruiter.verification.updateAllowedAt = undefined;
  recruiter.verification.updateAllowedBy = undefined;
  recruiter.verification.submittedAt = new Date();
  recruiter.verification.rejectionReason = undefined;

  recruiter.website = normalizedCompanyLinks.website;
  recruiter.socialLinks = normalizedCompanyLinks.socialLinks;
  recruiter.profileCompletion = calculateRecruiterCompletion(recruiter);
  syncRecruiterOnboardingStatus(recruiter);

  await recruiter.save();
  const company = await syncCompanyFromRecruiter(recruiter, req.user);

  await Job.updateMany(
    { $or: [{ postedBy: req.user._id }, { companyId: company._id }] },
    {
      $set: {
        "company.website": recruiter.website,
        "company.socialLinks": recruiter.socialLinks,
      },
    }
  );

  res.status(200).json({
    success: true,
    message: "Verification submitted successfully.",
    data: {
      verification: recruiter.verification,
    },
  });
});
export const getRecruiterDashboard = asyncHandler(async (req, res) => {
  const recruiter = await getOrCreateRecruiter(req.user);
  const entitlementRecruiter = await getEntitlementRecruiter(recruiter);
  const membership = recruiter.company
    ? await CompanyMembership.findOne({ company: recruiter.company, user: req.user._id, status: "active" })
    : null;
  const companyWide = membershipCan(membership, "application:view");
  const jobFilter = companyWide
    ? buildCompanyJobAccessFilter(
        membership,
        recruiter.company,
        "application:view"
      )
    : buildLegacyRecruiterJobFilter(req.user._id);
  const accessibleJobIds = await Job.find(jobFilter).distinct("_id");
  const applicationFilter = { job: { $in: accessibleJobIds } };

  const now = new Date();
  const expiringBefore = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const [jobStats, applicationStats, recentJobs, recentApplications, responsivenessApplications, expiringJobs] =
    await Promise.all([
      Job.aggregate([
        { $match: jobFilter },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            applications: { $sum: "$applicationsCount" },
          },
        },
      ]),
      Application.aggregate([
        { $match: applicationFilter },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]),
      Job.find(jobFilter)
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
      Application.find(applicationFilter)
        .sort({ appliedAt: -1 })
        .limit(8)
        .lean(),
      Application.find(applicationFilter)
        .select("status appliedAt createdAt timeline recruiterActivity responseTracking jobSnapshot candidateSnapshot job")
        .sort({ appliedAt: -1 })
        .limit(500)
        .lean(),
      Job.find({
        ...jobFilter,
        status: "active",
        expiresAt: { $gte: now, $lte: expiringBefore },
      })
        .select("title slug expiresAt applicationsCount")
        .sort({ expiresAt: 1 })
        .limit(10)
        .lean(),
    ]);

  const jobStatsMap = jobStats.reduce((acc, item) => {
    acc[item._id] = item;
    return acc;
  }, {});

  const applicationStatsMap = applicationStats.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});

  const totalJobPosts = jobStats.reduce((sum, item) => sum + item.count, 0);
  const totalApplications = applicationStats.reduce(
    (sum, item) => sum + item.count,
    0
  );
  const responseSummary = buildResponsivenessSummary(responsivenessApplications, now);
  const attentionApplications = responsivenessApplications
    .map((application) => ({
      application,
      responsiveness: getApplicationResponsiveness(application, now),
    }))
    .filter(({ responsiveness }) => responsiveness.awaitingResponse)
    .sort((left, right) => right.responsiveness.elapsedHours - left.responsiveness.elapsedHours)
    .slice(0, 10)
    .map(({ application, responsiveness }) => ({
      id: application._id,
      jobId: application.job,
      jobTitle: application.jobSnapshot?.title || "Job application",
      candidateName: application.candidateSnapshot?.name || "Candidate",
      appliedAt: application.appliedAt,
      waitingHours: Math.floor(responsiveness.elapsedHours),
      urgency: responsiveness.urgency,
    }));

  res.status(200).json({
    success: true,
    data: {
      recruiter: {
        id: recruiter._id,
        companyName: recruiter.companyName,
        companyLogo: recruiter.companyLogo,
        profileCompletion: recruiter.profileCompletion,
        verificationStatus: recruiter.verification.status,
        plan: getActiveRecruiterPlan(
          entitlementRecruiter.plan?.toObject?.() || entitlementRecruiter.plan
        ),
      },
      stats: {
        totalJobPosts,
        activeJobs: jobStatsMap.active?.count || 0,
        draftJobs: jobStatsMap.draft?.count || 0,
        pausedJobs: jobStatsMap.paused?.count || 0,
        closedJobs: jobStatsMap.closed?.count || 0,
        expiredJobs: jobStatsMap.expired?.count || 0,
        totalApplications,
        newApplications: applicationStatsMap.applied || 0,
        shortlisted: applicationStatsMap.shortlisted || 0,
        interviews: applicationStatsMap.interview_scheduled || 0,
        hired: applicationStatsMap.hired || 0,
        rejected: applicationStatsMap.rejected || 0,
      },
      recentJobs: recentJobs.map(formatRecentRecruiterJob),
      recentApplications: recentApplications.map(formatRecentRecruiterApplication),
      responsiveness: {
        ...responseSummary,
        attentionApplications,
        expiringJobs: expiringJobs.map((job) => ({
          id: job._id,
          title: job.title,
          slug: job.slug,
          expiresAt: job.expiresAt,
          applicationsCount: job.applicationsCount || 0,
        })),
      },
    },
  });
});

export const getRecruiterAnalytics = asyncHandler(async (req, res) => {
  const recruiter = await getOrCreateRecruiter(req.user);
  const entitlementRecruiter = await getEntitlementRecruiter(recruiter);
  const membership = recruiter.company
    ? await CompanyMembership.findOne({
        company: recruiter.company,
        user: req.user._id,
        status: "active",
      })
    : null;
  if (recruiter.company && !membershipCan(membership, "application:view")) {
    throw new ApiError(403, "Your active company role does not allow viewing analytics.");
  }
  const activePlan = getActiveRecruiterPlan(
    entitlementRecruiter.plan?.toObject?.() || entitlementRecruiter.plan
  );
  if (!["advanced", "enterprise"].includes(activePlan.analyticsLevel)) {
    throw new ApiError(
      402,
      "Advanced recruiter analytics are not included in your current plan.",
      { code: "ADVANCED_ANALYTICS_REQUIRED" }
    );
  }
  const jobFilter = membershipCan(membership, "application:view")
    ? buildCompanyJobAccessFilter(
        membership,
        recruiter.company,
        "application:view"
      )
    : buildLegacyRecruiterJobFilter(req.user._id);
  const accessibleJobIds = await Job.find(jobFilter).distinct("_id");
  const applicationFilter = { job: { $in: accessibleJobIds } };
  const entitlementUser = entitlementRecruiter.user || req.user._id;
  const range = getAnalyticsRange(req.query.range);
  const baseBuckets = buildDateBuckets(range);
  const dateFormat = range.interval === "month" ? "%Y-%m" : "%Y-%m-%d";
  const rangeMatch = { $gte: range.fromDate, $lte: range.toDate };

  const [
    jobStatusRows,
    jobsCreatedCount,
    applicationStatusRows,
    applicationTrendRows,
    jobTrendRows,
    revenueTrendRows,
    topApplicationJobs,
    engagementJobs,
    jobTypeRows,
    categoryRows,
    interviewRows,
    candidateActivityRows,
    billingRows,
  ] = await Promise.all([
    Job.aggregate([
      { $match: jobFilter },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          applications: { $sum: "$applicationsCount" },
          views: { $sum: "$views" },
          openings: { $sum: "$openings" },
        },
      },
    ]),
    Job.countDocuments({
      ...jobFilter,
      createdAt: rangeMatch,
    }),
    Application.aggregate([
      { $match: { ...applicationFilter, appliedAt: rangeMatch } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Application.aggregate([
      { $match: { ...applicationFilter, appliedAt: rangeMatch } },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: "$appliedAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Job.aggregate([
      { $match: { ...jobFilter, createdAt: rangeMatch } },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    RecruiterTransaction.aggregate([
      {
        $match: {
          user: entitlementUser,
          status: "paid",
          paidAt: rangeMatch,
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: "$paidAt" } },
          amount: { $sum: "$amount" },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Application.aggregate([
      { $match: { ...applicationFilter, appliedAt: rangeMatch } },
      {
        $group: {
          _id: "$job",
          title: { $first: "$jobSnapshot.title" },
          companyName: { $first: "$jobSnapshot.companyName" },
          location: { $first: "$jobSnapshot.location" },
          applications: { $sum: 1 },
          shortlisted: {
            $sum: {
              $cond: [{ $eq: ["$status", "shortlisted"] }, 1, 0],
            },
          },
          interviews: {
            $sum: {
              $cond: [{ $eq: ["$status", "interview_scheduled"] }, 1, 0],
            },
          },
          hired: {
            $sum: {
              $cond: [{ $eq: ["$status", "hired"] }, 1, 0],
            },
          },
        },
      },
      { $sort: { applications: -1, hired: -1 } },
      { $limit: 8 },
    ]),
    Job.find(jobFilter)
      .select("_id title status views applicationsCount openings jobType category location createdAt")
      .sort({ applicationsCount: -1, views: -1, createdAt: -1 })
      .limit(8)
      .lean(),
    Job.aggregate([
      { $match: jobFilter },
      { $group: { _id: "$jobType", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Job.aggregate([
      { $match: jobFilter },
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Application.aggregate([
      {
        $match: {
          ...applicationFilter,
          "interview.scheduledAt": rangeMatch,
        },
      },
      { $group: { _id: "$interview.status", count: { $sum: 1 } } },
    ]),
    RecruiterCandidate.aggregate([
      { $match: { recruiterUser: entitlementUser } },
      {
        $facet: {
          viewed: [
            { $match: { viewedAt: rangeMatch } },
            { $count: "count" },
          ],
          unlocked: [
            { $match: { unlockedAt: rangeMatch } },
            { $count: "count" },
          ],
          downloaded: [
            { $match: { downloadedAt: rangeMatch } },
            { $count: "count" },
          ],
          saved: [{ $match: { saved: true } }, { $count: "count" }],
        },
      },
    ]),
    RecruiterTransaction.aggregate([
      { $match: { user: entitlementUser, createdAt: rangeMatch } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          amount: { $sum: "$amount" },
        },
      },
    ]),
  ]);

  const jobStatusMap = jobStatusRows.reduce((acc, item) => {
    acc[item._id || "unknown"] = {
      count: Number(item.count || 0),
      applications: Number(item.applications || 0),
      views: Number(item.views || 0),
      openings: Number(item.openings || 0),
    };
    return acc;
  }, {});
  const applicationStatusMap = countMapFromAggregate(applicationStatusRows);
  const interviewMap = countMapFromAggregate(interviewRows);
  const billingMap = currencySumMapFromAggregate(billingRows);
  const candidateFacet = candidateActivityRows[0] || {};
  const facetCount = (key) => Number(candidateFacet[key]?.[0]?.count || 0);

  const totalJobs = Object.values(jobStatusMap).reduce(
    (sum, item) => sum + item.count,
    0
  );
  const totalViews = Object.values(jobStatusMap).reduce(
    (sum, item) => sum + item.views,
    0
  );
  const totalApplications = Object.values(applicationStatusMap).reduce(
    (sum, count) => sum + count,
    0
  );
  const successfulOutcomes = Number(applicationStatusMap.hired || 0);
  const totalRevenueInPaise = Number(billingMap.paid?.amount || 0);

  const pipeline = atsPipelineStages.map((stage) => ({
    key: stage.key,
    label: stage.label,
    count: applicationStatusMap[stage.key] || 0,
    percentage: safeRate(applicationStatusMap[stage.key], totalApplications),
  }));

  const byStatus = ["active", "draft", "paused", "closed", "expired"].map(
    (status) => ({
      key: status,
      label: statusLabels[status] || status.replace(/_/g, " "),
      count: jobStatusMap[status]?.count || 0,
    })
  );

  const normalizeBreakdown = (rows) =>
    rows.map((row) => ({
      key: row._id || "unknown",
      label: String(row._id || "Unknown")
        .replace(/_/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase()),
      count: Number(row.count || 0),
      percentage: safeRate(row.count, totalJobs),
    }));

  const insights = [];
  if (!jobStatusMap.active?.count) {
    insights.push("Post or activate a job to start receiving applications.");
  }
  if (totalViews > 0 && safeRate(totalApplications, totalViews) < 2) {
    insights.push("Applications are low compared to views. Improve job title, salary clarity, and requirements.");
  }
  if (totalApplications > 0 && safeRate(applicationStatusMap.shortlisted, totalApplications) < 10) {
    insights.push("Shortlisting rate is low. Review screening criteria or widen candidate fit.");
  }
  if (totalApplications > 0 && !applicationStatusMap.interview_scheduled) {
    insights.push("Schedule interviews from each job's applications to move qualified candidates faster.");
  }
  if (!insights.length) {
    insights.push("Hiring activity looks healthy for the selected period. Keep reviewing applicants quickly.");
  }

  res.status(200).json({
    success: true,
    data: {
      range: {
        key: range.key,
        label: range.label,
        days: range.days,
        interval: range.interval,
        fromDate: range.fromDate,
        toDate: range.toDate,
      },
      recruiter: {
        id: recruiter._id,
        companyName: recruiter.companyName,
        verificationStatus: recruiter.verification.status,
        profileCompletion: recruiter.profileCompletion,
        plan: getActiveRecruiterPlan(
          entitlementRecruiter.plan?.toObject?.() || entitlementRecruiter.plan
        ),
      },
      summary: {
        totalJobs,
        activeJobs: jobStatusMap.active?.count || 0,
        jobsCreated: jobsCreatedCount,
        totalViews,
        totalApplications,
        applicationRate: safeRate(totalApplications, totalViews),
        shortlisted: applicationStatusMap.shortlisted || 0,
        interviews: applicationStatusMap.interview_scheduled || 0,
        hired: applicationStatusMap.hired || 0,
        rejected: applicationStatusMap.rejected || 0,
        outcomeRate: safeRate(successfulOutcomes, totalApplications),
        candidateViews: facetCount("viewed"),
        candidateUnlocks: facetCount("unlocked"),
        resumeDownloads: facetCount("downloaded"),
        savedCandidates: facetCount("saved"),
        totalRevenueInPaise,
        paidTransactions: billingMap.paid?.count || 0,
      },
      trends: {
        applications: fillDateBuckets(baseBuckets, applicationTrendRows),
        jobs: fillDateBuckets(baseBuckets, jobTrendRows),
        revenue: fillDateBuckets(baseBuckets, revenueTrendRows, "amount"),
      },
      pipeline,
      jobs: {
        byStatus,
        byType: normalizeBreakdown(jobTypeRows),
        byCategory: normalizeBreakdown(categoryRows),
        topByApplications: topApplicationJobs.map((job) => ({
          id: job._id,
          title: job.title || "Job post",
          companyName: job.companyName || "",
          location: job.location || "",
          applications: Number(job.applications || 0),
          shortlisted: Number(job.shortlisted || 0),
          interviews: Number(job.interviews || 0),
          hired: Number(job.hired || 0),
          conversionRate: safeRate(job.hired, job.applications),
        })),
        topByEngagement: engagementJobs.map((job) => ({
          id: job._id,
          title: job.title,
          status: job.status,
          views: Number(job.views || 0),
          applications: Number(job.applicationsCount || 0),
          openings: Number(job.openings || 0),
          jobType: job.jobType,
          category: job.category,
          city: job.location?.city || "",
          applicationRate: safeRate(job.applicationsCount, job.views),
        })),
      },
      candidateDatabase: {
        viewed: facetCount("viewed"),
        unlocked: facetCount("unlocked"),
        downloaded: facetCount("downloaded"),
        saved: facetCount("saved"),
      },
      interviews: {
        scheduled: interviewMap.scheduled || 0,
        rescheduled: interviewMap.rescheduled || 0,
        cancelled: interviewMap.cancelled || 0,
        completed: interviewMap.completed || 0,
      },
      billing: {
        totalPaidInPaise: totalRevenueInPaise,
        paid: billingMap.paid || { count: 0, amount: 0 },
        created: billingMap.created || { count: 0, amount: 0 },
        failed: billingMap.failed || { count: 0, amount: 0 },
        cancelled: billingMap.cancelled || { count: 0, amount: 0 },
      },
      insights,
    },
  });
});

export const getMyRecruiterJobs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query);
  const recruiter = await getOrCreateRecruiter(req.user);
  const membership = recruiter.company
    ? await CompanyMembership.findOne({ company: recruiter.company, user: req.user._id, status: "active" })
    : null;
  const filter = membershipCan(membership, "job:view")
    ? buildCompanyJobAccessFilter(membership, recruiter.company, "job:view")
    : buildLegacyRecruiterJobFilter(req.user._id);

  if (req.query.status && req.query.status !== "all") {
    filter.status = req.query.status;
  }

  const keyword = getSafeSearchRegex(req.query.keyword);
  if (keyword) filter.title = keyword;

  const [jobs, total] = await Promise.all([
    Job.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Job.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      jobs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

export const createRecruiterJob = asyncHandler(async (req, res) => {
  if (
    req.user.trustSafety?.postingRestrictedUntil &&
    new Date(req.user.trustSafety.postingRestrictedUntil) > new Date()
  ) {
    throw new ApiError(403, "Job posting is temporarily restricted. Review your safety notice or contact support.", {
      code: "POSTING_RESTRICTED",
      restrictedUntil: req.user.trustSafety.postingRestrictedUntil,
    });
  }
  const recruiter = await getOrCreateRecruiter(req.user);
  const company = await syncCompanyFromRecruiter(recruiter, req.user);
  const entitlementRecruiter = await getEntitlementRecruiter(recruiter);
  const membership = await CompanyMembership.findOne({
    company: company._id,
    user: req.user._id,
    status: "active",
  });
  if (!membershipCan(membership, "job:manage")) {
    throw new ApiError(403, "Your company role does not allow creating jobs.");
  }
  const jobData = normalizeJobData(pickAllowedFields(req.body, allowedJobFields));
  const shouldPublish = req.body?.publish !== false;
  const socialPromotionAllowed = req.body?.socialPromotionAllowed !== false;

  Object.assign(
    jobData,
    await normalizeOpportunityTitle({
      title: jobData.title,
      canonicalRoleId: jobData.canonicalRoleId,
      titleMode: jobData.titleMode,
      customTitle: jobData.customTitle,
      jobType: jobData.jobType || "full_time",
      allowEmpty: !shouldPublish,
    })
  );
  if (jobData.jobType !== "internship") delete jobData.internshipDetails;

  let outletId;
  if (req.body?.outletId) {
    const outlet = await CompanyLocation.findOne({ _id: req.body.outletId, company: company._id, status: "active" });
    if (!outlet) throw new ApiError(400, "Choose a valid active company outlet.");
    outletId = outlet._id;
  }
  if (
    !membershipCanAccessJob(
      membership,
      { companyId: company._id, outletId },
      "job:manage"
    )
  ) {
    throw new ApiError(
      403,
      "Choose an outlet included in your company membership scope."
    );
  }

  if (shouldPublish) validatePublishableJob(jobData);
  const recentWindow = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [duplicateRecently, recentPostingCount] = shouldPublish
    ? await Promise.all([
        Job.exists({
          companyId: company._id,
          title: jobData.title,
          createdAt: { $gte: recentWindow },
          status: { $in: ["draft", "active", "paused"] },
          moderationStatus: { $in: ["pending", "approved", "flagged"] },
        }),
        Job.countDocuments({ companyId: company._id, createdAt: { $gte: recentWindow } }),
      ])
    : [false, 0];
  const riskAssessment = shouldPublish
    ? assessJobRisk(jobData, { duplicateRecently: Boolean(duplicateRecently), recentPostingCount })
    : undefined;

  assertUniqueScreeningQuestions(jobData.screeningQuestions, jobData.jobType);

  assertRecruiterScreeningQuestionLimit(
    recruiter,
    jobData.screeningQuestions || []
  );

  let entitlements = null;
  let creditUpdate = null;
  let job;

  const buildJobDocument = () => ({
      ...jobData,
      postedBy: req.user._id,
      companyId: company._id,
      outletId,
      company: buildCanonicalCompanySnapshot(company, recruiter),
      status: "draft",
      moderationStatus: shouldPublish ? "pending" : "not_submitted",
      riskAssessment,
      postingCreditChargedAt: shouldPublish ? new Date() : undefined,
      postingDurationDays: shouldPublish ? entitlements.jobDurationDays : undefined,
      isFeatured: false,
      isUrgent: false,
      socialPromotion: {
        allowed: socialPromotionAllowed,
        consentedAt: socialPromotionAllowed ? new Date() : undefined,
        consentSource: "recruiter_job_form",
        shares: [],
      },
      publishedAt: null,
      expiresAt:
        shouldPublish
          ? jobData.expiresAt ||
            new Date(
              Date.now() + entitlements.jobDurationDays * 24 * 60 * 60 * 1000
            )
          : jobData.expiresAt,
    });

  if (shouldPublish) {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const activeJobsCount = await Job.countDocuments({
          companyId: company._id,
          $or: [
            { status: "active" },
            { status: "draft", moderationStatus: "pending" },
          ],
        }).session(session);

        const publishCheck = assertRecruiterCanPublishJob({
          recruiter: entitlementRecruiter,
          activeJobsCount,
        });
        entitlements = publishCheck.entitlements;

        creditUpdate = await Recruiter.findOneAndUpdate(
          {
            _id: entitlementRecruiter._id,
            ...getActiveRecruiterCreditFilter("availableJobCredits"),
          },
          { $inc: { "plan.availableJobCredits": -1 } },
          { returnDocument: "after", session }
        );

        if (!creditUpdate) {
          throw new ApiError(
            402,
            "You do not have job posting credits left. Buy or upgrade a recruiter plan to publish this job."
          );
        }

        [job] = await Job.create([buildJobDocument()], { session });
      }, {
        readConcern: { level: "snapshot" },
        writeConcern: { w: "majority" },
      });
    } finally {
      await session.endSession();
    }
  } else {
    job = await Job.create(buildJobDocument());
  }
  if (shouldPublish) await bumpCacheVersion("jobs");
  if (shouldPublish) await refreshCompanyActiveJobs(company._id);
  void prepareOpportunityTranslations(job._id).catch((error) => {
    console.error("Unable to queue opportunity translations:", error.message);
  });

  res.status(201).json({
    success: true,
    message: shouldPublish
      ? riskAssessment?.requiresReview
        ? "Job submitted for an additional safety review. You will be notified after review."
        : "Job submitted for review successfully."
      : "Job draft saved successfully.",
    data: {
      job,
      plan: creditUpdate
        ? {
            ...creditUpdate.plan.toObject?.(),
            availableJobCredits: creditUpdate.plan.availableJobCredits,
          }
        : entitlementRecruiter.plan,
    },
  });
});

export const getMyRecruiterJobById = asyncHandler(async (req, res) => {
  const job = await ensureRecruiterOwnsJob(
    req.params.jobId,
    req.user._id,
    "job:view"
  );
  const applicationCounts = await buildApplicationCounts(job._id);

  res.status(200).json({
    success: true,
    data: { job, applicationCounts },
  });
});

export const updateRecruiterJob = asyncHandler(async (req, res) => {
  const recruiter = await getOrCreateRecruiter(req.user);
  const entitlementRecruiter = await getEntitlementRecruiter(recruiter);
  const job = await ensureRecruiterOwnsJob(req.params.jobId, req.user._id);
  const updateData = normalizeJobData(pickAllowedFields(req.body, allowedJobFields));
  const socialPromotionAllowedSupplied = req.body?.socialPromotionAllowed !== undefined;
  const isApprovedListing =
    job.moderationStatus === "approved" && ["active", "paused"].includes(job.status);

  if (updateData.jobType && updateData.jobType !== job.jobType) {
    throw new ApiError(
      409,
      "Job and internship type cannot be changed after the first draft is saved. Create a new post instead.",
      { fieldErrors: { jobType: "Create a new post to change between job and internship." } }
    );
  }

  if (
    job.moderationStatus === "approved" &&
    ["closed", "expired"].includes(job.status)
  ) {
    throw new ApiError(
      409,
      "Closed or expired jobs cannot be edited or republished. Create a new job post instead."
    );
  }

  if (isApprovedListing) {
    const suppliedJobFields = Object.keys(
      pickAllowedFields(req.body, allowedJobFields)
    );
    const forbiddenFields = suppliedJobFields.filter(
      (field) => field !== "description"
    );

    if (req.body?.outletId !== undefined) forbiddenFields.push("outletId");
    if (req.body?.publish === true) forbiddenFields.push("publish");

    if (forbiddenFields.length) {
      throw new ApiError(
        400,
        "After activation, only the job description can be edited once. All other job details are locked."
      );
    }

    const nextDescription = String(updateData.description || "").trim();
    if (nextDescription.length < 40) {
      throw new ApiError(400, "Job description must contain at least 40 characters.");
    }
    const remainingDescriptionEdits = Number(
      job.recruiterDescriptionEditAttempts ?? (job.recruiterDescriptionEditedAt ? 0 : 1)
    );
    if (remainingDescriptionEdits <= 0) {
      throw new ApiError(
        409,
        "No description edit attempts are remaining for this active job."
      );
    }
    if (nextDescription === String(job.description || "").trim()) {
      throw new ApiError(400, "Change the description before saving.");
    }

    job.description = nextDescription;
    job.recruiterDescriptionEditedAt = new Date();
    job.recruiterDescriptionEditAttempts = Math.max(remainingDescriptionEdits - 1, 0);
    await job.save();
    await bumpCacheVersion("jobs");
    void prepareOpportunityTranslations(job._id).catch((error) => {
      console.error("Unable to refresh opportunity translations:", error.message);
    });

    return res.status(200).json({
      success: true,
      message: "Job description updated. The job remains active.",
      data: { job },
    });
  }

  const isPendingReview =
    job.status === "draft" && job.moderationStatus === "pending";

  if (req.body?.publish === true && isPendingReview) {
    // Legacy regression marker: This job is already pending review.
    throw new ApiError(
      409,
      "This job is already processing for publish. You will be notified when it is active."
    );
  }

  if (req.body?.outletId !== undefined) {
    const companyId = job.companyId || recruiter.company;
    const membership = companyId
      ? await CompanyMembership.findOne({
          company: companyId,
          user: req.user._id,
          status: "active",
        })
      : null;
    if (!req.body.outletId) {
      if (
        companyId &&
        !membershipCanAccessJob(
          membership,
          { companyId, outletId: null },
          "job:manage"
        )
      ) {
        throw new ApiError(403, "An outlet-scoped member cannot remove the job outlet.");
      }
      job.outletId = undefined;
    } else {
      const outlet = await CompanyLocation.findOne({ _id: req.body.outletId, company: companyId, status: "active" });
      if (!outlet) throw new ApiError(400, "Choose a valid active company outlet.");
      if (
        !membershipCanAccessJob(
          membership,
          { companyId, outletId: outlet._id },
          "job:manage"
        )
      ) {
        throw new ApiError(403, "Choose an outlet included in your company membership scope.");
      }
      job.outletId = outlet._id;
    }
  }
  if (updateData.screeningQuestions !== undefined) {
    assertUniqueScreeningQuestions(
      updateData.screeningQuestions,
      updateData.jobType || job.jobType
    );
    assertRecruiterScreeningQuestionLimit(
      recruiter,
      updateData.screeningQuestions,
      { existingQuestionCount: job.screeningQuestions?.length || 0 }
    );
  }
  const shouldPublish = req.body?.publish === true && job.status !== "active";
  if (
    shouldPublish &&
    req.user.trustSafety?.postingRestrictedUntil &&
    new Date(req.user.trustSafety.postingRestrictedUntil) > new Date()
  ) {
    throw new ApiError(403, "Job posting is temporarily restricted. Review your safety notice or contact support.", {
      code: "POSTING_RESTRICTED",
      restrictedUntil: req.user.trustSafety.postingRestrictedUntil,
    });
  }
  const shouldChargeCredit = shouldPublish && !job.postingCreditChargedAt;
  let creditUpdate = null;
  let entitlements = null;
  let publishRiskAssessment;

  const titleFieldsSupplied = ["title", "canonicalRoleId", "titleMode", "customTitle"]
    .some((field) => req.body?.[field] !== undefined);
  if (titleFieldsSupplied) {
    Object.assign(
      updateData,
      await normalizeOpportunityTitle({
        title: updateData.title ?? job.title,
        canonicalRoleId: updateData.canonicalRoleId,
        titleMode: updateData.titleMode,
        customTitle: updateData.customTitle,
        jobType: job.jobType,
        allowEmpty: !shouldPublish,
      })
    );
  }
  if (job.jobType !== "internship") updateData.internshipDetails = undefined;

  if (shouldPublish) {
    validatePublishableJob({
      ...job.toObject(),
      ...updateData,
      location: updateData.location ?? job.location,
      salary: updateData.salary ?? job.salary,
      experience: updateData.experience ?? job.experience,
      internshipDetails:
        job.jobType === "internship"
          ? updateData.internshipDetails ?? job.internshipDetails
          : undefined,
    });
    const recentWindow = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const [duplicateRecently, recentPostingCount] = await Promise.all([
      Job.exists({
        _id: { $ne: job._id },
        companyId: job.companyId,
        title: updateData.title || job.title,
        createdAt: { $gte: recentWindow },
        status: { $in: ["draft", "active", "paused"] },
        moderationStatus: { $in: ["pending", "approved", "flagged"] },
      }),
      Job.countDocuments({ companyId: job.companyId, _id: { $ne: job._id }, createdAt: { $gte: recentWindow } }),
    ]);
    publishRiskAssessment = assessJobRisk({
      ...job.toObject(),
      ...updateData,
      location: updateData.location ?? job.location,
      salary: updateData.salary ?? job.salary,
    }, { duplicateRecently: Boolean(duplicateRecently), recentPostingCount });
  }

  if (shouldPublish) {
    const activeJobsCount = await Job.countDocuments({
      ...(job.companyId ? { companyId: job.companyId } : { postedBy: req.user._id }),
      _id: { $ne: job._id },
      $or: [
        { status: "active" },
        { status: "draft", moderationStatus: "pending" },
      ],
    });

    const publishCheck = assertRecruiterCanPublishJob({
      recruiter: entitlementRecruiter,
      activeJobsCount,
    });
    entitlements = publishCheck.entitlements;

    if (shouldChargeCredit) {
      creditUpdate = await Recruiter.findOneAndUpdate(
        {
          _id: entitlementRecruiter._id,
          ...getActiveRecruiterCreditFilter("availableJobCredits"),
        },
        { $inc: { "plan.availableJobCredits": -1 } },
        { returnDocument: "after" }
      );

      if (!creditUpdate) {
        throw new ApiError(
          402,
          "You do not have job posting credits left. Buy or upgrade a recruiter plan to publish this job."
        );
      }
    }
  }

  Object.assign(job, updateData);
  if (socialPromotionAllowedSupplied) {
    job.socialPromotion ||= {};
    job.socialPromotion.allowed = req.body.socialPromotionAllowed === true;
    job.socialPromotion.consentedAt = req.body.socialPromotionAllowed === true ? new Date() : undefined;
    job.socialPromotion.consentSource = "recruiter_job_form";
  }
  if (job.jobType !== "internship") {
    job.internshipDetails = undefined;
  }
  const canonicalCompany = job.companyId ? await Company.findById(job.companyId).lean() : null;
  job.company = buildCanonicalCompanySnapshot(canonicalCompany, recruiter);
  if (shouldPublish) {
    job.status = "draft";
    job.moderationStatus = "pending";
    job.postingCreditChargedAt = job.postingCreditChargedAt || new Date();
    job.postingDurationDays = job.postingDurationDays || entitlements.jobDurationDays;
    job.expiresAt =
      updateData.expiresAt ||
      job.expiresAt ||
      new Date(Date.now() + entitlements.jobDurationDays * 24 * 60 * 60 * 1000);
    job.riskAssessment = publishRiskAssessment;
  }

  try {
    await job.save();
  } catch (error) {
    if (creditUpdate) {
      await Recruiter.updateOne(
        { _id: entitlementRecruiter._id },
        { $inc: { "plan.availableJobCredits": 1 } }
      );
    }
    throw error;
  }

  if (job.status === "active" || shouldPublish) await bumpCacheVersion("jobs");
  if (job.companyId) await refreshCompanyActiveJobs(job.companyId);
  void prepareOpportunityTranslations(job._id).catch((error) => {
    console.error("Unable to refresh opportunity translations:", error.message);
  });

  res.status(200).json({
    success: true,
    message: shouldPublish
      ? job.riskAssessment?.requiresReview
        ? "Job is in an additional safety review."
        : "Job is processing for publish."
      : "Job post updated successfully.",
    data: { job, plan: creditUpdate?.plan },
  });
});

export const closeRecruiterJob = asyncHandler(async (req, res) => {
  const job = await ensureRecruiterOwnsJob(req.params.jobId, req.user._id);

  const openApplicationCount = await Application.countDocuments({
    job: job._id,
    status: { $in: ["applied", "viewed", "under_review", "shortlisted", "interview_scheduled"] },
  });
  if (openApplicationCount) {
    throw new ApiError(409, "Choose a hiring outcome before closing a job with open applications.", {
      code: "HIRING_OUTCOME_REQUIRED",
    });
  }

  job.status = "closed";
  job.isFilled = await Application.exists({ job: job._id, status: "hired" }).then(Boolean);
  job.closureOutcome = {
    reason: job.isFilled ? "position_filled" : "closed_without_hiring",
    closedAt: new Date(),
    closedBy: req.user._id,
    applicantsFinalizedAt: new Date(),
    finalizedApplicationCount: 0,
  };
  await job.save();
  await notifyGoogleOpportunityIndex(job, "URL_DELETED");
  await bumpCacheVersion("jobs");
  if (job.companyId) await refreshCompanyActiveJobs(job.companyId);

  res.status(200).json({
    success: true,
    message: "Job post closed successfully.",
    data: { job },
  });
});

export const closeRecruiterJobWithOutcome = asyncHandler(async (req, res) => {
  const reason = String(req.body?.reason || "").trim();
  const hiredApplicationId = String(req.body?.hiredApplicationId || "").trim();
  const candidateMessage = normalizeCandidateMessage(req.body?.candidateMessage);
  const confirmed = req.body?.confirmed === true;

  if (!confirmed) {
    throw new ApiError(400, "Confirm that applicants will receive the recorded outcome.", {
      code: "OUTCOME_CONFIRMATION_REQUIRED",
    });
  }
  if (!JOB_CLOSURE_REASONS.includes(reason)) {
    throw new ApiError(400, "Choose a valid hiring outcome.");
  }
  if (reason === "position_filled" && !mongoose.isValidObjectId(hiredApplicationId)) {
    throw new ApiError(400, "Select the candidate who was hired.");
  }

  const authorizedJob = await ensureRecruiterOwnsJob(req.params.jobId, req.user._id);
  if (authorizedJob.closureOutcome?.closedAt) {
    return res.status(200).json({
      success: true,
      message: "This hiring outcome was already recorded.",
      data: { job: authorizedJob, alreadyFinalized: true },
    });
  }

  const outcome = await runMongoTransaction(async (session) => {
    const job = await Job.findById(authorizedJob._id).session(session);
    if (job.closureOutcome?.closedAt) {
      return { job, affectedApplications: [], alreadyFinalized: true };
    }

    const applications = await Application.find({ job: job._id }).session(session);
    const selectedApplication = reason === "position_filled"
      ? applications.find((application) => String(application._id) === hiredApplicationId)
      : null;
    if (reason === "position_filled" && !selectedApplication) {
      throw new ApiError(400, "The selected hired candidate did not apply to this job.");
    }
    if (selectedApplication && ["withdrawn", "rejected"].includes(selectedApplication.status)) {
      throw new ApiError(409, "A withdrawn or rejected application cannot be recorded as hired.");
    }
    if (
      selectedApplication &&
      selectedApplication.status !== "hired" &&
      !getAllowedApplicationTransitions(selectedApplication.status).includes("hired")
    ) {
      throw new ApiError(409, "Move the selected candidate to an eligible hiring stage before recording a hire.");
    }

    const now = new Date();
    const openStatuses = new Set(["applied", "viewed", "under_review", "shortlisted", "interview_scheduled"]);
    const remainingReason = getRemainingApplicationReason(reason);
    const affectedApplications = [];

    for (const application of applications) {
      const isSelected = selectedApplication && String(application._id) === String(selectedApplication._id);
      const nextStatus = isSelected ? "hired" : openStatuses.has(application.status) ? "rejected" : null;
      if (!nextStatus || application.status === nextStatus) continue;

      const reasonCode = isSelected ? "hired" : remainingReason;
      const customizedMessage = isSelected ? "" : candidateMessage;
      const safeMessage = customizedMessage || getCandidateOutcomeMessage(reasonCode, "en");
      application.status = nextStatus;
      application.recruiterDecision = {
        reasonCode,
        candidateMessage: safeMessage,
        messageCustomized: Boolean(customizedMessage),
        decidedAt: now,
        decidedBy: req.user._id,
        source: "job_closure",
      };
      application.responseTracking ||= {};
      application.responseTracking.firstViewedAt ||= now;
      application.responseTracking.firstRespondedAt ||= now;
      application.responseTracking.closedAt = now;
      application.recruiterActivity = {
        ...application.recruiterActivity,
        lastViewedAt: application.recruiterActivity?.lastViewedAt || now,
        lastActionAt: now,
        lastActionLabel: statusLabels[nextStatus] || nextStatus,
      };
      application.timeline.push({
        status: nextStatus,
        label: statusLabels[nextStatus] || nextStatus,
        note: safeMessage,
        at: now,
        by: req.user._id,
      });
      await application.save({ session });
      affectedApplications.push({
        id: application._id,
        candidateUser: application.candidateUser,
        jobTitle: application.jobSnapshot?.title || job.title,
        status: nextStatus,
        reasonCode,
        message: safeMessage,
      });
    }

    job.status = "closed";
    job.isFilled = reason === "position_filled";
    job.isFeatured = false;
    job.closureOutcome = {
      reason,
      hiredApplication: selectedApplication?._id,
      candidateMessage,
      closedAt: now,
      closedBy: req.user._id,
      applicantsFinalizedAt: now,
      finalizedApplicationCount: affectedApplications.length,
    };
    await job.save({ session });
    return { job, affectedApplications, alreadyFinalized: false };
  });

  if (!outcome.alreadyFinalized) {
    await Promise.allSettled(outcome.affectedApplications.map((application) =>
      createNotification({
        recipient: application.candidateUser,
        type: "application_status_updated",
        title: application.status === "hired" ? "Hiring outcome recorded" : "Application outcome recorded",
        eventCode: application.status === "hired" ? "APPLICATION_HIRED" : "APPLICATION_CLOSED",
        eventData: { jobTitle: application.jobTitle, status: application.status },
        message: application.message,
        entityType: "application",
        entityId: application.id,
        dedupe: true,
        actionUrl: "/candidate/applications",
      })
    ));
    await notifyGoogleOpportunityIndex(outcome.job, "URL_DELETED");
    await bumpCacheVersion("jobs");
    if (outcome.job.companyId) await refreshCompanyActiveJobs(outcome.job.companyId);
  }

  res.status(200).json({
    success: true,
    message: outcome.job.isFilled
      ? "Position filled and every open application was finalized."
      : "Hiring closed and every open application was finalized.",
    data: {
      job: outcome.job,
      finalizedApplicationCount: outcome.affectedApplications.length,
      alreadyFinalized: outcome.alreadyFinalized,
    },
  });
});

export const updateRecruiterJobFeaturedStatus = asyncHandler(async (req, res) => {
  const recruiter = await getOrCreateRecruiter(req.user);
  const entitlementRecruiter = await getEntitlementRecruiter(recruiter);
  let job = await ensureRecruiterOwnsJob(req.params.jobId, req.user._id);
  const shouldFeature = req.body?.featured !== false;

  if (job.status !== "active") {
    throw new ApiError(400, "Only active jobs can be featured.");
  }

  if (!shouldFeature) {
    job = await Job.findOneAndUpdate(
      { _id: job._id, status: "active" },
      { $set: { isFeatured: false } },
      { returnDocument: "after" }
    );
    await bumpCacheVersion("jobs");

    return res.status(200).json({
      success: true,
      message: "Job removed from featured placement.",
      data: { job },
    });
  }

  let updatedRecruiter;
  let alreadyFeatured = false;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const claimedJob = await Job.findOneAndUpdate(
        { _id: job._id, status: "active", isFeatured: { $ne: true } },
        { $set: { isFeatured: true } },
        { returnDocument: "after", session }
      );
      if (!claimedJob) {
        alreadyFeatured = true;
        job = await Job.findById(job._id).session(session);
        return;
      }

      updatedRecruiter = await Recruiter.findOneAndUpdate(
        {
          _id: entitlementRecruiter._id,
          ...getActiveRecruiterCreditFilter("featuredJobCredits"),
        },
        { $inc: { "plan.featuredJobCredits": -1 } },
        { returnDocument: "after", session }
      );
      if (!updatedRecruiter) {
        throw new ApiError(
          402,
          "You do not have featured job credits left. Upgrade your plan to feature this job."
        );
      }
      job = claimedJob;
    });
  } finally {
    await session.endSession();
  }

  if (!alreadyFeatured) {
    await bumpCacheVersion("jobs");
    return res.status(200).json({
      success: true,
      message: "Job featured successfully.",
      data: { job, creditsRemaining: updatedRecruiter.plan.featuredJobCredits },
    });
  }

  res.status(200).json({
    success: true,
    message: "Job is already featured.",
    data: {
      job,
      creditsRemaining: entitlementRecruiter.plan.featuredJobCredits,
    },
  });
});

export const getRecruiterJobApplications = asyncHandler(async (req, res) => {
  const job = await ensureRecruiterOwnsJob(
    req.params.jobId,
    req.user._id,
    "application:view"
  );

  const { page, limit, skip } = getSafePagination(req.query);

  const filter = { job: job._id };

  if (req.query.status && req.query.status !== "all") {
    filter.status = req.query.status;
  }

  const keyword = getSafeSearchRegex(req.query.keyword);
  if (keyword) {
    filter.$or = [
      { "candidateSnapshot.name": keyword },
      { "candidateSnapshot.email": keyword },
      { "candidateSnapshot.currentCity": keyword },
      { "candidateSnapshot.skills": keyword },
    ];
  }

  const [applications, total, applicationCounts] = await Promise.all([
    Application.find(filter)
      .populate({
        path: "candidate",
        select: "bio education experience languages languageProficiencies hospitalityDepartments cuisineSpecializations jobPreferences",
      })
      .sort({ priorityApplication: -1, appliedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Application.countDocuments(filter),
    buildApplicationCounts(job._id),
  ]);

  res.status(200).json({
    success: true,
    data: {
      job: {
        id: job._id,
        title: job.title,
        slug: job.slug,
        status: job.status,
      },
      applicationCounts,
      applications: applications.map(formatRecruiterApplicationDetail),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

export const getRecruiterApplicationAiInsights = asyncHandler(async (req, res) => {
  const recruiter = await getOrCreateRecruiter(req.user);
  const entitlementRecruiter = await getEntitlementRecruiter(recruiter);
  const application = await getRecruiterApplicationOrThrow(
    req.params.applicationId,
    req.user._id,
    "application:manage"
  );

  const job = (
    await ensureRecruiterOwnsJob(
      application.job,
      req.user._id,
      "application:manage"
    )
  ).toObject();

  if (!job) {
    throw new ApiError(404, "Job not found for this application.");
  }

  const creditUsage = await consumeRecruiterCredit({
    recruiterId: entitlementRecruiter._id,
    field: "aiCredits",
    usageType: "application_match_insight",
    idempotencyKey: req.get("Idempotency-Key"),
    resourceType: "application",
    resourceId: application._id,
    emptyMessage: "You do not have automated match credits left. Upgrade your plan to generate another rules-based match insight.",
  });

  const insight = buildCandidateMatchInsight({ job, application });

  res.status(200).json({
    success: true,
    message: "Rules-based candidate match insight generated successfully.",
    data: {
      insight,
      creditsRemaining: creditUsage.creditsRemaining,
      creditReused: creditUsage.reused,
      scoringMethod: "deterministic_rules_v1",
    },
  });
});

export const getRecruiterJobAiRanking = asyncHandler(async (req, res) => {
  const recruiter = await getOrCreateRecruiter(req.user);
  const entitlementRecruiter = await getEntitlementRecruiter(recruiter);
  const job = await ensureRecruiterOwnsJob(
    req.params.jobId,
    req.user._id,
    "application:manage"
  );
  const applications = await Application.find({
    job: job._id,
    status: { $ne: "withdrawn" },
  })
    .populate("candidate")
    .sort({ appliedAt: -1 })
    .limit(100)
    .lean();

  const creditUsage = await consumeRecruiterCredit({
    recruiterId: entitlementRecruiter._id,
    field: "aiCredits",
    usageType: "job_candidate_ranking",
    idempotencyKey: req.get("Idempotency-Key"),
    resourceType: "job",
    resourceId: job._id,
    emptyMessage: "You do not have automated match credits left. Upgrade your plan to rank candidates with the rules-based matcher.",
  });

  const rankedApplications = applications
    .map((application) => ({
      application: formatRecruiterApplication(application),
      insight: buildCandidateMatchInsight({ job, application }),
    }))
    .sort((a, b) => b.insight.matchScore - a.insight.matchScore);

  res.status(200).json({
    success: true,
    message: "Rules-based candidate ranking generated successfully.",
    data: {
      job: {
        id: job._id,
        title: job.title,
        status: job.status,
      },
      rankedApplications,
      creditsRemaining: creditUsage.creditsRemaining,
      creditReused: creditUsage.reused,
      scoringMethod: "deterministic_rules_v1",
    },
  });
});

const getEndorsementJobIds = async (recruiter, recruiterUserId) => {
  const membership = recruiter.company
    ? await CompanyMembership.findOne({
        company: recruiter.company,
        user: recruiterUserId,
        status: "active",
      })
    : null;
  const jobFilter = membershipCan(membership, "application:view")
    ? buildCompanyJobAccessFilter(membership, recruiter.company, "application:view")
    : buildLegacyRecruiterJobFilter(recruiterUserId);
  const jobs = await Job.find(jobFilter).select("_id").limit(500).lean();
  return jobs.map((job) => job._id);
};

export const createRecruiterEmploymentEndorsement = asyncHandler(async (req, res) => {
  const recruiter = await getOrCreateRecruiter(req.user);

  if (recruiter.verification?.status !== "verified") {
    throw new ApiError(403, "Only verified recruiters can submit employment endorsements.");
  }

  const candidate = await Candidate.findById(req.body?.candidateId).populate(
    "user",
    "name email status"
  );

  if (!candidate || candidate.user?.status !== "active") {
    throw new ApiError(404, "Candidate not found or inactive.");
  }

  const accessibleJobIds = await getEndorsementJobIds(recruiter, req.user._id);
  const candidateApplication = await Application.exists({
    job: { $in: accessibleJobIds },
    candidate: candidate._id,
    status: { $ne: "withdrawn" },
  });
  if (!candidateApplication) {
    throw new ApiError(403, "Choose a candidate who applied to one of your accessible jobs.");
  }

  const roleTitle = sanitizeText(req.body?.roleTitle, 120);
  const companyName = sanitizeText(
    req.body?.companyName || recruiter.companyName,
    160
  );

  if (!roleTitle || !companyName) {
    throw new ApiError(400, "Company name and role title are required.");
  }

  const updatedRecruiter = await debitRecruiterPlanCredit({
    recruiterId: recruiter._id,
    field: "endorsementCredits",
    emptyMessage:
      "You do not have employment endorsement credits left. Upgrade your plan to submit endorsements.",
  });

  const endorsement = await EmploymentEndorsement.create({
    candidate: candidate._id,
    candidateUser: candidate.user._id,
    recruiterUser: req.user._id,
    recruiterProfile: recruiter._id,
    candidateExperienceId: sanitizeText(req.body?.candidateExperienceId, 80),
    companyName,
    roleTitle,
    startDate: req.body?.startDate ? new Date(req.body.startDate) : undefined,
    endDate: req.body?.endDate ? new Date(req.body.endDate) : undefined,
    currentlyWorking: Boolean(req.body?.currentlyWorking),
    rating: Math.min(Math.max(Number(req.body?.rating || 0), 0), 5),
    note: sanitizeText(req.body?.note, 1000),
    status: "pending",
  });

  await createNotification({
    recipient: candidate.user._id,
    type: "employment_endorsement_submitted",
    title: "Employment endorsement submitted",
    message: `${recruiter.companyName || "A verified recruiter"} submitted an employment endorsement for your profile.`,
    entityType: "employment_endorsement",
    entityId: endorsement._id,
    actionUrl: "/candidate/profile",
  });

  res.status(201).json({
    success: true,
    message: "Employment endorsement submitted for admin review.",
    data: {
      endorsement,
      creditsRemaining: updatedRecruiter.plan.endorsementCredits,
    },
  });
});

export const getRecruiterEmploymentEndorsements = asyncHandler(async (req, res) => {
  const recruiter = await getOrCreateRecruiter(req.user);
  const accessibleJobIds = await getEndorsementJobIds(recruiter, req.user._id);
  const [endorsements, applications] = await Promise.all([
    EmploymentEndorsement.find({ recruiterProfile: recruiter._id })
      .populate("candidateUser", "name email")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
    Application.find({
      job: { $in: accessibleJobIds },
      status: { $ne: "withdrawn" },
    })
      .select("candidate candidateSnapshot jobSnapshot appliedAt")
      .sort({ appliedAt: -1 })
      .limit(500)
      .lean(),
  ]);

  const eligibleCandidates = Array.from(
    applications.reduce((candidateMap, application) => {
      const candidateId = String(application.candidate || "");
      if (candidateId && !candidateMap.has(candidateId)) {
        candidateMap.set(candidateId, {
          id: candidateId,
          name: application.candidateSnapshot?.name || "Candidate",
          email: application.candidateSnapshot?.email || "",
          phone: application.candidateSnapshot?.phone || "",
          appliedFor: application.jobSnapshot?.title || "Job",
          appliedAt: application.appliedAt || null,
        });
      }
      return candidateMap;
    }, new Map()).values()
  );

  res.status(200).json({
    success: true,
    data: { endorsements, eligibleCandidates },
  });
});


export const getRecruiterApplicationById = asyncHandler(async (req, res) => {
  const application = await getRecruiterApplicationOrThrow(
    req.params.applicationId,
    req.user._id,
    "application:view"
  );

  res.status(200).json({
    success: true,
    data: {
      application: formatRecruiterApplicationDetail(application),
    },
  });
});

export const selectRecruiterHiringMode = asyncHandler(async (req, res) => {
  const hiringUseCase = String(req.body?.hiringUseCase || "").trim();
  const accountMode = hiringUseCaseToAccountMode[hiringUseCase];
  if (!accountMode) {
    throw new ApiError(400, "Choose how you will use KitchenJobs.", {
      code: "VALIDATION_FAILED",
      fieldErrors: { hiringUseCase: "Choose one hiring setup to continue." },
    });
  }

  const recruiter = await getOrCreateRecruiter(req.user);
  const membership = await requireActiveCompanyPermission(
    recruiter,
    req.user._id,
    "company:update"
  );
  if (membership.role !== "owner") {
    throw new ApiError(403, "Only the company owner can change the hiring mode.");
  }

  if (accountMode === "normal") {
    const activeMemberCount = await CompanyMembership.countDocuments({
      company: recruiter.company,
      status: "active",
    });
    if (activeMemberCount > 1) {
      throw new ApiError(
        409,
        "Remove additional company members before switching to own-business hiring."
      );
    }
  }

  recruiter.accountMode = accountMode;
  recruiter.set("onboarding.hiringModeSelected", true);
  if (accountMode === "agency") {
    recruiter.businessType = "recruitment_agency";
  } else if (recruiter.businessType === "recruitment_agency") {
    recruiter.businessType = undefined;
  }
  const onboarding = syncRecruiterOnboardingStatus(recruiter);
  await recruiter.save();
  const company = await syncCompanyFromRecruiter(recruiter, req.user);

  res.status(200).json({
    success: true,
    message:
      accountMode === "normal"
        ? "Own-business hiring enabled."
        : accountMode === "enterprise"
          ? "Company-team hiring enabled."
          : "Agency hiring selected. Client hiring tools remain restricted until verification.",
    data: {
      hiringUseCase,
      accountMode,
      agencyVerified:
        accountMode === "agency" && recruiter.verification?.status === "verified",
      onboarding: {
        hiringModeSelected: onboarding.hiringModeSelected,
        verificationSubmitted: onboarding.verificationSubmitted,
        requiredProfileCompleted: onboarding.requiredProfileCompleted,
        completed: onboarding.completed,
        completedAt: onboarding.completedAt,
        nextStep: onboarding.nextStep,
      },
      company: { id: company._id, accountMode: company.accountMode },
    },
  });
});

export const getRecruiterApplicationResume = asyncHandler(async (req, res) => {
  const application = await getRecruiterApplicationOrThrow(
    req.params.applicationId,
    req.user._id,
    "application:view"
  );
  const resume = application.resumeSnapshot || {};
  const resumeKey = resume.publicId || application.candidate?.resume?.publicId;
  const legacyUrl = resume.url || application.candidate?.resume?.url;

  if (!resumeKey && !legacyUrl) {
    throw new ApiError(404, "Candidate has not attached a resume.");
  }

  const originalName =
    resume.originalName ||
    application.candidate?.resume?.originalName ||
    "candidate-resume.pdf";
  const fileType =
    resume.fileType || application.candidate?.resume?.fileType || "";
  const resumeUrl = resumeKey
    ? await getR2SignedUrl(resumeKey, 60 * 5, {
        access: "private",
        responseContentDisposition: fileDisposition("attachment", originalName),
        responseContentType: fileType || undefined,
      })
    : legacyUrl;

  application.recruiterActivity = {
    ...(application.recruiterActivity?.toObject?.() || application.recruiterActivity || {}),
    lastViewedAt: new Date(),
    lastActionAt: new Date(),
    lastActionLabel: "Viewed candidate resume",
  };
  await application.save();

  if (application.candidate?._id) {
    await Candidate.updateOne(
      { _id: application.candidate._id },
      { $inc: { "resume.views": 1 } }
    );
  }

  res.setHeader("Cache-Control", "private, no-store");
  res.status(200).json({
    success: true,
    data: {
      resumeUrl,
      expiresInSeconds: resumeKey ? 300 : null,
      resume: {
        originalName,
        fileType,
        size: resume.size || application.candidate?.resume?.size || 0,
      },
    },
  });
});

export const getRecruiterInterviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 20,
    maxLimit: 50,
  });
  const scope = String(req.query.scope || "upcoming").toLowerCase();
  const now = new Date();
  const recruiter = await getOrCreateRecruiter(req.user);
  const membership = recruiter.company
    ? await CompanyMembership.findOne({ company: recruiter.company, user: req.user._id, status: "active" })
    : null;
  const accessibleJobIds = membershipCan(membership, "application:view")
    ? await Job.find(
        buildCompanyJobAccessFilter(
          membership,
          recruiter.company,
          "application:view"
        )
      ).distinct("_id")
    : await Job.find(buildLegacyRecruiterJobFilter(req.user._id)).distinct("_id");
  const ownershipFilter = { job: { $in: accessibleJobIds } };
  const filter = {
    ...ownershipFilter,
    "interview.scheduledAt": { $exists: true },
    "interview.status": { $in: ["scheduled", "rescheduled", "completed"] },
  };

  if (scope === "today") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    filter["interview.scheduledAt"] = { $gte: start, $lte: end };
  } else if (scope === "past") {
    filter["interview.scheduledAt"] = { $lt: now };
  } else if (scope === "pending") {
    filter["interview.coordinationStatus"] = { $in: [null, "awaiting_confirmation", "rescheduled", "attendance_pending_confirmation"] };
  } else if (scope === "reschedule") {
    filter["interview.coordinationStatus"] = { $in: ["reschedule_requested", "cannot_attend", "location_help"] };
  } else if (scope === "completed") {
    filter["interview.coordinationStatus"] = "completed";
  } else if (scope === "followup") {
    filter["interview.scheduledAt"] = { $lt: now };
    filter["interview.coordinationStatus"] = { $in: ["attendance_pending_confirmation", "disputed", "candidate_no_show", "recruiter_no_show", "postponed"] };
  } else if (scope !== "all") {
    filter["interview.scheduledAt"] = { $gte: now };
  }

  const keyword = getSafeSearchRegex(req.query.keyword);
  if (keyword) {
    filter.$or = [
      { "candidateSnapshot.name": keyword },
      { "candidateSnapshot.email": keyword },
      { "candidateSnapshot.phone": keyword },
      { "jobSnapshot.title": keyword },
      { "jobSnapshot.companyName": keyword },
    ];
  }

  const sortDirection = scope === "past" ? -1 : 1;
  const [interviews, total, counts] = await Promise.all([
    Application.find(filter)
      .sort({ "interview.scheduledAt": sortDirection, _id: sortDirection })
      .skip(skip)
      .limit(limit)
      .lean(),
    Application.countDocuments(filter),
    Application.aggregate([
      {
        $match: {
          ...ownershipFilter,
          "interview.scheduledAt": { $exists: true },
          "interview.status": { $in: ["scheduled", "rescheduled", "completed"] },
        },
      },
      {
        $facet: {
          upcoming: [
            { $match: { "interview.scheduledAt": { $gte: now } } },
            { $count: "count" },
          ],
          past: [
            { $match: { "interview.scheduledAt": { $lt: now } } },
            { $count: "count" },
          ],
          today: [
            {
              $match: {
                "interview.scheduledAt": {
                  $gte: new Date(new Date(now).setHours(0, 0, 0, 0)),
                  $lte: new Date(new Date(now).setHours(23, 59, 59, 999)),
                },
              },
            },
            { $count: "count" },
          ],
          pending: [
            { $match: { "interview.coordinationStatus": { $in: [null, "awaiting_confirmation", "rescheduled", "attendance_pending_confirmation"] } } },
            { $count: "count" },
          ],
          reschedule: [
            { $match: { "interview.coordinationStatus": { $in: ["reschedule_requested", "cannot_attend", "location_help"] } } },
            { $count: "count" },
          ],
          completed: [
            { $match: { "interview.coordinationStatus": "completed" } },
            { $count: "count" },
          ],
          followup: [
            { $match: { "interview.scheduledAt": { $lt: now }, "interview.coordinationStatus": { $in: ["attendance_pending_confirmation", "disputed", "candidate_no_show", "recruiter_no_show", "postponed"] } } },
            { $count: "count" },
          ],
        },
      },
    ]),
  ]);

  const countFacet = counts[0] || {};
  const countValue = (key) => countFacet[key]?.[0]?.count || 0;

  res.status(200).json({
    success: true,
    data: {
      interviews: interviews.map(formatRecruiterInterview),
      counts: {
        upcoming: countValue("upcoming"),
        today: countValue("today"),
        past: countValue("past"),
        pending: countValue("pending"),
        reschedule: countValue("reschedule"),
        completed: countValue("completed"),
        followup: countValue("followup"),
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

export const updateRecruiterPlacementOutcome = asyncHandler(async (req, res) => {
  const action = String(req.body?.action || "").trim();
  const candidateMessage = normalizePlacementNote(req.body?.candidateMessage, 500);
  const privateNote = normalizePlacementNote(req.body?.privateNote, 1000);
  if (!RECRUITER_PLACEMENT_ACTIONS.includes(action)) {
    throw new ApiError(400, "Choose a valid offer or joining action.");
  }

  const application = await getRecruiterApplicationOrThrow(
    req.params.applicationId,
    req.user._id,
    "application:manage"
  );
  if (["withdrawn", "rejected"].includes(application.status)) {
    throw new ApiError(409, "A withdrawn or rejected application cannot receive a placement outcome.");
  }

  const now = new Date();
  if (action === "send_offer") {
    if (!["interview_scheduled", "hired"].includes(application.status)) {
      throw new ApiError(409, "Complete the interview stage before recording an employment offer.");
    }
    if (application.placementOutcome?.offer?.sentAt) {
      throw new ApiError(409, "An offer is already recorded. Existing offer history cannot be overwritten.");
    }
    if (application.placementOutcome?.candidateResponse?.status &&
        application.placementOutcome.candidateResponse.status !== "pending") {
      throw new ApiError(409, "The candidate already responded. Existing offer history cannot be overwritten.");
    }
    const joiningDate = normalizeJoiningDate(req.body?.joiningDate, now);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (!joiningDate || joiningDate < today) {
      throw new ApiError(400, "Choose a valid joining date from today through the next 12 months.");
    }

    application.set("placementOutcome", {
      status: "offer_sent",
      offer: {
        joiningDate,
        candidateMessage,
        privateRecruiterNote: privateNote,
        sentAt: now,
        sentBy: req.user._id,
      },
      candidateResponse: { status: "pending" },
      candidateJoining: { status: "pending" },
      recruiterJoining: { status: "pending" },
      history: [{ action, actorRole: "recruiter", note: candidateMessage, at: now, by: req.user._id }],
    });
  } else {
    const outcome = application.placementOutcome;
    if (!outcome?.offer?.sentAt) throw new ApiError(409, "Record an offer before updating its outcome.");
    if (FINAL_PLACEMENT_STATUSES.includes(outcome.status)) {
      throw new ApiError(409, "This placement outcome is final. Contact support if a correction is required.");
    }

    if (action === "withdraw_offer") {
      outcome.withdrawnAt = now;
    } else {
      const response = String(req.body?.response || "").trim();
      if (!RECRUITER_JOINING_RESPONSES.includes(response)) {
        throw new ApiError(400, "Choose joined, postponed, or did not join.");
      }
      if (outcome.candidateResponse?.status !== "accepted") {
        throw new ApiError(409, "The candidate must accept the offer before joining can be confirmed.");
      }
      if (response === "postponed") {
        const joiningDate = normalizeJoiningDate(req.body?.joiningDate, now);
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (!joiningDate || joiningDate < today) {
          throw new ApiError(400, "Choose the revised joining date.");
        }
        outcome.offer.joiningDate = joiningDate;
      }
      outcome.recruiterJoining = {
        status: response,
        privateNote,
        confirmedAt: now,
        confirmedBy: req.user._id,
      };
    }

    outcome.status = derivePlacementStatus(outcome);
    if (outcome.status === "verified") {
      outcome.verifiedAt ||= now;
      application.status = "hired";
    }
    if (outcome.status === "disputed") outcome.disputedAt ||= now;
    outcome.history.push({ action, actorRole: "recruiter", note: candidateMessage, at: now, by: req.user._id });
    application.markModified("placementOutcome");
  }

  await application.save();
  const outcome = application.placementOutcome;
  await createNotification({
    recipient: application.candidateUser,
    type: "application_status_updated",
    title: action === "send_offer" ? "Employment offer recorded" : "Placement outcome updated",
    message: action === "send_offer"
      ? `An employment offer was recorded for ${application.jobSnapshot?.title || "your application"}. Review and respond in Applications.`
      : `The employer updated the placement outcome for ${application.jobSnapshot?.title || "your application"}.`,
    entityType: "application",
    entityId: application._id,
    actionUrl: "/candidate/applications",
    eventCode: action === "send_offer" ? "PLACEMENT_OFFER_RECEIVED" : outcome.status === "disputed" ? "PLACEMENT_OUTCOME_DISPUTED" : "PLACEMENT_OUTCOME_UPDATED",
    eventData: { jobTitle: application.jobSnapshot?.title, status: outcome.status },
  });

  res.status(200).json({
    success: true,
    message: outcome.status === "verified"
      ? "Joining verified by the candidate and recruiter."
      : action === "send_offer" ? "Offer recorded and candidate notified." : "Placement outcome updated.",
    data: { application: formatRecruiterApplicationDetail(application) },
  });
});

export const updateRecruiterApplicationStatus = asyncHandler(async (req, res) => {
  const { status, note, interview } = req.body;
  const reasonCode = String(req.body?.reasonCode || "").trim();
  const candidateMessage = normalizeCandidateMessage(req.body?.candidateMessage);
  const internalNote = normalizeInternalNote(req.body?.internalNote);

  if (!recruiterApplicationStatuses.includes(status)) {
    throw new ApiError(400, "Invalid application status.");
  }
  if (status === "rejected" && !APPLICATION_REJECTION_REASONS.includes(reasonCode)) {
    throw new ApiError(400, "Choose a candidate-safe rejection reason.", {
      code: "REJECTION_REASON_REQUIRED",
    });
  }

  const application = await getRecruiterApplicationOrThrow(
    req.params.applicationId,
    req.user._id,
    "application:manage"
  );

  if (application.status === "withdrawn") {
    throw new ApiError(409, "This application was withdrawn by the candidate and cannot be reopened.");
  }

  assertApplicationTransition(application.status, status, { interview });

  const shouldConsumeInterviewCredit =
    status === "interview_scheduled" &&
    application.status !== "interview_scheduled" &&
    Boolean(interview?.scheduledAt);

  let recruiterForInterview;
  let interviewCreditDebited = false;

  if (shouldConsumeInterviewCredit) {
    const currentRecruiter = await getOrCreateRecruiter(req.user);
    recruiterForInterview = await getEntitlementRecruiter(currentRecruiter);
    const { entitlements } =
      assertRecruiterCanScheduleInterview(recruiterForInterview);

    if (entitlements.interviewCredits !== Number.POSITIVE_INFINITY) {
      const creditUpdate = await Recruiter.findOneAndUpdate(
        {
          _id: recruiterForInterview._id,
          ...getActiveRecruiterCreditFilter("interviewCredits"),
        },
        { $inc: { "plan.interviewCredits": -1 } },
        { returnDocument: "after" }
      );

      if (!creditUpdate) {
        throw new ApiError(
          402,
          "You do not have interview scheduling credits left. Upgrade your recruiter plan to schedule more interviews."
        );
      }

      interviewCreditDebited = true;
    }
  }

  const responseAt = new Date();
  const candidateSafeNote = status === "rejected"
    ? candidateMessage || getCandidateOutcomeMessage(reasonCode, "en")
    : normalizeCandidateMessage(note);
  application.status = status;
  application.responseTracking = application.responseTracking || {};
  if (!application.responseTracking.firstRespondedAt && status !== "applied") {
    application.responseTracking.firstRespondedAt = responseAt;
  }
  if (!application.responseTracking.firstViewedAt) {
    application.responseTracking.firstViewedAt = responseAt;
  }
  if (["hired", "rejected"].includes(status)) {
    application.responseTracking.closedAt = responseAt;
    application.recruiterDecision = {
      reasonCode: status === "hired" ? "hired" : reasonCode,
      candidateMessage: candidateSafeNote || getCandidateOutcomeMessage(status === "hired" ? "hired" : reasonCode, "en"),
      messageCustomized: Boolean(candidateMessage || (status !== "rejected" && note)),
      internalNote,
      decidedAt: responseAt,
      decidedBy: req.user._id,
      source: "application_action",
    };
  }

  if (status === "interview_scheduled" && interview) {
    const existingInterview = application.interview?.toObject?.() || application.interview || {};
    application.interview = applyInterviewSchedule({
      existing: existingInterview,
      schedule: normalizeInterviewPayload(interview),
      changedBy: req.user._id,
      now: responseAt,
    });
  }

  application.timeline.push({
    status,
    label: statusLabels[status] || status,
    note: candidateSafeNote,
    at: responseAt,
    by: req.user._id,
  });

  application.recruiterActivity = {
    ...application.recruiterActivity,
    lastActionAt: responseAt,
    lastActionLabel: statusLabels[status] || status,
  };

  if (!application.recruiterActivity.lastViewedAt) {
    application.recruiterActivity.lastViewedAt = responseAt;
  }

  try {
    await application.save();
  } catch (error) {
    if (interviewCreditDebited && recruiterForInterview?._id) {
      await Recruiter.updateOne(
        { _id: recruiterForInterview._id },
        { $inc: { "plan.interviewCredits": 1 } }
      );
    }
    throw error;
  }

  await createNotification({
    recipient: application.candidateUser,
    type: "application_status_updated",
    title: "Application status updated",
    eventCode: "APPLICATION_STATUS_UPDATED",
    eventData: { jobTitle: application.jobSnapshot.title, status },
    message: `Your application for ${application.jobSnapshot.title} is now ${
      statusLabels[status] || status
    }.`,
    entityType: "application",
    entityId: application._id,
    actionUrl: "/candidate/applications",
  });

  const candidatePreference = await Candidate.findOne({ user: application.candidateUser }).select("settings.uiLanguage").lean();
  const candidateLocale = normalizeLocale(candidatePreference?.settings?.uiLanguage);
  const candidateEmailNote = status === "rejected" && !candidateMessage
    ? getCandidateOutcomeMessage(reasonCode, candidateLocale)
    : candidateSafeNote;
  const clientUrl = process.env.CLIENT_URL?.replace(/\/$/, "");
  const isInterviewScheduled = status === "interview_scheduled";
  await sendEmailSafely(
    {
      to: application.candidateSnapshot.email,
      subject: isInterviewScheduled
        ? `${candidateLocale === "hi" ? "इंटरव्यू तय है" : "Interview scheduled"}: ${application.jobSnapshot.title}`
        : `${candidateLocale === "hi" ? "आवेदन की जानकारी" : "Application update"}: ${application.jobSnapshot.title}`,
      html: isInterviewScheduled
        ? interviewScheduledEmail({
            candidateName: application.candidateSnapshot.name,
            jobTitle: application.jobSnapshot.title,
            interview: application.interview,
            note: candidateSafeNote,
            dashboardUrl: clientUrl
              ? `${clientUrl}/${candidateLocale}/candidate/applications`
              : undefined,
            locale: candidateLocale,
          })
        : applicationStatusEmail({
            candidateName: application.candidateSnapshot.name,
            jobTitle: application.jobSnapshot.title,
            status: statusLabels[status] || status,
            note: candidateEmailNote,
            dashboardUrl: clientUrl
              ? `${clientUrl}/${candidateLocale}/candidate/applications`
              : undefined,
            locale: candidateLocale,
          }),
      tags: [
        {
          name: "category",
          value: isInterviewScheduled
            ? "interview_scheduled"
            : "application_status",
        },
      ],
    },
    isInterviewScheduled
      ? "interview schedule notification"
      : "application status notification"
  );
  if (isInterviewScheduled) await sendInterviewScheduledWhatsapp(application);
  else await sendApplicationStatusWhatsapp(application, statusLabels[status] || status);

  res.status(200).json({
    success: true,
    message: "Application status updated successfully.",
    data: {
      application: formatRecruiterApplication(application),
    },
  });
});

export const manageRecruiterApplicationInterview = asyncHandler(async (req, res) => {
  const action = String(req.body?.action || "").trim().toLowerCase();
  if (!["reschedule", "cancel", "feedback", "attendance"].includes(action)) {
    throw new ApiError(400, "Choose a valid interview action.");
  }

  const application = await getRecruiterApplicationOrThrow(
    req.params.applicationId,
    req.user._id,
    action === "feedback"
      ? ["interview:feedback", "application:manage"]
      : "application:manage"
  );

  let debitedRecruiter = null;
  let notifyCandidate = false;
  let emailSubject = "";
  let emailHtml = "";
  const candidatePreference = await Candidate.findOne({ user: application.candidateUser }).select("settings.uiLanguage").lean();
  const candidateLocale = normalizeLocale(candidatePreference?.settings?.uiLanguage);
  const candidateApplicationsUrl = process.env.CLIENT_URL
    ? `${process.env.CLIENT_URL.replace(/\/$/, "")}/${candidateLocale}/candidate/applications`
    : undefined;

  if (action === "reschedule") {
    const interviewPayload = normalizeInterviewPayload(
      req.body?.interview || req.body
    );
    const hadInterview = Boolean(application.interview?.scheduledAt);
    debitedRecruiter = await debitInterviewCreditIfNeeded({
      application,
      recruiterUser: req.user,
    });

    const existingInterview =
      application.interview?.toObject?.() || application.interview || {};

    application.status = "interview_scheduled";
    application.interview = applyInterviewSchedule({
      existing: existingInterview,
      schedule: interviewPayload,
      changedBy: req.user._id,
    });

    const label = hadInterview ? "Interview Rescheduled" : "Interview Scheduled";
    const note =
      sanitizeText(req.body?.note, 500) ||
      sanitizeText(interviewPayload.notes, 500) ||
      label;

    application.timeline.push({
      status: "interview_scheduled",
      label,
      note,
      at: new Date(),
      by: req.user._id,
    });

    application.recruiterActivity = {
      ...application.recruiterActivity,
      lastActionAt: new Date(),
      lastActionLabel: label,
      lastViewedAt: application.recruiterActivity?.lastViewedAt || new Date(),
    };

    notifyCandidate = true;
    emailSubject = `${candidateLocale === "hi" ? (hadInterview ? "इंटरव्यू की नई तारीख तय है" : "इंटरव्यू तय है") : label}: ${application.jobSnapshot.title}`;
    emailHtml = interviewScheduledEmail({
      candidateName: application.candidateSnapshot.name,
      jobTitle: application.jobSnapshot.title,
      interview: application.interview,
      note,
      dashboardUrl: candidateApplicationsUrl,
      locale: candidateLocale,
    });
  }

  if (action === "cancel") {
    if (!application.interview?.scheduledAt) {
      throw new ApiError(400, "No interview is scheduled for this application.");
    }

    const reason = sanitizeText(req.body?.reason || req.body?.note, 500);
    const existingInterview =
      application.interview?.toObject?.() || application.interview || {};

    application.status = "under_review";
    application.interview = {
      ...existingInterview,
      status: "cancelled",
      coordinationStatus: "cancelled",
      cancelledAt: new Date(),
      cancellationReason: reason,
    };

    application.timeline.push({
      status: "under_review",
      label: "Interview Cancelled",
      note: reason || "Interview cancelled by recruiter.",
      at: new Date(),
      by: req.user._id,
    });

    application.recruiterActivity = {
      ...application.recruiterActivity,
      lastActionAt: new Date(),
      lastActionLabel: "Interview Cancelled",
      lastViewedAt: application.recruiterActivity?.lastViewedAt || new Date(),
    };

    notifyCandidate = true;
    emailSubject = `${candidateLocale === "hi" ? "इंटरव्यू रद्द हुआ" : "Interview cancelled"}: ${application.jobSnapshot.title}`;
    emailHtml = applicationStatusEmail({
      candidateName: application.candidateSnapshot.name,
      jobTitle: application.jobSnapshot.title,
      status: candidateLocale === "hi" ? "इंटरव्यू रद्द हुआ" : "Interview Cancelled",
      note: reason || (candidateLocale === "hi" ? "भर्ती करने वाले व्यक्ति ने तय इंटरव्यू रद्द कर दिया है।" : "The recruiter has cancelled the scheduled interview."),
      dashboardUrl: candidateApplicationsUrl,
      locale: candidateLocale,
    });
  }

  if (action === "feedback") {
    if (!application.interview?.scheduledAt) {
      throw new ApiError(400, "Schedule an interview before adding feedback.");
    }

    const feedback = req.body?.feedback || {};
    const rating = Math.min(Math.max(Number(feedback.rating) || 0, 0), 5);
    const recommendation = interviewRecommendations.includes(
      String(feedback.recommendation || "")
    )
      ? String(feedback.recommendation || "")
      : "";
    const existingInterview =
      application.interview?.toObject?.() || application.interview || {};

    const canRecordCompletion = feedback.markCompleted && (!existingInterview.attendance?.recruiter?.status || existingInterview.attendance.recruiter.status === "pending");
    const nextInterview = {
      ...existingInterview,
      attendance: canRecordCompletion ? {
        ...(existingInterview.attendance || {}),
        recruiter: {
          status: "attended",
          privateNote: sanitizeText(feedback.notes, 1000),
          recordedAt: new Date(),
          recordedBy: req.user._id,
        },
      } : existingInterview.attendance,
      feedback: {
        rating,
        recommendation,
        notes: sanitizeText(feedback.notes, 1500),
        strengths: sanitizeText(feedback.strengths, 1000),
        concerns: sanitizeText(feedback.concerns, 1000),
        submittedAt: new Date(),
        submittedBy: req.user._id,
      },
    };
    nextInterview.coordinationStatus = deriveInterviewCoordinationStatus(nextInterview);
    if (nextInterview.coordinationStatus === "completed") {
      nextInterview.status = "completed";
      nextInterview.completedAt ||= new Date();
    }
    application.interview = nextInterview;

    application.timeline.push({
      status: application.status,
      label: feedback.markCompleted
        ? "Interview Feedback Added"
        : "Interview Feedback Updated",
      note:
        sanitizeText(feedback.notes, 500) ||
        "Recruiter added interview feedback.",
      at: new Date(),
      by: req.user._id,
    });

    application.recruiterActivity = {
      ...application.recruiterActivity,
      lastActionAt: new Date(),
      lastActionLabel: "Interview Feedback Added",
      lastViewedAt: application.recruiterActivity?.lastViewedAt || new Date(),
    };
  }

  if (action === "attendance") {
    if (!application.interview?.scheduledAt) {
      throw new ApiError(400, "Schedule an interview before recording attendance.");
    }
    const attendanceAction = String(req.body?.attendance || "").trim().toLowerCase();
    if (!RECRUITER_INTERVIEW_ATTENDANCE_ACTIONS.includes(attendanceAction)) {
      throw new ApiError(400, "Choose a valid attendance outcome.");
    }
    if (new Date() < new Date(application.interview.scheduledAt)) {
      throw new ApiError(409, "Attendance can be recorded after the interview start time.");
    }
    const statusMap = {
      attended: "attended",
      candidate_did_not_attend: "candidate_no_show",
      recruiter_did_not_attend: "recruiter_no_show",
      interview_postponed: "postponed",
    };
    const existingInterview = application.interview?.toObject?.() || application.interview || {};
    if (existingInterview.attendance?.recruiter?.status && existingInterview.attendance.recruiter.status !== "pending") {
      throw new ApiError(409, "Recruiter attendance is already recorded. Contact support if it needs correction.");
    }
    const nextInterview = {
      ...existingInterview,
      attendance: {
        ...(existingInterview.attendance || {}),
        recruiter: {
          status: statusMap[attendanceAction],
          privateNote: normalizeInterviewNote(req.body?.note, 1000),
          recordedAt: new Date(),
          recordedBy: req.user._id,
        },
      },
    };
    nextInterview.coordinationStatus = deriveInterviewCoordinationStatus(nextInterview);
    if (nextInterview.coordinationStatus === "completed") {
      nextInterview.status = "completed";
      nextInterview.completedAt ||= new Date();
    }
    application.interview = nextInterview;
    application.timeline.push({
      status: application.status,
      label: "Recruiter Attendance Recorded",
      note: attendanceAction.replaceAll("_", " "),
      at: new Date(),
      by: req.user._id,
    });
  }

  try {
    await application.save();
  } catch (error) {
    if (debitedRecruiter?._id) {
      await Recruiter.updateOne(
        { _id: debitedRecruiter._id },
        { $inc: { "plan.interviewCredits": 1 } }
      );
    }
    throw error;
  }

  if (notifyCandidate) {
    await createNotification({
      recipient: application.candidateUser,
      type: "application_status_updated",
      title: action === "cancel" ? "Interview cancelled" : "Interview updated",
      eventCode: action === "cancel" ? "INTERVIEW_CANCELLED" : "INTERVIEW_UPDATED",
      eventData: { jobTitle: application.jobSnapshot.title },
      message:
        action === "cancel"
          ? `Your interview for ${application.jobSnapshot.title} was cancelled.`
          : `Your interview for ${application.jobSnapshot.title} has been updated.`,
      entityType: "application",
      entityId: application._id,
      actionUrl: "/candidate/applications",
    });

    await sendEmailSafely(
      {
        to: application.candidateSnapshot.email,
        subject: emailSubject,
        html: emailHtml,
        tags: [
          {
            name: "category",
            value:
              action === "cancel"
                ? "interview_cancelled"
                : "interview_rescheduled",
          },
        ],
      },
      action === "cancel"
        ? "interview cancellation notification"
        : "interview update notification"
    );
    if (action === "reschedule") await sendInterviewScheduledWhatsapp(application);
    if (action === "cancel") await sendApplicationStatusWhatsapp(application, "Interview Cancelled");
  }

  if (action === "attendance") {
    await createNotification({
      recipient: application.candidateUser,
      type: "application_status_updated",
      title: "Recruiter recorded interview attendance",
      message: `The recruiter recorded an interview outcome for ${application.jobSnapshot.title}. Please record what happened from your side.`,
      entityType: "application",
      entityId: application._id,
      actionUrl: `/candidate/applications?application=${application._id}`,
      eventCode: application.interview?.coordinationStatus === "disputed" ? "INTERVIEW_ATTENDANCE_DISPUTED" : "INTERVIEW_ATTENDANCE_UPDATED",
      eventData: { status: application.interview?.coordinationStatus },
    });
  }

  res.status(200).json({
    success: true,
    message:
      action === "cancel"
        ? "Interview cancelled successfully."
        : action === "feedback"
          ? "Interview feedback saved successfully."
          : "Interview updated successfully.",
    data: {
      application: formatRecruiterApplication(application),
    },
  });
});
