import Candidate from "../models/Candidate.js";
import Application from "../models/Application.js";
import SavedJob from "../models/SavedJob.js";
import User from "../models/user.model.js";
import Job from "../models/Job.js";
import JobAlertConfig from "../models/JobAlertConfig.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendEmailSafely } from "../utils/sendEmail.js";
import { accountDeletionScheduledEmail } from "../utils/emailTemplates.js";
import ApiError from "../utils/ApiError.js";
import { evaluateJobMatch } from "../services/jobAlerts/matchingEngine.js";
import { formatJobCard } from "./jobController.js";
import {
  assertCandidateFeature,
  getActiveCandidatePlan,
  getCandidateResumePrintAllowance,
  isCandidateResumeTemplateAllowed,
} from "../utils/candidatePlans.js";
import axios from "axios";
import { Readable } from "stream";
import {
  buildR2Key,
  deleteFromR2,
  getR2Object,
  getR2SignedUrl,
  uploadBufferToR2,
} from "../utils/r2Storage.js";

const allowedProfileFields = [
  "headline",
  "currentCity",
  "country",
  "gender",
  "dateOfBirth",
  "totalExperienceMonths",
  "skills",
  "languages",
  "bio",
  "openToWork",
  "hospitalityDepartments",
  "cuisineSpecializations",
  "certificates",
  "englishLevel",
  "jobPreferences",
  "education",
  "experience",
];

const allowedSettingsFields = [
  "profileVisibility",
  "emailNotifications",
  "whatsappNotifications",
  "emailJobAlertsConsent",
  "whatsappJobAlertsConsent",
  "jobAlertReminderHours",
  "timezone",
  "smsNotifications",
  "jobAlerts",
  "recruiterMessages",
];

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

const sanitizeText = (value, maxLength = 1000) =>
  String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);

const parseSalaryAmount = (value, label = "salary") => {
  if (value === undefined || value === null || value === "") return undefined;

  const raw = String(value).trim();
  if (/[<>]|https?:\/\/|www\./i.test(raw)) {
    throw new ApiError(400, `Enter a valid ${label} amount.`);
  }

  const normalized = raw.replace(/,/g, "").toLowerCase();
  const match = normalized.match(/\d+(?:\.\d+)?/);
  if (!match) {
    throw new ApiError(400, `Enter a valid ${label} amount.`);
  }

  let amount = Number(match[0]);
  if (!Number.isFinite(amount) || amount < 0) {
    throw new ApiError(400, `Enter a valid ${label} amount.`);
  }

  if (/\blpa\b|\blakh\b|\blac\b/.test(normalized)) {
    amount *= 100000;
  } else if (/\bk\b/.test(normalized)) {
    amount *= 1000;
  }

  amount = Math.round(amount);
  if (amount > 12000000) {
    throw new ApiError(400, `${label} looks too high. Please enter a realistic amount.`);
  }

  return amount;
};

const sanitizeJobPreferences = (preferences = {}) => {
  const salaryPeriod =
    preferences.salaryPeriod === "yearly" ? "yearly" : "monthly";
  const expectedSalaryMin = parseSalaryAmount(
    preferences.expectedSalaryMin,
    "minimum expected salary"
  );
  const expectedSalaryMax = parseSalaryAmount(
    preferences.expectedSalaryMax,
    "maximum expected salary"
  );
  const currentSalary = parseSalaryAmount(
    preferences.currentSalary,
    "current salary"
  );

  if (
    expectedSalaryMin !== undefined &&
    expectedSalaryMax !== undefined &&
    expectedSalaryMax < expectedSalaryMin
  ) {
    throw new ApiError(
      400,
      "Maximum expected salary must be higher than minimum expected salary."
    );
  }

  return {
    ...preferences,
    preferredRoles: sanitizeStringArray(preferences.preferredRoles, 20),
    preferredLocations: sanitizeStringArray(preferences.preferredLocations, 20),
    preferredWorkplaces: sanitizeStringArray(preferences.preferredWorkplaces, 10),
    expectedSalaryMin,
    expectedSalaryMax,
    currentSalary,
    salaryPeriod,
    noticePeriod: sanitizeText(preferences.noticePeriod, 60),
  };
};

