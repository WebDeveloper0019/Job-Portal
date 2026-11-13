import mongoose from "mongoose";
import slugify from "slugify";
import Company from "../models/Company.js";
import CompanyTranslation from "../models/CompanyTranslation.js";
import CompanyLocation from "../models/CompanyLocation.js";
import CompanyMembership, { COMPANY_ROLES } from "../models/CompanyMembership.js";
import Job from "../models/Job.js";
import Recruiter from "../models/Recruiter.js";
import User from "../models/user.model.js";
import Candidate from "../models/Candidate.js";
import Application from "../models/Application.js";
import CompanyFollow from "../models/CompanyFollow.js";
import CompanyReview from "../models/CompanyReview.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { getSafePagination, getSafeSearchRegex } from "../utils/querySafety.js";
import { membershipCan, syncCompanyFromRecruiter } from "../utils/companyWorkspace.js";
import { buildR2Key, deleteFromR2, uploadBufferToR2 } from "../utils/r2Storage.js";
import { translateCompanyProfiles } from "../utils/companyTranslator.js";
import { translateOpportunityCards } from "../utils/opportunityTranslator.js";
import { prepareCompanyTranslations } from "../services/companyTranslations/service.js";

const publicCompanyFilter = {
  visibility: "public",
  moderationStatus: "approved",
  "verification.status": "verified",
};

const serializeCompany = (company, translated = null) => ({
  id: company._id,
  name: translated?.displayName || company.name,
  canonicalName: company.name,
  slug: company.slug,
  headline: translated?.headline || company.headline,
  description: translated?.description || company.description,
  industry: translated?.industry || company.industry,
  businessType: company.businessType,
  accountMode: company.accountMode,
  companySize: company.companySize,
  foundedYear: company.foundedYear,
  logo: company.logo?.url || "",
  coverImage: company.coverImage?.url || "",
  website: company.website,
  socialLinks: company.socialLinks,
  benefits: translated?.benefits || company.benefits || [],
  culture: translated?.culture || company.culture || [],
  media: (company.media || []).filter((item) => item.moderationStatus === "approved"),
  headquarters: company.headquarters,
  verified: company.verification?.status === "verified",
  profileCompletion: company.profileCompletion,
  metrics: company.metrics,
  contentLanguage: translated ? "hi" : "en",
  translationFallback: !translated,
});

const requireMembership = async (userId, companyId, permission) => {
  if (!mongoose.isValidObjectId(companyId)) throw new ApiError(400, "Invalid company ID.");
  const membership = await CompanyMembership.findOne({ company: companyId, user: userId, status: "active" });
  if (!membership) throw new ApiError(403, "You are not an active member of this company.");
  if (permission && !membershipCan(membership, permission)) throw new ApiError(403, "Your company role does not allow this action.");
  return membership;
};

const OWNER_ONLY_COMPANY_ROLES = new Set(["owner", "admin", "hr_admin", "billing"]);
const DELEGATED_ASSIGNABLE_ROLES = new Set([
  "recruiter",
  "hiring_manager",
  "interviewer",
  "viewer",
]);

export const assertCompanyRoleAssignment = (actor, role) => {
  if (!COMPANY_ROLES.includes(role)) {
    throw new ApiError(400, "Choose a valid company role.");
  }
  if (actor?.role === "owner") return;
  if (!DELEGATED_ASSIGNABLE_ROLES.has(role)) {
    throw new ApiError(403, "Only the company owner can assign privileged company roles.");
  }
};

const assertCompanyMemberManagement = (actor, membership, nextRole) => {
  if (actor.role === "owner") return;
  if (String(actor._id) === String(membership._id)) {
    throw new ApiError(403, "You cannot change your own company membership.");
  }
  if (OWNER_ONLY_COMPANY_ROLES.has(membership.role)) {
    throw new ApiError(403, "Only the company owner can change this membership.");
  }
  if (nextRole !== undefined) assertCompanyRoleAssignment(actor, nextRole);
};

