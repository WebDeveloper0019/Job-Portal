import slugify from "slugify";
import Candidate from "../models/Candidate.js";
import EmploymentEndorsement from "../models/EmploymentEndorsement.js";
import Recruiter from "../models/Recruiter.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import RecruiterCandidate from "../models/RecruiterCandidate.js";
import RecruiterTransaction from "../models/RecruiterTransaction.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import {
  buildR2Key,
  deleteFromR2,
  getR2SignedUrl,
  uploadBufferToR2,
} from "../utils/r2Storage.js";
import { createNotification } from "../utils/createNotification.js";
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
  assertRecruiterCanPublishJob,
  assertRecruiterCanScheduleInterview,
} from "../utils/recruiterPlans.js";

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

const allowedJobFields = [
  "title",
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
  "offer",
  "hired",
  "rejected",
];

const interviewModes = ["online", "in_person", "phone"];
const interviewRecommendations = ["", "strong_hire", "hire", "hold", "reject"];

const statusLabels = {
  applied: "Applied",
  viewed: "Viewed",
  under_review: "Under Review",
  shortlisted: "Shortlisted",
  interview_scheduled: "Interview Scheduled",
  offer: "Offer",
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
    key: "offer",
    label: "Offer",
    description: "Candidates moved to offer stage.",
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
    .slice(0, 8);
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
  let score = 0;

  if (profile.companyName) score += 20;
  if (profile.businessType) score += 10;
  if (profile.description) score += 15;
  if (profile.contactPerson?.name) score += 10;
  if (profile.contactPerson?.email) score += 10;
  if (profile.contactPerson?.phone) score += 10;
  if (profile.address?.city) score += 10;
  if (profile.companyLogo?.url) score += 10;
  if (profile.website) score += 5;

  return Math.min(score, 100);
};

const getOrCreateRecruiter = async (user) => {
  let recruiter = await Recruiter.findOne({ user: user._id }).populate(
    "user",
    "name email phone role avatar"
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
    recruiter = await recruiter.populate("user", "name email phone role avatar");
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

const normalizeJobData = (data) => {
  const jobData = { ...data };

  if (jobData.skills) jobData.skills = sanitizeStringArray(jobData.skills, 40);
  if (jobData.tags) jobData.tags = sanitizeStringArray(jobData.tags, 20);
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

const ensureRecruiterOwnsJob = async (jobId, recruiterId) => {
  const job = await Job.findOne({ _id: jobId, postedBy: recruiterId });

  if (!job) {
    throw new ApiError(404, "Job not found.");
  }

  return job;
};

const getRecruiterApplicationOrThrow = async (applicationId, recruiterId) => {
  const application = await Application.findOne({
    _id: applicationId,
    recruiter: recruiterId,
  });

  if (!application) {
    throw new ApiError(404, "Application not found.");
  }

  return application;
};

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
    offers: countMap.offer || 0,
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
  resume: application.resumeSnapshot,
  screeningAnswers: application.screeningAnswers || [],
  job: application.jobSnapshot,
  recruiterActivity: application.recruiterActivity,
  interview: application.interview,
  timeline: application.timeline,
});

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
  interview: application.interview,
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
      [`plan.${field}`]: { $gt: 0 },
    },
    { $inc: { [`plan.${field}`]: -1 } },
    { new: true }
  );

  if (!updatedRecruiter) {
    throw new ApiError(402, emptyMessage);
  }

  return updatedRecruiter;
};

