import SavedJob from "../models/SavedJob.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { normalizeCompanyLogo } from "../utils/companyLogo.js";
import ApiError from "../utils/ApiError.js";
import { getSafePagination, getSafeSearchRegex } from "../utils/querySafety.js";
import { markJobEngagement } from "../services/jobAlerts/service.js";
import {
  isSupportedOpportunityLanguage,
  translateOpportunityCards,
} from "../utils/opportunityTranslator.js";

const jobTypeLabels = {
  full_time: "Full Time",
  part_time: "Part Time",
  contract: "Contract",
  internship: "Internship",
  temporary: "Temporary",
  freelance: "Freelance",
};

const periodLabels = {
  monthly: "month",
  yearly: "year",
  daily: "day",
  hourly: "hour",
};

const formatAmount = (amount) => {
  if (!amount && amount !== 0) return "";
  if (amount >= 100000) return `₹${Number((amount / 100000).toFixed(1))}L`;
  if (amount >= 1000) return `₹${Math.round(amount / 1000)}k`;
  return `₹${amount}`;
};

const formatSalary = (salary = {}) => {
  if (!salary.isDisclosed) return "Not disclosed";
  const period = periodLabels[salary.period] || "month";
  if (salary.min && salary.max) {
    return `${formatAmount(salary.min)} - ${formatAmount(salary.max)}/${period}`;
  }
  if (salary.min) return `${formatAmount(salary.min)}+/${period}`;
  if (salary.max) return `Up to ${formatAmount(salary.max)}/${period}`;
  return "Not disclosed";
};

const formatSavedDate = (date) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));

const isJobAvailable = (job) => Boolean(
  job &&
  job.status === "active" &&
  ["approved", null, undefined].includes(job.moderationStatus) &&
  job.isFilled !== true &&
  (!job.expiresAt || new Date(job.expiresAt) > new Date())
);

const formatSavedJob = (savedJob) => ({
  id: savedJob._id,
  savedAt: savedJob.createdAt,
  savedDate: `Saved ${formatSavedDate(savedJob.createdAt)}`,
  job: {
    id: savedJob.job._id,
    slug: savedJob.job.slug,
    title: savedJob.job.title,
    company: savedJob.job.company.name,
    logo:
      normalizeCompanyLogo(savedJob.job.company.logo),
    rating: savedJob.job.company.rating?.toFixed?.(1) || "0.0",
    location: savedJob.job.location.city,
    type: jobTypeLabels[savedJob.job.jobType] || savedJob.job.jobType,
    jobType: savedJob.job.jobType,
    salary: formatSalary(savedJob.job.salary),
    status: savedJob.job.status,
    available: savedJob.isAvailable ?? isJobAvailable(savedJob.job),
    unavailableReason: (savedJob.isAvailable ?? isJobAvailable(savedJob.job)) ? "" : "This job is closed, filled, expired, or no longer approved.",
  },
});

export const saveJob = asyncHandler(async (req, res) => {
  const job = await Job.findOne({
    _id: req.params.jobId,
    status: "active",
    moderationStatus: { $in: ["approved", null] },
    isFilled: { $ne: true },
    $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gt: new Date() } }],
  });
  if (!job) throw new ApiError(404, "This job is no longer available to save.");

  const savedJob = await SavedJob.findOneAndUpdate(
    { candidateUser: req.user._id, job: job._id },
    { $setOnInsert: { candidateUser: req.user._id, job: job._id } },
    { returnDocument: "after", upsert: true }
  ).populate("job");
  await markJobEngagement({ candidateUser: req.user._id, job: job._id, type: "saved" }).catch(() => null);

  res.status(201).json({
    success: true,
    message: "Job saved successfully.",
    data: { savedJob: formatSavedJob(savedJob) },
  });
});

export const removeSavedJob = asyncHandler(async (req, res) => {
  const result = await SavedJob.deleteOne({
    candidateUser: req.user._id,
    job: req.params.jobId,
  });

  if (!result.deletedCount) throw new ApiError(404, "Saved job not found or already removed.");

  res.status(200).json({
    success: true,
    message: "Job removed from saved jobs.",
  });
});

