import Application from "../models/Application.js";
import Candidate from "../models/Candidate.js";
import Job from "../models/Job.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import {
  getSafePagination,
  getSafeSearchRegex,
} from "../utils/querySafety.js";
import { createNotification } from "../utils/createNotification.js";
import { bumpCacheVersion } from "../utils/cache.js";
import { sendEmailSafely } from "../utils/sendEmail.js";
import {
  applicationSubmittedEmail,
  newApplicationEmail,
} from "../utils/emailTemplates.js";

const jobTypeLabels = {
  full_time: "Full Time",
  part_time: "Part Time",
  contract: "Contract",
  internship: "Internship",
  temporary: "Temporary",
};

const statusLabels = {
  applied: "Applied",
  viewed: "Viewed",
  under_review: "Under Review",
  shortlisted: "Shortlisted",
  interview_scheduled: "Interview Scheduled",
  offer: "Offer",
  hired: "Hired",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

const periodLabels = {
  monthly: "month",
  yearly: "year",
  daily: "day",
  hourly: "hour",
};

const formatCompactAmount = (amount) => {
  if (!amount && amount !== 0) return "";
  if (amount >= 100000) return `₹${Number((amount / 100000).toFixed(1))}L`;
  if (amount >= 1000) return `₹${Math.round(amount / 1000)}k`;
  return `₹${amount}`;
};

const formatSalary = (salary = {}) => {
  if (!salary.isDisclosed) return "Not disclosed";
  const period = periodLabels[salary.period] || "month";

  if (salary.min && salary.max) {
    return `${formatCompactAmount(salary.min)} - ${formatCompactAmount(
      salary.max
    )}/${period}`;
  }

  if (salary.min) return `${formatCompactAmount(salary.min)}+/${period}`;
  if (salary.max) return `Up to ${formatCompactAmount(salary.max)}/${period}`;
  return "Not disclosed";
};

const formatExperience = (experience = {}) => {
  if (experience.level === "fresher") return "Fresher";
  if (experience.min && experience.max) return `${experience.min}-${experience.max} years`;
  if (experience.min) return `${experience.min}+ years`;
  if (experience.max) return `0-${experience.max} years`;
  return "Any experience";
};

const formatDate = (date) => {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(date));
};

const getProgressStep = (status) => {
  const progressMap = {
    applied: 1,
    viewed: 2,
    under_review: 2,
    shortlisted: 2,
    interview_scheduled: 3,
    offer: 4,
    hired: 4,
    rejected: 2,
    withdrawn: 1,
  };

  return progressMap[status] || 1;
};

const getCandidateOrThrow = async (userId) => {
  const candidate = await Candidate.findOne({ user: userId }).populate(
    "user",
    "name email phone avatar"
  );

  if (!candidate) {
    throw new ApiError(404, "Complete your candidate profile before applying.");
  }

  return candidate;
};

const formatApplicationCard = (application) => ({
  id: application._id,
  jobId: application.job,
  jobSlug: application.jobSnapshot.slug,
  jobTitle: application.jobSnapshot.title,
  company: application.jobSnapshot.companyName,
  logo: application.jobSnapshot.companyLogo || "/images/dashboard/company-logo1.svg",
  location: application.jobSnapshot.location,
  appliedDate: formatDate(application.appliedAt),
  status: statusLabels[application.status] || application.status,
  rawStatus: application.status,
  type: application.jobSnapshot.jobType,
  salary: application.jobSnapshot.salary,
  experience: application.jobSnapshot.experience,
  recruiterActivity:
    application.recruiterActivity?.lastActionLabel ||
    "Application submitted successfully",
  progress: getProgressStep(application.status),
  interview: application.interview,
  timeline: application.timeline,
});

