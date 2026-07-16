import Candidate from "../models/Candidate.js";
import Application from "../models/Application.js";
import SavedJob from "../models/SavedJob.js";
import User from "../models/user.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendEmailSafely } from "../utils/sendEmail.js";
import { accountDeletionScheduledEmail } from "../utils/emailTemplates.js";
import ApiError from "../utils/ApiError.js";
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

const getOrCreateCandidate = async (userId) => {
  let candidate = await Candidate.findOne({ user: userId }).populate(
    "user",
    "name email phone role avatar consents +avatarKey"
  );

  if (!candidate) {
    const user = await User.findById(userId).select("consents").lean();
    const alertConsent = user?.consents?.jobAlertsAndNewsletter;
    candidate = await Candidate.create({ user: userId, settings: { emailJobAlertsConsent: alertConsent?.accepted === true, emailJobAlertsConsentedAt: alertConsent?.acceptedAt } });
    candidate = await candidate.populate("user", "name email phone role avatar consents +avatarKey");
  }

  return candidate;
};

const buildCandidatePayload = (candidate) => {
  const payload = candidate.toObject();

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
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new ApiError(
      503,
      "AI Resume Pro is not configured yet. Add GEMINI_API_KEY on the backend.",
      { code: "AI_RESUME_NOT_CONFIGURED" }
    );
  }

  const candidate = await getOrCreateCandidate(req.user._id);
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
  const [applicationStats, latestApplications, savedJobsCount] = await Promise.all([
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
      recommendedJobs: [],
      topCompanies: [],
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
    data: { settings: candidate.settings },
  });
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