export const getSavedJobStatus = asyncHandler(async (req, res) => {
  const savedJob = await SavedJob.findOne({
    candidateUser: req.user._id,
    job: req.params.jobId,
  }).select("_id");

  res.status(200).json({
    success: true,
    data: { saved: Boolean(savedJob), savedJobId: savedJob?._id || null },
  });
});

export const getMySavedJobs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query);
  const keyword = getSafeSearchRegex(req.query.keyword);
  const allowedTypes = ["full_time", "part_time", "contract", "internship", "temporary", "freelance"];
  const jobType = allowedTypes.includes(req.query.jobType) ? req.query.jobType : "";
  const sortMap = {
    recent: { createdAt: -1 },
    salary_high: { "job.salary.max": -1, createdAt: -1 },
    location: { "job.location.city": 1, createdAt: -1 },
  };
  const sort = sortMap[req.query.sort] || sortMap.recent;
  const now = new Date();
  const pipeline = [
    { $match: { candidateUser: req.user._id } },
    { $lookup: { from: Job.collection.name, localField: "job", foreignField: "_id", as: "job" } },
    { $unwind: "$job" },
    { $addFields: { isAvailable: { $and: [
      { $eq: ["$job.status", "active"] },
      { $in: ["$job.moderationStatus", ["approved", null]] },
      { $ne: ["$job.isFilled", true] },
      { $or: [{ $eq: [{ $type: "$job.expiresAt" }, "missing"] }, { $eq: ["$job.expiresAt", null] }, { $gt: ["$job.expiresAt", now] }] },
    ] } } },
  ];
  const filters = {};
  if (jobType) filters["job.jobType"] = jobType;
  if (keyword) filters.$or = [{ "job.title": keyword }, { "job.company.name": keyword }];
  if (Object.keys(filters).length) pipeline.push({ $match: filters });
  pipeline.push({ $facet: {
    rows: [{ $sort: sort }, { $skip: skip }, { $limit: limit }],
    meta: [{ $count: "total" }],
    unavailable: [{ $match: { isAvailable: false } }, { $count: "count" }],
  } });
  const [result] = await SavedJob.aggregate(pipeline);
  const savedJobs = result?.rows || [];
  const total = result?.meta?.[0]?.total || 0;
  const unavailableCount = result?.unavailable?.[0]?.count || 0;
  const formattedSavedJobs = savedJobs.map(formatSavedJob);
  const jobIds = formattedSavedJobs.map((item) => item.job.id);
  const applications = jobIds.length
    ? await Application.find({
      candidateUser: req.user._id,
      job: { $in: jobIds },
    }).select("_id job status").lean()
    : [];
  const applicationByJob = new Map(
    applications.map((application) => [String(application.job), application])
  );

  const requestedLanguage = String(req.query.language || "en").toLowerCase();
  let translatedCards = null;
  if (isSupportedOpportunityLanguage(requestedLanguage)) {
    try {
      translatedCards = await translateOpportunityCards(
        formattedSavedJobs.map((item) => item.job),
        requestedLanguage
      );
    } catch (error) {
      console.error("Saved job translation unavailable:", error.message);
    }
  }

  const localizedSavedJobs = formattedSavedJobs.map((item, index) => {
    const application = applicationByJob.get(String(item.job.id));
    return {
      ...item,
      job: {
        ...item.job,
        title: translatedCards?.[index]?.title || item.job.title,
        contentLanguage: translatedCards?.[index] ? requestedLanguage : "en",
        translationFallback: isSupportedOpportunityLanguage(requestedLanguage) && !translatedCards?.[index],
        applied: Boolean(application),
        applicationId: application?._id || null,
        applicationStatus: application?.status || null,
      },
    };
  });

  res.status(200).json({
    success: true,
    data: {
      savedJobs: localizedSavedJobs,
      unavailableCount,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});