const sanitizeName = (value) => {
  const name = sanitizeText(value, 80);
  if (!name) return "";

  if (!/^[\p{L}][\p{L}\p{M} .'-]{1,79}$/u.test(name)) {
    throw new ApiError(400, "Enter a valid full name.");
  }

  return name;
};

const sanitizeResumeDraft = (draft = {}) => ({
  name: sanitizeText(draft.name, 80),
  headline: sanitizeText(draft.headline, 140),
  city: sanitizeText(draft.city, 80),
  phone: sanitizeText(draft.phone, 30),
  email: sanitizeText(draft.email, 120),
  summary: sanitizeText(draft.summary, 700),
  skills: sanitizeStringArray(draft.skills, 18),
  languages: sanitizeStringArray(draft.languages, 10),
  experience: Array.isArray(draft.experience)
    ? draft.experience.slice(0, 6).map((item) => ({
        title: sanitizeText(item?.title, 120),
        company: sanitizeText(item?.company, 160),
        city: sanitizeText(item?.city, 80),
        duration: sanitizeText(item?.duration, 80),
        description: sanitizeText(item?.description, 700),
      }))
    : [],
  education: Array.isArray(draft.education)
    ? draft.education.slice(0, 5).map((item) => ({
        course: sanitizeText(item?.course, 120),
        institute: sanitizeText(item?.institute, 160),
        city: sanitizeText(item?.city, 80),
        year: sanitizeText(item?.year, 40),
      }))
    : [],
  certifications: sanitizeStringArray(draft.certifications, 10),
});

const extractGeminiJson = (text = "") => {
  const clean = String(text)
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    throw new ApiError(502, "AI could not create a valid resume draft.", {
      code: "AI_RESPONSE_INVALID",
    });
  }

  return JSON.parse(clean.slice(start, end + 1));
};

const PROFILE_COMPLETION_RULES = [
  { weight: 5, isDone: (candidate) => Boolean(candidate.user?.name) },
  { weight: 5, isDone: (candidate) => Boolean(candidate.user?.emailOtpVerified) },
  { weight: 8, isDone: (candidate) => Boolean(candidate.currentCity) },
  { weight: 8, isDone: (candidate) => Boolean(candidate.headline) },
  { weight: 8, isDone: (candidate) => Boolean(candidate.jobPreferences?.preferredRoles?.length) },
  { weight: 8, isDone: (candidate) => Boolean(candidate.jobPreferences?.preferredLocations?.length) },
  { weight: 5, isDone: (candidate) => Boolean(candidate.jobPreferences?.jobTypes?.length) },
  { weight: 6, isDone: (candidate) => Boolean(candidate.jobPreferences?.expectedSalaryMin || candidate.jobPreferences?.expectedSalaryMax) },
  { weight: 6, isDone: (candidate) => Boolean(candidate.jobPreferences?.noticePeriod || candidate.jobPreferences?.availableFrom) },
  { weight: 4, isDone: (candidate) => Boolean(candidate.jobPreferences?.shiftTypes?.length) },
  { weight: 4, isDone: (candidate) => Boolean(candidate.jobPreferences?.willingToRelocate || candidate.jobPreferences?.openToLiveIn) },
  { weight: 6, isDone: (candidate) => Boolean(candidate.hospitalityDepartments?.length) },
  { weight: 6, isDone: (candidate) => Boolean(candidate.cuisineSpecializations?.length) },
  { weight: 10, isDone: (candidate) => Boolean(candidate.skills?.length) },
  { weight: 8, isDone: (candidate) => Boolean(candidate.experience?.length) },
  { weight: 6, isDone: (candidate) => Boolean(candidate.education?.length) },
  { weight: 4, isDone: (candidate) => Boolean(candidate.languages?.length || candidate.englishLevel) },
  { weight: 3, isDone: (candidate) => Boolean(candidate.certificates?.length) },
  { weight: 15, isDone: (candidate) => Boolean(candidate.resume?.url || candidate.resume?.publicId) },
];

const PROFILE_COMPLETION_TOTAL = PROFILE_COMPLETION_RULES.reduce((total, rule) => total + rule.weight, 0);

const calculateProfileCompletion = (candidate) => {
  const earnedWeight = PROFILE_COMPLETION_RULES.reduce(
    (total, rule) => total + (rule.isDone(candidate) ? rule.weight : 0),
    0
  );

  return Math.min(100, Math.round((earnedWeight / PROFILE_COMPLETION_TOTAL) * 100));
};

const syncCandidateProfileCompletion = async (candidate) => {
  const nextCompletion = calculateProfileCompletion(candidate);

  if (candidate.profileCompletion !== nextCompletion) {
    candidate.profileCompletion = nextCompletion;
    await candidate.save({ validateBeforeSave: false });
  }

  return candidate;
};

const generateCandidateAiJson = async ({ prompt, maxOutputTokens = 1600 }) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new ApiError(503, "Candidate AI tools are not configured yet.", { code: "CANDIDATE_AI_NOT_CONFIGURED" });
  const model = process.env.GEMINI_RESUME_MODEL || "gemini-1.5-flash";
  const response = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
    { contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.3, maxOutputTokens, responseMimeType: "application/json" } },
    { timeout: 20000 }
  );
  return extractGeminiJson(response.data?.candidates?.[0]?.content?.parts?.[0]?.text || "");
};

const candidateCareerContext = (candidate) => ({
  headline: sanitizeText(candidate.headline, 140),
  city: sanitizeText(candidate.currentCity, 80),
  experienceMonths: Number(candidate.totalExperienceMonths || 0),
  skills: sanitizeStringArray(candidate.skills, 40),
  languages: sanitizeStringArray(candidate.languages, 20),
  preferredRoles: sanitizeStringArray(candidate.jobPreferences?.preferredRoles, 10),
  experience: (candidate.experience || []).slice(0, 10).map((item) => ({ title: sanitizeText(item.title, 120), company: sanitizeText(item.company, 160), description: sanitizeText(item.description, 600) })),
  education: (candidate.education || []).slice(0, 10).map((item) => ({ course: sanitizeText(item.course || item.level, 120), institute: sanitizeText(item.institute, 160) })),
});