const sanitizeText = (value, maxLength = 1000) => String(value || "")
  .replace(/<[^>]*>/g, " ")
  .replace(/https?:\/\/\S+/gi, "")
  .replace(/\s+/g, " ")
  .trim()
  .slice(0, maxLength);

const publicJobFilter = (companyId) => ({
  companyId,
  status: "active",
  moderationStatus: "approved",
  $or: [{ expiresAt: { $gt: new Date() } }, { expiresAt: null }, { expiresAt: { $exists: false } }],
});

const refreshMarketplaceMetrics = async (companyId) => {
  const jobs = await Job.find({ companyId }).select("_id status moderationStatus expiresAt").lean();
  const jobIds = jobs.map((job) => job._id);
  const applications = jobIds.length
    ? await Application.find({ job: { $in: jobIds }, status: { $ne: "withdrawn" } })
      .select("status appliedAt recruiterActivity.lastActionAt").lean()
    : [];
  const responded = applications.filter((item) => item.status !== "applied" || item.recruiterActivity?.lastActionAt);
  const responseHours = responded
    .map((item) => item.recruiterActivity?.lastActionAt && item.appliedAt
      ? Math.max((new Date(item.recruiterActivity.lastActionAt) - new Date(item.appliedAt)) / 3600000, 0)
      : null)
    .filter((value) => Number.isFinite(value))
    .sort((a, b) => a - b);
  const medianResponseHours = responseHours.length
    ? responseHours[Math.floor(responseHours.length / 2)]
    : 0;
  const reviewRows = await CompanyReview.aggregate([
    { $match: { company: new mongoose.Types.ObjectId(companyId), moderationStatus: "approved", verifiedRelationship: true } },
    { $group: { _id: null, rating: { $avg: "$ratings.overall" }, count: { $sum: 1 } } },
  ]);
  const now = Date.now();
  const activeJobsCount = jobs.filter((job) =>
    job.status === "active" &&
    job.moderationStatus === "approved" &&
    (!job.expiresAt || new Date(job.expiresAt).getTime() > now)
  ).length;
  const metrics = {
    activeJobsCount,
    hiresCount: applications.filter((item) => item.status === "hired").length,
    responseRate: applications.length ? Math.round((responded.length / applications.length) * 100) : 0,
    medianResponseHours: Math.round(medianResponseHours * 10) / 10,
    rating: Math.round(Number(reviewRows[0]?.rating || 0) * 10) / 10,
    reviewsCount: reviewRows[0]?.count || 0,
  };
  await Company.updateOne({ _id: companyId }, { $set: Object.fromEntries(Object.entries(metrics).map(([key, value]) => [`metrics.${key}`, value])) });
  return metrics;
};

export const listPublicCompanies = asyncHandler(async (req, res) => {
  const { page, limit } = getSafePagination(req.query, { defaultLimit: 12, maxLimit: 50 });
  const filter = { ...publicCompanyFilter };
  const keyword = getSafeSearchRegex(req.query.keyword);
  if (keyword) filter.$or = [{ name: keyword }, { legalName: keyword }, { description: keyword }, { industry: keyword }];
  if (req.query.businessType) filter.businessType = req.query.businessType;
  if (req.query.city) filter["headquarters.city"] = getSafeSearchRegex(req.query.city);
  if (req.query.activelyHiring === "true") filter["metrics.activeJobsCount"] = { $gt: 0 };

  const sort = req.query.sort === "rating"
    ? { "metrics.rating": -1, "metrics.reviewsCount": -1, name: 1 }
    : { "metrics.activeJobsCount": -1, "metrics.responseRate": -1, updatedAt: -1 };
  const skip = (page - 1) * limit;
  const [companies, total] = await Promise.all([
    Company.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Company.countDocuments(filter),
  ]);
  const translations = await translateCompanyProfiles(companies, req.query.language);
  res.json({ success: true, data: { companies: companies.map((company) => serializeCompany(company, translations.get(String(company._id)))), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } } });
});

