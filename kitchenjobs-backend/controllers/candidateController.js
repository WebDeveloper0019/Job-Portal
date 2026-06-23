import Candidate from "../models/Candidate.js";
import Application from "../models/Application.js";
import User from "../models/user.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import {
  buildR2Key,
  deleteFromR2,
  getR2SignedUrl,
  uploadBufferToR2,
} from "../utils/r2Storage.js";

const allowedProfileFields = [
  "headline",
  "currentCity",
  "gender",
  "dateOfBirth",
  "totalExperienceMonths",
  "skills",
  "languages",
  "bio",
  "openToWork",
  "jobPreferences",
  "education",
  "experience",
];

const allowedSettingsFields = [
  "profileVisibility",
  "emailNotifications",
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

const calculateProfileCompletion = (candidate) => {
  let score = 0;

  if (candidate.headline) score += 10;
  if (candidate.currentCity) score += 10;
  if (candidate.jobPreferences?.preferredRoles?.length) score += 12;
  if (candidate.jobPreferences?.preferredLocations?.length) score += 10;
  if (
    candidate.jobPreferences?.expectedSalaryMin ||
    candidate.jobPreferences?.expectedSalaryMax
  ) {
    score += 8;
  }
  if (candidate.jobPreferences?.jobTypes?.length) score += 8;
  if (candidate.skills?.length) score += 15;
  if (candidate.experience?.length) score += 12;
  if (candidate.education?.length) score += 10;
  if (candidate.resume?.url) score += 15;

  return Math.min(score, 100);
};

const getOrCreateCandidate = async (userId) => {
  let candidate = await Candidate.findOne({ user: userId }).populate(
    "user",
    "name email phone role avatar +avatarKey"
  );

  if (!candidate) {
    candidate = await Candidate.create({ user: userId });
    candidate = await candidate.populate("user", "name email phone role avatar +avatarKey");
  }

  return candidate;
};

const buildCandidatePayload = (candidate) => {
  const payload = candidate.toObject();

  if (payload.user?.avatarKey) {
    payload.user.avatar = "/api/v1/candidate/avatar";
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
  const candidate = await getOrCreateCandidate(req.user._id);

  res.status(200).json({
    success: true,
    data: { candidate: buildCandidatePayload(candidate) },
  });
});

export const updateMyCandidateProfile = asyncHandler(async (req, res) => {
  const updateData = pickAllowedFields(req.body, allowedProfileFields);

  if (updateData.skills) {
    updateData.skills = sanitizeStringArray(updateData.skills, 40);
  }

  if (updateData.languages) {
    updateData.languages = sanitizeStringArray(updateData.languages, 20);
  }

  if (updateData.jobPreferences) {
    updateData.jobPreferences = {
      ...updateData.jobPreferences,
      preferredRoles: sanitizeStringArray(
        updateData.jobPreferences.preferredRoles,
        20
      ),
      preferredLocations: sanitizeStringArray(
        updateData.jobPreferences.preferredLocations,
        20
      ),
    };
  }

  let candidate = await Candidate.findOneAndUpdate(
    { user: req.user._id },
    { $set: updateData },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).populate("user", "name email phone role avatar");

  candidate.profileCompletion = calculateProfileCompletion(candidate);
  await candidate.save();

  res.status(200).json({
    success: true,
    message: "Candidate profile updated successfully.",
    data: { candidate },
  });
});

export const getCandidateDashboard = asyncHandler(async (req, res) => {
  const candidate = await getOrCreateCandidate(req.user._id);
  const [applicationStats, latestApplications] = await Promise.all([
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
    metadata: {
      candidateId: String(candidate._id),
      userId: String(req.user._id),
      originalName: req.file.originalname,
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

export const updateCandidateResumeMetadata = asyncHandler(async (req, res) => {
  const { url, publicId, originalName, fileType, size, atsScore } = req.body;

  if (!url || !publicId || !originalName) {
    throw new ApiError(400, "Resume url, publicId and originalName are required.");
  }

  const candidate = await Candidate.findOneAndUpdate(
    { user: req.user._id },
    {
      $set: {
        resume: {
          url,
          publicId,
          originalName,
          fileType,
          size,
          atsScore: atsScore || 0,
          uploadedAt: new Date(),
        },
      },
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).populate("user", "name email phone role avatar");

  candidate.profileCompletion = calculateProfileCompletion(candidate);
  await candidate.save();

  res.status(200).json({
    success: true,
    message: "Resume metadata saved successfully.",
    data: { resume: candidate.resume, profileCompletion: candidate.profileCompletion },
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

  const candidate = await getOrCreateCandidate(req.user._id);
  const user = await User.findById(req.user._id).select("+avatarKey");

  if (!user) {
    throw new ApiError(404, "User not found.");
  }

  const key = buildR2Key({
    folder: "candidates/avatars",
    ownerId: candidate._id,
    originalName: req.file.originalname,
  });

  const uploadedFile = await uploadBufferToR2({
    key,
    buffer: req.file.buffer,
    contentType: req.file.mimetype,
    metadata: {
      candidateId: String(candidate._id),
      userId: String(req.user._id),
      originalName: req.file.originalname,
    },
  });

  if (user.avatarKey) {
    await deleteFromR2(user.avatarKey);
  }

  const avatarUrl = "/api/v1/candidate/avatar";

  user.avatar = avatarUrl;
  user.avatarKey = uploadedFile.key;
  await user.save();

  res.status(200).json({
    success: true,
    message: "Avatar uploaded successfully.",
    data: {
      avatar: avatarUrl,
      avatarKey: uploadedFile.key,
    },
  });
});

export const getCandidateAvatar = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("avatar +avatarKey");

  if (!user) {
    throw new ApiError(404, "User not found.");
  }

  if (user.avatarKey) {
    const signedUrl = await getR2SignedUrl(user.avatarKey);
    res.set("Cache-Control", "private, no-store");
    return res.redirect(302, signedUrl);
  }

  if (user.avatar?.startsWith("http")) {
    return res.redirect(302, user.avatar);
  }

  throw new ApiError(404, "Avatar not found.");
});

export const updateCandidateSettings = asyncHandler(async (req, res) => {
  const settings = pickAllowedFields(req.body, allowedSettingsFields);

  const candidate = await Candidate.findOneAndUpdate(
    { user: req.user._id },
    { $set: { settings } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  res.status(200).json({
    success: true,
    message: "Candidate settings updated successfully.",
    data: { settings: candidate.settings },
  });
});
