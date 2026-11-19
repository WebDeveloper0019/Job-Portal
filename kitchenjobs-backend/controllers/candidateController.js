import Candidate from "../models/Candidate.js";
import Application from "../models/Application.js";
import SavedJob from "../models/SavedJob.js";
import User from "../models/user.model.js";
import Job from "../models/Job.js";
import JobAlertConfig from "../models/JobAlertConfig.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { normalizeCompanyLogo } from "../utils/companyLogo.js";
import ApiError from "../utils/ApiError.js";
import { evaluateJobMatch } from "../services/jobAlerts/matchingEngine.js";
import { formatJobCard } from "./jobController.js";
import {
  isSupportedOpportunityLanguage,
  translateOpportunityCards,
} from "../utils/opportunityTranslator.js";
import {
  assertCandidateFeature,
  getActiveCandidatePlan,
  getCandidateResumePrintAllowance,
  isCandidateResumeTemplateAllowed,
} from "../utils/candidatePlans.js";
import {
  buildCandidateAiConsentUpdates,
  assertCandidateAiConsent,
  claimCandidateAiUsage,
  getCandidateAiConsentState,
} from "../utils/candidateAiUsage.js";
import {
  CANDIDATE_AI_SCHEMAS,
  generateCandidateAiJson,
  redactCandidateAiData,
} from "../utils/candidateAiProvider.js";
import { Readable } from "stream";
import sharp from "sharp";
import { generateResumePdf } from "../utils/resumePdf.js";
import { consumeResumeUsage, getResumeUsage } from "../utils/resumeUsage.js";
import { parseResumeUpload } from "../utils/resumeImport.js";
import {
  buildR2Key,
  deleteFromR2,
  getR2Object,
  getR2SignedUrl,
  uploadBufferToR2,
} from "../utils/r2Storage.js";
import { isLiveLocale, liveLocales, normalizeLocale } from "../config/localeRegistry.js";
import { buildCandidateActivationChecklist } from "../utils/candidateActivation.js";

const allowedProfileFields = [
  "headline",
  "currentCity",
  "country",
  "gender",
  "dateOfBirth",
  "totalExperienceMonths",
  "skills",
  "languages",
  "languageProficiencies",
  "bio",
  "openToWork",
  "hospitalityDepartments",
  "cuisineSpecializations",
  "certificates",
  "certifications",
  "projects",
  "workSamples",
  "achievements",
  "englishLevel",
  "jobPreferences",
  "education",
  "experience",
];

const allowedSettingsFields = [
  "emailNotifications",
  "whatsappNotifications",
  "emailJobAlertsConsent",
  "whatsappJobAlertsConsent",
  "jobAlertReminderHours",
  "timezone",
  "uiLanguage",
  "smsNotifications",
  "jobAlerts",
  "recruiterMessages",
  "aiProcessingConsent",
];

const supportedCandidateUiLanguages = new Set(liveLocales);
const normalizeCandidateUiLanguage = normalizeLocale;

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

const sanitizePublicUrl = (value) => {
  const raw = String(value || "").trim().slice(0, 500);
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" ? parsed.toString() : "";
  } catch {
    return "";
  }
};