const recommendationReasonLabels = {
  role: "Matches your preferred role",
  skills: "Matches your skills",
  experience: "Fits your experience",
  location: "Matches your location preference",
  salary: "Fits your salary preference",
  employmentType: "Matches your preferred job type",
  industry: "Matches your preferred industry",
  department: "Matches your department",
  education: "Fits your education",
  languages: "Matches your languages",
  availability: "Fits your availability",
};

const getRecommendedJobs = async (candidate, userId, limit = 12) => {
  const preferences = candidate.jobPreferences || {};
  const signals = [candidate.headline, ...(candidate.skills || []), ...(candidate.hospitalityDepartments || []), ...(candidate.cuisineSpecializations || []), ...(preferences.preferredRoles || []), ...(preferences.preferredLocations || []), ...(preferences.jobTypes || [])].filter(Boolean);
  const personalized = signals.length >= 2;
  const [configDocument, appliedJobIds] = await Promise.all([
    JobAlertConfig.findOne({ key: "default" }).lean(),
    Application.distinct("job", { candidateUser: userId }),
  ]);
  const config = configDocument || { weights: { role: 25, skills: 20, experience: 15, location: 15, salary: 10, employmentType: 10, industry: 5, department: 5, education: 3, languages: 2, availability: 5 } };
  const jobs = await Job.find({
    status: "active",
    moderationStatus: { $in: ["approved", null] },
    isFilled: { $ne: true },
    _id: { $nin: appliedJobIds },
    $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gt: new Date() } }],
  }).sort({ isFeatured: -1, publishedAt: -1 }).limit(250).lean();

  const ranked = jobs.map((job) => {
    const match = evaluateJobMatch(candidate, job, { ...config, minimumScore: 0 });
    const reasons = Object.entries(match.breakdown || {}).filter(([key, value]) => value >= 60 && recommendationReasonLabels[key]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([key]) => recommendationReasonLabels[key]);
    const ageDays = job.publishedAt ? Math.max(0, (Date.now() - new Date(job.publishedAt).getTime()) / 86400000) : 365;
    const freshnessBoost = Math.max(0, 5 - ageDays / 14);
    const discoveryScore = (job.isFeatured ? 5 : 0) + Math.min(Number(job.applicationsCount || 0) / 20, 5) + freshnessBoost;
    return { job, match, reasons, rankScore: personalized ? match.score + freshnessBoost : discoveryScore };
  }).filter(({ match }) => !["employment_type", "availability"].includes(match.reason))
    .sort((a, b) => b.rankScore - a.rankScore || new Date(b.job.publishedAt || 0) - new Date(a.job.publishedAt || 0))
    .slice(0, limit)
    .map(({ job, match, reasons }) => ({ ...formatJobCard(job), matchScore: personalized ? match.score : null, matchReasons: personalized ? reasons : [] }));

  return { jobs: ranked, mode: personalized ? "personalized" : "discovery" };
};

const getOrCreateCandidate = async (userId) => {
  let candidate = await Candidate.findOne({ user: userId }).populate(
    "user",
    "name email phone role avatar consents isEmailVerified emailOtpVerified isPhoneVerified +avatarKey"
  );

  if (!candidate) {
    const user = await User.findById(userId).select("consents").lean();
    const alertConsent = user?.consents?.jobAlertsAndNewsletter;
    candidate = await Candidate.create({ user: userId, settings: { emailJobAlertsConsent: alertConsent?.accepted === true, emailJobAlertsConsentedAt: alertConsent?.acceptedAt } });
    candidate = await candidate.populate("user", "name email phone role avatar consents isEmailVerified emailOtpVerified isPhoneVerified +avatarKey");
  }

  return candidate;
};

const buildCandidatePayload = (candidate) => {
  const payload = candidate.toObject();
  payload.activePlan = getActiveCandidatePlan(payload.plan);
  payload.resumePrintAllowance = getCandidateResumePrintAllowance(payload);

  if (payload.user?.avatarKey) {
    payload.user.avatar = payload.user.avatar || "/api/v1/candidate/avatar";
    delete payload.user.avatarKey;
  }

  return payload;
};

const pickAllowedFields = (body, allowedFields) => {
  const data = {};

  allowedFields.forEach((field) => {
    if (body[field] !== undefined) data[field] = body[field];
  });

  return data;
};

export const getMyCandidateProfile = asyncHandler(async (req, res) => {
  const candidate = await syncCandidateProfileCompletion(
    await getOrCreateCandidate(req.user._id)
  );

  res.status(200).json({
    success: true,
    data: { candidate: buildCandidatePayload(candidate) },
  });
});

