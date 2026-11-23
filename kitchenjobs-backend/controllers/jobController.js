import Job from "../models/Job.js";
import Company from "../models/Company.js";
import OpportunityTranslation from "../models/OpportunityTranslation.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { normalizeCompanyLogo } from "../utils/companyLogo.js";
import ApiError from "../utils/ApiError.js";
import {
  buildCacheKey,
  getCacheVersion,
  getOrSetCache,
} from "../utils/cache.js";
import {
  buildCursorFilter,
  buildMongoSort,
  buildNextCursor,
  decodeJobCursor,
  getJobSortDefinition,
} from "../utils/jobCursor.js";
import { recordJobView } from "../utils/jobViewCounter.js";
import {
  isSupportedOpportunityLanguage,
  getOpportunityContentHash,
  translateOpportunityCards,
  translateOpportunityContent,
} from "../utils/opportunityTranslator.js";
import { getSafePagination } from "../utils/querySafety.js";
import {
  extractPublicJobId,
  getPublicIdType,
} from "../utils/publicJobId.js";
import { resolveCanonicalRoleFromSearch, resolveRoleSearchAliases } from "../utils/multilingualJobSearch.js";
import { translateCompanyProfiles } from "../utils/companyTranslator.js";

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

const safePublicUrl = (value) => {
  if (!value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
};

const formatCompanyLinks = (company = {}) =>
  [
    ["Website", company.website],
    ["LinkedIn", company.socialLinks?.linkedin],
    ["Instagram", company.socialLinks?.instagram],
    ["Facebook", company.socialLinks?.facebook],
    ["Twitter", company.socialLinks?.twitter],
  ]
    .map(([name, href]) => ({ name, href: safePublicUrl(href) }))
    .filter((item) => item.href);

export const formatCompanyLinksForTest = formatCompanyLinks;

const defaultJobScreeningQuestions = [
  {
    id: "default-total-experience",
    question: "How many years of relevant hospitality experience do you have?",
    type: "single_select",
    options: ["Fresher", "0-1 Years", "1-2 Years", "2-4 Years", "5+ Years"],
    required: true,
  },
  {
    id: "default-notice-period",
    question: "When can you join?",
    type: "single_select",
    options: ["Immediate", "Within 7 days", "Within 15 days", "Within 30 days", "More than 30 days"],
    required: true,
  },
  {
    id: "default-shift",
    question: "Are you comfortable with rotational or late shifts?",
    type: "yes_no",
    options: ["Yes", "No"],
    required: true,
  },
  {
    id: "default-expected-salary",
    question: "What is your expected salary?",
    type: "short_text",
    options: [],
    required: false,
  },
];

const defaultInternshipScreeningQuestions = [
  {
    id: "default-education",
    question: "What are you currently studying or recently completed?",
    type: "short_text",
    options: [],
    required: true,
  },
  {
    id: "default-start-date",
    question: "When can you start the internship?",
    type: "date",
    options: [],
    required: true,
  },
  {
    id: "default-duration",
    question: "How long are you available for this internship?",
    type: "single_select",
    options: ["1 Month", "2-3 Months", "4-6 Months", "6+ Months"],
    required: true,
  },
  {
    id: "default-interest",
    question: "Why do you want this internship?",
    type: "long_text",
    options: [],
    required: false,
  },
];

const formatScreeningQuestions = (job) => {
  const customQuestions = Array.isArray(job.screeningQuestions)
    ? job.screeningQuestions
    : [];
  const defaultQuestions = job.jobType === "internship"
    ? defaultInternshipScreeningQuestions
    : defaultJobScreeningQuestions;
  const seen = new Set(defaultQuestions.map((question) => normalizeQuestionText(question.question)));
  const uniqueCustomQuestions = customQuestions.map((question) => ({
      id: String(question._id || question.id),
      question: question.question,
      type: question.type || "short_text",
      options: Array.isArray(question.options) ? question.options : [],
      required: Boolean(question.required),
    })).filter((question) => {
      const key = normalizeQuestionText(question.question);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });

  return [...defaultQuestions, ...uniqueCustomQuestions];
};

const normalizeQuestionText = (value) => String(value || "")
  .trim()
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, " ")
  .trim();