const sanitizeStructuredProfileFields = (updateData) => {
  if (Array.isArray(updateData.experience)) {
    updateData.experience = updateData.experience
      .slice(0, 10)
      .map((item) => ({
        title: sanitizeText(item?.title, 120),
        company: sanitizeText(item?.company, 160),
        reportingTo: sanitizeText(item?.reportingTo, 160),
        city: sanitizeText(item?.city, 80),
        startDate: item?.startDate || undefined,
        endDate: item?.endDate || undefined,
        currentlyWorking: Boolean(item?.currentlyWorking),
        description: sanitizeText(item?.description, 1000),
      }))
      .filter((item) => item.title || item.company);
  }
  if (Array.isArray(updateData.education)) {
    updateData.education = updateData.education
      .slice(0, 10)
      .map((item) => ({
        level: ["10th", "12th", "diploma", "degree", "post_graduate", "certification", "other"].includes(item?.level)
          ? item.level
          : "other",
        course: sanitizeText(item?.course, 120),
        board: sanitizeText(item?.board, 160),
        university: sanitizeText(item?.university, 160),
        institute: sanitizeText(item?.institute, 160),
        city: sanitizeText(item?.city, 80),
        startYear: item?.startYear || undefined,
        endYear: item?.endYear || undefined,
      }))
      .filter((item) => item.course || item.institute || item.board || item.university);
  }
  if (Array.isArray(updateData.languageProficiencies)) {
    updateData.languageProficiencies = updateData.languageProficiencies
      .slice(0, 15)
      .map((item) => ({
        name: sanitizeText(item?.name, 40),
        level: ["basic", "conversational", "professional", "fluent", "native"].includes(item?.level)
          ? item.level
          : "conversational",
      }))
      .filter((item) => item.name);
  }
  if (Array.isArray(updateData.certifications)) {
    updateData.certifications = updateData.certifications
      .slice(0, 20)
      .map((item) => ({
        name: sanitizeText(item?.name, 160),
        issuer: sanitizeText(item?.issuer, 160),
        credentialId: sanitizeText(item?.credentialId, 120),
        credentialUrl: sanitizePublicUrl(item?.credentialUrl),
        issuedAt: item?.issuedAt || undefined,
        expiresAt: item?.expiresAt || undefined,
        doesNotExpire: Boolean(item?.doesNotExpire),
      }))
      .filter((item) => item.name);
  }
  if (Array.isArray(updateData.projects)) {
    updateData.projects = updateData.projects
      .slice(0, 20)
      .map((item) => ({
        title: sanitizeText(item?.title, 140),
        role: sanitizeText(item?.role, 120),
        description: sanitizeText(item?.description, 1200),
        url: sanitizePublicUrl(item?.url),
        skills: sanitizeStringArray(item?.skills, 15),
        startDate: item?.startDate || undefined,
        endDate: item?.endDate || undefined,
      }))
      .filter((item) => item.title);
  }
  if (Array.isArray(updateData.workSamples)) {
    const types = new Set(["portfolio", "menu", "photo", "video", "document", "website", "other"]);
    updateData.workSamples = updateData.workSamples
      .slice(0, 20)
      .map((item) => ({
        title: sanitizeText(item?.title, 140),
        type: types.has(item?.type) ? item.type : "portfolio",
        url: sanitizePublicUrl(item?.url),
        description: sanitizeText(item?.description, 600),
      }))
      .filter((item) => item.title && item.url);
  }
  if (Array.isArray(updateData.achievements)) {
    updateData.achievements = updateData.achievements
      .slice(0, 20)
      .map((item) => ({
        title: sanitizeText(item?.title, 160),
        description: sanitizeText(item?.description, 800),
        awardedBy: sanitizeText(item?.awardedBy, 160),
        awardedAt: item?.awardedAt || undefined,
      }))
      .filter((item) => item.title);
  }
};

const assertUsableAiResult = (condition) => {
  if (!condition) {
    throw new ApiError(502, "AI returned an incomplete response. Please try again.", {
      code: "CANDIDATE_AI_INVALID_RESPONSE",
    });
  }
};

const releaseCandidateAiUsageSafely = async (usage) => {
  try {
    await usage.release();
  } catch (error) {
    console.error(
      JSON.stringify({
        level: "error",
        event: "candidate_ai_usage_release_failed",
        reservationId: usage.reservationId,
        errorClass: error?.name || "Error",
      })
    );
  }
};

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
  const currentSalaryPeriod =
    preferences.currentSalaryPeriod === "yearly" ? "yearly" : "monthly";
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
    currentSalaryPeriod,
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

const sanitizeResumeEntries = (items, maxItems = 12) => Array.isArray(items)
  ? items.slice(0, maxItems).map((item) => ({
      title: sanitizeText(item?.title, 160),
      company: sanitizeText(item?.company, 180),
      department: sanitizeText(item?.department, 120),
      city: sanitizeText(item?.city, 100),
      startDate: sanitizeText(item?.startDate, 30),
      endDate: sanitizeText(item?.endDate, 30),
      currentlyWorking: Boolean(item?.currentlyWorking),
      duration: sanitizeText(item?.duration, 80),
      description: sanitizeText(item?.description, 2000),
      achievements: sanitizeStringArray(item?.achievements, 10),
      skills: sanitizeStringArray(item?.skills, 20),
    })).filter((item) => item.title || item.company || item.description)
  : [];