export const generateAiResumeDraft = asyncHandler(async (req, res) => {
  const candidate = await getOrCreateCandidate(req.user._id);
  assertCandidateFeature(candidate, "aiResumeBuilder", "AI Resume Builder is available on Pro and Premium candidate plans.");
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new ApiError(
      503,
      "AI Resume Pro is not configured yet. Add GEMINI_API_KEY on the backend.",
      { code: "AI_RESUME_NOT_CONFIGURED" }
    );
  }

  const existingDraft = sanitizeResumeDraft(req.body?.resumeData || {});
  const targetRole = sanitizeText(
    req.body?.targetRole ||
      existingDraft.headline ||
      candidate.jobPreferences?.preferredRoles?.[0] ||
      "Hospitality professional",
    120
  );
  const tone = sanitizeText(req.body?.tone || "professional", 40);
  const model = process.env.GEMINI_RESUME_MODEL || "gemini-1.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  const profileContext = sanitizeResumeDraft({
    name: candidate.user?.name,
    email: candidate.user?.email,
    phone: candidate.user?.phone,
    headline: candidate.headline,
    city: candidate.currentCity,
    summary: candidate.bio,
    skills: candidate.skills,
    languages: candidate.languages,
    experience: candidate.experience?.map((item) => ({
      title: item.title,
      company: item.company,
      city: item.city,
      duration: item.currentlyWorking ? "Present role" : "",
      description: item.description,
    })),
    education: candidate.education?.map((item) => ({
      course: item.course || item.level,
      institute: item.institute,
      city: item.city,
      year: item.endYear || item.startYear,
    })),
  });

  const prompt = `
You are an expert resume writer for Indian hospitality jobs.
Create an ATS-friendly resume draft for the target role: ${targetRole}.
Tone: ${tone}.

Rules:
- Return only valid JSON.
- Do not include markdown.
- Do not invent fake companies, fake degrees, fake phone numbers, fake emails, or fake certifications.
- Improve wording using the provided candidate data.
- Keep content concise and recruiter-friendly.
- Remove links and unsafe HTML.

JSON shape:
{
  "name": "",
  "headline": "",
  "city": "",
  "phone": "",
  "email": "",
  "summary": "",
  "skills": [],
  "languages": [],
  "experience": [
    {
      "title": "",
      "company": "",
      "city": "",
      "duration": "",
      "description": ""
    }
  ],
  "education": [
    {
      "course": "",
      "institute": "",
      "city": "",
      "year": ""
    }
  ],
  "certifications": []
}

Candidate profile data:
${JSON.stringify(profileContext)}

Current resume form data:
${JSON.stringify(existingDraft)}
`;

  const response = await axios.post(
    `${endpoint}?key=${encodeURIComponent(apiKey)}`,
    {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 1800,
        responseMimeType: "application/json",
      },
    },
    { timeout: 20000 }
  );

  const text = response.data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  const draft = sanitizeResumeDraft(extractGeminiJson(text));

  res.status(200).json({
    success: true,
    message: "AI resume draft generated successfully.",
    data: { resumeDraft: draft },
  });
});

export const updateMyCandidateProfile = asyncHandler(async (req, res) => {
  const updateData = pickAllowedFields(req.body, allowedProfileFields);
  const accountName = req.body.name !== undefined ? sanitizeName(req.body.name) : "";

  if (updateData.skills) {
    updateData.skills = sanitizeStringArray(updateData.skills, 40);
  }

  if (updateData.languages) {
    updateData.languages = sanitizeStringArray(updateData.languages, 20);
  }

  if (updateData.hospitalityDepartments) {
    updateData.hospitalityDepartments = sanitizeStringArray(updateData.hospitalityDepartments, 10);
  }

  if (updateData.cuisineSpecializations) {
    updateData.cuisineSpecializations = sanitizeStringArray(updateData.cuisineSpecializations, 15);
  }

  if (updateData.certificates) {
    updateData.certificates = sanitizeStringArray(updateData.certificates, 15);
  }

  if (updateData.jobPreferences) {
    updateData.jobPreferences = sanitizeJobPreferences(updateData.jobPreferences);
  }

  if (accountName) {
    await User.findByIdAndUpdate(req.user._id, { $set: { name: accountName } }, { runValidators: true });
  }

  let candidate = await Candidate.findOneAndUpdate(
    { user: req.user._id },
    { $set: updateData },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).populate("user", "name email phone role avatar");

  candidate.profileCompletion = calculateProfileCompletion(candidate);
  await candidate.save();
  candidate = await getOrCreateCandidate(req.user._id);

  res.status(200).json({
    success: true,
    message: "Candidate profile updated successfully.",
    data: { candidate: buildCandidatePayload(candidate) },
  });
});