export const formatJobCard = (job) => ({
  id: job._id,
  publicId: job.publicId,
  slug: job.slug,
  title: job.title,
  canonicalRoleId: job.canonicalRoleId,
  canonicalRoleKey: job.canonicalRoleKey,
  canonicalRoleName: job.canonicalRoleName,
  titleMode: job.titleMode,
  companyId: job.companyId,
  company: job.company.name,
  location: job.location.city,
  locationDetails: job.location,
  salary: formatSalary(job.salary),
  salaryDetails: job.salary,
  experience: formatExperience(job.experience),
  type: jobTypeLabels[job.jobType] || job.jobType,
  jobType: job.jobType,
  workMode: job.workMode,
  posted: formatPosted(job.publishedAt),
  publishedAt: job.publishedAt,
  createdAt: job.createdAt,
  rating: job.company.rating?.toFixed?.(1) || "0.0",
  reviews: formatReviews(job.company.reviewsCount),
  logo: normalizeCompanyLogo(job.company.logo),
  tags: job.tags?.length ? job.tags : job.skills?.slice(0, 3) || [],
  isFeatured: job.isFeatured,
  isUrgent: job.isUrgent,
  applicationsCount: job.applicationsCount,
  durationMonths: job.internshipDetails?.durationMonths,
  duration: job.internshipDetails?.durationMonths
    ? `${job.internshipDetails.durationMonths} ${
        job.internshipDetails.durationMonths === 1 ? "Month" : "Months"
      }`
    : undefined,
  certificateProvided: Boolean(
    job.internshipDetails?.certificateProvided
  ),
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
  companyLinks: formatCompanyLinks(job.company),
  screeningQuestions: formatScreeningQuestions(job),
  hiringTimeline: "Recruiter usually responds within 3-5 working days.",
  views: job.views,
  expiresAt: job.expiresAt,
  internshipDetails: job.internshipDetails || null,
});

const formatArchivedOpportunity = (job, similar = []) => ({
  ...formatJobCard(job),
  isArchived: true,
  archiveStatus: job.status,
  closedAt: job.closureOutcome?.closedAt || null,
  expiresAt: job.expiresAt || null,
  internshipDeadline: job.internshipDetails?.applicationDeadline || null,
  similar,
});