const sanitizeResumeDraft = (draft = {}) => ({
  name: sanitizeText(draft.name, 80),
  headline: sanitizeText(draft.headline, 140),
  city: sanitizeText(draft.city, 80),
  phone: sanitizeText(draft.phone, 30),
  email: sanitizeText(draft.email, 120),
  summary: sanitizeText(draft.summary, 2000),
  skills: sanitizeStringArray(draft.skills, 40),
  languages: sanitizeStringArray(draft.languages, 20),
  experience: sanitizeResumeEntries(draft.experience),
  internships: sanitizeResumeEntries(draft.internships),
  education: Array.isArray(draft.education)
    ? draft.education.slice(0, 12).map((item) => ({
        course: sanitizeText(item?.course, 120),
        institute: sanitizeText(item?.institute, 160),
        city: sanitizeText(item?.city, 80),
        year: sanitizeText(item?.year, 40),
      })).filter((item) => item.course || item.institute || item.city || item.year)
    : [],
  projects: Array.isArray(draft.projects) ? draft.projects.slice(0, 12).map((item) => ({
    name: sanitizeText(item?.name || item?.title, 180),
    role: sanitizeText(item?.role, 140),
    description: sanitizeText(item?.description, 2000),
    skills: sanitizeStringArray(item?.skills, 20),
    date: sanitizeText(item?.date, 40),
    achievements: sanitizeStringArray(item?.achievements, 10),
  })).filter((item) => item.name || item.description) : [],
  certifications: sanitizeStringArray(draft.certifications, 20),
  training: sanitizeStringArray(draft.training, 20),
  achievements: sanitizeStringArray(draft.achievements, 20),
  extracurricularActivities: sanitizeStringArray(draft.extracurricularActivities, 20),
});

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
  { weight: 8, isDone: (candidate) => candidate.experience?.some((item) => item?.title || item?.company) },
  { weight: 6, isDone: (candidate) => Boolean(candidate.education?.length) },
  { weight: 4, isDone: (candidate) => Boolean(candidate.languages?.length || candidate.englishLevel) },
  { weight: 3, isDone: (candidate) => Boolean(candidate.certificates?.length) },
  { weight: 15, isDone: (candidate) => Boolean(candidate.resume?.url || candidate.resume?.publicId || candidate.resume?.studio?.status === "completed") },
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