export const getPublicCompanySitemap = asyncHandler(async (_req, res) => {
  const companies = await Company.find(publicCompanyFilter)
    .select("_id slug updatedAt metrics.activeJobsCount")
    .sort({ updatedAt: -1 })
    .lean();
  const locations = await CompanyLocation.find({
    company: { $in: companies.map((company) => company._id) },
    status: "active",
  }).select("_id company updatedAt").lean();
  const hindiTranslations = await CompanyTranslation.find({
    company: { $in: companies.map((company) => company._id) },
    locale: "hi",
    $or: [{ content: { $exists: true } }, { previousContent: { $exists: true } }],
  }).select("company").lean();
  const translatedIds = new Set(hindiTranslations.map((record) => String(record.company)));
  res.json({ success: true, data: {
    companies: companies.map((company) => ({ id: company._id, slug: company.slug, updatedAt: company.updatedAt, activeJobsCount: company.metrics?.activeJobsCount || 0, availableLocales: translatedIds.has(String(company._id)) ? ["en", "hi"] : ["en"] })),
    locations: locations.map((location) => ({ id: location._id, companyId: location.company, updatedAt: location.updatedAt })),
  } });
});

export const getPublicCompany = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ slug: req.params.slug, ...publicCompanyFilter }).lean();
  if (!company) throw new ApiError(404, "Company not found.");
  const [jobs, locations, metrics] = await Promise.all([
    Job.find(publicJobFilter(company._id))
      .sort({ isFeatured: -1, publishedAt: -1 }).limit(24).lean(),
    CompanyLocation.find({ company: company._id, status: "active" }).sort({ type: 1, name: 1 }).lean(),
    refreshMarketplaceMetrics(company._id),
  ]);
  const translations = await translateCompanyProfiles([company], req.query.language);
  const serialized = serializeCompany(company, translations.get(String(company._id)));
  serialized.metrics = { ...serialized.metrics, ...metrics };
  const translatedJobs = await translateOpportunityCards(jobs, req.query.language);
  const localizedJobs = translatedJobs?.length
    ? jobs.map((job, index) => translatedJobs[index]?.title ? { ...job, title: translatedJobs[index].title } : job)
    : jobs;
  res.json({ success: true, data: { company: serialized, locations, jobs: localizedJobs } });
});

export const listPublicCompanyJobs = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ slug: req.params.slug, ...publicCompanyFilter }).lean();
  if (!company) throw new ApiError(404, "Company not found.");
  const { page, limit, skip } = getSafePagination(req.query, { defaultLimit: 12, maxLimit: 50 });
  const filter = publicJobFilter(company._id);
  const keyword = getSafeSearchRegex(req.query.keyword, 80);
  if (keyword) filter.$and = [{ $or: [{ title: keyword }, { skills: keyword }, { category: keyword }, { description: keyword }] }];
  if (req.query.city) filter["location.city"] = getSafeSearchRegex(req.query.city, 80);
  if (req.query.category) filter.category = req.query.category;
  if (req.query.jobType) filter.jobType = req.query.jobType;
  if (req.query.outletId && mongoose.isValidObjectId(req.query.outletId)) filter.outletId = req.query.outletId;
  const [jobs, total] = await Promise.all([
    Job.find(filter).sort({ isFeatured: -1, publishedAt: -1 }).skip(skip).limit(limit).lean(),
    Job.countDocuments(filter),
  ]);
  const [companyTranslations, translatedJobs] = await Promise.all([
    translateCompanyProfiles([company], req.query.language),
    translateOpportunityCards(jobs, req.query.language),
  ]);
  const localizedJobs = translatedJobs?.length
    ? jobs.map((job, index) => translatedJobs[index]?.title ? { ...job, title: translatedJobs[index].title } : job)
    : jobs;
  res.json({ success: true, data: { company: serializeCompany(company, companyTranslations.get(String(company._id))), jobs: localizedJobs, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } } });
});