const allowedJobTypes = new Set([
  "full_time",
  "part_time",
  "contract",
  "internship",
  "temporary",
  "freelance",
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

const departmentCategoryMap = new Map([
  ["kitchen_operations", ["kitchen_staff", "chef"]],
  ["bakery_pastry", ["bakery"]],
  ["fb_service", ["restaurant", "barista"]],
  ["housekeeping", ["housekeeping"]],
  ["front_office", ["front_office"]],
  ["restaurant_management", ["restaurant"]],
  ["hotel_operations", ["hotel"]],
]);

const jobProfileSlugMap = new Map([
  ["commis chef", "commis-chef"],
  ["demi chef", "demi-chef"],
  ["chef de partie", "chef-de-partie"],
  ["sous chef", "sous-chef"],
  ["executive chef", "executive-chef"],
  ["pastry chef", "pastry-chef"],
  ["bakery chef", "bakery-chef"],
  ["kitchen helper", "kitchen-helper"],
  ["steward", "steward"],
  ["bartender", "bartender"],
  ["waiter", "waiter"],
  ["restaurant manager", "restaurant-manager"],
  ["hotel manager", "hotel-manager"],
  ["housekeeping staff", "housekeeping-staff"],
  ["front office executive", "front-office-executive"],
]);

const allowedPostedDates = new Map([
  ["1d", 1],
  ["3d", 3],
  ["7d", 7],
  ["30d", 30],
]);
const allowedDurationBands = new Set(["1", "2-3", "4-6", "6-plus"]);

const annualSalaryMultipliers = new Map([
  ["yearly", 1],
  ["monthly", 12],
  ["daily", 365],
  ["hourly", 2080],
]);

const allowedWorkModes = new Set(["onsite", "remote", "hybrid"]);
const allowedExperienceBands = new Set([
  "fresher",
  "0-1",
  "1-2",
  "2-4",
  "3-5",
  "5-plus",
]);

const escapeRegExp = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toBoundedNumber = (value, { min = 0, max = 100000000 } = {}) => {
  if (value === undefined || value === null || value === "") return null;
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max) return null;
  return number;
};

const parseList = (value, maxItems = 10) => {
  const source = Array.isArray(value) ? value : [value];

  return [
    ...new Set(
      source
        .flatMap((item) => String(item || "").split(","))
        .map((item) => item.trim())
        .filter(Boolean)
    ),
  ].slice(0, maxItems);
};

const parseAllowedList = (value, allowedValues) =>
  parseList(value).filter((item) => allowedValues.has(item));

const buildJobFilter = (query) => {
  const filter = {
    status: "active",
    moderationStatus: { $in: ["approved", null] },
    $or: [
      { expiresAt: { $gt: new Date() } },
      { expiresAt: null },
      { expiresAt: { $exists: false } },
    ],
    $nor: [{
      jobType: "internship",
      "internshipDetails.applicationDeadline": { $lte: new Date() },
    }],
  };
  const andConditions = [];

  if (query.keyword && String(query.keyword).trim()) {
    const keyword = String(query.keyword).trim().slice(0, 120);
    const canonicalRoleKey = resolveCanonicalRoleFromSearch(keyword);
    if (canonicalRoleKey) {
      const aliases = resolveRoleSearchAliases(keyword);
      andConditions.push({ $or: [
        { canonicalRoleKey: { $in: [...new Set([canonicalRoleKey, ...aliases.map((alias) => alias.toLowerCase().replace(/\s+/g, "-"))])] } },
        { title: new RegExp(`^(?:${aliases.map(escapeRegExp).join("|")})$`, "i") },
      ] });
    } else filter.$text = { $search: keyword };
  }

  const locations = parseList(query.location, 10)
    .map((location) => location.slice(0, 80))
    .filter(Boolean);

  if (locations.length === 1) {
    filter["location.city"] = new RegExp(
      escapeRegExp(locations[0]),
      "i"
    );
  } else if (locations.length > 1) {
    filter["location.city"] = {
      $in: locations.map(
        (location) => new RegExp(escapeRegExp(location), "i")
      ),
    };
  }

  const jobTypes = parseAllowedList(query.jobType, allowedJobTypes);
  if (jobTypes.length === 1) {
    filter.jobType = jobTypes[0];
  } else if (jobTypes.length > 1) {
    filter.jobType = { $in: jobTypes };
  } else if (query.opportunityType === "jobs") {
    filter.jobType = { $ne: "internship" };
  }

  const categories = parseAllowedList(query.category, allowedCategories);
  if (categories.length === 1) {
    filter.category = categories[0];
  } else if (categories.length > 1) {
    filter.category = { $in: categories };
  }

  const canonicalRoles = parseList(query.canonicalRole, 20)
    .map((role) => String(role).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""))
    .filter(Boolean);
  if (canonicalRoles.length === 1) {
    filter.canonicalRoleKey = canonicalRoles[0];
  } else if (canonicalRoles.length > 1) {
    filter.canonicalRoleKey = { $in: canonicalRoles };
  }

  const departments = parseList(query.departments, 10).filter((department) =>
    departmentCategoryMap.has(department)
  );
  const departmentCategories = [
    ...new Set(
      departments.flatMap(
        (department) => departmentCategoryMap.get(department) || []
      )
    ),
  ];
  if (departmentCategories.length) {
    const condition = { category: { $in: departmentCategories } };
    if (filter.category) {
      andConditions.push(condition);
    } else {
      filter.category = condition.category;
    }
  }

  const jobProfileSlugs = parseList(query.jobProfiles, 20)
    .map((profile) => jobProfileSlugMap.get(profile.toLowerCase()))
    .filter(Boolean);
  if (jobProfileSlugs.length === 1) {
    andConditions.push({
      $or: [
        { canonicalRoleKey: jobProfileSlugs[0] },
        { slug: new RegExp(`^${escapeRegExp(jobProfileSlugs[0])}(?:-|$)`, "i") },
      ],
    });
  } else if (jobProfileSlugs.length > 1) {
    andConditions.push({
      $or: [
        { canonicalRoleKey: { $in: jobProfileSlugs } },
        {
          slug: {
            $in: jobProfileSlugs.map(
              (slug) => new RegExp(`^${escapeRegExp(slug)}(?:-|$)`, "i")
            ),
          },
        },
      ],
    });
  }

  const workModes = parseAllowedList(query.workMode, allowedWorkModes);
  if (workModes.length === 1) {
    filter.workMode = workModes[0];
  } else if (workModes.length > 1) {
    filter.workMode = { $in: workModes };
  }

  if (query.experience === "fresher") {
    filter["experience.level"] = "fresher";
  }

  const experienceBands = parseAllowedList(
    query.experienceBands,
    allowedExperienceBands
  );
  const experienceBandConditions = experienceBands.map((band) => {
    switch (band) {
      case "fresher":
        return { "experience.level": "fresher" };
      case "0-1":
        return {
          "experience.max": { $gte: 0 },
          "experience.min": { $lte: 1 },
        };
      case "1-2":
        return {
          "experience.max": { $gte: 1 },
          "experience.min": { $lte: 2 },
        };
      case "2-4":
        return {
          "experience.max": { $gte: 2 },
          "experience.min": { $lte: 4 },
        };
      case "3-5":
        return {
          "experience.max": { $gte: 3 },
          "experience.min": { $lte: 5 },
        };
      case "5-plus":
        return { "experience.max": { $gte: 5 } };
      default:
        return null;
    }
  }).filter(Boolean);

  if (experienceBandConditions.length === 1) {
    Object.assign(filter, experienceBandConditions[0]);
  } else if (experienceBandConditions.length > 1) {
    andConditions.push({ $or: experienceBandConditions });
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

  const durationBands = parseAllowedList(
    query.durationBands,
    allowedDurationBands
  );
  const durationConditions = durationBands
    .map((band) => {
      switch (band) {
        case "1":
          return { "internshipDetails.durationMonths": 1 };
        case "2-3":
          return { "internshipDetails.durationMonths": { $gte: 2, $lte: 3 } };
        case "4-6":
          return { "internshipDetails.durationMonths": { $gte: 4, $lte: 6 } };
        case "6-plus":
          return { "internshipDetails.durationMonths": { $gte: 6 } };
        default:
          return null;
      }
    })
    .filter(Boolean);

  if (durationConditions.length === 1) {
    Object.assign(filter, durationConditions[0]);
  } else if (durationConditions.length > 1) {
    andConditions.push({ $or: durationConditions });
  }

  const salaryMinimums = parseList(query.salaryMin, 10)
    .map((value) => toBoundedNumber(value))
    .filter((value) => value !== null);
  const salaryMin =
    salaryMinimums.length === 1 ? salaryMinimums[0] : null;
  const salaryMax = toBoundedNumber(query.salaryMax);

  if (salaryMinimums.length > 0 || salaryMax !== null) {
    filter["salary.isDisclosed"] = true;

    if (query.salaryUnit === "annual") {
      const annualMin = salaryMinimums.length ? salaryMinimums[0] : null;
      const periodConditions = [...annualSalaryMultipliers].map(
        ([period, multiplier]) => {
          const condition = { "salary.period": period };
          if (annualMin !== null) {
            condition["salary.max"] = { $gte: annualMin / multiplier };
          }
          if (salaryMax !== null) {
            condition["salary.min"] = { $lte: salaryMax / multiplier };
          }
          return condition;
        }
      );
      andConditions.push({ $or: periodConditions });
    } else if (salaryMinimums.length > 1) {
      andConditions.push({
        $or: salaryMinimums.map((minimum) => ({
          "salary.max": { $gte: minimum },
        })),
      });
    } else if (salaryMin !== null) {
      filter["salary.max"] = { $gte: salaryMin };
    }

    if (salaryMax !== null && query.salaryUnit !== "annual") {
      filter["salary.min"] = { $lte: salaryMax };
    }
  }

  const postedDateDays = allowedPostedDates.get(query.postedDate);
  if (postedDateDays) {
    filter.publishedAt = {
      $gte: new Date(Date.now() - postedDateDays * 24 * 60 * 60 * 1000),
    };
  }

  if (andConditions.length) {
    filter.$and = andConditions;
  }

  return filter;
};

export const buildJobFilterForTest = buildJobFilter;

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
  const { page, limit } = getSafePagination(req.query);
  const useLegacyPagination = req.query.page !== undefined;
  const cursorPayload = req.query.cursor
    ? decodeJobCursor(req.query.cursor)
    : null;

  if (req.query.cursor && !cursorPayload) {
    throw new ApiError(400, "Invalid or expired job cursor.");
  }

  const sortDefinition = getJobSortDefinition(req.query.sort);
  const normalizedJobTypes = parseAllowedList(
    req.query.jobType,
    allowedJobTypes
  ).sort();
  const normalizedCategories = parseAllowedList(
    req.query.category,
    allowedCategories
  ).sort();
  const normalizedDepartments = parseList(req.query.departments, 10)
    .filter((department) => departmentCategoryMap.has(department))
    .sort();
  const normalizedJobProfiles = parseList(req.query.jobProfiles, 20)
    .filter((profile) => jobProfileSlugMap.has(profile.toLowerCase()))
    .sort();
  const normalizedWorkModes = parseAllowedList(
    req.query.workMode,
    allowedWorkModes
  ).sort();
  const normalizedLocations = parseList(req.query.location, 10).sort();
  const normalizedExperienceBands = parseAllowedList(
    req.query.experienceBands,
    allowedExperienceBands
  ).sort();
  const normalizedSalaryMinimums = parseList(req.query.salaryMin, 10)
    .map((value) => toBoundedNumber(value))
    .filter((value) => value !== null)
    .sort((a, b) => a - b);
  const normalizedDurationBands = parseAllowedList(
    req.query.durationBands,
    allowedDurationBands
  ).sort();
  const normalizedQuery = {
    keyword: req.query.keyword,
    location: normalizedLocations.join(","),
    jobType: normalizedJobTypes.join(","),
    category: normalizedCategories.join(","),
    departments: normalizedDepartments.join(","),
    jobProfiles: normalizedJobProfiles.join(","),
    canonicalRole: parseList(req.query.canonicalRole, 20).join(","),
    postedDate: allowedPostedDates.has(req.query.postedDate)
      ? req.query.postedDate
      : undefined,
    workMode: normalizedWorkModes.join(","),
    experience: req.query.experience,
    experienceMin: req.query.experienceMin,
    experienceMax: req.query.experienceMax,
    experienceBands: normalizedExperienceBands.join(","),
    durationBands: normalizedDurationBands.join(","),
    salaryMin: normalizedSalaryMinimums.join(","),
    salaryMax: req.query.salaryMax,
    salaryUnit: req.query.salaryUnit === "annual" ? "annual" : undefined,
    opportunityType: req.query.opportunityType === "jobs" ? "jobs" : undefined,
    sort: sortDefinition.name,
    cursor: req.query.cursor,
    page: useLegacyPagination ? page : undefined,
    limit,
  };
  const cacheVersion = await getCacheVersion("jobs");
  const cacheKey = buildCacheKey(`jobs:list:v${cacheVersion}`, {
    ...normalizedQuery,
  });
  const { value: response, cacheStatus } = await getOrSetCache(
    cacheKey,
    async () => {
      const baseFilter = buildJobFilter(req.query);

      if (useLegacyPagination) {
        const skip = (page - 1) * limit;
        const sort = buildSort(req.query.sort);
        const [jobs, total] = await Promise.all([
          Job.find(baseFilter).sort(sort).skip(skip).limit(limit).lean(),
          Job.countDocuments(baseFilter),
        ]);

        return {
          success: true,
          data: {
            jobs: jobs.map(formatJobCard),
            pagination: {
              mode: "offset",
              page,
              limit,
              total,
              totalPages: Math.ceil(total / limit),
            },
          },
        };
      }

      const cursorFilter = buildCursorFilter(cursorPayload, sortDefinition);
      const filter = cursorFilter
        ? { $and: [baseFilter, cursorFilter] }
        : baseFilter;
      const sort = buildMongoSort(sortDefinition);
      const jobs = await Job.find(filter)
        .sort(sort)
        .limit(limit + 1)
        .lean();
      const hasMore = jobs.length > limit;
      const visibleJobs = hasMore ? jobs.slice(0, limit) : jobs;
      const nextCursor = hasMore
        ? buildNextCursor(visibleJobs[visibleJobs.length - 1], sortDefinition)
        : null;

      return {
        success: true,
        data: {
          jobs: visibleJobs.map(formatJobCard),
          pagination: {
            mode: "cursor",
            limit,
            hasMore,
            nextCursor,
          },
        },
      };
    },
    {
      ttlSeconds: Number(process.env.JOB_SEARCH_CACHE_TTL_SECONDS || 60),
    }
  );

  res.setHeader("X-Cache", cacheStatus);
  res.setHeader(
    "Cache-Control",
    "public, max-age=0, s-maxage=30, stale-while-revalidate=120"
  );
  const requestedLanguage = String(req.query.language || "en").toLowerCase();
  let localizedResponse = response;
  if (isSupportedOpportunityLanguage(requestedLanguage)) {
    try {
      const translatedCards = await translateOpportunityCards(
        response.data?.jobs || [],
        requestedLanguage
      );
      const companyTranslations = await translateCompanyProfiles(
        (response.data?.jobs || []).map((job) => job.companyId),
        requestedLanguage
      );
      if (translatedCards) {
        localizedResponse = {
          ...response,
          data: {
            ...response.data,
            jobs: response.data.jobs.map((job, index) => ({
              ...job,
              title: translatedCards[index]?.title || job.title,
              company: companyTranslations.get(String(job.companyId))?.displayName || job.company,
              tags: translatedCards[index]?.tags || job.tags,
              contentLanguage: translatedCards[index] ? requestedLanguage : "en",
              translationFallback: !translatedCards[index],
            })),
          },
        };
      }
    } catch (error) {
      console.error("Opportunity card translation unavailable:", error.message);
    }
  }
  res.status(200).json(localizedResponse);
});