const buildCandidateMatchInsight = ({ job, application }) => {
  const candidate = application.candidateSnapshot || {};
  const candidateSkills = candidate.skills || [];
  const jobTokens = tokenizeForMatch([
    job?.title,
    job?.skills || [],
    job?.tags || [],
    job?.requirements || [],
    job?.responsibilities || [],
    job?.category,
  ]);
  const candidateTokens = tokenizeForMatch([
    candidate.headline,
    candidate.currentCity,
    candidateSkills,
    application.coverNote,
    application.screeningAnswers?.map((answer) => answer.answer),
  ]);
  const matchedTokens = jobTokens.filter((token) => candidateTokens.includes(token));
  const missingTokens = jobTokens.filter((token) => !candidateTokens.includes(token));
  const skillOverlap = jobTokens.length
    ? Math.round((matchedTokens.length / jobTokens.length) * 70)
    : 20;
  const experienceMonths = Number(candidate.totalExperienceMonths || 0);
  const requiredExperienceMonths = Number(job?.experience?.min || 0) * 12;
  const experienceScore =
    !requiredExperienceMonths || experienceMonths >= requiredExperienceMonths
      ? 20
      : Math.max(5, Math.round((experienceMonths / requiredExperienceMonths) * 20));
  const resumeScore = application.resumeSnapshot?.url ? 10 : 0;
  const matchScore = Math.min(100, Math.max(5, skillOverlap + experienceScore + resumeScore));
  const displayMatches = matchedTokens.slice(0, 8);
  const displayGaps = missingTokens.slice(0, 8);

  return {
    matchScore,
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
      `${displayMatches.length} relevant keyword/skill match(es) found.`,
      application.resumeSnapshot?.url
        ? "Resume is available for review."
        : "Resume is not attached, so confidence is lower.",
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
  const { entitlements } = assertRecruiterCanScheduleInterview(recruiterForInterview);

  if (entitlements.interviewCredits === Number.POSITIVE_INFINITY) {
    return null;
  }

  const creditUpdate = await Recruiter.findOneAndUpdate(
    {
      _id: recruiterForInterview._id,
      "plan.interviewCredits": { $gt: 0 },
    },
    { $inc: { "plan.interviewCredits": -1 } },
    { new: true }
  );

  if (!creditUpdate) {
    throw new ApiError(
      402,
      "You do not have interview scheduling credits left. Upgrade your recruiter plan to schedule more interviews."
    );
  }

  return recruiterForInterview;
};

export const getMyRecruiterProfile = asyncHandler(async (req, res) => {
  const recruiter = await getOrCreateRecruiter(req.user);

  res.status(200).json({
    success: true,
    data: { recruiter },
  });
});

export const updateMyRecruiterProfile = asyncHandler(async (req, res) => {
  const updateData = normalizeCompanyLinks(
    pickAllowedFields(req.body, allowedProfileFields)
  );

  if (updateData.companyName) {
    updateData.companySlug = slugify(updateData.companyName, {
      lower: true,
      strict: true,
      trim: true,
    });
  }

  let recruiter = await Recruiter.findOneAndUpdate(
    { user: req.user._id },
    { $set: updateData },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).populate("user", "name email phone role avatar");

  recruiter.profileCompletion = calculateRecruiterCompletion(recruiter);
  await recruiter.save();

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
    await deleteFromR2(oldLogoKey);
  }

  const logoUrl = uploadedFile.url || (await getR2SignedUrl(uploadedFile.key));

  recruiter.companyLogo = {
    url: logoUrl,
    key: uploadedFile.key,
  };
  recruiter.profileCompletion = calculateRecruiterCompletion(recruiter);
  await recruiter.save();

  await Job.updateMany(
    { postedBy: req.user._id },
    {
      $set: {
        "company.logo": logoUrl,
      },
    }
  );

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

  if (recruiter.companyLogo?.key) {
    await deleteFromR2(recruiter.companyLogo.key);
  }

  recruiter.companyLogo = {};
  recruiter.profileCompletion = calculateRecruiterCompletion(recruiter);
  await recruiter.save();

  await Job.updateMany(
    { postedBy: req.user._id },
    {
      $unset: {
        "company.logo": "",
      },
    }
  );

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
      signedUrl: document.key ? await getR2SignedUrl(document.key) : "",
    }))
  );

  res.status(200).json({
    success: true,
    data: {
      verification,
    },
  });
});