export const getPublicCompanyOutlet = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ slug: req.params.slug, ...publicCompanyFilter }).lean();
  if (!company) throw new ApiError(404, "Company not found.");
  const outlet = await CompanyLocation.findOne({ _id: req.params.locationId, company: company._id, status: "active" }).lean();
  if (!outlet) throw new ApiError(404, "Company outlet not found.");
  const jobs = await Job.find({ ...publicJobFilter(company._id), outletId: outlet._id }).sort({ publishedAt: -1 }).lean();
  const [companyTranslations, translatedJobs] = await Promise.all([
    translateCompanyProfiles([company], req.query.language),
    translateOpportunityCards(jobs, req.query.language),
  ]);
  const localizedJobs = translatedJobs?.length
    ? jobs.map((job, index) => translatedJobs[index]?.title ? { ...job, title: translatedJobs[index].title } : job)
    : jobs;
  res.json({ success: true, data: { company: serializeCompany(company, companyTranslations.get(String(company._id))), outlet, jobs: localizedJobs } });
});

export const getPublicCompanyReviews = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ slug: req.params.slug, ...publicCompanyFilter }).select("_id name slug").lean();
  if (!company) throw new ApiError(404, "Company not found.");
  const { page, limit, skip } = getSafePagination(req.query, { defaultLimit: 10, maxLimit: 30 });
  const filter = { company: company._id, moderationStatus: "approved", verifiedRelationship: true };
  if (["employment", "interview"].includes(req.query.type)) filter.type = req.query.type;
  const [reviews, total] = await Promise.all([
    CompanyReview.find(filter).populate("job", "title").populate("outlet", "name address.city").sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    CompanyReview.countDocuments(filter),
  ]);
  res.json({ success: true, data: { reviews: reviews.map((item) => ({ id: item._id, type: item.type, title: item.title, review: item.review, pros: item.pros, cons: item.cons, ratings: item.ratings, interview: item.interview, job: item.job, outlet: item.outlet, createdAt: item.createdAt, author: "Verified candidate" })), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } } });
});

export const getPublicCompanySalaryInsights = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ slug: req.params.slug, ...publicCompanyFilter }).select("_id name slug").lean();
  if (!company) throw new ApiError(404, "Company not found.");
  const jobs = await Job.find({ companyId: company._id, moderationStatus: "approved", "salary.isDisclosed": true }).select("title category salary").lean();
  const groups = new Map();
  for (const job of jobs) {
    const multiplier = job.salary?.period === "yearly" ? 1 : job.salary?.period === "monthly" ? 12 : job.salary?.period === "daily" ? 365 : 2080;
    const min = Number(job.salary?.min || 0) * multiplier;
    const max = Number(job.salary?.max || job.salary?.min || 0) * multiplier;
    if (!min && !max) continue;
    const key = String(job.title || job.category || "Role").trim().toLowerCase();
    const row = groups.get(key) || { title: job.title || job.category, category: job.category, minimums: [], maximums: [], count: 0 };
    row.minimums.push(min || max);
    row.maximums.push(max || min);
    row.count += 1;
    groups.set(key, row);
  }
  const insights = [...groups.values()].filter((row) => row.count >= 3).map((row) => ({
    title: row.title,
    category: row.category,
    minAnnual: Math.round(row.minimums.reduce((sum, value) => sum + value, 0) / row.count),
    maxAnnual: Math.round(row.maximums.reduce((sum, value) => sum + value, 0) / row.count),
    sampleSize: row.count,
    source: "Approved KitchenJobs postings",
  })).sort((a, b) => b.sampleSize - a.sampleSize);
  res.json({ success: true, data: { insights, minimumSampleSize: 3 } });
});

export const getSimilarCompanies = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ slug: req.params.slug, ...publicCompanyFilter }).lean();
  if (!company) throw new ApiError(404, "Company not found.");
  const similar = await Company.find({
    _id: { $ne: company._id },
    ...publicCompanyFilter,
    $or: [{ businessType: company.businessType }, { industry: company.industry }, { "headquarters.city": company.headquarters?.city }],
  }).sort({ "metrics.activeJobsCount": -1, "metrics.responseRate": -1, "metrics.rating": -1 }).limit(6).lean();
  const translations = await translateCompanyProfiles(similar, req.query.language);
  res.json({ success: true, data: { companies: similar.map((item) => serializeCompany(item, translations.get(String(item._id)))) } });
});

