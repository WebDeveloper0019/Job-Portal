import mongoose from "mongoose";
import Candidate from "../models/Candidate.js";
import Recruiter from "../models/Recruiter.js";
import RecruiterCandidate from "../models/RecruiterCandidate.js";
import Company from "../models/Company.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import {
  getSafePagination,
  getSafeSearchRegex,
} from "../utils/querySafety.js";
import { getR2SignedUrl } from "../utils/r2Storage.js";
import { getActiveCandidatePlan } from "../utils/candidatePlans.js";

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

const getEntitlementRecruiter = async (recruiter) => {
  if (!recruiter.company) return recruiter;
  const company = await Company.findById(recruiter.company).select("accountMode legacyRecruiter").lean();
  if (!company || company.accountMode === "normal" || !company.legacyRecruiter || String(company.legacyRecruiter) === String(recruiter._id)) return recruiter;
  return (await Recruiter.findById(company.legacyRecruiter)) || recruiter;
};

const buildCandidateFilter = (query) => {
  const filter = {
    openToWork: true,
    "settings.profileVisibility": "public",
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

const formatExperience = (months = 0) => {
  const safeMonths = Math.max(Number(months) || 0, 0);
  if (safeMonths < 12) return safeMonths ? `${safeMonths} months` : "Fresher";
  const years = Math.floor(safeMonths / 12);
  const remainingMonths = safeMonths % 12;
  return remainingMonths ? `${years} yr ${remainingMonths} mo` : `${years} yrs`;
};

const formatCandidate = (candidate, relation) => {
  const user = candidate.user || {};
  const unlocked = Boolean(relation?.unlocked);
  const resume = candidate.resume || {};
  const activePlan = getActiveCandidatePlan(candidate.plan);

  return {
    id: candidate._id,
    name: user.name || "Candidate",
    avatar: user.avatar || "",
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
    contact: unlocked
      ? {
          email: user.email || "",
          phone: user.phone || "",
        }
      : null,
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
    "settings.profileVisibility": "public",
  }).populate("user", "name email phone avatar isEmailVerified emailOtpVerified isPhoneVerified status");

  if (!candidate || candidate.user?.status !== "active") {
    throw new ApiError(404, "Candidate not found or no longer available.");
  }

  return candidate;
};

export const searchRecruiterCandidates = asyncHandler(async (req, res) => {
  const recruiter = await getRecruiterOrThrow(req.user._id);
  const entitlementRecruiter = await getEntitlementRecruiter(recruiter);
  const creditedRecruiter = await Recruiter.findOneAndUpdate(
    { _id: entitlementRecruiter._id, "plan.resumeSearchCredits": { $gt: 0 } },
    { $inc: { "plan.resumeSearchCredits": -1 } },
    { new: true }
  );

  if (!creditedRecruiter) {
    throw new ApiError(
      402,
      "Resume Database Access is not included in your current purchases. Add search credits to use candidate search.",
      { code: "RESUME_SEARCH_CREDITS_REQUIRED" }
    );
  }

  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 12,
    maxLimit: 50,
    maxPage: 1000,
  });

  const filter = buildCandidateFilter(req.query);
  const sort = buildSort(req.query.sort);

  const [candidates, total] = await Promise.all([
    Candidate.find(filter)
      .populate("user", "name email phone avatar isEmailVerified emailOtpVerified isPhoneVerified status")
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Candidate.countDocuments(filter),
  ]);

  const activeCandidates = candidates.filter(
    (candidate) => candidate.user?.status !== "blocked" && candidate.user?.status !== "deleted"
  );
  const relationMap = await getRelationMap(
    req.user._id,
    activeCandidates.map((candidate) => candidate._id)
  );

  res.status(200).json({
    success: true,
    data: {
      candidates: activeCandidates.map((candidate) =>
        formatCandidate(candidate, relationMap[String(candidate._id)])
      ),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
      searchCreditsRemaining: creditedRecruiter.plan.resumeSearchCredits,
    },
  });
});