export const getJobBySlug = asyncHandler(async (req, res) => {
  const publicId = extractPublicJobId(req.params.slug);

  if (!publicId) {
    throw new ApiError(400, "Invalid job or internship URL.");
  }

  const job = await Job.findOne({
    publicId,
    status: "active",
    moderationStatus: { $in: ["approved", null] },
    $and: [
      { $or: [
        { expiresAt: { $gt: new Date() } },
        { expiresAt: null },
        { expiresAt: { $exists: false } },
      ] },
      { $or: [
        { jobType: { $ne: "internship" } },
        { "internshipDetails.applicationDeadline": { $gt: new Date() } },
        { "internshipDetails.applicationDeadline": null },
        { "internshipDetails.applicationDeadline": { $exists: false } },
      ] },
    ],
  }).lean();

  if (!job) {
    const expectedType = getPublicIdType(publicId);
    const unavailableJob = await Job.findOne({ publicId })
      .lean();
    const similarFilter = {
      status: "active",
      moderationStatus: { $in: ["approved", null] },
      $or: [
        { expiresAt: { $gt: new Date() } },
        { expiresAt: null },
        { expiresAt: { $exists: false } },
      ],
      jobType:
        expectedType === "internship"
          ? "internship"
          : { $ne: "internship" },
      $nor: [{
        jobType: "internship",
        "internshipDetails.applicationDeadline": { $lte: new Date() },
      }],
    };
    if (unavailableJob) {
      similarFilter._id = { $ne: unavailableJob._id };
      const roleAlternatives = [];
      if (unavailableJob.canonicalRoleKey) {
        roleAlternatives.push({ canonicalRoleKey: unavailableJob.canonicalRoleKey });
      }
      if (unavailableJob.category) {
        roleAlternatives.push({ category: unavailableJob.category });
      }
      if (roleAlternatives.length) similarFilter.$and = [{ $or: roleAlternatives }];
    }
    const similarJobs = await Job.find(similarFilter)
      .sort({ isFeatured: -1, publishedAt: -1 })
      .limit(6)
      .lean();

    const mayShowArchive = unavailableJob
      && ["closed", "expired"].includes(unavailableJob.status)
      && ["approved", null, undefined].includes(unavailableJob.moderationStatus);
    const formattedSimilar = similarJobs.map(formatJobCard);

    return res.status(404).json({
      success: false,
      code: "OPPORTUNITY_EXPIRED_OR_NOT_FOUND",
      message:
        expectedType === "internship"
          ? "Internship expired or not found."
          : "Job expired or not found.",
      data: {
        type: expectedType,
        similar: formattedSimilar,
        archived: mayShowArchive
          ? formatArchivedOpportunity(unavailableJob, formattedSimilar)
          : null,
      },
    });
  }

  recordJobView(job._id).catch((error) => {
    console.error("Unable to record job view:", error.message);
  });

  const formattedJob = formatJobDetails(job);
  if (job.companyId) {
    const companyRecord = await Company.findById(job.companyId)
      .select("verification.status")
      .lean();
    formattedJob.companyVerified = companyRecord?.verification?.status === "verified";
  } else {
    formattedJob.companyVerified = false;
  }
  const requestedLanguage = String(req.query.language || "en").toLowerCase();
  if (isSupportedOpportunityLanguage(requestedLanguage)) {
    try {
      const translated = await translateOpportunityContent(
        job,
        requestedLanguage,
        formattedJob.screeningQuestions
      );
      if (translated) {
        formattedJob.title = translated.title || formattedJob.title;
        formattedJob.description = translated.description || formattedJob.description;
        formattedJob.responsibilities = translated.responsibilities;
        formattedJob.requirements = translated.requirements;
        formattedJob.benefits = translated.benefits;
        formattedJob.skills = translated.skills;
        formattedJob.aboutCompany = translated.aboutCompany || formattedJob.aboutCompany;
        formattedJob.hiringTimeline = translated.hiringTimeline || formattedJob.hiringTimeline;
        formattedJob.screeningQuestions = formattedJob.screeningQuestions.map(
          (question) => ({
            ...question,
            translatedQuestion:
              translated.screeningQuestions?.find((item) => item.id === question.id && item.sourceHash === getOpportunityContentHash({ question: question.question, options: question.options }))?.question || undefined,
            translatedOptions:
              translated.screeningQuestions?.find((item) => item.id === question.id && item.sourceHash === getOpportunityContentHash({ question: question.question, options: question.options }))?.options,
          })
        );
        if (formattedJob.internshipDetails) {
          formattedJob.internshipDetails = {
            ...formattedJob.internshipDetails,
            learningOutcomes: translated.learningOutcomes,
          };
        }
        formattedJob.contentLanguage = requestedLanguage;
        formattedJob.translationStatus = translated.translationStatus;
        formattedJob.translationFallback = false;
      } else {
        formattedJob.contentLanguage = "en";
        formattedJob.translationFallback = true;
      }
    } catch (error) {
      console.error("Opportunity translation unavailable:", error.message);
      formattedJob.contentLanguage = "en";
      formattedJob.translationFallback = true;
    }
  }

  const translatedLocales = await OpportunityTranslation.distinct("locale", {
    job: job._id,
    $or: [{ content: { $exists: true } }, { previousContent: { $exists: true } }],
  });
  formattedJob.availableLocales = ["en", ...translatedLocales.filter((locale) => locale !== "en")];

  res.setHeader("Cache-Control", "public, max-age=30, s-maxage=60");
  res.status(200).json({
    success: true,
    data: {
      job: formattedJob,
    },
  });
});