export const getCompanyFollowStatus = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ slug: req.params.slug, ...publicCompanyFilter }).select("_id").lean();
  if (!company) throw new ApiError(404, "Company not found.");
  const follow = await CompanyFollow.findOne({ company: company._id, user: req.user._id }).lean();
  res.json({ success: true, data: { following: Boolean(follow), follow } });
});

export const followCompany = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ slug: req.params.slug, ...publicCompanyFilter });
  if (!company) throw new ApiError(404, "Company not found.");
  const candidate = await Candidate.findOne({ user: req.user._id });
  if (!candidate) throw new ApiError(400, "Complete your candidate profile first.");
  const existed = await CompanyFollow.exists({ company: company._id, user: req.user._id });
  const alerts = req.body.alerts || {};
  const follow = await CompanyFollow.findOneAndUpdate(
    { company: company._id, user: req.user._id },
    { candidate: candidate._id, alerts: { newJobs: alerts.newJobs !== false, internships: alerts.internships !== false, preferredLocationsOnly: Boolean(alerts.preferredLocationsOnly), categories: Array.isArray(alerts.categories) ? alerts.categories.slice(0, 10) : [] } },
    { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true }
  );
  if (!existed) await Company.updateOne({ _id: company._id }, { $inc: { "metrics.followersCount": 1 } });
  res.status(201).json({ success: true, message: "Company followed. Job alerts are active.", data: { follow } });
});

export const unfollowCompany = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ slug: req.params.slug, ...publicCompanyFilter }).select("_id").lean();
  if (!company) throw new ApiError(404, "Company not found.");
  const result = await CompanyFollow.deleteOne({ company: company._id, user: req.user._id });
  if (result.deletedCount) await Company.updateOne({ _id: company._id, "metrics.followersCount": { $gt: 0 } }, { $inc: { "metrics.followersCount": -1 } });
  res.json({ success: true, message: "Company unfollowed." });
});

export const createCompanyReview = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ slug: req.params.slug, ...publicCompanyFilter });
  if (!company) throw new ApiError(404, "Company not found.");
  const candidate = await Candidate.findOne({ user: req.user._id });
  if (!candidate) throw new ApiError(400, "Complete your candidate profile first.");
  const type = req.body.type === "employment" ? "employment" : "interview";
  const application = await Application.findOne({ _id: req.body.applicationId, candidateUser: req.user._id }).populate("job");
  if (!application || String(application.job?.companyId) !== String(company._id)) throw new ApiError(403, "A real application with this company is required.");
  if (type === "employment" && application.status !== "hired") throw new ApiError(403, "Employment reviews require a confirmed hire.");
  if (type === "interview" && !application.interview?.scheduledAt) throw new ApiError(403, "Interview experiences require a scheduled interview.");
  const overall = Math.min(Math.max(Number(req.body.ratings?.overall || 0), 1), 5);
  const ratingKeys = ["overall", "workLifeBalance", "culture", "management", "careerGrowth", "compensation"];
  const ratings = Object.fromEntries(ratingKeys
    .filter((key) => req.body.ratings?.[key] !== undefined)
    .map((key) => [key, Math.min(Math.max(Number(req.body.ratings[key]), 1), 5)]));
  ratings.overall = overall;
  if (!sanitizeText(req.body.review, 3000)) throw new ApiError(400, "Review text is required.");
  const review = await CompanyReview.findOneAndUpdate(
    { company: company._id, candidateUser: req.user._id, type },
    { $set: {
      candidate: candidate._id,
      application: application._id,
      job: application.job._id,
      outlet: application.job.outletId,
      title: sanitizeText(req.body.title, 160),
      review: sanitizeText(req.body.review, 3000),
      pros: sanitizeText(req.body.pros, 1200),
      cons: sanitizeText(req.body.cons, 1200),
      ratings,
      interview: type === "interview" ? req.body.interview : undefined,
      verifiedRelationship: true,
      moderationStatus: "pending",
    },
      $unset: { moderationNote: "", reviewedBy: "", reviewedAt: "" },
    },
    { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true }
  );
  res.status(201).json({ success: true, message: "Your verified review was submitted for moderation.", data: { review } });
});