const candidateCareerContext = (candidate) => redactCandidateAiData({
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

const getRecommendedJobs = async (candidate, userId, limit = 12, opportunityType = "all") => {
  const preferences = candidate.jobPreferences || {};
  const signals = [candidate.headline, ...(candidate.skills || []), ...(candidate.hospitalityDepartments || []), ...(candidate.cuisineSpecializations || []), ...(preferences.preferredRoles || []), ...(preferences.preferredLocations || []), ...(preferences.jobTypes || [])].filter(Boolean);
  const personalized = signals.length >= 2;
  const [configDocument, appliedJobIds] = await Promise.all([
    JobAlertConfig.findOne({ key: "default" }).lean(),
    Application.distinct("job", { candidateUser: userId }),
  ]);
  const config = configDocument || { weights: { role: 25, skills: 20, experience: 15, location: 15, salary: 10, employmentType: 10, industry: 5, department: 5, education: 3, languages: 2, availability: 5 } };
  const opportunityFilter = opportunityType === "internships"
    ? { jobType: "internship" }
    : opportunityType === "jobs"
      ? { jobType: { $ne: "internship" } }
      : {};
  const jobs = await Job.find({
    ...opportunityFilter,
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
  }).filter(({ match }) => opportunityType === "all"
    ? !["employment_type", "availability"].includes(match.reason)
    : match.reason !== "availability")
    .sort((a, b) => b.rankScore - a.rankScore || new Date(b.job.publishedAt || 0) - new Date(a.job.publishedAt || 0))
    .slice(0, limit)
    .map(({ job, match, reasons }) => ({ ...formatJobCard(job), matchScore: personalized ? match.score : null, matchReasons: personalized ? reasons : [] }));

  return { jobs: ranked, mode: personalized ? "personalized" : "discovery" };
};

const resolveCandidateCareerStage = (candidate) => {
  const jobTypes = candidate.jobPreferences?.jobTypes || [];
  const wantsInternships = jobTypes.includes("internship");
  const wantsJobs = jobTypes.some((type) => type !== "internship");
  if (wantsInternships && wantsJobs) return "jobs_and_internships";
  if (wantsInternships) return "internship_seeker";
  if (
    Number(candidate.totalExperienceMonths || 0) > 0 ||
    candidate.experience?.some((item) => item?.title || item?.company)
  ) {
    return "experienced_professional";
  }
  if (candidate.education?.some((item) => item.currentlyStudying)) return "student";
  return "fresher";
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

  const normalizedUiLanguage = normalizeCandidateUiLanguage(candidate.settings?.uiLanguage);
  if (candidate.settings?.uiLanguage !== normalizedUiLanguage) {
    await Candidate.updateOne(
      { _id: candidate._id },
      { $set: { "settings.uiLanguage": normalizedUiLanguage, "settings.uiLanguageConfirmationRequired": true } }
    );
    candidate.settings.uiLanguage = normalizedUiLanguage;
    candidate.settings.uiLanguageConfirmationRequired = true;
  }

  return candidate;
};

const buildCandidatePayload = (candidate) => {
  const payload = candidate.toObject();
  payload.activePlan = getActiveCandidatePlan(payload.plan);
  payload.resumePrintAllowance = getCandidateResumePrintAllowance(payload);
  payload.aiProcessing = getCandidateAiConsentState(payload);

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
  assertCandidateFeature(
    candidate,
    "aiResumeBuilder",
    "AI Resume Pro is available on Pro and Premium candidate plans."
  );
  assertCandidateAiConsent(candidate);

  const existingDraft = sanitizeResumeDraft(req.body?.resumeData || {});
  const targetRole = sanitizeText(
    req.body?.targetRole ||
      existingDraft.headline ||
      candidate.jobPreferences?.preferredRoles?.[0] ||
      "Hospitality professional",
    120
  );
  const tone = sanitizeText(req.body?.tone || "professional", 40);

  const profileContext = redactCandidateAiData(sanitizeResumeDraft({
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
  }));
  const providerResumeDraft = redactCandidateAiData(sanitizeResumeDraft({
    ...existingDraft,
    name: "",
    email: "",
    phone: "",
  }));

  const prompt = `
You are an expert resume writer for Indian hospitality jobs.
Create an ATS-friendly resume draft for the target role: ${targetRole}.
Tone: ${tone}.

Rules:
- Return only valid JSON.
- Do not include markdown.
- Do not invent fake companies, fake degrees, fake phone numbers, fake emails, or fake certifications.
- Never create employment, internships, projects, skills, achievements, job titles, dates, responsibilities, or qualifications that are absent from the supplied data.
- If a section has no supplied facts, return an empty array for that section. For students and interns, improve education, internships and projects without creating professional experience.
- Improve wording using the provided candidate data.
- Keep content concise and recruiter-friendly.
- Remove links and unsafe HTML.

JSON shape:
{
  "headline": "",
  "city": "",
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
  "internships": [{ "title": "", "company": "", "city": "", "duration": "", "description": "" }],
  "education": [
    {
      "course": "",
      "institute": "",
      "city": "",
      "year": ""
    }
  ],
  "certifications": []
  ,"projects": [{ "name": "", "role": "", "description": "", "skills": [], "date": "" }]
  ,"training": []
  ,"achievements": []
  ,"extracurricularActivities": []
}

Candidate profile data:
${JSON.stringify(profileContext)}

Current resume form data:
${JSON.stringify(providerResumeDraft)}
`;

  const usage = await claimCandidateAiUsage(candidate, "resumeDraft");
  try {
    const generatedDraft = sanitizeResumeDraft(
      await generateCandidateAiJson({
        prompt,
        responseSchema: CANDIDATE_AI_SCHEMAS.resumeDraft,
        maxOutputTokens: 1_800,
      })
    );
    assertUsableAiResult(
      generatedDraft.summary ||
        generatedDraft.experience.some((item) => item.description)
    );
    const draft = sanitizeResumeDraft({
      ...generatedDraft,
      name: existingDraft.name || candidate.user?.name,
      email: existingDraft.email || candidate.user?.email,
      phone: existingDraft.phone || candidate.user?.phone,
    });
    await usage.commit();
    await Candidate.updateOne(
      { _id: candidate._id },
      {
        $set: {
          "resume.studio.aiAssisted": true,
          "resume.studio.aiGeneratedAt": new Date(),
        },
      }
    );

    res.status(200).json({
      success: true,
      message: "AI resume draft generated successfully.",
      data: {
        resumeDraft: draft,
        usage: {
          limit: usage.limit,
          used: usage.used,
          remaining: usage.remaining,
          periodStart: usage.periodStart,
        },
      },
    });
  } catch (error) {
    await releaseCandidateAiUsageSafely(usage);
    throw error;
  }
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

  sanitizeStructuredProfileFields(updateData);

  if (updateData.jobPreferences) {
    updateData.jobPreferences = sanitizeJobPreferences(updateData.jobPreferences);
  }

  if (accountName) {
    await User.findByIdAndUpdate(req.user._id, { $set: { name: accountName } }, { runValidators: true });
  }

  let candidate = await Candidate.findOneAndUpdate(
    { user: req.user._id },
    { $set: updateData },
    { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true }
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
  const [applicationStats, latestApplications, savedJobsCount, jobRecommendations, internshipRecommendations] = await Promise.all([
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
    getRecommendedJobs(candidate.toObject(), req.user._id, 6, "jobs"),
    getRecommendedJobs(candidate.toObject(), req.user._id, 6, "internships"),
  ]);

  const statsMap = applicationStats.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});
  const requestedLanguage = String(req.query.language || "en").toLowerCase();
  let localizedJobs = jobRecommendations.jobs;
  let localizedInternships = internshipRecommendations.jobs;
  if (isSupportedOpportunityLanguage(requestedLanguage)) {
    try {
      const translatedCards = await translateOpportunityCards(
        [...jobRecommendations.jobs, ...internshipRecommendations.jobs].map((job) => ({
          id: job.id || job._id,
          title: job.title,
          tags: job.matchReasons || [],
        })),
        requestedLanguage
      );
      if (translatedCards) {
        localizedJobs = jobRecommendations.jobs.map((job, index) => ({
          ...job,
          title: translatedCards[index]?.title || job.title,
          matchReasons: translatedCards[index]?.tags || job.matchReasons,
          contentLanguage: translatedCards[index] ? requestedLanguage : "en",
          translationFallback: !translatedCards[index],
        }));
        localizedInternships = internshipRecommendations.jobs.map((job, index) => {
          const translated = translatedCards[jobRecommendations.jobs.length + index];
          return {
            ...job,
            title: translated?.title || job.title,
            matchReasons: translated?.tags || job.matchReasons,
            contentLanguage: translated ? requestedLanguage : "en",
            translationFallback: !translated,
          };
        });
      }
    } catch (error) {
      console.error("Dashboard recommendation translation unavailable:", error.message);
    }
  }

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
        uiLanguage: candidate.settings?.uiLanguage || "en",
        jobTypes: candidate.jobPreferences?.jobTypes || [],
        careerStage: resolveCandidateCareerStage(candidate),
      },
      activation: buildCandidateActivationChecklist(candidate.toObject()),
      stats: {
        totalApplications: Object.values(statsMap).reduce(
          (sum, count) => sum + count,
          0
        ),
        shortlisted: statsMap.shortlisted || 0,
        interviews: statsMap.interview_scheduled || 0,
        resumeViews: candidate.resume?.views || 0,
        savedJobs: savedJobsCount || 0,
      },
      recommendedJobs: localizedJobs,
      recommendedInternships: localizedInternships,
      recommendationMode: jobRecommendations.mode,
      internshipRecommendationMode: internshipRecommendations.mode,
      topCompanies: Array.from(new Map([...localizedJobs, ...localizedInternships].map((job) => [job.company, { name: job.company, category: job.tags?.[0] || "Hospitality", rating: job.rating, logo: job.logo }])).values()).slice(0, 8),
      latestApplications: latestApplications.map((application) => ({
        id: application._id,
        jobTitle: application.jobSnapshot.title,
        company: application.jobSnapshot.companyName,
        logo:
          normalizeCompanyLogo(application.jobSnapshot.companyLogo),
        location: application.jobSnapshot.location,
        type: application.jobSnapshot.jobType,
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
      studio: candidate.resume?.studio || null,
      usage: getResumeUsage(candidate),
    },
  });
});

