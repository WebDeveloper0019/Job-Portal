import mongoose from "mongoose";
import Candidate from "../models/Candidate.js";
import Application from "../models/Application.js";
import Recruiter from "../models/Recruiter.js";
import RecruiterCandidate from "../models/RecruiterCandidate.js";
import Job from "../models/Job.js";
import CandidateInvite from "../models/CandidateInvite.js";
import RecruiterSavedSearch from "../models/RecruiterSavedSearch.js";
import RecruiterCreditUsage from "../models/RecruiterCreditUsage.js";
import Company from "../models/Company.js";
import CompanyMembership from "../models/CompanyMembership.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import {
  getSafePagination,
  getSafeSearchRegex,
} from "../utils/querySafety.js";
import { getR2SignedUrl } from "../utils/r2Storage.js";
import { createNotification } from "../utils/createNotification.js";
import { sendCandidateInviteWhatsapp } from "../utils/whatsappNotifications.js";
import { getActiveCandidatePlan } from "../utils/candidatePlans.js";
import {
  getActiveRecruiterCreditFilter,
  getRecruiterPlanEntitlements,
} from "../utils/recruiterPlans.js";
import {
  membershipCan,
  membershipCanAccessJob,
} from "../utils/companyWorkspace.js";

const sanitizeStringArray = (items, maxItems = 20) => {
  if (!Array.isArray(items)) return [];

  return [
    ...new Set(
      items
        .map((item) => String(item || "").trim())
        .filter(Boolean)
        .slice(0, maxItems)
    ),
  ];
};

const getRecruiterOrThrow = async (userId) => {
  const recruiter = await Recruiter.findOne({ user: userId });
  if (!recruiter) {
    throw new ApiError(404, "Complete your recruiter profile first.");
  }
  return recruiter;
};

const getEntitlementRecruiter = async (recruiter, permission) => {
  if (!recruiter.company) return recruiter;
  const recruiterUserId = recruiter.user?._id || recruiter.user;
  const activeMembership = await CompanyMembership.findOne({
    company: recruiter.company,
    user: recruiterUserId,
    status: "active",
  })
    .select("role status company")
    .lean();
  if (!activeMembership || (permission && !membershipCan(activeMembership, permission))) {
    throw new ApiError(
      403,
      "Your active company role does not allow access to the candidate database."
    );
  }
  const company = await Company.findById(recruiter.company).select("accountMode legacyRecruiter").lean();
  if (!company || company.accountMode === "normal" || !company.legacyRecruiter || String(company.legacyRecruiter) === String(recruiter._id)) return recruiter;
  return (await Recruiter.findById(company.legacyRecruiter)) || recruiter;
};

const getRecruiterCandidateScope = async (recruiter, permission = "candidate:search") => {
  const entitlementRecruiter = await getEntitlementRecruiter(recruiter, permission);
  return {
    entitlementRecruiter,
    relationUser: entitlementRecruiter.user || recruiter.user,
    relationRecruiter: entitlementRecruiter._id || recruiter._id,
  };
};

const buildCandidateFilter = (query) => {
  const filter = {
    openToWork: true,
  };

  const keyword = getSafeSearchRegex(query.keyword, 80);
  if (keyword) {
    filter.$or = [
      { headline: keyword },
      { currentCity: keyword },
      { skills: keyword },
      { hospitalityDepartments: keyword },
      { cuisineSpecializations: keyword },
      { "jobPreferences.preferredRoles": keyword },
      { "jobPreferences.preferredLocations": keyword },
    ];
  }

  const location = getSafeSearchRegex(query.location, 60);
  if (location) {
    filter.$and = [
      ...(filter.$and || []),
      {
        $or: [
          { currentCity: location },
          { "jobPreferences.preferredLocations": location },
        ],
      },
    ];
  }

  const skill = getSafeSearchRegex(query.skill, 60);
  if (skill) filter.skills = skill;

  const department = getSafeSearchRegex(query.department, 60);
  if (department) filter.hospitalityDepartments = department;

  const minExperienceMonths = Math.max(Number(query.minExperienceMonths) || 0, 0);
  const maxExperienceMonths = Math.max(Number(query.maxExperienceMonths) || 0, 0);
  if (minExperienceMonths || maxExperienceMonths) {
    filter.totalExperienceMonths = {};
    if (minExperienceMonths) filter.totalExperienceMonths.$gte = minExperienceMonths;
    if (maxExperienceMonths) filter.totalExperienceMonths.$lte = maxExperienceMonths;
  }

  const minSalary = Math.max(Number(query.expectedSalaryMin) || 0, 0);
  const maxSalary = Math.max(Number(query.expectedSalaryMax) || 0, 0);
  if (minSalary || maxSalary) {
    filter["jobPreferences.expectedSalaryMax"] = {};
    if (minSalary) filter["jobPreferences.expectedSalaryMax"].$gte = minSalary;
    if (maxSalary) filter["jobPreferences.expectedSalaryMin"] = { $lte: maxSalary };
  }

  return filter;
};

