import slugify from "slugify";
import Company from "../models/Company.js";
import CompanyLocation from "../models/CompanyLocation.js";
import CompanyMembership from "../models/CompanyMembership.js";
import { prepareCompanyTranslations } from "../services/companyTranslations/service.js";

const clean = (value) => String(value || "").trim();

const completionForCompany = (company) => {
  let score = 0;
  if (clean(company.name)) score += 15;
  if (clean(company.legalName)) score += 10;
  if (clean(company.description)) score += 15;
  if (clean(company.industry)) score += 5;
  if (clean(company.website)) score += 10;
  if (clean(company.logo?.url)) score += 10;
  if (clean(company.headquarters?.city)) score += 10;
  if (clean(company.headquarters?.state)) score += 5;
  if (clean(company.verification?.registrationNumber || company.verification?.gstin)) score += 10;
  if (Object.values(company.socialLinks || {}).some(clean)) score += 5;
  if ((company.benefits || []).length) score += 5;
  return Math.min(score, 100);
};

const uniqueCompanySlug = async (name, excludeId) => {
  const base = slugify(name || "company", { lower: true, strict: true, trim: true }) || "company";
  let slug = base;
  let suffix = 1;
  while (await Company.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) {
    suffix += 1;
    slug = `${base}-${suffix}`;
  }
  return slug;
};

export const syncCompanyFromRecruiter = async (recruiter, user) => {
  const userId = user?._id || recruiter.user?._id || recruiter.user;
  const verification = recruiter.verification || {};
  const gstLookup = verification.gstLookup || {};
  const name = clean(recruiter.companyName || verification.companyName || gstLookup.tradeName || gstLookup.legalName || user?.name || recruiter.user?.name || "KitchenJobs Employer");
  let company = recruiter.company
    ? await Company.findById(recruiter.company)
    : await Company.findOne({ legacyRecruiter: recruiter._id });

  if (company?.legacyRecruiter && String(company.legacyRecruiter) !== String(recruiter._id)) {
    await CompanyMembership.updateOne(
      { company: company._id, user: userId, status: { $ne: "removed" } },
      { $setOnInsert: { role: "recruiter", status: "active", joinedAt: new Date() } },
      { upsert: false }
    );
    return company;
  }

  const mappedStatus = verification.status === "pending" ? "pending_review" : (verification.status || "not_started");
  const update = {
    name,
    legalName: clean(verification.companyLegalName || gstLookup.legalName),
    description: clean(recruiter.description),
    industry: clean(recruiter.industry) || "Hospitality",
    businessType: recruiter.businessType || "other",
    accountMode: recruiter.accountMode || "normal",
    logo: recruiter.companyLogo || {},
    website: clean(recruiter.website || verification.website),
    socialLinks: recruiter.socialLinks || verification.socialLinks || {},
    headquarters: {
      ...(recruiter.address?.toObject?.() || recruiter.address || verification.address?.toObject?.() || verification.address || {}),
    },
    verification: {
      status: mappedStatus,
      method: verification.verificationMethod || "manual",
      gstin: clean(gstLookup.gstin),
      registrationNumber: clean(verification.registrationNumber || gstLookup.gstin),
      verifiedAt: verification.verifiedAt,
      rejectionReason: verification.rejectionReason,
      sourceRecruiter: recruiter._id,
    },
    visibility: mappedStatus === "verified" ? "public" : "draft",
    moderationStatus: mappedStatus === "verified" ? "approved" : "pending",
    createdBy: userId,
    legacyRecruiter: recruiter._id,
  };

  if (!company) {
    company = new Company({ ...update, slug: await uniqueCompanySlug(name) });
  } else {
    Object.assign(company, update);
    if (!company.slug || company.isModified("name")) company.slug = await uniqueCompanySlug(name, company._id);
  }
  company.profileCompletion = completionForCompany(company);
  await company.save();
  void prepareCompanyTranslations(company._id).catch((error) => console.error("[company-translation] enqueue failed:", error.message));

  if (!recruiter.company || String(recruiter.company) !== String(company._id)) {
    recruiter.company = company._id;
    await recruiter.save();
  }

  await CompanyMembership.findOneAndUpdate(
    { company: company._id, user: userId },
    { $setOnInsert: { role: "owner", status: "active", joinedAt: new Date() } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );

  if (company.headquarters?.city) {
    await CompanyLocation.findOneAndUpdate(
      { company: company._id, code: "HQ" },
      {
        $setOnInsert: { name: `${company.name} Head Office`, type: "head_office", createdBy: userId },
        $set: { address: company.headquarters, status: "active" },
      },
      { upsert: true, setDefaultsOnInsert: true }
    );
  }

  return company;
};

export const getActiveCompanyMembership = (userId, companyId) => CompanyMembership.findOne({
  user: userId,
  company: companyId,
  status: "active",
});

export const COMPANY_ROLE_PERMISSIONS = Object.freeze({
  owner: ["*"],
  admin: ["company:update", "member:manage", "outlet:manage", "job:view", "job:manage", "application:view", "application:manage", "candidate:search", "candidate:manage", "billing:view"],
  hr_admin: ["member:manage", "outlet:manage", "job:view", "job:manage", "application:view", "application:manage", "candidate:search", "candidate:manage"],
  recruiter: ["job:view", "job:manage", "application:view", "application:manage", "candidate:search", "candidate:manage"],
  hiring_manager: ["job:view", "application:view", "application:manage"],
  interviewer: ["job:view", "application:view", "interview:feedback"],
  billing: ["billing:view", "billing:manage"],
  viewer: ["job:view", "application:view", "billing:view"],
});

export const membershipCan = (membership, permission) => {
  const permissions = COMPANY_ROLE_PERMISSIONS[membership?.role] || [];
  return permissions.includes("*") || permissions.includes(permission);
};

export const membershipCanAny = (membership, permissions = []) =>
  (Array.isArray(permissions) ? permissions : [permissions])
    .some((permission) => membershipCan(membership, permission));

export const membershipOutletIds = (membership) =>
  (membership?.outletScope || [])
    .map((outletId) => String(outletId || "").trim())
    .filter(Boolean);

export const membershipCanAccessJob = (
  membership,
  job,
  permissions = "job:view"
) => {
  if (!membership || membership.status !== "active" || !job?.companyId) return false;
  if (String(membership.company) !== String(job.companyId)) return false;
  if (!membershipCanAny(membership, permissions)) return false;

  const outletIds = membershipOutletIds(membership);
  if (!outletIds.length) return true;
  return Boolean(job.outletId) && outletIds.includes(String(job.outletId));
};

export const buildCompanyJobAccessFilter = (
  membership,
  companyId,
  permissions = "job:view"
) => {
  if (
    !membership ||
    membership.status !== "active" ||
    String(membership.company) !== String(companyId) ||
    !membershipCanAny(membership, permissions)
  ) {
    return { _id: null };
  }

  const outletIds = membershipOutletIds(membership);
  return {
    companyId,
    ...(outletIds.length ? { outletId: { $in: outletIds } } : {}),
  };
};

export const refreshCompanyActiveJobs = async (companyId) => {
  if (!companyId) return 0;
  const Job = (await import("../models/Job.js")).default;
  const count = await Job.countDocuments({
    companyId,
    status: "active",
    moderationStatus: "approved",
    $or: [{ expiresAt: { $gt: new Date() } }, { expiresAt: { $exists: false } }, { expiresAt: null }],
  });
  await Company.updateOne({ _id: companyId }, { $set: { "metrics.activeJobsCount": count } });
  return count;
};