export const saveRecruiterCandidate = asyncHandler(async (req, res) => {
  const recruiter = await getRecruiterOrThrow(req.user._id);
  const candidate = await getCandidateOrThrow(req.params.candidateId);

  const saved = req.body?.saved !== false;

  const relation = await RecruiterCandidate.findOneAndUpdate(
    { recruiterUser: req.user._id, candidate: candidate._id },
    {
      $setOnInsert: {
        recruiterProfile: recruiter._id,
      },
      $set: {
        recruiterProfile: recruiter._id,
        saved,
      },
    },
    { new: true, upsert: true }
  ).lean();

  res.status(200).json({
    success: true,
    message: saved ? "Candidate saved." : "Candidate removed from saved list.",
    data: { candidate: formatCandidate(candidate, relation) },
  });
});

export const updateRecruiterCandidateMeta = asyncHandler(async (req, res) => {
  const recruiter = await getRecruiterOrThrow(req.user._id);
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
    { recruiterUser: req.user._id, candidate: candidate._id },
    {
      $setOnInsert: {
        recruiterProfile: recruiter._id,
      },
      $set: {
        recruiterProfile: recruiter._id,
        ...payload,
      },
    },
    { new: true, upsert: true }
  ).lean();

  res.status(200).json({
    success: true,
    message: "Candidate notes updated.",
    data: { candidate: formatCandidate(candidate, relation) },
  });
});

export const markRecruiterCandidateViewed = asyncHandler(async (req, res) => {
  const recruiter = await getRecruiterOrThrow(req.user._id);
  const candidate = await getCandidateOrThrow(req.params.candidateId);

  const relation = await RecruiterCandidate.findOneAndUpdate(
    { recruiterUser: req.user._id, candidate: candidate._id },
    {
      $setOnInsert: {
        recruiterProfile: recruiter._id,
      },
      $set: {
        recruiterProfile: recruiter._id,
        viewedAt: new Date(),
      },
    },
    { new: true, upsert: true }
  ).lean();

  res.status(200).json({
    success: true,
    data: { candidate: formatCandidate(candidate, relation) },
  });
});

export const unlockRecruiterCandidate = asyncHandler(async (req, res) => {
  const recruiter = await getRecruiterOrThrow(req.user._id);
  const entitlementRecruiter = await getEntitlementRecruiter(recruiter);
  const candidate = await getCandidateOrThrow(req.params.candidateId);

  const existingRelation = await RecruiterCandidate.findOne({
    recruiterUser: req.user._id,
    candidate: candidate._id,
  }).lean();

  if (existingRelation?.unlocked) {
    return res.status(200).json({
      success: true,
      message: "Candidate already unlocked.",
      data: { candidate: formatCandidate(candidate, existingRelation) },
    });
  }

  const updatedRecruiter = await Recruiter.findOneAndUpdate(
    {
      _id: entitlementRecruiter._id,
      user: req.user._id,
      "plan.candidateUnlocks": { $gt: 0 },
    },
    { $inc: { "plan.candidateUnlocks": -1 } },
    { new: true }
  );

  if (!updatedRecruiter) {
    throw new ApiError(
      402,
      "You do not have candidate unlock credits left. Upgrade your plan to unlock more candidates."
    );
  }

  const relation = await RecruiterCandidate.findOneAndUpdate(
    { recruiterUser: req.user._id, candidate: candidate._id },
    {
      $setOnInsert: {
        recruiterProfile: recruiter._id,
      },
      $set: {
        recruiterProfile: recruiter._id,
        unlocked: true,
        unlockedAt: new Date(),
        viewedAt: new Date(),
      },
    },
    { new: true, upsert: true }
  ).lean();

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
  const candidate = await getCandidateOrThrow(req.params.candidateId);

  const relation = await RecruiterCandidate.findOne({
    recruiterUser: req.user._id,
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
      { recruiterUser: req.user._id, candidate: candidate._id },
      {
        $set: {
          recruiterProfile: recruiter._id,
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