const buildSort = (sort) => {
  switch (sort) {
    case "experience_high":
      return { totalExperienceMonths: -1, profileCompletion: -1, updatedAt: -1 };
    case "experience_low":
      return { totalExperienceMonths: 1, profileCompletion: -1, updatedAt: -1 };
    case "ats_high":
      return { "resume.atsScore": -1, profileCompletion: -1, updatedAt: -1 };
    case "recent":
    default:
      return { profileCompletion: -1, updatedAt: -1 };
  }
};

const normalizeMatchTerms = (values = []) => [
  ...new Set(
    values
      .flat()
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .replace(/[^a-z0-9+#.-]+/g, " ")
      .split(/\s+/)
      .map((value) => value.trim())
      .filter((value) => value.length >= 2)
  ),
];

const genericRoleTerms = new Set([
  "job", "jobs", "opening", "hiring", "urgent", "junior", "senior", "lead",
  "associate", "assistant", "trainee", "intern", "internship", "full", "part",
  "time", "experienced", "fresher", "specialist", "executive", "kitchen",
  "hospitality", "restaurant", "hotel", "staff", "worker", "team",
]);

const escapeRegex = (value) => String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildJobRolePatterns = (job) => {
  const roleLabels = [job.canonicalRoleName, job.title]
    .map((value) => String(value || "")
      .replace(/\([^)]*\)/g, " ")
      .replace(/\b(junior|senior|lead|associate|assistant|trainee|urgent|hiring|opening|job|internship)\b/gi, " ")
      .replace(/[^a-z0-9+#.-]+/gi, " ")
      .replace(/\s+/g, " ")
      .trim())
    .filter(Boolean);
  const abbreviations = [job.canonicalRoleName, job.title]
    .map((value) => String(value || "").match(/\(([a-z0-9+#.-]{2,12})\)/i)?.[1])
    .filter(Boolean);
  const terms = normalizeMatchTerms([
    roleLabels,
    abbreviations,
    job.category ? String(job.category).replaceAll("_", " ") : "",
  ]).filter((term) => term.length >= 3 && !genericRoleTerms.has(term));
  const phrases = roleLabels.filter((label) => label.split(" ").length > 1);

  return [...new Set([...phrases, ...abbreviations, ...terms])]
    .slice(0, 24)
    .map((term) => new RegExp(`(^|[^a-z0-9])${escapeRegex(term)}([^a-z0-9]|$)`, "i"));
};

const addJobEligibilityToFilter = (filter, job) => {
  const patterns = buildJobRolePatterns(job);
  if (!patterns.length) return filter;
  const roleFields = [
    "headline",
    "skills",
    "hospitalityDepartments",
    "cuisineSpecializations",
    "jobPreferences.preferredRoles",
    "experience.title",
  ];
  filter.$and = [
    ...(filter.$and || []),
    { $or: roleFields.flatMap((field) => patterns.map((pattern) => ({ [field]: pattern }))) },
  ];
  return filter;
};

const getCandidateSearchJob = async (jobId, recruiter) => {
  if (!jobId) return null;
  if (!mongoose.isValidObjectId(jobId)) throw new ApiError(400, "Job id is invalid.");

  const job = await Job.findById(jobId).lean();
  if (!job) throw new ApiError(404, "Job not found.");

  if (job.companyId) {
    const membership = await CompanyMembership.findOne({
      company: job.companyId,
      user: recruiter.user,
      status: "active",
    }).lean();
    if (!membershipCanAccessJob(membership, job, "candidate:search")) {
      throw new ApiError(404, "Job not found.");
    }
  } else if (String(job.postedBy) !== String(recruiter.user)) {
    throw new ApiError(404, "Job not found.");
  }

  return job;
};

const buildJobMatchScoreExpression = (job) => {
  const jobTerms = normalizeMatchTerms([
    job.title,
    job.category,
    job.skills || [],
    job.tags || [],
    job.requirements || [],
  ]).slice(0, 40);
  const jobCity = String(job.location?.city || "").trim().toLowerCase();
  const minMonths = Math.max(Number(job.experience?.min || 0) * 12, 0);
  const maxMonths = Math.max(Number(job.experience?.max || 0) * 12, 0);

  const lowerArray = (path) => ({
    $map: {
      input: { $ifNull: [path, []] },
      as: "value",
      in: { $toLower: { $toString: "$$value" } },
    },
  });

  const tokenizedArray = (path) => ({
    $reduce: {
      input: { $ifNull: [path, []] },
      initialValue: [],
      in: {
        $setUnion: [
          "$$value",
          { $split: [{ $toLower: { $toString: "$$this" } }, " "] },
        ],
      },
    },
  });

  return {
    $let: {
      vars: {
        candidateTerms: {
          $setUnion: [
            tokenizedArray("$skills"),
            tokenizedArray("$hospitalityDepartments"),
            tokenizedArray("$cuisineSpecializations"),
            tokenizedArray("$jobPreferences.preferredRoles"),
            tokenizedArray("$experience.title"),
            { $split: [{ $toLower: { $ifNull: ["$headline", ""] } }, " "] },
          ],
        },
        preferredLocations: lowerArray("$jobPreferences.preferredLocations"),
        currentCity: { $toLower: { $ifNull: ["$currentCity", ""] } },
        experienceMonths: { $ifNull: ["$totalExperienceMonths", 0] },
      },
      in: {
        $add: [
          {
            $min: [
              50,
              {
                $multiply: [
                  { $size: { $setIntersection: ["$$candidateTerms", jobTerms] } },
                  10,
                ],
              },
            ],
          },
          jobCity
            ? {
                $cond: [
                  {
                    $or: [
                      { $eq: ["$$currentCity", jobCity] },
                      { $in: [jobCity, "$$preferredLocations"] },
                    ],
                  },
                  20,
                  0,
                ],
              }
            : 10,
          {
            $cond: [
              {
                $and: [
                  { $gte: ["$$experienceMonths", minMonths] },
                  ...(maxMonths ? [{ $lte: ["$$experienceMonths", maxMonths] }] : []),
                ],
              },
              20,
              0,
            ],
          },
          {
            $min: [10, { $divide: [{ $ifNull: ["$profileCompletion", 0] }, 10] }],
          },
        ],
      },
    },
  };
};

const buildCandidateJobMatch = (candidate, job) => {
  if (!job) return null;
  const requiredTerms = normalizeMatchTerms([
    job.canonicalRoleName,
    job.title,
    job.skills || [],
    job.tags || [],
  ]).filter((term) => !genericRoleTerms.has(term));
  const candidateTerms = normalizeMatchTerms([
    candidate.headline,
    candidate.skills || [],
    candidate.hospitalityDepartments || [],
    candidate.cuisineSpecializations || [],
    candidate.jobPreferences?.preferredRoles || [],
    (candidate.experience || []).map((item) => item.title),
  ]);
  const matchedSkills = requiredTerms.filter((term) => candidateTerms.includes(term));
  const reasons = [];
  if (matchedSkills.length) reasons.push(`${matchedSkills.length} relevant role or skill term${matchedSkills.length === 1 ? "" : "s"} matched`);
  if (
    job.location?.city &&
    [candidate.currentCity, ...(candidate.jobPreferences?.preferredLocations || [])]
      .map((value) => String(value || "").toLowerCase())
      .includes(String(job.location.city).toLowerCase())
  ) {
    reasons.push("Location preference matches");
  }
  const minMonths = Number(job.experience?.min || 0) * 12;
  const maxMonths = Number(job.experience?.max || 0) * 12;
  const months = Number(candidate.totalExperienceMonths || 0);
  if (months >= minMonths && (!maxMonths || months <= maxMonths)) {
    reasons.push("Experience is within the required range");
  }

  return {
    score: Math.round(Number(candidate.jobMatchScore || 0)),
    matchedSkills,
    reasons: reasons.length ? reasons : ["Profile is open to relevant opportunities"],
    scoringMethod: "job_requirements_v1",
  };
};

const formatExperience = (months = 0) => {
  const safeMonths = Math.max(Number(months) || 0, 0);
  if (safeMonths < 12) return safeMonths ? `${safeMonths} months` : "Fresher";
  const years = Math.floor(safeMonths / 12);
  const remainingMonths = safeMonths % 12;
  return remainingMonths ? `${years} yr ${remainingMonths} mo` : `${years} yrs`;
};

const maskName = (name) => String(name || "Candidate")
  .trim()
  .split(/\s+/)
  .filter(Boolean)
  .map((part) => `${part.slice(0, Math.min(2, part.length))}${"*".repeat(Math.max(3, Math.min(5, part.length - 1)))}`)
  .join(" ");

const maskEmail = (email) => {
  const [local = "", domain = ""] = String(email || "").split("@");
  if (!local || !domain) return "Hidden until unlocked";
  return `${local.slice(0, 2)}****@${domain}`;
};

const maskPhone = (phone) => {
  const value = String(phone || "").replace(/\s+/g, "");
  if (!value) return "Hidden until unlocked";
  return `${value.slice(0, Math.min(3, value.length))}${"*".repeat(Math.max(5, value.length - 6))}${value.slice(-3)}`;
};

const redactProfileText = (value, candidateUser, unlocked) => {
  const text = String(value || "");
  if (unlocked || !text) return text;
  let redacted = text
    .replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, "[email hidden]")
    .replace(/(?:https?:\/\/|www\.)\S+/gi, "[link hidden]")
    .replace(/(?:\+?\d[\d\s()-]{7,}\d)/g, "[phone hidden]");
  const realName = String(candidateUser?.name || "").trim();
  if (realName) redacted = redacted.replace(new RegExp(escapeRegex(realName), "gi"), maskName(realName));
  return redacted;
};

const formatCandidate = (candidate, relation, job = null, jobInvite = null) => {
  const user = candidate.user || {};
  const unlocked = Boolean(relation?.unlocked);
  const resume = candidate.resume || {};
  const activePlan = getActiveCandidatePlan(candidate.plan);

  return {
    id: candidate._id,
    name: unlocked ? user.name || "Candidate" : maskName(user.name),
    avatar: unlocked ? user.avatar || "" : "",
    identityMasked: !unlocked,
    headline: candidate.headline || "Hospitality candidate",
    currentCity: candidate.currentCity || "",
    experience: {
      months: candidate.totalExperienceMonths || 0,
      label: formatExperience(candidate.totalExperienceMonths),
    },
    skills: candidate.skills || [],
    education: candidate.education?.[0] || null,
    currentCompany: candidate.experience?.find((item) => item.currentlyWorking)?.company || "",
    expectedSalary: {
      min: candidate.jobPreferences?.expectedSalaryMin || 0,
      max: candidate.jobPreferences?.expectedSalaryMax || 0,
      period: candidate.jobPreferences?.salaryPeriod || "monthly",
    },
    currentSalary: candidate.jobPreferences?.currentSalary || 0,
    noticePeriod: candidate.jobPreferences?.noticePeriod || "",
    availability: candidate.jobPreferences?.availabilityStatus || "",
    atsScore: resume.atsScore || 0,
    hasResume: Boolean(resume.publicId || resume.url),
    verificationStatus: {
      email: Boolean(user.emailOtpVerified),
      phone: Boolean(user.isPhoneVerified),
    },
    premiumProfileBadge: Boolean(activePlan.entitlements.premiumProfileBadge),
    verifiedPremiumBadge: Boolean(activePlan.entitlements.premiumProfileBadge && user.emailOtpVerified && user.isPhoneVerified),
    saved: Boolean(relation?.saved),
    unlocked,
    viewedAt: relation?.viewedAt || null,
    downloadedAt: relation?.downloadedAt || null,
    notes: relation?.notes || "",
    tags: relation?.tags || [],
    rating: relation?.rating || 0,
    invite: jobInvite
      ? {
          jobId: jobInvite.job,
          status: jobInvite.status || "sent",
          sentAt: jobInvite.sentAt || jobInvite.createdAt,
        }
      : relation?.lastInvitedAt
        ? {
          jobId: relation.lastInvitedJob || null,
          status: relation.lastInviteStatus || "sent",
          sentAt: relation.lastInvitedAt,
          }
        : null,
    match: buildCandidateJobMatch(candidate, job),
    contact: unlocked
      ? {
          email: user.email || "",
          phone: user.phone || "",
        }
      : null,
    maskedContact: unlocked
      ? null
      : {
          email: maskEmail(user.email),
          phone: maskPhone(user.phone),
        },
    resume: unlocked
      ? {
          originalName: resume.originalName || "",
          fileType: resume.fileType || "",
          size: resume.size || 0,
          uploadedAt: resume.uploadedAt || null,
        }
      : null,
  };
};

const formatCandidateProfile = (candidate, relation, job = null, jobInvite = null) => {
  const summary = formatCandidate(candidate, relation, job, jobInvite);
  const unlocked = Boolean(relation?.unlocked);
  const protectedKeys = new Set(["url", "credentialUrl", "credentialId"]);
  const protectValue = (value, key = "") => {
    if (unlocked) return value;
    if (protectedKeys.has(key)) return undefined;
    if (typeof value === "string") return redactProfileText(value, candidate.user, false);
    if (Array.isArray(value)) return value.map((item) => protectValue(item));
    if (value && value.constructor === Object) {
      return Object.fromEntries(
        Object.entries(value)
          .map(([nestedKey, nestedValue]) => [nestedKey, protectValue(nestedValue, nestedKey)])
          .filter(([, nestedValue]) => nestedValue !== undefined)
      );
    }
    return value;
  };

  return {
    ...summary,
    profile: {
      bio: protectValue(candidate.bio),
      hospitalityDepartments: candidate.hospitalityDepartments || [],
      cuisineSpecializations: candidate.cuisineSpecializations || [],
      languages: candidate.languages || [],
      languageProficiencies: candidate.languageProficiencies || [],
      education: protectValue(candidate.education || []),
      experience: protectValue(candidate.experience || []),
      certifications: protectValue(candidate.certifications || []),
      projects: protectValue(candidate.projects || []),
      workSamples: protectValue(candidate.workSamples || []),
      achievements: protectValue(candidate.achievements || []),
    },
  };
};

const getRelationMap = async (recruiterUser, candidateIds) => {
  const relations = await RecruiterCandidate.find({
    recruiterUser,
    candidate: { $in: candidateIds },
  }).lean();

  return relations.reduce((acc, relation) => {
    acc[String(relation.candidate)] = relation;
    return acc;
  }, {});
};

const getCandidateOrThrow = async (candidateId) => {
  if (!mongoose.isValidObjectId(candidateId)) {
    throw new ApiError(400, "Candidate id is invalid.");
  }

  const candidate = await Candidate.findOne({
    _id: candidateId,
    openToWork: true,
  }).populate("user", "name email phone avatar isEmailVerified emailOtpVerified isPhoneVerified status");

  if (!candidate || candidate.user?.status !== "active") {
    throw new ApiError(404, "Candidate not found or no longer available.");
  }

  return candidate;
};

export const searchRecruiterCandidates = asyncHandler(async (req, res) => {
  const recruiter = await getRecruiterOrThrow(req.user._id);
  const { entitlementRecruiter, relationUser } =
    await getRecruiterCandidateScope(recruiter);
  const entitlements = getRecruiterPlanEntitlements(entitlementRecruiter.plan || {});
  const hasDatabaseAccess =
    entitlements.resumeSearchCredits > 0 || entitlements.candidateUnlocks > 0;

  if (!hasDatabaseAccess) {
    throw new ApiError(
      402,
      "Resume Database Access is not included in your current plan. Add database access or candidate unlock credits to search candidates.",
      { code: "RESUME_SEARCH_CREDITS_REQUIRED" }
    );
  }

  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 12,
    maxLimit: 50,
    maxPage: 1000,
  });

  const filter = buildCandidateFilter(req.query);
  const job = await getCandidateSearchJob(req.query.jobId, recruiter);
  if (job) {
    addJobEligibilityToFilter(filter, job);
    const existingApplicantIds = await Application.distinct("candidate", { job: job._id });
    if (existingApplicantIds.length) filter._id = { $nin: existingApplicantIds };
  }
  if (req.query.access === "unlocked") {
    const unlockedCandidateIds = await RecruiterCandidate.distinct("candidate", {
      recruiterUser: relationUser,
      unlocked: true,
    });
    filter._id = { ...(filter._id || {}), $in: unlockedCandidateIds };
  }
  const scoreStages = job
    ? [{ $addFields: { jobMatchScore: buildJobMatchScoreExpression(job) } }]
    : [];
  const sort = job && req.query.sort !== "experience_high" && req.query.sort !== "experience_low"
    ? { jobMatchScore: -1, profileCompletion: -1, updatedAt: -1 }
    : buildSort(req.query.sort);

  const [result = { candidates: [], total: [] }] = await Candidate.aggregate([
    { $match: filter },
    {
      $lookup: {
        from: "users",
        localField: "user",
        foreignField: "_id",
        as: "user",
      },
    },
    { $unwind: "$user" },
    { $match: { "user.status": "active" } },
    ...scoreStages,
    {
      $project: {
        "user.password": 0,
        "user.refreshToken": 0,
        "user.tokenVersion": 0,
        "user.mfa": 0,
      },
    },
    {
      $facet: {
        candidates: [{ $sort: sort }, { $skip: skip }, { $limit: limit }],
        total: [{ $count: "count" }],
      },
    },
  ]);
  const activeCandidates = result.candidates || [];
  const total = result.total?.[0]?.count || 0;
  const relationMap = await getRelationMap(
    relationUser,
    activeCandidates.map((candidate) => candidate._id)
  );
  const jobInviteMap = job
    ? (await CandidateInvite.find({
        recruiterUser: relationUser,
        job: job._id,
        candidate: { $in: activeCandidates.map((candidate) => candidate._id) },
      }).lean()).reduce((acc, invite) => {
        acc[String(invite.candidate)] = invite;
        return acc;
      }, {})
    : {};

  res.status(200).json({
    success: true,
    data: {
      candidates: activeCandidates.map((candidate) =>
        formatCandidate(
          candidate,
          relationMap[String(candidate._id)],
          job,
          jobInviteMap[String(candidate._id)]
        )
      ),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
      searchCreditsRemaining: entitlementRecruiter.plan?.resumeSearchCredits || 0,
      unlockCreditsRemaining: entitlementRecruiter.plan?.candidateUnlocks || 0,
      databaseSearchesAreFree: true,
      matchedJob: job
        ? { id: job._id, title: job.title, location: job.location?.city || "" }
        : null,
    },
  });
});

export const saveRecruiterCandidate = asyncHandler(async (req, res) => {
  const recruiter = await getRecruiterOrThrow(req.user._id);
  const { relationUser, relationRecruiter } =
    await getRecruiterCandidateScope(recruiter, "candidate:manage");
  const candidate = await getCandidateOrThrow(req.params.candidateId);

  const saved = req.body?.saved !== false;

  const relation = await RecruiterCandidate.findOneAndUpdate(
    { recruiterUser: relationUser, candidate: candidate._id },
    {
      $setOnInsert: {
        recruiterProfile: relationRecruiter,
      },
      $set: {
        recruiterProfile: relationRecruiter,
        saved,
      },
    },
    { returnDocument: "after", upsert: true }
  ).lean();

  res.status(200).json({
    success: true,
    message: saved ? "Candidate saved." : "Candidate removed from saved list.",
    data: { candidate: formatCandidate(candidate, relation) },
  });
});

export const updateRecruiterCandidateMeta = asyncHandler(async (req, res) => {
  const recruiter = await getRecruiterOrThrow(req.user._id);
  const { relationUser, relationRecruiter } =
    await getRecruiterCandidateScope(recruiter, "candidate:manage");
  const candidate = await getCandidateOrThrow(req.params.candidateId);

  const payload = {};
  if (req.body?.notes !== undefined) {
    payload.notes = String(req.body.notes || "").trim().slice(0, 1500);
  }
  if (req.body?.tags !== undefined) {
    payload.tags = sanitizeStringArray(req.body.tags, 20);
  }
  if (req.body?.rating !== undefined) {
    payload.rating = Math.min(Math.max(Number(req.body.rating) || 0, 0), 5);
  }

  const relation = await RecruiterCandidate.findOneAndUpdate(
    { recruiterUser: relationUser, candidate: candidate._id },
    {
      $setOnInsert: {
        recruiterProfile: relationRecruiter,
      },
      $set: {
        recruiterProfile: relationRecruiter,
        ...payload,
      },
    },
    { returnDocument: "after", upsert: true }
  ).lean();

  res.status(200).json({
    success: true,
    message: "Candidate notes updated.",
    data: { candidate: formatCandidate(candidate, relation) },
  });
});

export const markRecruiterCandidateViewed = asyncHandler(async (req, res) => {
  const recruiter = await getRecruiterOrThrow(req.user._id);
  const { relationUser, relationRecruiter } =
    await getRecruiterCandidateScope(recruiter, "candidate:manage");
  const candidate = await getCandidateOrThrow(req.params.candidateId);
  const session = await mongoose.startSession();
  let relation;
  try {
    await session.withTransaction(async () => {
      const relationFilter = {
        recruiterUser: relationUser,
        candidate: candidate._id,
      };
      const existing = await RecruiterCandidate.findOne(relationFilter)
        .session(session)
        .lean();
      const now = new Date();
      relation = await RecruiterCandidate.findOneAndUpdate(
        relationFilter,
        {
          $setOnInsert: {
            recruiterProfile: relationRecruiter,
          },
          $set: {
            recruiterProfile: relationRecruiter,
            viewedAt: now,
            ...(existing?.viewCountedAt ? {} : { viewCountedAt: now }),
          },
        },
        { returnDocument: "after", upsert: true, session }
      ).lean();
      if (!existing?.viewCountedAt) {
        await Candidate.updateOne(
          { _id: candidate._id },
          { $inc: { "resume.views": 1 } },
          { session }
        );
      }
    });
  } finally {
    await session.endSession();
  }

  res.status(200).json({
    success: true,
    data: { candidate: formatCandidate(candidate, relation) },
  });
});

export const unlockRecruiterCandidate = asyncHandler(async (req, res) => {
  const recruiter = await getRecruiterOrThrow(req.user._id);
  const {
    entitlementRecruiter,
    relationUser,
    relationRecruiter,
  } = await getRecruiterCandidateScope(recruiter, "candidate:manage");
  const candidate = await getCandidateOrThrow(req.params.candidateId);
  const session = await mongoose.startSession();
  let relation;
  let updatedRecruiter;
  let alreadyUnlocked = false;
  try {
    await session.withTransaction(async () => {
      const relationFilter = {
        recruiterUser: relationUser,
        candidate: candidate._id,
      };
      const existingRelation = await RecruiterCandidate.findOne(relationFilter)
        .session(session)
        .lean();
      const now = new Date();

      if (existingRelation?.unlocked) {
        alreadyUnlocked = true;
        relation = existingRelation;
        updatedRecruiter = await Recruiter.findById(entitlementRecruiter._id)
          .session(session);
        if (!existingRelation.viewCountedAt) {
          relation = await RecruiterCandidate.findOneAndUpdate(
            relationFilter,
            { $set: { viewedAt: now, viewCountedAt: now } },
            { returnDocument: "after", session }
          ).lean();
          await Candidate.updateOne(
            { _id: candidate._id },
            { $inc: { "resume.views": 1 } },
            { session }
          );
        }
        return;
      }

      updatedRecruiter = await Recruiter.findOneAndUpdate(
        {
          _id: entitlementRecruiter._id,
          ...getActiveRecruiterCreditFilter("candidateUnlocks"),
        },
        { $inc: { "plan.candidateUnlocks": -1 } },
        { returnDocument: "after", session }
      );

      if (!updatedRecruiter) {
        throw new ApiError(
          402,
          "You do not have candidate unlock credits left. Upgrade your plan to unlock more candidates."
        );
      }

      relation = await RecruiterCandidate.findOneAndUpdate(
        relationFilter,
        {
          $setOnInsert: {
            recruiterProfile: relationRecruiter,
          },
          $set: {
            recruiterProfile: relationRecruiter,
            unlocked: true,
            unlockedAt: now,
            viewedAt: now,
            ...(existingRelation?.viewCountedAt ? {} : { viewCountedAt: now }),
          },
        },
        { returnDocument: "after", upsert: true, session }
      ).lean();

      if (!existingRelation?.viewCountedAt) {
        await Candidate.updateOne(
          { _id: candidate._id },
          { $inc: { "resume.views": 1 } },
          { session }
        );
      }
    });
  } finally {
    await session.endSession();
  }

  if (alreadyUnlocked) {
    return res.status(200).json({
      success: true,
      message: "Candidate already unlocked.",
      data: { candidate: formatCandidate(candidate, relation) },
    });
  }

  res.status(200).json({
    success: true,
    message: "Candidate unlocked successfully.",
    data: {
      candidate: formatCandidate(candidate, relation),
      creditsRemaining: updatedRecruiter.plan.candidateUnlocks,
    },
  });
});

export const downloadRecruiterCandidateResume = asyncHandler(async (req, res) => {
  const recruiter = await getRecruiterOrThrow(req.user._id);
  const { relationUser, relationRecruiter } =
    await getRecruiterCandidateScope(recruiter, "candidate:manage");
  const candidate = await getCandidateOrThrow(req.params.candidateId);

  const relation = await RecruiterCandidate.findOne({
    recruiterUser: relationUser,
    candidate: candidate._id,
    unlocked: true,
  }).lean();

  if (!relation) {
    throw new ApiError(403, "Unlock this candidate before downloading the resume.");
  }

  if (!candidate.resume?.publicId) {
    throw new ApiError(404, "This candidate has not uploaded a resume yet.");
  }

  const [resumeUrl] = await Promise.all([
    getR2SignedUrl(candidate.resume.publicId),
    RecruiterCandidate.updateOne(
      { recruiterUser: relationUser, candidate: candidate._id },
      {
        $set: {
          recruiterProfile: relationRecruiter,
          downloadedAt: new Date(),
        },
      }
    ),
    Candidate.updateOne(
      { _id: candidate._id },
      { $inc: { "resume.downloads": 1 } }
    ),
  ]);

  res.status(200).json({
    success: true,
    data: {
      resumeUrl,
      resume: {
        originalName: candidate.resume.originalName || "resume",
        fileType: candidate.resume.fileType || "",
        size: candidate.resume.size || 0,
      },
    },
  });
});

const sanitizeSavedSearchFilters = (filters = {}) => ({
  keyword: String(filters.keyword || "").trim().slice(0, 80),
  location: String(filters.location || "").trim().slice(0, 60),
  skill: String(filters.skill || "").trim().slice(0, 60),
  department: String(filters.department || "").trim().slice(0, 60),
  minExperienceMonths: Math.min(Math.max(Number(filters.minExperienceMonths) || 0, 0), 720),
  maxExperienceMonths: Math.min(Math.max(Number(filters.maxExperienceMonths) || 0, 0), 720),
  expectedSalaryMin: Math.min(Math.max(Number(filters.expectedSalaryMin) || 0, 0), 12000000),
  expectedSalaryMax: Math.min(Math.max(Number(filters.expectedSalaryMax) || 0, 0), 12000000),
  sort: String(filters.sort || "recent").trim().slice(0, 40),
  ...(mongoose.isValidObjectId(filters.jobId) ? { jobId: filters.jobId } : {}),
});

export const getRecruiterSavedSearches = asyncHandler(async (req, res) => {
  const recruiter = await getRecruiterOrThrow(req.user._id);
  const { relationUser } = await getRecruiterCandidateScope(recruiter);
  const searches = await RecruiterSavedSearch.find({ recruiterUser: relationUser })
    .sort({ updatedAt: -1 })
    .limit(50)
    .lean();
  res.status(200).json({ success: true, data: { searches } });
});

export const saveRecruiterSearch = asyncHandler(async (req, res) => {
  const recruiter = await getRecruiterOrThrow(req.user._id);
  const { relationUser, relationRecruiter } = await getRecruiterCandidateScope(
    recruiter,
    "candidate:manage"
  );
  const name = String(req.body?.name || "").trim().slice(0, 100);
  if (!name) throw new ApiError(400, "Search name is required.");
  const filters = sanitizeSavedSearchFilters(req.body?.filters);
  if (filters.jobId) await getCandidateSearchJob(filters.jobId, recruiter);

  const search = await RecruiterSavedSearch.findOneAndUpdate(
    { recruiterUser: relationUser, name },
    {
      $set: {
        recruiterProfile: relationRecruiter,
        filters,
        lastRunAt: new Date(),
        sharedWithCompany: Boolean(req.body?.sharedWithCompany),
      },
    },
    { returnDocument: "after", upsert: true, runValidators: true }
  ).lean();
  res.status(200).json({
    success: true,
    message: "Candidate search saved.",
    data: { search },
  });
});

export const getRecruiterCandidateProfile = asyncHandler(async (req, res) => {
  const recruiter = await getRecruiterOrThrow(req.user._id);
  const { entitlementRecruiter, relationUser } = await getRecruiterCandidateScope(recruiter);
  const entitlements = getRecruiterPlanEntitlements(entitlementRecruiter.plan || {});
  if (entitlements.resumeSearchCredits <= 0 && entitlements.candidateUnlocks <= 0) {
    throw new ApiError(402, "Resume Database Access is not included in your current plan.");
  }

  const candidateDocument = await getCandidateOrThrow(req.params.candidateId);
  const candidate = candidateDocument.toObject();
  const job = await getCandidateSearchJob(req.query.jobId, recruiter);
  const [relation, jobInvite] = await Promise.all([
    RecruiterCandidate.findOne({ recruiterUser: relationUser, candidate: candidate._id }).lean(),
    job
      ? CandidateInvite.findOne({ recruiterUser: relationUser, candidate: candidate._id, job: job._id }).lean()
      : null,
  ]);

  res.status(200).json({
    success: true,
    data: {
      candidate: formatCandidateProfile(candidate, relation, job, jobInvite),
      unlockCreditsRemaining: entitlementRecruiter.plan?.candidateUnlocks || 0,
    },
  });
});

export const deleteRecruiterSavedSearch = asyncHandler(async (req, res) => {
  const recruiter = await getRecruiterOrThrow(req.user._id);
  const { relationUser } = await getRecruiterCandidateScope(
    recruiter,
    "candidate:manage"
  );
  const removed = await RecruiterSavedSearch.findOneAndDelete({
    _id: req.params.searchId,
    recruiterUser: relationUser,
  });
  if (!removed) throw new ApiError(404, "Saved search not found.");
  res.status(200).json({ success: true, message: "Saved search removed." });
});

export const inviteRecruiterCandidateToJob = asyncHandler(async (req, res) => {
  const recruiter = await getRecruiterOrThrow(req.user._id);
  const { relationUser, relationRecruiter } = await getRecruiterCandidateScope(
    recruiter,
    "candidate:manage"
  );
  const candidate = await getCandidateOrThrow(req.params.candidateId);
  const job = await getCandidateSearchJob(req.body?.jobId, recruiter);
  if (!job) throw new ApiError(400, "Select a job before inviting a candidate.");
  const message = String(req.body?.message || "")
    .trim()
    .slice(0, 1000);

  const existing = await CandidateInvite.findOne({
    recruiterUser: relationUser,
    candidate: candidate._id,
    job: job._id,
  }).lean();
  if (existing) {
    const relation = await RecruiterCandidate.findOne({
      recruiterUser: relationUser,
      candidate: candidate._id,
    }).lean();
    return res.status(200).json({
      success: true,
      message: "Candidate was already invited to this job.",
      data: {
        invite: existing,
        alreadyInvited: true,
        candidate: formatCandidate(candidate, relation, job, existing),
      },
    });
  }

  const invite = await CandidateInvite.create({
    recruiterUser: relationUser,
    recruiterProfile: relationRecruiter,
    candidate: candidate._id,
    candidateUser: candidate.user._id,
    job: job._id,
    message,
  });
  const relation = await RecruiterCandidate.findOneAndUpdate(
    { recruiterUser: relationUser, candidate: candidate._id },
    {
      $setOnInsert: { recruiterProfile: relationRecruiter },
      $set: {
        recruiterProfile: relationRecruiter,
        lastInvitedJob: job._id,
        lastInvitedAt: invite.sentAt,
        lastInviteStatus: "sent",
      },
    },
    { returnDocument: "after", upsert: true }
  ).lean();

  const section = job.jobType === "internship" ? "internships" : "jobs";
  await createNotification({
    recipient: candidate.user._id,
    type: "candidate_invite",
    title: `You are invited to apply for ${job.title}`,
    message:
      message ||
      `${recruiter.companyName || "A verified recruiter"} thinks your profile may be a good match.`,
    entityType: "job",
    entityId: job._id,
    actionUrl: `/${section}/${job.slug}`,
  });
  await sendCandidateInviteWhatsapp({
    candidateUser: candidate.user._id,
    candidateName: candidate.user.name,
    companyName: recruiter.companyName || "A verified recruiter",
    job,
  });

  res.status(201).json({
    success: true,
    message: "Candidate invited successfully.",
    data: { invite, candidate: formatCandidate(candidate, relation, job, invite) },
  });
});

export const getRecruiterCreditUsage = asyncHandler(async (req, res) => {
  const recruiter = await getRecruiterOrThrow(req.user._id);
  const { entitlementRecruiter } = await getRecruiterCandidateScope(recruiter);
  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 20,
    maxLimit: 100,
  });
  const filter = { recruiter: entitlementRecruiter._id };
  const [usage, total] = await Promise.all([
    RecruiterCreditUsage.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    RecruiterCreditUsage.countDocuments(filter),
  ]);
  res.status(200).json({
    success: true,
    data: {
      usage,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    },
  });
});