export const uploadCompanyCoverImage = asyncHandler(async (req, res) => {
  await requireMembership(req.user._id, req.params.companyId, "company:update");
  if (!req.file) throw new ApiError(400, "Company cover image is required.");
  const company = await Company.findById(req.params.companyId);
  if (!company) throw new ApiError(404, "Company not found.");
  if (company.coverImageReview?.pendingKey) await deleteFromR2(company.coverImageReview.pendingKey, { isPublic: true });
  const key = buildR2Key({ folder: "companies/cover-images", ownerId: company._id, originalName: req.file.originalname });
  const uploaded = await uploadBufferToR2({ key, buffer: req.file.buffer, contentType: req.file.mimetype, isPublic: true, metadata: { companyId: String(company._id), uploadedBy: String(req.user._id), securityScan: req.file.securityScan || "unknown" } });
  company.coverImageReview = { pendingUrl: uploaded.url, pendingKey: uploaded.key, status: "pending", uploadedBy: req.user._id, uploadedAt: new Date() };
  await company.save();
  res.status(201).json({ success: true, message: "Cover image submitted for moderation.", data: { coverImageReview: company.coverImageReview } });
});

export const uploadCompanyMedia = asyncHandler(async (req, res) => {
  await requireMembership(req.user._id, req.params.companyId, "company:update");
  if (!req.file) throw new ApiError(400, "Company media image is required.");
  const company = await Company.findById(req.params.companyId);
  if (!company) throw new ApiError(404, "Company not found.");
  if (company.media.length >= 20) throw new ApiError(400, "A company can store up to 20 media items.");
  const key = buildR2Key({ folder: "companies/media", ownerId: company._id, originalName: req.file.originalname });
  const uploaded = await uploadBufferToR2({ key, buffer: req.file.buffer, contentType: req.file.mimetype, isPublic: true, metadata: { companyId: String(company._id), uploadedBy: String(req.user._id), securityScan: req.file.securityScan || "unknown" } });
  company.media.push({ type: "image", url: uploaded.url, key: uploaded.key, caption: sanitizeText(req.body.caption, 200), moderationStatus: "pending", uploadedBy: req.user._id, uploadedAt: new Date() });
  await company.save();
  res.status(201).json({ success: true, message: "Workplace image submitted for moderation.", data: { media: company.media.at(-1) } });
});

export const getMyCompanies = asyncHandler(async (req, res) => {
  const recruiter = await Recruiter.findOne({ user: req.user._id }).populate("user", "name email phone role avatar");
  if (recruiter) await syncCompanyFromRecruiter(recruiter, req.user);
  const memberships = await CompanyMembership.find({ user: req.user._id, status: { $in: ["active", "invited"] } })
    .populate("company").sort({ updatedAt: -1 }).lean();
  res.json({ success: true, data: { activeCompanyId: recruiter?.company || null, memberships: memberships.map((item) => ({ id: item._id, role: item.role, status: item.status, joinedAt: item.joinedAt, company: item.company ? { ...serializeCompany(item.company), mediaManagement: item.company.media || [], coverImageReview: item.company.coverImageReview } : null })) } });
});

export const updateCompany = asyncHandler(async (req, res) => {
  await requireMembership(req.user._id, req.params.companyId, "company:update");
  const company = await Company.findById(req.params.companyId);
  if (!company) throw new ApiError(404, "Company not found.");
  const previousName = company.name;
  // accountMode controls shared billing and authorization. It is changed only
  // through the owner-authorized recruiter hiring-mode endpoint.
  const allowed = ["name", "headline", "description", "industry", "businessType", "companySize", "foundedYear", "website", "socialLinks", "benefits", "culture"];
  for (const key of allowed) if (req.body[key] !== undefined) company[key] = req.body[key];
  if (req.body.name && req.body.name !== previousName) company.slug = slugify(req.body.name, { lower: true, strict: true, trim: true });
  await company.save();
  void prepareCompanyTranslations(company._id).catch((error) => console.error("[company-translation] enqueue failed:", error.message));
  await Recruiter.updateMany({ company: company._id }, { $set: { accountMode: company.accountMode } });
  res.json({ success: true, message: "Company updated successfully.", data: { company: serializeCompany(company) } });
});