export const uploadRecruiterVerificationDocument = asyncHandler(
  async (req, res) => {
    if (!req.file) {
      throw new ApiError(400, "Verification document is required.");
    }

    const recruiter = await getOrCreateRecruiter(req.user);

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
      },
    });

    const signedUrl = await getR2SignedUrl(uploadedFile.key);

    const document = {
      url: "",
      key: uploadedFile.key,
      originalName: req.file.originalname,
      fileType: req.file.mimetype,
      size: req.file.size,
      uploadedAt: new Date(),
    };

    recruiter.verification.documents.push(document);
    await recruiter.save();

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
  const {
    companyLegalName,
    registrationNumber,
    designation,
    website,
    address,
  } = req.body;

  if (!companyLegalName || !designation || !address?.city) {
    throw new ApiError(
      400,
      "Company legal name, designation and address.city are required."
    );
  }

  if (!recruiter.verification.documents.length) {
    throw new ApiError(400, "Upload at least one verification document.");
  }

  recruiter.verification.companyLegalName = companyLegalName;
  recruiter.verification.registrationNumber = registrationNumber;
  recruiter.verification.designation = designation;
  recruiter.verification.website = website;
  recruiter.verification.address = address;
  recruiter.verification.status = "pending";
  recruiter.verification.submittedAt = new Date();
  recruiter.verification.rejectionReason = undefined;

  await recruiter.save();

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

  const [jobStats, applicationStats, recentJobs, recentApplications] =
    await Promise.all([
      Job.aggregate([
        { $match: { postedBy: req.user._id } },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            applications: { $sum: "$applicationsCount" },
          },
        },
      ]),
      Application.aggregate([
        { $match: { recruiter: req.user._id } },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]),
      Job.find({ postedBy: req.user._id })
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
      Application.find({ recruiter: req.user._id })
        .sort({ appliedAt: -1 })
        .limit(8)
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

  res.status(200).json({
    success: true,
    data: {
      recruiter: {
        id: recruiter._id,
        companyName: recruiter.companyName,
        companyLogo: recruiter.companyLogo,
        profileCompletion: recruiter.profileCompletion,
        verificationStatus: recruiter.verification.status,
        plan: recruiter.plan,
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
        offers: applicationStatsMap.offer || 0,
        hired: applicationStatsMap.hired || 0,
        rejected: applicationStatsMap.rejected || 0,
      },
      recentJobs: recentJobs.map(formatRecentRecruiterJob),
      recentApplications: recentApplications.map(formatRecentRecruiterApplication),
    },
  });
});

