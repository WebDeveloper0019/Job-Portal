import slugify from "slugify";
import Recruiter from "../models/Recruiter.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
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
import { applicationStatusEmail } from "../utils/emailTemplates.js";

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
  "internshipDetails",
  "expiresAt",
];

const recruiterApplicationStatuses = [
  "viewed",
  "under_review",
  "shortlisted",
  "interview_scheduled",
  "offer",
  "hired",
  "rejected",
];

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

const pickAllowedFields = (body, allowedFields) => {
  const data = {};

  allowedFields.forEach((field) => {
    if (body[field] !== undefined) data[field] = body[field];
  });

  return data;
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
    metadata: {
      recruiterId: String(recruiter._id),
      userId: String(req.user._id),
      originalName: req.file.originalname,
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

  res.status(200).json({
    success: true,
    data: {
      verification: recruiter.verification,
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
      metadata: {
        recruiterId: String(recruiter._id),
        userId: String(req.user._id),
        originalName: req.file.originalname,
      },
    });

    const documentUrl =
      uploadedFile.url || (await getR2SignedUrl(uploadedFile.key));

    const document = {
      url: documentUrl,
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
      data: { document },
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

  if (!jobData.title || !jobData.description || !jobData.location?.city) {
    throw new ApiError(400, "Title, description and location.city are required.");
  }

  if (recruiter.verification.status !== "verified") {
    throw new ApiError(403, "Complete company verification before publishing jobs.");
  }

  const job = await Job.create({
    ...jobData,
    postedBy: req.user._id,
    company: buildCompanySnapshot(recruiter),
    status: "active",
    isFeatured: false,
    isUrgent: false,
    publishedAt: new Date(),
  });
  await bumpCacheVersion("jobs");

  res.status(201).json({
    success: true,
    message: "Job post created successfully.",
    data: { job },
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

  Object.assign(job, updateData);
  job.company = buildCompanySnapshot(recruiter);

  await job.save();
  await bumpCacheVersion("jobs");

  res.status(200).json({
    success: true,
    message: "Job post updated successfully.",
    data: { job },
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

export const updateRecruiterApplicationStatus = asyncHandler(async (req, res) => {
  const { status, note, interview } = req.body;

  if (!recruiterApplicationStatuses.includes(status)) {
    throw new ApiError(400, "Invalid application status.");
  }

  const application = await getRecruiterApplicationOrThrow(
    req.params.applicationId,
    req.user._id
  );

  application.status = status;

  if (status === "interview_scheduled" && interview) {
    application.interview = interview;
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

  await application.save();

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
  await sendEmailSafely(
    {
      to: application.candidateSnapshot.email,
      subject: `Application update: ${application.jobSnapshot.title}`,
      html: applicationStatusEmail({
        candidateName: application.candidateSnapshot.name,
        jobTitle: application.jobSnapshot.title,
        status: statusLabels[status] || status,
        note,
        dashboardUrl: clientUrl
          ? `${clientUrl}/candidate/applications`
          : undefined,
      }),
      tags: [{ name: "category", value: "application_status" }],
    },
    "application status notification"
  );

  res.status(200).json({
    success: true,
    message: "Application status updated successfully.",
    data: {
      application: formatRecruiterApplication(application),
    },
  });
});