export const getCandidateDashboard = asyncHandler(async (req, res) => {
  const candidate = await syncCandidateProfileCompletion(
    await getOrCreateCandidate(req.user._id)
  );
  const [applicationStats, latestApplications, savedJobsCount, recommendations] = await Promise.all([
    Application.aggregate([
      { $match: { candidateUser: req.user._id } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]),
    Application.find({ candidateUser: req.user._id })
      .sort({ appliedAt: -1 })
      .limit(5)
      .lean(),
    SavedJob.countDocuments({ candidateUser: req.user._id }),
    getRecommendedJobs(candidate.toObject(), req.user._id),
  ]);

  const statsMap = applicationStats.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});

  res.status(200).json({
    success: true,
    data: {
      profile: {
        id: candidate._id,
        name: candidate.user.name,
        email: candidate.user.email,
        phone: candidate.user.phone,
        avatar: candidate.user.avatar,
        headline: candidate.headline,
        currentCity: candidate.currentCity,
        openToWork: candidate.openToWork,
        profileCompletion: candidate.profileCompletion,
      },
      stats: {
        totalApplications: Object.values(statsMap).reduce(
          (sum, count) => sum + count,
          0
        ),
        shortlisted: statsMap.shortlisted || 0,
        interviews: statsMap.interview_scheduled || 0,
        offers: statsMap.offer || 0,
        resumeViews: candidate.resume?.views || 0,
        savedJobs: savedJobsCount || 0,
      },
      recommendedJobs: recommendations.jobs,
      recommendationMode: recommendations.mode,
      topCompanies: Array.from(new Map(recommendations.jobs.map((job) => [job.company, { name: job.company, category: job.tags?.[0] || "Hospitality", rating: job.rating, logo: job.logo }])).values()).slice(0, 8),
      latestApplications: latestApplications.map((application) => ({
        id: application._id,
        jobTitle: application.jobSnapshot.title,
        company: application.jobSnapshot.companyName,
        logo:
          application.jobSnapshot.companyLogo ||
          "/images/dashboard/company-logo1.svg",
        location: application.jobSnapshot.location,
        status: application.status,
        appliedAt: application.appliedAt,
      })),
    },
  });
});

export const getCandidateResume = asyncHandler(async (req, res) => {
  const candidate = await getOrCreateCandidate(req.user._id);
  const resumeKey = candidate.resume?.publicId;
  const signedUrl = resumeKey ? await getR2SignedUrl(resumeKey) : "";

  res.status(200).json({
    success: true,
    data: {
      resume: {
        ...candidate.resume?.toObject?.(),
        signedUrl,
      },
      analytics: {
        views: candidate.resume?.views || 0,
        downloads: candidate.resume?.downloads || 0,
        atsScore: candidate.resume?.atsScore || 0,
      },
    },
  });
});

export const uploadCandidateResume = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, "Resume file is required.");
  }

  const candidate = await getOrCreateCandidate(req.user._id);
  const existingResumeKey = candidate.resume?.publicId;

  const key = buildR2Key({
    folder: "candidates/resumes",
    ownerId: candidate._id,
    originalName: req.file.originalname,
  });

  const uploadedFile = await uploadBufferToR2({
    key,
    buffer: req.file.buffer,
    contentType: req.file.mimetype,
    contentDisposition: `attachment; filename="${req.file.originalname}"`,
    metadata: {
      candidateId: String(candidate._id),
      userId: String(req.user._id),
      originalName: req.file.originalname,
      securityScan: req.file.securityScan || "unknown",
    },
  });

  if (existingResumeKey) {
    await deleteFromR2(existingResumeKey);
  }

  candidate.resume = {
    url: uploadedFile.url,
    publicId: uploadedFile.key,
    originalName: req.file.originalname,
    fileType: req.file.mimetype,
    size: req.file.size,
    atsScore: candidate.resume?.atsScore || 0,
    views: candidate.resume?.views || 0,
    downloads: candidate.resume?.downloads || 0,
    uploadedAt: new Date(),
  };

  candidate.profileCompletion = calculateProfileCompletion(candidate);
  await candidate.save();

  const signedUrl = await getR2SignedUrl(uploadedFile.key);

  res.status(200).json({
    success: true,
    message: "Resume uploaded successfully.",
    data: {
      resume: {
        ...candidate.resume.toObject(),
        signedUrl,
      },
      profileCompletion: candidate.profileCompletion,
    },
  });
});

export const deleteCandidateResume = asyncHandler(async (req, res) => {
  const candidate = await Candidate.findOne({ user: req.user._id });

  if (!candidate) {
    throw new ApiError(404, "Candidate profile not found.");
  }

  if (candidate.resume?.publicId) {
    await deleteFromR2(candidate.resume.publicId);
  }

  candidate.resume = {};
  candidate.profileCompletion = calculateProfileCompletion(candidate);
  await candidate.save();

  res.status(200).json({
    success: true,
    message: "Resume removed successfully.",
    data: { profileCompletion: candidate.profileCompletion },
  });
});