export const getRecruiterAnalytics = asyncHandler(async (req, res) => {
  const recruiter = await getOrCreateRecruiter(req.user);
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
      { $match: { postedBy: req.user._id } },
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
      postedBy: req.user._id,
      createdAt: rangeMatch,
    }),
    Application.aggregate([
      { $match: { recruiter: req.user._id, appliedAt: rangeMatch } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Application.aggregate([
      { $match: { recruiter: req.user._id, appliedAt: rangeMatch } },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: "$appliedAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Job.aggregate([
      { $match: { postedBy: req.user._id, createdAt: rangeMatch } },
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
          user: req.user._id,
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
      { $match: { recruiter: req.user._id, appliedAt: rangeMatch } },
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
    Job.find({ postedBy: req.user._id })
      .select("_id title status views applicationsCount openings jobType category location createdAt")
      .sort({ applicationsCount: -1, views: -1, createdAt: -1 })
      .limit(8)
      .lean(),
    Job.aggregate([
      { $match: { postedBy: req.user._id } },
      { $group: { _id: "$jobType", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Job.aggregate([
      { $match: { postedBy: req.user._id } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Application.aggregate([
      {
        $match: {
          recruiter: req.user._id,
          "interview.scheduledAt": rangeMatch,
        },
      },
      { $group: { _id: "$interview.status", count: { $sum: 1 } } },
    ]),
    RecruiterCandidate.aggregate([
      { $match: { recruiterUser: req.user._id } },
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
      { $match: { user: req.user._id, createdAt: rangeMatch } },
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
  const successfulOutcomes =
    Number(applicationStatusMap.hired || 0) + Number(applicationStatusMap.offer || 0);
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
    insights.push("Schedule interviews from ATS to move qualified candidates faster.");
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
        plan: recruiter.plan,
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
        offers: applicationStatusMap.offer || 0,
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

  const filter = { postedBy: req.user._id };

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
  const recruiter = await getOrCreateRecruiter(req.user);
  const jobData = normalizeJobData(pickAllowedFields(req.body, allowedJobFields));
  const shouldPublish = req.body?.publish !== false;

  if (!jobData.title || !jobData.description || !jobData.location?.city) {
    throw new ApiError(400, "Title, description and location.city are required.");
  }

  let entitlements = null;
  let creditUpdate = null;

  if (shouldPublish) {
    const activeJobsCount = await Job.countDocuments({
      postedBy: req.user._id,
      status: "active",
    });

    const publishCheck = assertRecruiterCanPublishJob({
      recruiter,
      activeJobsCount,
    });
    entitlements = publishCheck.entitlements;

    creditUpdate = await Recruiter.findOneAndUpdate(
      {
        _id: recruiter._id,
        "plan.availableJobCredits": { $gt: 0 },
      },
      { $inc: { "plan.availableJobCredits": -1 } },
      { new: true }
    );

    if (!creditUpdate) {
      throw new ApiError(
        402,
        "You do not have job posting credits left. Buy or upgrade a recruiter plan to publish this job."
      );
    }
  }

  let job;
  try {
    job = await Job.create({
      ...jobData,
      postedBy: req.user._id,
      company: buildCompanySnapshot(recruiter),
      status: shouldPublish ? "active" : "draft",
      isFeatured: false,
      isUrgent: false,
      publishedAt: shouldPublish ? new Date() : null,
      expiresAt:
        shouldPublish
          ? jobData.expiresAt ||
            new Date(
              Date.now() + entitlements.jobDurationDays * 24 * 60 * 60 * 1000
            )
          : jobData.expiresAt,
    });
  } catch (error) {
    if (creditUpdate) {
      await Recruiter.updateOne(
        { _id: recruiter._id },
        { $inc: { "plan.availableJobCredits": 1 } }
      );
    }
    throw error;
  }
  if (shouldPublish) await bumpCacheVersion("jobs");

  res.status(201).json({
    success: true,
    message: shouldPublish
      ? "Job post published successfully."
      : "Job draft saved successfully.",
    data: {
      job,
      plan: creditUpdate
        ? {
            ...creditUpdate.plan.toObject?.(),
            availableJobCredits: creditUpdate.plan.availableJobCredits,
          }
        : recruiter.plan,
    },
  });
});

export const getMyRecruiterJobById = asyncHandler(async (req, res) => {
  const job = await ensureRecruiterOwnsJob(req.params.jobId, req.user._id);
  const applicationCounts = await buildApplicationCounts(job._id);

  res.status(200).json({
    success: true,
    data: { job, applicationCounts },
  });
});

export const updateRecruiterJob = asyncHandler(async (req, res) => {
  const recruiter = await getOrCreateRecruiter(req.user);
  const job = await ensureRecruiterOwnsJob(req.params.jobId, req.user._id);
  const updateData = normalizeJobData(pickAllowedFields(req.body, allowedJobFields));
  const shouldPublish = req.body?.publish === true && job.status !== "active";
  let creditUpdate = null;
  let entitlements = null;

  if (shouldPublish) {
    const activeJobsCount = await Job.countDocuments({
      postedBy: req.user._id,
      status: "active",
      _id: { $ne: job._id },
    });

    const publishCheck = assertRecruiterCanPublishJob({
      recruiter,
      activeJobsCount,
    });
    entitlements = publishCheck.entitlements;

    creditUpdate = await Recruiter.findOneAndUpdate(
      {
        _id: recruiter._id,
        "plan.availableJobCredits": { $gt: 0 },
      },
      { $inc: { "plan.availableJobCredits": -1 } },
      { new: true }
    );

    if (!creditUpdate) {
      throw new ApiError(
        402,
        "You do not have job posting credits left. Buy or upgrade a recruiter plan to publish this job."
      );
    }
  }

  Object.assign(job, updateData);
  job.company = buildCompanySnapshot(recruiter);
  if (shouldPublish) {
    job.status = "active";
    job.publishedAt = job.publishedAt || new Date();
    job.expiresAt =
      updateData.expiresAt ||
      job.expiresAt ||
      new Date(Date.now() + entitlements.jobDurationDays * 24 * 60 * 60 * 1000);
  }

  try {
    await job.save();
  } catch (error) {
    if (creditUpdate) {
      await Recruiter.updateOne(
        { _id: recruiter._id },
        { $inc: { "plan.availableJobCredits": 1 } }
      );
    }
    throw error;
  }

  if (job.status === "active" || shouldPublish) await bumpCacheVersion("jobs");

  res.status(200).json({
    success: true,
    message: shouldPublish
      ? "Job post published successfully."
      : "Job post updated successfully.",
    data: { job, plan: creditUpdate?.plan },
  });
});

export const closeRecruiterJob = asyncHandler(async (req, res) => {
  const job = await ensureRecruiterOwnsJob(req.params.jobId, req.user._id);

  job.status = "closed";
  await job.save();
  await bumpCacheVersion("jobs");

  res.status(200).json({
    success: true,
    message: "Job post closed successfully.",
    data: { job },
  });
});

export const updateRecruiterJobFeaturedStatus = asyncHandler(async (req, res) => {
  const recruiter = await getOrCreateRecruiter(req.user);
  const job = await ensureRecruiterOwnsJob(req.params.jobId, req.user._id);
  const shouldFeature = req.body?.featured !== false;

  if (job.status !== "active") {
    throw new ApiError(400, "Only active jobs can be featured.");
  }

  if (!shouldFeature) {
    job.isFeatured = false;
    await job.save();
    await bumpCacheVersion("jobs");

    return res.status(200).json({
      success: true,
      message: "Job removed from featured placement.",
      data: { job },
    });
  }

  if (!job.isFeatured) {
    const updatedRecruiter = await debitRecruiterPlanCredit({
      recruiterId: recruiter._id,
      field: "featuredJobCredits",
      emptyMessage:
        "You do not have featured job credits left. Upgrade your plan to feature this job.",
    });

    job.isFeatured = true;
    await job.save();
    await bumpCacheVersion("jobs");

    return res.status(200).json({
      success: true,
      message: "Job featured successfully.",
      data: {
        job,
        creditsRemaining: updatedRecruiter.plan.featuredJobCredits,
      },
    });
  }

  res.status(200).json({
    success: true,
    message: "Job is already featured.",
    data: {
      job,
      creditsRemaining: recruiter.plan.featuredJobCredits,
    },
  });
});

export const getRecruiterJobApplications = asyncHandler(async (req, res) => {
  const job = await ensureRecruiterOwnsJob(req.params.jobId, req.user._id);

  const { page, limit, skip } = getSafePagination(req.query);

  const filter = { job: job._id, recruiter: req.user._id };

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
    Application.find(filter).sort({ appliedAt: -1 }).skip(skip).limit(limit).lean(),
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
      applications: applications.map(formatRecruiterApplication),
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
  const application = await getRecruiterApplicationOrThrow(
    req.params.applicationId,
    req.user._id
  );
  const job = await Job.findOne({
    _id: application.job,
    postedBy: req.user._id,
  }).lean();

  if (!job) {
    throw new ApiError(404, "Job not found for this application.");
  }

  const updatedRecruiter = await debitRecruiterPlanCredit({
    recruiterId: recruiter._id,
    field: "aiCredits",
    emptyMessage: "You do not have AI credits left. Upgrade your plan to use AI screening.",
  });

  const insight = buildCandidateMatchInsight({ job, application });

  res.status(200).json({
    success: true,
    message: "AI screening insight generated successfully.",
    data: {
      insight,
      creditsRemaining: updatedRecruiter.plan.aiCredits,
    },
  });
});

export const getRecruiterJobAiRanking = asyncHandler(async (req, res) => {
  const recruiter = await getOrCreateRecruiter(req.user);
  const job = await ensureRecruiterOwnsJob(req.params.jobId, req.user._id);
  const applications = await Application.find({
    job: job._id,
    recruiter: req.user._id,
    status: { $ne: "withdrawn" },
  })
    .sort({ appliedAt: -1 })
    .limit(100)
    .lean();

  const updatedRecruiter = await debitRecruiterPlanCredit({
    recruiterId: recruiter._id,
    field: "aiCredits",
    emptyMessage: "You do not have AI credits left. Upgrade your plan to rank candidates.",
  });

  const rankedApplications = applications
    .map((application) => ({
      application: formatRecruiterApplication(application),
      insight: buildCandidateMatchInsight({ job, application }),
    }))
    .sort((a, b) => b.insight.matchScore - a.insight.matchScore);

  res.status(200).json({
    success: true,
    message: "AI candidate ranking generated successfully.",
    data: {
      job: {
        id: job._id,
        title: job.title,
        status: job.status,
      },
      rankedApplications,
      creditsRemaining: updatedRecruiter.plan.aiCredits,
    },
  });
});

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
  const endorsements = await EmploymentEndorsement.find({
    recruiterProfile: recruiter._id,
  })
    .populate("candidateUser", "name email")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  res.status(200).json({
    success: true,
    data: { endorsements },
  });
});

export const getRecruiterAtsPipeline = asyncHandler(async (req, res) => {
  const perStageLimit = Math.min(
    Math.max(Number(req.query.limit) || 20, 1),
    50
  );
  const filter = { recruiter: req.user._id };

  if (req.query.jobId && req.query.jobId !== "all") {
    const job = await ensureRecruiterOwnsJob(req.query.jobId, req.user._id);
    filter.job = job._id;
  }

  const keyword = getSafeSearchRegex(req.query.keyword);
  if (keyword) {
    filter.$or = [
      { "candidateSnapshot.name": keyword },
      { "candidateSnapshot.email": keyword },
      { "candidateSnapshot.phone": keyword },
      { "candidateSnapshot.currentCity": keyword },
      { "candidateSnapshot.skills": keyword },
      { "jobSnapshot.title": keyword },
      { "jobSnapshot.companyName": keyword },
    ];
  }

  const [counts, stageResults, jobs] = await Promise.all([
    Application.aggregate([
      { $match: filter },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Promise.all(
      atsPipelineStages.map(async (stage) => {
        const applications = await Application.find({
          ...filter,
          status: stage.key,
        })
          .sort({ "recruiterActivity.lastActionAt": -1, appliedAt: -1 })
          .limit(perStageLimit)
          .lean();

        return {
          ...stage,
          applications: applications.map(formatRecruiterApplication),
        };
      })
    ),
    Job.find({ postedBy: req.user._id })
      .select("_id title status applicationsCount createdAt")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
  ]);

  const countsMap = counts.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});

  const stages = stageResults.map((stage) => ({
    ...stage,
    count: countsMap[stage.key] || 0,
  }));

  res.status(200).json({
    success: true,
    data: {
      stages,
      counts: {
        total: Object.values(countsMap).reduce((sum, count) => sum + count, 0),
        ...countsMap,
      },
      jobs: jobs.map((job) => ({
        id: job._id,
        title: job.title,
        status: job.status,
        applicationsCount: job.applicationsCount || 0,
      })),
      limit: perStageLimit,
    },
  });
});

export const getRecruiterApplicationById = asyncHandler(async (req, res) => {
  const application = await getRecruiterApplicationOrThrow(
    req.params.applicationId,
    req.user._id
  );

  res.status(200).json({
    success: true,
    data: {
      application: formatRecruiterApplication(application),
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
  const filter = {
    recruiter: req.user._id,
    status: "interview_scheduled",
    "interview.scheduledAt": { $exists: true },
  };

  if (scope === "today") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    filter["interview.scheduledAt"] = { $gte: start, $lte: end };
  } else if (scope === "past") {
    filter["interview.scheduledAt"] = { $lt: now };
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
          recruiter: req.user._id,
          status: "interview_scheduled",
          "interview.scheduledAt": { $exists: true },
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

export const updateRecruiterApplicationStatus = asyncHandler(async (req, res) => {
  const { status, note, interview } = req.body;

  if (!recruiterApplicationStatuses.includes(status)) {
    throw new ApiError(400, "Invalid application status.");
  }

  const application = await getRecruiterApplicationOrThrow(
    req.params.applicationId,
    req.user._id
  );

  const shouldConsumeInterviewCredit =
    status === "interview_scheduled" &&
    application.status !== "interview_scheduled" &&
    Boolean(interview?.scheduledAt);

  let recruiterForInterview;
  let interviewCreditDebited = false;

  if (shouldConsumeInterviewCredit) {
    recruiterForInterview = await getOrCreateRecruiter(req.user);
    const { entitlements } =
      assertRecruiterCanScheduleInterview(recruiterForInterview);

    if (entitlements.interviewCredits !== Number.POSITIVE_INFINITY) {
      const creditUpdate = await Recruiter.findOneAndUpdate(
        {
          _id: recruiterForInterview._id,
          "plan.interviewCredits": { $gt: 0 },
        },
        { $inc: { "plan.interviewCredits": -1 } },
        { new: true }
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

  application.status = status;

  if (status === "interview_scheduled" && interview) {
    const existingInterview = application.interview?.toObject?.() || application.interview || {};
    application.interview = {
      ...existingInterview,
      ...interview,
      status: existingInterview.scheduledAt ? "rescheduled" : "scheduled",
      rescheduledAt: existingInterview.scheduledAt ? new Date() : undefined,
      cancelledAt: undefined,
      cancellationReason: undefined,
    };
  }

  application.timeline.push({
    status,
    label: statusLabels[status] || status,
    note,
    at: new Date(),
    by: req.user._id,
  });

  application.recruiterActivity = {
    ...application.recruiterActivity,
    lastActionAt: new Date(),
    lastActionLabel: statusLabels[status] || status,
  };

  if (!application.recruiterActivity.lastViewedAt) {
    application.recruiterActivity.lastViewedAt = new Date();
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
    message: `Your application for ${application.jobSnapshot.title} is now ${
      statusLabels[status] || status
    }.`,
    entityType: "application",
    entityId: application._id,
    actionUrl: "/candidate/applications",
  });

  const clientUrl = process.env.CLIENT_URL?.replace(/\/$/, "");
  const isInterviewScheduled = status === "interview_scheduled";
  await sendEmailSafely(
    {
      to: application.candidateSnapshot.email,
      subject: isInterviewScheduled
        ? `Interview scheduled: ${application.jobSnapshot.title}`
        : `Application update: ${application.jobSnapshot.title}`,
      html: isInterviewScheduled
        ? interviewScheduledEmail({
            candidateName: application.candidateSnapshot.name,
            jobTitle: application.jobSnapshot.title,
            interview: application.interview,
            note,
            dashboardUrl: clientUrl
              ? `${clientUrl}/candidate/applications`
              : undefined,
          })
        : applicationStatusEmail({
            candidateName: application.candidateSnapshot.name,
            jobTitle: application.jobSnapshot.title,
            status: statusLabels[status] || status,
            note,
            dashboardUrl: clientUrl
              ? `${clientUrl}/candidate/applications`
              : undefined,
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
  const application = await getRecruiterApplicationOrThrow(
    req.params.applicationId,
    req.user._id
  );

  if (!["reschedule", "cancel", "feedback"].includes(action)) {
    throw new ApiError(400, "Choose a valid interview action.");
  }

  let debitedRecruiter = null;
  let notifyCandidate = false;
  let emailSubject = "";
  let emailHtml = "";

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
    application.interview = {
      ...existingInterview,
      ...interviewPayload,
      status: hadInterview ? "rescheduled" : "scheduled",
      rescheduledAt: hadInterview ? new Date() : undefined,
      cancelledAt: undefined,
      cancellationReason: undefined,
    };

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
    emailSubject = `${label}: ${application.jobSnapshot.title}`;
    emailHtml = interviewScheduledEmail({
      candidateName: application.candidateSnapshot.name,
      jobTitle: application.jobSnapshot.title,
      interview: application.interview,
      note,
      dashboardUrl: process.env.CLIENT_URL
        ? `${process.env.CLIENT_URL.replace(/\/$/, "")}/candidate/applications`
        : undefined,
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
    emailSubject = `Interview cancelled: ${application.jobSnapshot.title}`;
    emailHtml = applicationStatusEmail({
      candidateName: application.candidateSnapshot.name,
      jobTitle: application.jobSnapshot.title,
      status: "Interview Cancelled",
      note: reason || "The recruiter has cancelled the scheduled interview.",
      dashboardUrl: process.env.CLIENT_URL
        ? `${process.env.CLIENT_URL.replace(/\/$/, "")}/candidate/applications`
        : undefined,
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

    application.interview = {
      ...existingInterview,
      status: feedback.markCompleted ? "completed" : existingInterview.status || "scheduled",
      completedAt: feedback.markCompleted ? new Date() : existingInterview.completedAt,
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