export const listCompanyMembers = asyncHandler(async (req, res) => {
  await requireMembership(req.user._id, req.params.companyId, "member:manage");
  const members = await CompanyMembership.find({ company: req.params.companyId, status: { $ne: "removed" } })
    .populate("user", "name email phone avatar status").sort({ createdAt: 1 }).lean();
  res.json({ success: true, data: { members } });
});

export const inviteCompanyMember = asyncHandler(async (req, res) => {
  const actor = await requireMembership(req.user._id, req.params.companyId, "member:manage");
  const email = String(req.body.email || "").trim().toLowerCase();
  const role = String(req.body.role || "recruiter");
  if (!email) throw new ApiError(400, "Recruiter email is required.");
  if (!COMPANY_ROLES.includes(role) || role === "owner") throw new ApiError(400, "Choose a valid non-owner role.");
  assertCompanyRoleAssignment(actor, role);
  const user = await User.findOne({ email, role: "recruiter", status: "active" });
  if (!user) throw new ApiError(404, "Ask this recruiter to create a KitchenJobs recruiter account first.");
  if (String(user._id) === String(req.user._id)) {
    throw new ApiError(400, "You cannot invite your own account.");
  }
  const existing = await CompanyMembership.findOne({ company: req.params.companyId, user: user._id });
  if (existing?.status === "active") throw new ApiError(409, "This recruiter is already an active company member.");
  const membership = await CompanyMembership.findOneAndUpdate(
    { company: req.params.companyId, user: user._id },
    { role, status: "invited", invitedBy: req.user._id, $unset: { joinedAt: "" } },
    { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true }
  );
  res.status(201).json({ success: true, message: "Company invitation created.", data: { membership } });
});

export const acceptCompanyInvitation = asyncHandler(async (req, res) => {
  const session = await mongoose.startSession();
  let membership;
  try {
    await session.withTransaction(async () => {
      membership = await CompanyMembership.findOne({
        _id: req.params.membershipId,
        user: req.user._id,
        status: "invited",
      }).session(session);
      if (!membership) throw new ApiError(404, "Company invitation not found.");

      const company = await Company.findOne({
          _id: membership.company,
          moderationStatus: { $ne: "suspended" },
        }).session(session);
      const inviter = await CompanyMembership.findOne({
          company: membership.company,
          user: membership.invitedBy,
          status: "active",
        }).session(session);
      if (!company || !inviter || !membershipCan(inviter, "member:manage")) {
        throw new ApiError(409, "This company invitation is no longer valid.");
      }
      assertCompanyRoleAssignment(inviter, membership.role);

      membership.status = "active";
      membership.joinedAt = new Date();
      await membership.save({ session });
      await Recruiter.updateOne(
        { user: req.user._id },
        { $set: { company: membership.company, accountMode: "enterprise" } },
        { session }
      );
    });
  } finally {
    await session.endSession();
  }
  res.json({ success: true, message: "Company invitation accepted.", data: { membership } });
});

export const activateCompanyWorkspace = asyncHandler(async (req, res) => {
  const membership = await requireMembership(req.user._id, req.params.companyId);
  await Recruiter.updateOne({ user: req.user._id }, { $set: { company: membership.company } });
  res.json({ success: true, message: "Active company workspace changed.", data: { companyId: membership.company } });
});

