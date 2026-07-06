import ApiError from "./ApiError.js";

export const RECRUITER_PLAN_CATALOG = Object.freeze({
  free: {
    name: "Free",
    activeJobLimit: 1,
    featuredJobCredits: 0,
    jobDurationDays: 15,
    interviewCredits: 0,
    candidateUnlocks: 0,
    aiCredits: 0,
    endorsementCredits: 0,
    analyticsLevel: "basic",
  },
  starter: {
    name: "Starter",
    activeJobLimit: 5,
    featuredJobCredits: 1,
    jobDurationDays: 30,
    interviewCredits: 3,
    candidateUnlocks: 25,
    aiCredits: 0,
    endorsementCredits: 0,
    analyticsLevel: "basic",
  },
  growth: {
    name: "Growth",
    activeJobLimit: 20,
    featuredJobCredits: 5,
    jobDurationDays: 45,
    interviewCredits: 10,
    candidateUnlocks: 200,
    aiCredits: 1000,
    endorsementCredits: 5,
    analyticsLevel: "advanced",
  },
  professional: {
    name: "Professional",
    activeJobLimit: 50,
    featuredJobCredits: Number.POSITIVE_INFINITY,
    jobDurationDays: 365,
    interviewCredits: Number.POSITIVE_INFINITY,
    candidateUnlocks: Number.POSITIVE_INFINITY,
    aiCredits: Number.POSITIVE_INFINITY,
    endorsementCredits: 20,
    analyticsLevel: "advanced",
  },
  enterprise: {
    name: "Enterprise",
    activeJobLimit: Number.POSITIVE_INFINITY,
    featuredJobCredits: Number.POSITIVE_INFINITY,
    jobDurationDays: 365,
    interviewCredits: Number.POSITIVE_INFINITY,
    candidateUnlocks: Number.POSITIVE_INFINITY,
    aiCredits: Number.POSITIVE_INFINITY,
    endorsementCredits: Number.POSITIVE_INFINITY,
    analyticsLevel: "enterprise",
  },
});

export const RECRUITER_BILLING_PLANS = Object.freeze({
  starter: {
    key: "starter",
    name: "Starter",
    amountInPaise: 99900,
    currency: "inr",
    interval: "one_time",
  },
  growth: {
    key: "growth",
    name: "Growth",
    amountInPaise: 299900,
    currency: "inr",
    interval: "one_time",
  },
  professional: {
    key: "professional",
    name: "Professional",
    amountInPaise: 2999900,
    currency: "inr",
    interval: "one_time",
  },
});

const normalizePlanKey = (planName = "Free") =>
  String(planName || "Free").trim().toLowerCase().replace(/\s+/g, "_");

const safeNumber = (value, fallback = 0) => {
  if (value === Number.POSITIVE_INFINITY) return value;
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : fallback;
};

export const normalizeRecruiterPlanKey = normalizePlanKey;

export const getRecruiterBillingPlan = (planKey) => {
  const normalizedKey = normalizePlanKey(planKey);
  return RECRUITER_BILLING_PLANS[normalizedKey] || null;
};

const storedCreditValue = (value, fallback = 0) => {
  if (value === Number.POSITIVE_INFINITY) return 999999;
  return safeNumber(value, fallback);
};