export const getPublicJobSitemap = asyncHandler(async (_req, res) => {
  const jobs = await Job.find({
    status: "active",
    moderationStatus: { $in: ["approved", null] },
    $and: [
      { $or: [
        { expiresAt: { $gt: new Date() } },
        { expiresAt: null },
        { expiresAt: { $exists: false } },
      ] },
      { $or: [
        { jobType: { $ne: "internship" } },
        { "internshipDetails.applicationDeadline": { $gt: new Date() } },
        { "internshipDetails.applicationDeadline": null },
        { "internshipDetails.applicationDeadline": { $exists: false } },
      ] },
    ],
  })
    .select("_id slug jobType publishedAt updatedAt expiresAt internshipDetails.applicationDeadline")
    .sort({ updatedAt: -1 })
    .limit(50000)
    .lean();

  const hindiTranslations = await OpportunityTranslation.find({
    job: { $in: jobs.map((job) => job._id) },
    locale: "hi",
    $or: [{ content: { $exists: true } }, { previousContent: { $exists: true } }],
  }).select("job").lean();
  const translatedIds = new Set(hindiTranslations.map((record) => String(record.job)));
  res.setHeader("Cache-Control", "public, max-age=300, s-maxage=900");
  res.status(200).json({ success: true, data: { jobs: jobs.map((job) => ({
    ...job,
    effectiveExpiresAt: job.jobType === "internship" && job.internshipDetails?.applicationDeadline && (!job.expiresAt || job.internshipDetails.applicationDeadline < job.expiresAt)
      ? job.internshipDetails.applicationDeadline
      : job.expiresAt,
    availableLocales: translatedIds.has(String(job._id)) ? ["en", "hi"] : ["en"],
  })) } });
});