export const saveCandidateResumeStudio = asyncHandler(async (req, res) => {
  const candidate = await getOrCreateCandidate(req.user._id);
  const templateId = String(req.body?.templateId || "classic").trim().toLowerCase();
  if (!["classic", "compact", "modern", "minimal"].includes(templateId)) {
    throw new ApiError(400, "Select a valid resume template.");
  }
  if (!isCandidateResumeTemplateAllowed(candidate.plan, templateId)) {
    throw new ApiError(403, "This resume template is not included in your current plan.", { code: "CANDIDATE_TEMPLATE_UPGRADE_REQUIRED" });
  }
  const data = sanitizeResumeDraft(req.body?.data || {});
  const status = req.body?.status === "completed" ? "completed" : "draft";
  candidate.resume.studio = {
    templateId,
    status,
    revision: Number(candidate.resume?.studio?.revision || 0) + 1,
    data,
    savedAt: new Date(),
    downloadedAt: candidate.resume?.studio?.downloadedAt,
    aiAssisted: Boolean(candidate.resume?.studio?.aiAssisted),
    aiGeneratedAt: candidate.resume?.studio?.aiGeneratedAt,
  };
  await candidate.save();
  res.json({ success: true, message: "Resume saved.", data: { studio: candidate.resume.studio, usage: getResumeUsage(candidate) } });
});