export const updateCompanyMember = asyncHandler(async (req, res) => {
  const actor = await requireMembership(req.user._id, req.params.companyId, "member:manage");
  const membership = await CompanyMembership.findOne({ _id: req.params.membershipId, company: req.params.companyId });
  if (!membership) throw new ApiError(404, "Company member not found.");
  assertCompanyMemberManagement(actor, membership, req.body.role);
  if (membership.role === "owner" && actor.role !== "owner") throw new ApiError(403, "Only the company owner can change an owner membership.");

  if (req.body.role === "owner" && membership.role !== "owner") {
    if (actor.role !== "owner") {
      throw new ApiError(403, "Only the current company owner can transfer ownership.");
    }
    if (String(actor._id) === String(membership._id)) {
      throw new ApiError(400, "Choose another active company member for ownership transfer.");
    }
    if (membership.status !== "active" || (req.body.status && req.body.status !== "active")) {
      throw new ApiError(400, "Ownership can only be transferred to an active company member.");
    }

    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const currentOwner = await CompanyMembership.findOne({
          _id: actor._id,
          company: req.params.companyId,
          role: "owner",
          status: "active",
        }).session(session);
        const nextOwner = await CompanyMembership.findOne({
          _id: membership._id,
          company: req.params.companyId,
          status: "active",
        }).session(session);
        if (!currentOwner || !nextOwner) {
          throw new ApiError(409, "Company ownership changed. Refresh and try again.");
        }

        currentOwner.role = "admin";
        nextOwner.role = "owner";
        await currentOwner.save({ session });
        await nextOwner.save({ session });
      });
    } finally {
      await session.endSession();
    }

    const nextOwner = await CompanyMembership.findById(membership._id);
    return res.json({
      success: true,
      message: "Company ownership transferred successfully.",
      data: { membership: nextOwner },
    });
  }

  if (
    membership.role === "owner" &&
    ((req.body.role !== undefined && req.body.role !== "owner") ||
      (req.body.status !== undefined && req.body.status !== "active"))
  ) {
    throw new ApiError(
      409,
      "Transfer ownership to another active member before changing or removing the current owner."
    );
  }

  if (req.body.role !== undefined) {
    if (!COMPANY_ROLES.includes(req.body.role)) throw new ApiError(400, "Choose a valid company role.");
    membership.role = req.body.role;
  }
  if (req.body.status !== undefined) {
    if (!["active", "suspended", "removed"].includes(req.body.status)) throw new ApiError(400, "Choose a valid membership status.");
    membership.status = req.body.status;
  }
  const membershipUpdateSession = await mongoose.startSession();
  try {
    await membershipUpdateSession.withTransaction(async () => {
      await membership.save({ session: membershipUpdateSession });
      if (["suspended", "removed"].includes(membership.status)) {
        await Recruiter.updateOne(
          { user: membership.user, company: membership.company },
          { $unset: { company: "" }, $set: { accountMode: "normal" } },
          { session: membershipUpdateSession }
        );
      }
    });
  } finally {
    await membershipUpdateSession.endSession();
  }
  res.json({ success: true, message: "Company member updated.", data: { membership } });
});

export const listCompanyLocations = asyncHandler(async (req, res) => {
  await requireMembership(req.user._id, req.params.companyId, "job:view");
  const locations = await CompanyLocation.find({ company: req.params.companyId }).sort({ status: 1, name: 1 }).lean();
  res.json({ success: true, data: { locations } });
});

export const createCompanyLocation = asyncHandler(async (req, res) => {
  await requireMembership(req.user._id, req.params.companyId, "outlet:manage");
  if (!req.body.name || !req.body.address?.city) throw new ApiError(400, "Outlet name and city are required.");
  const location = await CompanyLocation.create({
    company: req.params.companyId,
    name: req.body.name,
    code: req.body.code,
    type: req.body.type,
    address: req.body.address,
    contact: req.body.contact,
    cuisines: req.body.cuisines,
    facilities: req.body.facilities,
    status: req.body.status || "active",
    createdBy: req.user._id,
  });
  res.status(201).json({ success: true, message: "Company outlet created.", data: { location } });
});

export const updateCompanyLocation = asyncHandler(async (req, res) => {
  await requireMembership(req.user._id, req.params.companyId, "outlet:manage");
  const allowed = ["name", "code", "type", "address", "contact", "cuisines", "facilities", "status"];
  const update = {};
  for (const key of allowed) if (req.body[key] !== undefined) update[key] = req.body[key];
  const location = await CompanyLocation.findOneAndUpdate({ _id: req.params.locationId, company: req.params.companyId }, { $set: update }, { returnDocument: "after", runValidators: true });
  if (!location) throw new ApiError(404, "Company outlet not found.");
  res.json({ success: true, message: "Company outlet updated.", data: { location } });
});