export const applyToJob = asyncHandler(async (req, res) => {
  const { jobId } = req.params;
  const { coverNote } = req.body;

  const [candidate, job] = await Promise.all([
    getCandidateOrThrow(req.user._id),
    Job.findOne({ _id: jobId, status: "active" }).populate(
      "postedBy",
      "name email"
    ),
  ]);

  if (!job) {
    throw new ApiError(404, "Active job not found.");
  }

  const existingApplication = await Application.findOne({
    candidate: candidate._id,
    job: job._id,
  });

  if (existingApplication) {
    throw new ApiError(409, "You have already applied to this job.");
  }

  const application = await Application.create({
    candidate: candidate._id,
    candidateUser: req.user._id,
    job: job._id,
    recruiter: job.postedBy?._id,
    coverNote,
    jobSnapshot: {
      title: job.title,
      slug: job.slug,
      companyName: job.company.name,
      companyLogo: job.company.logo,
      location: job.location.city,
      jobType: jobTypeLabels[job.jobType] || job.jobType,
      salary: formatSalary(job.salary),
      experience: formatExperience(job.experience),
    },
    candidateSnapshot: {
      name: candidate.user.name,
      email: candidate.user.email,
      phone: candidate.user.phone,
      headline: candidate.headline,
      currentCity: candidate.currentCity,
      totalExperienceMonths: candidate.totalExperienceMonths,
      skills: candidate.skills,
    },
    resumeSnapshot: {
      url: candidate.resume?.url,
      publicId: candidate.resume?.publicId,
      originalName: candidate.resume?.originalName,
      fileType: candidate.resume?.fileType,
      size: candidate.resume?.size,
      uploadedAt: candidate.resume?.uploadedAt,
    },
    timeline: [
      {
        status: "applied",
        label: "Applied",
        note: "Application submitted successfully.",
        at: new Date(),
        by: req.user._id,
      },
    ],
    recruiterActivity: {
      lastActionAt: new Date(),
      lastActionLabel: "Application submitted successfully",
    },
  });

  await Job.updateOne({ _id: job._id }, { $inc: { applicationsCount: 1 } });
  await bumpCacheVersion("jobs");

  if (job.postedBy?._id) {
    await createNotification({
      recipient: job.postedBy._id,
      type: "application_received",
      title: "New application received",
      message: `${candidate.user.name} applied for ${job.title}.`,
      entityType: "application",
      entityId: application._id,
      actionUrl: `/recruiter/dashboard/${job._id}`,
    });
  }

  const clientUrl = process.env.CLIENT_URL?.replace(/\/$/, "");
  const jobUrl = clientUrl ? `${clientUrl}/jobs/${job.slug}` : undefined;

  await Promise.all([
    sendEmailSafely(
      {
        to: candidate.user.email,
        subject: `Application submitted: ${job.title}`,
        html: applicationSubmittedEmail({
          name: candidate.user.name,
          jobTitle: job.title,
          companyName: job.company.name,
          jobUrl,
        }),
        tags: [{ name: "category", value: "application_submitted" }],
      },
      "candidate application confirmation"
    ),
    job.postedBy?.email
      ? sendEmailSafely(
          {
            to: job.postedBy.email,
            subject: `New application for ${job.title}`,
            html: newApplicationEmail({
              recruiterName: job.postedBy.name,
              candidateName: candidate.user.name,
              jobTitle: job.title,
              dashboardUrl: clientUrl
                ? `${clientUrl}/recruiter/dashboard/${job._id}`
                : undefined,
            }),
            tags: [{ name: "category", value: "application_received" }],
          },
          "recruiter application notification"
        )
      : Promise.resolve(null),
  ]);

  res.status(201).json({
    success: true,
    message: "Applied to job successfully.",
    data: {
      application: formatApplicationCard(application),
    },
  });
});

export const getMyApplications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query);

  const filter = { candidateUser: req.user._id };

  if (req.query.status && req.query.status !== "all") {
    filter.status = req.query.status;
  }

  const keyword = getSafeSearchRegex(req.query.keyword);
  if (keyword) {
    filter.$or = [
      { "jobSnapshot.title": keyword },
      { "jobSnapshot.companyName": keyword },
    ];
  }

  const [applications, total, stats] = await Promise.all([
    Application.find(filter).sort({ appliedAt: -1 }).skip(skip).limit(limit).lean(),
    Application.countDocuments(filter),
    Application.aggregate([
      { $match: { candidateUser: req.user._id } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const statsMap = stats.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalApplications: Object.values(statsMap).reduce((sum, count) => sum + count, 0),
        shortlisted: statsMap.shortlisted || 0,
        interviews: statsMap.interview_scheduled || 0,
        offers: statsMap.offer || 0,
      },
      applications: applications.map(formatApplicationCard),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

export const getMyApplicationById = asyncHandler(async (req, res) => {
  const application = await Application.findOne({
    _id: req.params.applicationId,
    candidateUser: req.user._id,
  }).lean();

  if (!application) {
    throw new ApiError(404, "Application not found.");
  }

  res.status(200).json({
    success: true,
    data: {
      application: formatApplicationCard(application),
    },
  });
});

export const getMyJobApplicationStatus = asyncHandler(async (req, res) => {
  const application = await Application.findOne({
    job: req.params.jobId,
    candidateUser: req.user._id,
  }).select("_id status");

  res.status(200).json({
    success: true,
    data: {
      applied: Boolean(application),
      applicationId: application?._id || null,
      status: application?.status || null,
    },
  });
});