export const buildRecruiterPlanSnapshot = (planKey) => {
  const normalizedKey = normalizePlanKey(planKey);
  const catalogPlan = RECRUITER_PLAN_CATALOG[normalizedKey];

  if (!catalogPlan || normalizedKey === "free" || normalizedKey === "enterprise") {
    throw new ApiError(400, "This recruiter plan is not available for online checkout.");
  }

  return {
    name: catalogPlan.name,
    availableJobCredits: storedCreditValue(
      catalogPlan.activeJobLimit,
      RECRUITER_PLAN_CATALOG.free.activeJobLimit
    ),
    activeJobLimit: storedCreditValue(
      catalogPlan.activeJobLimit,
      RECRUITER_PLAN_CATALOG.free.activeJobLimit
    ),
    featuredJobCredits: storedCreditValue(catalogPlan.featuredJobCredits, 0),
    candidateUnlocks: storedCreditValue(catalogPlan.candidateUnlocks, 0),
    aiCredits: storedCreditValue(catalogPlan.aiCredits, 0),
    endorsementCredits: storedCreditValue(catalogPlan.endorsementCredits, 0),
    interviewCredits: storedCreditValue(catalogPlan.interviewCredits, 0),
    jobDurationDays: storedCreditValue(catalogPlan.jobDurationDays, 15),
    analyticsLevel: catalogPlan.analyticsLevel,
    expiresAt: new Date(Date.now() + catalogPlan.jobDurationDays * 24 * 60 * 60 * 1000),
  };
};

export const getRecruiterPlanEntitlements = (plan = {}) => {
  const catalogPlan =
    RECRUITER_PLAN_CATALOG[normalizePlanKey(plan.name)] ||
    RECRUITER_PLAN_CATALOG.free;

  return {
    ...catalogPlan,
    name: plan.name || catalogPlan.name,
    activeJobLimit: safeNumber(plan.activeJobLimit, catalogPlan.activeJobLimit),
    featuredJobCredits: safeNumber(
      plan.featuredJobCredits,
      catalogPlan.featuredJobCredits
    ),
    jobDurationDays: safeNumber(plan.jobDurationDays, catalogPlan.jobDurationDays),
    interviewCredits:
      catalogPlan.interviewCredits === Number.POSITIVE_INFINITY
        ? Number.POSITIVE_INFINITY
        : safeNumber(plan.interviewCredits, catalogPlan.interviewCredits),
    candidateUnlocks: safeNumber(plan.candidateUnlocks, catalogPlan.candidateUnlocks),
    aiCredits: safeNumber(plan.aiCredits, catalogPlan.aiCredits),
    endorsementCredits: safeNumber(
      plan.endorsementCredits,
      catalogPlan.endorsementCredits
    ),
    analyticsLevel: plan.analyticsLevel || catalogPlan.analyticsLevel,
  };
};

export const assertRecruiterCanPublishJob = ({
  recruiter,
  activeJobsCount = 0,
}) => {
  if (recruiter.verification?.status !== "verified") {
    throw new ApiError(403, "Complete company verification before publishing jobs.");
  }

  const plan = recruiter.plan || {};
  const entitlements = getRecruiterPlanEntitlements(plan);
  const availableJobCredits = safeNumber(plan.availableJobCredits, 0);

  if (activeJobsCount >= entitlements.activeJobLimit) {
    throw new ApiError(
      403,
      `Your ${entitlements.name} plan allows ${entitlements.activeJobLimit} active job post${entitlements.activeJobLimit === 1 ? "" : "s"}. Upgrade your plan to publish more jobs.`
    );
  }

  if (availableJobCredits <= 0) {
    throw new ApiError(
      402,
      "You do not have job posting credits left. Buy or upgrade a recruiter plan to publish this job."
    );
  }

  return {
    entitlements,
    availableJobCredits,
  };
};

export const assertRecruiterCanScheduleInterview = (recruiter) => {
  const plan = recruiter?.plan || {};
  const entitlements = getRecruiterPlanEntitlements(plan);

  if (entitlements.interviewCredits === Number.POSITIVE_INFINITY) {
    return { entitlements, availableInterviewCredits: Number.POSITIVE_INFINITY };
  }

  const availableInterviewCredits = safeNumber(plan.interviewCredits, 0);

  if (availableInterviewCredits <= 0) {
    throw new ApiError(
      402,
      "You do not have interview scheduling credits left. Upgrade your recruiter plan to schedule more interviews."
    );
  }

  return {
    entitlements,
    availableInterviewCredits,
  };
};