export const uploadCandidateAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, "Avatar file is required.");
  }

  const candidate = await Candidate.findOne({ user: req.user._id })
    .select("+avatarReview.pendingKey")
    .populate("user", "name email phone role avatar +avatarKey");

  const activeCandidate = candidate || (await getOrCreateCandidate(req.user._id));

  const key = buildR2Key({
    folder: "candidates/avatar-reviews",
    ownerId: activeCandidate._id,
    originalName: req.file.originalname,
  });

  const previousPendingKey = activeCandidate.avatarReview?.pendingKey;
  const uploadedFile = await uploadBufferToR2({
    key,
    buffer: req.file.buffer,
    contentType: req.file.mimetype,
    access: "private",
    cacheControl: "private, no-store",
    metadata: {
      candidateId: String(activeCandidate._id),
      userId: String(req.user._id),
      originalName: req.file.originalname,
      securityScan: req.file.securityScan || "unknown",
      reviewStatus: "pending",
    },
  });

  activeCandidate.avatarReview = {
    status: "pending",
    pendingKey: uploadedFile.key,
    pendingOriginalName: req.file.originalname,
    pendingContentType: req.file.mimetype,
    pendingSize: req.file.size,
    uploadedAt: new Date(),
    reviewedAt: undefined,
    reviewedBy: undefined,
    rejectionReason: "",
  };
  await activeCandidate.save();

  if (previousPendingKey && previousPendingKey !== uploadedFile.key) {
    deleteFromR2(previousPendingKey, { access: "private" }).catch((cleanupError) => {
      console.error("Failed to delete previous pending candidate avatar:", cleanupError.message);
    });
  }

  const visibleAvatar = activeCandidate.user?.avatarKey
    ? "/api/v1/candidate/avatar"
    : activeCandidate.user?.avatar || "";

  res.status(202).json({
    success: true,
    message: "Profile photo uploaded for review. It will appear after admin approval.",
    data: {
      avatar: visibleAvatar,
      avatarReview: {
        status: "pending",
        hasPendingAvatar: true,
        uploadedAt: activeCandidate.avatarReview.uploadedAt,
      },
    },
  });
});

export const getCandidateAvatar = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("avatar +avatarKey");

  if (!user) {
    throw new ApiError(404, "User not found.");
  }

  if (user.avatarKey) {
    const avatarObject = await getR2Object(user.avatarKey, { isPublic: true });
    const contentType = avatarObject.ContentType || "image/jpeg";

    res.set({
      "Content-Type": contentType,
      "Cache-Control": "private, no-store",
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
    });

    if (avatarObject.ContentLength) {
      res.set("Content-Length", String(avatarObject.ContentLength));
    }

    const body = avatarObject.Body;

    if (body?.pipe) {
      return body.pipe(res);
    }

    if (body?.getReader) {
      return Readable.fromWeb(body).pipe(res);
    }

    if (body) {
      return Readable.from(body).pipe(res);
    }

    throw new ApiError(404, "Avatar file not found.");
  }

  if (user.avatar?.startsWith("http")) {
    return res.redirect(302, user.avatar);
  }

  throw new ApiError(404, "Avatar not found.");
});