export const downloadCandidateResumeStudio = asyncHandler(async (req, res) => {
  const candidate = await getOrCreateCandidate(req.user._id);
  const studio = candidate.resume?.studio;
  if (!studio?.data || !studio?.savedAt) throw new ApiError(400, "Save your resume before downloading it.", { code: "RESUME_SAVE_REQUIRED" });
  const templateId = studio.templateId || "classic";
  if (!isCandidateResumeTemplateAllowed(candidate.plan, templateId)) {
    throw new ApiError(403, "This resume template is not included in your current plan.");
  }
  const free = getActiveCandidatePlan(candidate.plan).key === "free";
  if (free && getResumeUsage(candidate).pdf.remaining <= 0) {
    throw new ApiError(429, "Daily resume download limit reached.", { code: "RESUME_DOWNLOAD_DAILY_LIMIT_REACHED" });
  }
  let avatarBuffer = null;
  if (templateId === "classic" && candidate.user?.avatarKey) {
    try {
      const avatarObject = await getR2Object(candidate.user.avatarKey, { isPublic: true });
      const body = avatarObject.Body;
      let sourceBuffer;
      if (Buffer.isBuffer(body)) sourceBuffer = body;
      else if (body?.transformToByteArray) sourceBuffer = Buffer.from(await body.transformToByteArray());
      else {
        const chunks = [];
        for await (const chunk of body || []) chunks.push(Buffer.from(chunk));
        sourceBuffer = Buffer.concat(chunks);
      }
      if (sourceBuffer.length) avatarBuffer = await sharp(sourceBuffer).png().toBuffer();
    } catch (error) {
      console.error("Unable to add the approved candidate avatar to the resume PDF:", error.message);
    }
  }
  const pdf = await generateResumePdf({
    draft: studio.data.toObject?.() || studio.data,
    templateId,
    watermark: free,
    avatarBuffer,
    language: candidate.settings?.uiLanguage || "en",
  });
  const usage = await consumeResumeUsage(candidate, "pdf");
  candidate.resume.downloads = Number(candidate.resume.downloads || 0) + 1;
  candidate.resume.studio.status = "downloaded";
  candidate.resume.studio.downloadedAt = new Date();
  await candidate.save();
  const fileName = `${sanitizeText(studio.data.name || "candidate", 80).replace(/[^\p{L}\p{N}-]+/gu, "-") || "candidate"}-resume.pdf`;
  res.set({ "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${fileName}"`, "Cache-Control": "private, no-store", "X-Resume-Revision": String(studio.revision || 0), "X-Resume-Usage": JSON.stringify(usage.pdf) });
  res.status(200).send(pdf);
});

export const uploadCandidateResume = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, "Resume file is required.");
  }

  const candidate = await getOrCreateCandidate(req.user._id);
  const importPreview = await parseResumeUpload(req.file);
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
    ...(candidate.resume?.toObject?.() || candidate.resume || {}),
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
      importPreview,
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

  candidate.resume = {
    studio: candidate.resume?.studio,
    atsScore: candidate.resume?.atsScore || 0,
    views: candidate.resume?.views || 0,
    downloads: candidate.resume?.downloads || 0,
  };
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
  if (
    settings.uiLanguage !== undefined &&
    !isLiveLocale(settings.uiLanguage)
  ) {
    throw new ApiError(400, "Select either English or Hindi.");
  }
  if (settings.uiLanguage !== undefined) {
    settings.uiLanguage = normalizeCandidateUiLanguage(settings.uiLanguage);
    settings.uiLanguageConfirmationRequired = false;
    settings.uiLanguageConfirmedAt = new Date();
  }
  const updates = Object.fromEntries(Object.entries(settings).map(([key, value]) => [`settings.${key}`, value]));
  if (req.body.headline !== undefined) updates.headline = sanitizeText(req.body.headline, 140);
  const accountName = req.body.name !== undefined ? sanitizeName(req.body.name) : null;
  if (req.body.name !== undefined && !accountName) throw new ApiError(400, "Enter your full name.");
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
  if (settings.aiProcessingConsent !== undefined) {
    Object.assign(
      updates,
      buildCandidateAiConsentUpdates({
        consent: settings.aiProcessingConsent,
        policyVersion: req.body.aiProcessingPolicyVersion,
      })
    );
  }

  const candidate = await Candidate.findOneAndUpdate(
    { user: req.user._id },
    { $set: updates },
    { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  const account = accountName !== null
    ? await User.findByIdAndUpdate(
        req.user._id,
        { $set: { name: accountName } },
        { returnDocument: "after", runValidators: true }
      ).select("name email phone role avatar isEmailVerified emailOtpVerified isPhoneVerified")
    : await User.findById(req.user._id).select("name email phone role avatar isEmailVerified emailOtpVerified isPhoneVerified");

  res.status(200).json({
    success: true,
    message: "Candidate settings updated successfully.",
    data: {
      settings: candidate.settings,
      headline: candidate.headline,
      user: account,
      jobTypes: candidate.jobPreferences?.jobTypes || [],
      aiProcessing: getCandidateAiConsentState(candidate),
    },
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
      { returnDocument: "after", runValidators: true }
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
  const storedDraft = candidate.resume?.studio?.data;
  const draft = sanitizeResumeDraft(storedDraft?.toObject?.() || storedDraft || req.body?.resumeData || {});
  const targetRole = sanitizeText(req.body?.targetRole || draft.headline || candidate.jobPreferences?.preferredRoles?.[0], 120).toLowerCase();
  const checks = [
    ["contact", 10, Boolean(draft.name && (draft.email || draft.phone)), "Add your name and at least one contact method."],
    ["headline", 10, Boolean(draft.headline), "Add a clear target role or professional headline."],
    ["summary", 15, String(draft.summary || "").length >= 80, "Write a focused professional summary of at least 80 characters."],
    ["skills", 15, (draft.skills || []).length >= 5, "Add at least five role-relevant skills."],
    ["careerEvidence", 20, [...(draft.experience || []), ...(draft.internships || [])].some((item) => item.title && item.company && String(item.description || "").length >= 40) || (draft.projects || []).some((item) => item.name && String(item.description || "").length >= 40), "Add a detailed experience, internship, or project entry; professional employment is not required."],
    ["education", 10, (draft.education || []).some((item) => item.course || item.institute), "Add education, training or a hospitality certification."],
    ["keywords", 10, Boolean(targetRole && JSON.stringify(draft).toLowerCase().includes(targetRole)), "Use your target-role wording naturally in the headline or experience."],
    ["readability", 5, (draft.skills || []).length <= 20 && String(draft.summary || "").length <= 700, "Keep the resume concise and avoid keyword stuffing."],
    ["descriptions", 5, [...(draft.experience || []), ...(draft.internships || []), ...(draft.projects || [])].every((item) => !item.description || String(item.description).length >= 35), "Expand very short descriptions with truthful responsibilities, actions, or outcomes."],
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
  const usage = await claimCandidateAiUsage(candidate, "coverLetter");
  try {
    const result = await generateCandidateAiJson({
      prompt: `Write a concise, truthful cover letter for an Indian hospitality candidate. Never invent experience, qualifications or achievements. Candidate: ${JSON.stringify(candidateCareerContext(candidate))}. Job title: ${jobTitle}. Company: ${company}. Job description: ${jobDescription}.`,
      responseSchema: CANDIDATE_AI_SCHEMAS.coverLetter,
    });
    assertUsableAiResult(sanitizeText(result.letter, 4000).length >= 50);
    await usage.commit();
    res.json({ success: true, data: { subject: sanitizeText(result.subject, 180), letter: sanitizeText(result.letter, 4000), usage: { limit: usage.limit, used: usage.used, remaining: usage.remaining, periodStart: usage.periodStart } } });
  } catch (error) {
    await releaseCandidateAiUsageSafely(usage);
    throw error;
  }
});

export const generateCandidateInterviewPrep = asyncHandler(async (req, res) => {
  const candidate = await getOrCreateCandidate(req.user._id);
  assertCandidateFeature(candidate, "interviewPrepAi", "Interview Prep AI is available on the Premium candidate plan.");
  const role = sanitizeText(req.body?.role || candidate.headline || candidate.jobPreferences?.preferredRoles?.[0], 120);
  if (!role) throw new ApiError(400, "Enter the role you are interviewing for.");
  const usage = await claimCandidateAiUsage(candidate, "interviewPrep");
  try {
    const result = await generateCandidateAiJson({
      prompt: `Create 8 realistic hospitality interview questions and safe answer guidance. Do not invent the candidate's achievements. Candidate: ${JSON.stringify(candidateCareerContext(candidate))}. Interview role: ${role}.`,
      responseSchema: CANDIDATE_AI_SCHEMAS.interviewPrep,
      maxOutputTokens: 2_200,
    });
    assertUsableAiResult(
      Array.isArray(result.questions) &&
        result.questions.some((item) => sanitizeText(item?.question, 400))
    );
    await usage.commit();
    res.json({ success: true, data: { role, questions: (result.questions || []).slice(0, 10).map((item) => ({ question: sanitizeText(item.question, 400), answerGuidance: sanitizeText(item.answerGuidance, 1200), whyAsked: sanitizeText(item.whyAsked, 500) })), preparationChecklist: sanitizeStringArray(result.preparationChecklist, 12), usage: { limit: usage.limit, used: usage.used, remaining: usage.remaining, periodStart: usage.periodStart } } });
  } catch (error) {
    await releaseCandidateAiUsageSafely(usage);
    throw error;
  }
});

