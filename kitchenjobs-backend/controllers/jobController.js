import Job from "../models/Job.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { buildCacheKey, getCache, setCache } from "../utils/cache.js";

const jobTypeLabels = {
  full_time: "Full Time",
  part_time: "Part Time",
  contract: "Contract",
  internship: "Internship",
  temporary: "Temporary",
};

const periodLabels = {
  monthly: "month",
  yearly: "year",
  daily: "day",
  hourly: "hour",
};

const formatCompactAmount = (amount) => {
  if (!amount && amount !== 0) return "";

  if (amount >= 100000) {
    return `₹${Number((amount / 100000).toFixed(1))}L`;
  }

  if (amount >= 1000) {
    return `₹${Math.round(amount / 1000)}k`;
  }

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
  if (experience.min && experience.max) {
    return `${experience.min}-${experience.max} years`;
  }
  if (experience.min) return `${experience.min}+ years`;
  if (experience.max) return `0-${experience.max} years`;
  return "Any experience";
};

const formatReviews = (count = 0) => {
  if (count >= 1000) {
    return `${Number((count / 1000).toFixed(1))}k reviews`;
  }

  return `${count} reviews`;
};

const formatPosted = (date) => {
  if (!date) return "";

  const diffMs = Date.now() - new Date(date).getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "1 day ago";
  if (diffDays < 30) return `${diffDays} days ago`;

  const diffMonths = Math.floor(diffDays / 30);
  return diffMonths === 1 ? "1 month ago" : `${diffMonths} months ago`;
};

const formatJobCard = (job) => ({
  id: job._id,
  slug: job.slug,
  title: job.title,
  company: job.company.name,
  location: job.location.city,
  salary: formatSalary(job.salary),
  experience: formatExperience(job.experience),
  type: jobTypeLabels[job.jobType] || job.jobType,
  posted: formatPosted(job.publishedAt),
  rating: job.company.rating?.toFixed?.(1) || "0.0",
  reviews: formatReviews(job.company.reviewsCount),
  logo: job.company.logo || "/images/dashboard/company-logo1.svg",
  tags: job.tags?.length ? job.tags : job.skills?.slice(0, 3) || [],
  isFeatured: job.isFeatured,
  isUrgent: job.isUrgent,
  applicationsCount: job.applicationsCount,
});

const formatJobDetails = (job) => ({
  ...formatJobCard(job),
  openings: `${job.openings} ${job.openings === 1 ? "Opening" : "Openings"}`,
  skills: job.skills || [],
  description: job.description,
  responsibilities: job.responsibilities || [],
  requirements: job.requirements || [],
  benefits: job.benefits || [],
  aboutCompany: job.company.description,
  companyIndustry: job.company.industry,
  hiringTimeline: "Recruiter usually responds within 3-5 working days.",
  views: job.views,
  expiresAt: job.expiresAt,
});

const allowedJobTypes = new Set([
  "full_time",
  "part_time",
  "contract",
  "internship",
  "temporary",
]);

const allowedCategories = new Set([
  "chef",
  "bakery",
  "kitchen_staff",
  "hotel",
  "restaurant",
  "barista",
  "housekeeping",
  "front_office",
  "other",
]);

const allowedWorkModes = new Set(["onsite", "remote", "hybrid"]);

const escapeRegExp = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toBoundedNumber = (value, { min = 0, max = 100000000 } = {}) => {
  if (value === undefined || value === null || value === "") return null;
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max) return null;
  return number;
};

const buildJobFilter = (query) => {
  const filter = { status: "active" };

  if (query.keyword && String(query.keyword).trim()) {
    filter.$text = { $search: String(query.keyword).trim().slice(0, 120) };
  }

  if (query.location && String(query.location).trim()) {
    filter["location.city"] = new RegExp(
      escapeRegExp(String(query.location).trim().slice(0, 80)),
      "i"
    );
  }

  if (allowedJobTypes.has(query.jobType)) {
    filter.jobType = query.jobType;
  }

  if (allowedCategories.has(query.category)) {
    filter.category = query.category;
  }

  if (allowedWorkModes.has(query.workMode)) {
    filter.workMode = query.workMode;
  }

  if (query.experience === "fresher") {
    filter["experience.level"] = "fresher";
  }

  const experienceMin = toBoundedNumber(query.experienceMin, {
    min: 0,
    max: 60,
  });
  const experienceMax = toBoundedNumber(query.experienceMax, {
    min: 0,
    max: 60,
  });

  if (experienceMin !== null || experienceMax !== null) {
    if (experienceMin !== null) {
      filter["experience.max"] = { $gte: experienceMin };
    }

    if (experienceMax !== null) {
      filter["experience.min"] = { $lte: experienceMax };
    }
  }

  const salaryMin = toBoundedNumber(query.salaryMin);
  const salaryMax = toBoundedNumber(query.salaryMax);

  if (salaryMin !== null || salaryMax !== null) {
    filter["salary.isDisclosed"] = true;

    if (salaryMin !== null) {
      filter["salary.max"] = { $gte: salaryMin };
    }

    if (salaryMax !== null) {
      filter["salary.min"] = { $lte: salaryMax };
    }
  }

  return filter;
};

const buildSort = (sort) => {
  switch (sort) {
    case "salary_high_to_low":
      return { "salary.max": -1, publishedAt: -1 };
    case "most_relevant":
      return { isFeatured: -1, applicationsCount: -1, publishedAt: -1 };
    case "oldest":
      return { publishedAt: 1 };
    case "latest":
    default:
      return { publishedAt: -1 };
  }
};

export const getJobs = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  const skip = (page - 1) * limit;
  const cacheKey = buildCacheKey("jobs:list", {
    ...req.query,
    page,
    limit,
  });
  const cachedResponse = await getCache(cacheKey);

  if (cachedResponse) {
    res.setHeader("X-Cache", "HIT");
    return res.status(200).json(cachedResponse);
  }

  const filter = buildJobFilter(req.query);
  const sort = buildSort(req.query.sort);

  const [jobs, total] = await Promise.all([
    Job.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Job.countDocuments(filter),
  ]);

  const response = {
    success: true,
    data: {
      jobs: jobs.map(formatJobCard),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  };

  await setCache(
    cacheKey,
    response,
    Number(process.env.JOB_SEARCH_CACHE_TTL_SECONDS || 60)
  );

  res.setHeader("X-Cache", "MISS");
  res.status(200).json(response);
});

export const getJobBySlug = asyncHandler(async (req, res) => {
  const job = await Job.findOneAndUpdate(
    { slug: req.params.slug, status: "active" },
    { $inc: { views: 1 } },
    { new: true }
  ).lean();

  if (!job) {
    throw new ApiError(404, "Job not found.");
  }

  res.status(200).json({
    success: true,
    data: {
      job: formatJobDetails(job),
    },
  });
});
