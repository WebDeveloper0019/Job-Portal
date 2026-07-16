import SavedJob from "../models/SavedJob.js";
import Job from "../models/Job.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { getSafePagination } from "../utils/querySafety.js";
import { markJobEngagement } from "../services/jobAlerts/service.js";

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
      savedJob.job.company.logo || "/images/dashboard/company-logo1.svg",
    rating: savedJob.job.company.rating?.toFixed?.(1) || "0.0",
    location: savedJob.job.location.city,
    type: jobTypeLabels[savedJob.job.jobType] || savedJob.job.jobType,
    salary: formatSalary(savedJob.job.salary),
    status: savedJob.job.status,
  },
});

export const saveJob = asyncHandler(async (req, res) => {
  const job = await Job.findOne({ _id: req.params.jobId, status: "active" });
  if (!job) throw new ApiError(404, "Active job not found.");

  const savedJob = await SavedJob.findOneAndUpdate(
    { candidateUser: req.user._id, job: job._id },
    { $setOnInsert: { candidateUser: req.user._id, job: job._id } },
    { new: true, upsert: true }
  ).populate("job");
  await markJobEngagement({ candidateUser: req.user._id, job: job._id, type: "saved" }).catch(() => null);

  res.status(201).json({
    success: true,
    message: "Job saved successfully.",
    data: { savedJob: formatSavedJob(savedJob) },
  });
});

export const removeSavedJob = asyncHandler(async (req, res) => {
  await SavedJob.deleteOne({
    candidateUser: req.user._id,
    job: req.params.jobId,
  });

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
  const match = { candidateUser: req.user._id };

  const [savedJobs, total] = await Promise.all([
    SavedJob.find(match)
      .populate({
        path: "job",
        match: req.query.includeInactive === "true" ? {} : { status: "active" },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    SavedJob.countDocuments(match),
  ]);

  const visibleJobs = savedJobs.filter((item) => item.job);

  res.status(200).json({
    success: true,
    data: {
      savedJobs: visibleJobs.map(formatSavedJob),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});