export const updateCandidateSettings = asyncHandler(async (req, res) => {
  const settings = pickAllowedFields(req.body, allowedSettingsFields);
  const updates = Object.fromEntries(Object.entries(settings).map(([key, value]) => [`settings.${key}`, value]));
  if (req.body.headline !== undefined) updates.headline = sanitizeText(req.body.headline, 140);
  if (req.body.jobTypes !== undefined) {
    if (!Array.isArray(req.body.jobTypes)) throw new ApiError(400, "Employment types must be an array.");
    const permittedTypes = new Set(["full_time", "part_time", "internship", "contract", "freelance", "temporary"]);
    const jobTypes = [...new Set(req.body.jobTypes.map(String))];
    if (jobTypes.some((type) => !permittedTypes.has(type))) throw new ApiError(400, "One or more employment types are invalid.");
    updates["jobPreferences.jobTypes"] = jobTypes;
  }
  if (settings.jobAlertReminderHours !== undefined) {
    const hours = Number(settings.jobAlertReminderHours);
    if (!Number.isFinite(hours) || hours < 1 || hours > 720) throw new ApiError(400, "Reminder timing must be between 1 and 720 hours.");
    updates["settings.jobAlertReminderHours"] = hours;
  }
  if (settings.timezone !== undefined) {
    try { new Intl.DateTimeFormat("en", { timeZone: String(settings.timezone) }).format(); }
    catch { throw new ApiError(400, "Select a valid notification timezone."); }
  }
  if (settings.emailJobAlertsConsent === true) updates["settings.emailJobAlertsConsentedAt"] = new Date();
  if (settings.emailJobAlertsConsent === false) updates["settings.emailJobAlertsConsentedAt"] = null;
  if (settings.whatsappJobAlertsConsent === true) updates["settings.whatsappJobAlertsConsentedAt"] = new Date();
  if (settings.whatsappJobAlertsConsent === false) updates["settings.whatsappJobAlertsConsentedAt"] = null;

  const candidate = await Candidate.findOneAndUpdate(
    { user: req.user._id },
    { $set: updates },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  res.status(200).json({
    success: true,
    message: "Candidate settings updated successfully.",
    data: { settings: candidate.settings, headline: candidate.headline, jobTypes: candidate.jobPreferences?.jobTypes || [] },
  });
});

export const authorizeCandidateResumePrint = asyncHandler(async (req, res) => {
  let candidate = await getOrCreateCandidate(req.user._id);
  const templateId = String(req.body?.templateId || "").trim().toLowerCase();
  const activePlan = getActiveCandidatePlan(candidate.plan);

  if (!activePlan.entitlements.resumePdfPrintsPerMonth) {
    throw new ApiError(403, "PDF printing is available on paid candidate plans.", {
      code: "CANDIDATE_PLAN_UPGRADE_REQUIRED",
      details: { plan: activePlan.key, feature: "resumePdfPrintsPerMonth" },
    });
  }
  if (!isCandidateResumeTemplateAllowed(candidate.plan, templateId)) {
    throw new ApiError(403, "This resume template is not included in your current plan.", {
      code: "CANDIDATE_TEMPLATE_UPGRADE_REQUIRED",
      details: { plan: activePlan.key, templateId },
    });
  }

  let updatedCandidate = null;
  for (let attempt = 0; attempt < 3 && !updatedCandidate; attempt += 1) {
    const allowance = getCandidateResumePrintAllowance(candidate);
    if (allowance.remaining <= 0) {
      throw new ApiError(429, "You have used this month's PDF print allowance.", {
        code: "CANDIDATE_RESUME_PRINT_LIMIT_REACHED",
        details: { limit: allowance.limit, used: allowance.used },
      });
    }

    const storedPeriod = candidate.resumePrintUsage?.periodStart
      ? new Date(candidate.resumePrintUsage.periodStart)
      : null;
    const samePeriod = storedPeriod?.getTime() === allowance.periodStart.getTime();
    const usageCondition = samePeriod
      ? {
          "resumePrintUsage.periodStart": allowance.periodStart,
          "resumePrintUsage.count": allowance.used,
        }
      : {
          $or: [
            { "resumePrintUsage.periodStart": { $exists: false } },
            { "resumePrintUsage.periodStart": null },
            { "resumePrintUsage.periodStart": { $ne: allowance.periodStart } },
          ],
        };
    const usageUpdate = samePeriod
      ? { $inc: { "resumePrintUsage.count": 1 } }
      : { $set: { resumePrintUsage: { periodStart: allowance.periodStart, count: 1 } } };

    updatedCandidate = await Candidate.findOneAndUpdate(
      { _id: candidate._id, ...usageCondition },
      usageUpdate,
      { new: true, runValidators: true }
    );
    if (!updatedCandidate) candidate = await Candidate.findById(candidate._id);
  }
  if (!updatedCandidate) {
    throw new ApiError(409, "Your PDF print allowance changed. Please try again.");
  }

  const updatedAllowance = getCandidateResumePrintAllowance(updatedCandidate);
  res.status(200).json({
    success: true,
    message: "PDF print authorized.",
    data: { templateId, allowance: updatedAllowance },
  });
});

export const scoreCandidateResume = asyncHandler(async (req, res) => {
  const candidate = await getOrCreateCandidate(req.user._id);
  assertCandidateFeature(candidate, "atsResumeScore", "ATS Resume Score is available on Pro and Premium candidate plans.");
  const draft = sanitizeResumeDraft(req.body?.resumeData || {});
  const targetRole = sanitizeText(req.body?.targetRole || draft.headline || candidate.jobPreferences?.preferredRoles?.[0], 120).toLowerCase();
  const checks = [
    ["contact", 10, Boolean(draft.name && (draft.email || draft.phone)), "Add your name and at least one contact method."],
    ["headline", 10, Boolean(draft.headline), "Add a clear target role or professional headline."],
    ["summary", 15, String(draft.summary || "").length >= 80, "Write a focused professional summary of at least 80 characters."],
    ["skills", 15, (draft.skills || []).length >= 5, "Add at least five role-relevant skills."],
    ["experience", 25, (draft.experience || []).some((item) => item.title && item.company && String(item.description || "").length >= 40), "Add a job title, company and measurable responsibilities."],
    ["education", 10, (draft.education || []).some((item) => item.course || item.institute), "Add education, training or a hospitality certification."],
    ["keywords", 10, Boolean(targetRole && JSON.stringify(draft).toLowerCase().includes(targetRole)), "Use your target-role wording naturally in the headline or experience."],
    ["readability", 5, (draft.skills || []).length <= 20 && String(draft.summary || "").length <= 700, "Keep the resume concise and avoid keyword stuffing."],
  ];
  const breakdown = checks.map(([key, points, passed, recommendation]) => ({ key, points, earned: passed ? points : 0, passed, recommendation }));
  const score = breakdown.reduce((total, item) => total + item.earned, 0);
  candidate.resume.atsScore = score;
  await candidate.save();
  res.json({ success: true, data: { score, breakdown, recommendations: breakdown.filter((item) => !item.passed).map((item) => item.recommendation), methodology: "Transparent structural and keyword compatibility rubric" } });
});

export const generateCandidateCoverLetter = asyncHandler(async (req, res) => {
  const candidate = await getOrCreateCandidate(req.user._id);
  assertCandidateFeature(candidate, "coverLetterGenerator", "Cover Letter Generator is available on the Premium candidate plan.");
  const jobTitle = sanitizeText(req.body?.jobTitle, 120);
  const company = sanitizeText(req.body?.company, 160);
  const jobDescription = sanitizeText(req.body?.jobDescription, 3000);
  if (!jobTitle || !company) throw new ApiError(400, "Enter the job title and company name.");
  const result = await generateCandidateAiJson({ prompt: `Return only JSON with {"subject":"","letter":""}. Write a concise, truthful cover letter for an Indian hospitality candidate. Never invent experience, qualifications or achievements. Candidate: ${JSON.stringify(candidateCareerContext(candidate))}. Job title: ${jobTitle}. Company: ${company}. Job description: ${jobDescription}.` });
  res.json({ success: true, data: { subject: sanitizeText(result.subject, 180), letter: sanitizeText(result.letter, 4000) } });
});

export const generateCandidateInterviewPrep = asyncHandler(async (req, res) => {
  const candidate = await getOrCreateCandidate(req.user._id);
  assertCandidateFeature(candidate, "interviewPrepAi", "Interview Prep AI is available on the Premium candidate plan.");
  const role = sanitizeText(req.body?.role || candidate.headline || candidate.jobPreferences?.preferredRoles?.[0], 120);
  if (!role) throw new ApiError(400, "Enter the role you are interviewing for.");
  const result = await generateCandidateAiJson({ prompt: `Return only JSON with {"role":"","questions":[{"question":"","answerGuidance":"","whyAsked":""}],"preparationChecklist":[]}. Create 8 realistic hospitality interview questions and safe answer guidance. Do not invent the candidate's achievements. Candidate: ${JSON.stringify(candidateCareerContext(candidate))}. Interview role: ${role}.`, maxOutputTokens: 2200 });
  res.json({ success: true, data: { role, questions: (result.questions || []).slice(0, 10).map((item) => ({ question: sanitizeText(item.question, 400), answerGuidance: sanitizeText(item.answerGuidance, 1200), whyAsked: sanitizeText(item.whyAsked, 500) })), preparationChecklist: sanitizeStringArray(result.preparationChecklist, 12) } });
});

export const generateCandidateCareerGuidance = asyncHandler(async (req, res) => {
  const candidate = await getOrCreateCandidate(req.user._id);
  assertCandidateFeature(candidate, "careerGuidanceAi", "Career Guidance AI is available on the Premium candidate plan.");
  const goal = sanitizeText(req.body?.goal, 500);
  const result = await generateCandidateAiJson({ prompt: `Return only JSON with {"summary":"","nextRoles":[],"skillGaps":[],"actionPlan":[{"step":"","timeframe":""}]}. Give practical hospitality career guidance grounded only in this candidate data: ${JSON.stringify(candidateCareerContext(candidate))}. Candidate goal: ${goal || "progress in hospitality"}. Avoid guarantees, salary promises and invented credentials.`, maxOutputTokens: 1800 });
  res.json({ success: true, data: { summary: sanitizeText(result.summary, 1800), nextRoles: sanitizeStringArray(result.nextRoles, 8), skillGaps: sanitizeStringArray(result.skillGaps, 12), actionPlan: (result.actionPlan || []).slice(0, 10).map((item) => ({ step: sanitizeText(item.step, 600), timeframe: sanitizeText(item.timeframe, 120) })) } });
});








export const scheduleCandidateAccountDeletion = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("+tokenVersion");

  if (!user || user.role !== "candidate") {
    throw new ApiError(404, "Candidate account not found.");
  }

  const now = new Date();
  const deletionScheduledAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const reason = sanitizeText(req.body?.reason, 300);

  user.deletionRequestedAt = now;
  user.deletionScheduledAt = deletionScheduledAt;
  user.deletionCancelledAt = undefined;
  user.deletionReason = reason || undefined;
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  await user.save();

  await Candidate.findOneAndUpdate(
    { user: user._id },
    {
      $set: {
        openToWork: false,
        "settings.profileVisibility": "private",
      },
    },
    { new: true }
  );

  const deletionDate = deletionScheduledAt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const clientUrl = process.env.CLIENT_URL?.replace(/\/$/, "");

  await sendEmailSafely(
    {
      to: user.email,
      subject: "KitchenJobs account deletion scheduled",
      html: accountDeletionScheduledEmail({
        name: user.name,
        deletionDate,
        loginUrl: clientUrl ? `${clientUrl}/login` : undefined,
      }),
      tags: [{ name: "category", value: "account_deletion_scheduled" }],
    },
    "candidate account deletion email"
  );

  res.status(202).json({
    success: true,
    message:
      "Your account deletion request is scheduled. Sign in within 30 days to cancel it.",
    data: {
      deletionScheduledAt,
      recoveryAvailableUntil: deletionScheduledAt,
    },
  });
});