export const generateCandidateCareerGuidance = asyncHandler(async (req, res) => {
  const candidate = await getOrCreateCandidate(req.user._id);
  assertCandidateFeature(candidate, "careerGuidanceAi", "Career Guidance AI is available on the Premium candidate plan.");
  const goal = sanitizeText(req.body?.goal, 500);
  const usage = await claimCandidateAiUsage(candidate, "careerGuidance");
  try {
    const result = await generateCandidateAiJson({
      prompt: `Give practical hospitality career guidance grounded only in this candidate data: ${JSON.stringify(candidateCareerContext(candidate))}. Candidate goal: ${goal || "progress in hospitality"}. Avoid guarantees, salary promises and invented credentials.`,
      responseSchema: CANDIDATE_AI_SCHEMAS.careerGuidance,
      maxOutputTokens: 1_800,
    });
    assertUsableAiResult(
      sanitizeText(result.summary, 1800) &&
        Array.isArray(result.actionPlan) &&
        result.actionPlan.length
    );
    await usage.commit();
    res.json({ success: true, data: { summary: sanitizeText(result.summary, 1800), nextRoles: sanitizeStringArray(result.nextRoles, 8), skillGaps: sanitizeStringArray(result.skillGaps, 12), actionPlan: (result.actionPlan || []).slice(0, 10).map((item) => ({ step: sanitizeText(item.step, 600), timeframe: sanitizeText(item.timeframe, 120) })), usage: { limit: usage.limit, used: usage.used, remaining: usage.remaining, periodStart: usage.periodStart } } });
  } catch (error) {
    await releaseCandidateAiUsageSafely(usage);
    throw error;
  }
});

