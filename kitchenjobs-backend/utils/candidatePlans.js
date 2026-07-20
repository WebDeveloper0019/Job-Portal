import ApiError from "./ApiError.js";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";
import timezone from "dayjs/plugin/timezone.js";

dayjs.extend(utc);
dayjs.extend(timezone);

export const CANDIDATE_PLAN_CATALOG = Object.freeze({
  free: {
    key: "free", name: "Free", monthlyAmount: 0, yearlyAmount: 0,
    entitlements: { applicationsPerDay: 25, resumeUpload: true, resumeTemplateIds: ["classic", "compact"], resumePdfPrintsPerMonth: 0, aiRequestsPerMonth: 0, aiResumeBuilder: false, atsResumeScore: false, resumeRewrite: false, coverLetterGenerator: false, interviewPrepAi: false, careerGuidanceAi: false, priorityApplications: false, premiumProfileBadge: false },
  },
  pro: {
    key: "pro", name: "Pro", monthlyAmount: 19900, yearlyAmount: 149900,
    entitlements: { applicationsPerDay: 100, resumeUpload: true, resumeTemplateIds: ["classic", "compact", "modern"], resumePdfPrintsPerMonth: 5, aiRequestsPerMonth: 20, aiResumeBuilder: true, atsResumeScore: true, resumeRewrite: true, coverLetterGenerator: false, interviewPrepAi: false, careerGuidanceAi: false, priorityApplications: true, premiumProfileBadge: false },
  },
  premium: {
    key: "premium", name: "Premium", monthlyAmount: 49900, yearlyAmount: 499900,
    entitlements: { applicationsPerDay: null, resumeUpload: true, resumeTemplateIds: ["classic", "compact", "modern", "minimal"], resumePdfPrintsPerMonth: 20, aiRequestsPerMonth: 100, aiResumeBuilder: true, atsResumeScore: true, resumeRewrite: true, coverLetterGenerator: true, interviewPrepAi: true, careerGuidanceAi: true, priorityApplications: true, premiumProfileBadge: true },
  },
});

export const normalizeCandidatePlanKey = (value) => {
  const key = String(value || "free").trim().toLowerCase();
  return CANDIDATE_PLAN_CATALOG[key] ? key : "free";
};

export const getActiveCandidatePlan = (plan = {}) => {
  const expired = plan.expiresAt && new Date(plan.expiresAt).getTime() <= Date.now();
  const key = expired ? "free" : normalizeCandidatePlanKey(plan.name);
  return { ...CANDIDATE_PLAN_CATALOG[key], billingCycle: key === "free" ? "free" : plan.billingCycle, startedAt: plan.startedAt, expiresAt: expired ? null : plan.expiresAt };
};

export const quoteCandidatePlan = (planKey, billingCycle, catalogPlan) => {
  const key = normalizeCandidatePlanKey(planKey);
  if (key === "free" || !["monthly", "yearly"].includes(billingCycle)) {
    throw new ApiError(400, "Select a paid candidate plan and billing cycle.");
  }
  const plan = catalogPlan || CANDIDATE_PLAN_CATALOG[key];
  const amount = plan.amount ?? (billingCycle === "yearly" ? plan.yearlyAmount : plan.monthlyAmount);
  return { ...plan, billingCycle, amount, currency: "inr" };
};

export const getCandidateApplicationPeriodStart = (plan = {}) => {
  const now = new Date();
  const parsedStart = plan.startedAt ? new Date(plan.startedAt) : null;
  if (!parsedStart || !Number.isFinite(parsedStart.getTime()) || parsedStart > now) {
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }
  const addMonths = (anchor, count) => {
    const firstOfTarget = new Date(anchor.getFullYear(), anchor.getMonth() + count, 1, anchor.getHours(), anchor.getMinutes(), anchor.getSeconds(), anchor.getMilliseconds());
    const lastDay = new Date(firstOfTarget.getFullYear(), firstOfTarget.getMonth() + 1, 0).getDate();
    firstOfTarget.setDate(Math.min(anchor.getDate(), lastDay));
    return firstOfTarget;
  };
  let periodStart = new Date(parsedStart);
  for (let month = 1; month <= 12; month += 1) {
    const next = addMonths(parsedStart, month);
    if (next > now) break;
    periodStart = next;
  }
  return periodStart;
};

const candidateApplicationTimezone = () => {
  const configured = String(process.env.CANDIDATE_APPLICATION_TIMEZONE || "Asia/Kolkata").trim();
  try {
    new Intl.DateTimeFormat("en", { timeZone: configured }).format();
    return configured;
  } catch {
    return "Asia/Kolkata";
  }
};

export const getCandidateApplicationDayWindow = (now = new Date()) => {
  const timeZone = candidateApplicationTimezone();
  const localStart = dayjs(now).tz(timeZone).startOf("day");
  return {
    start: localStart.toDate(),
    resetsAt: localStart.add(1, "day").toDate(),
    timeZone,
  };
};

export const isCandidateResumeTemplateAllowed = (plan, templateId) =>
  getActiveCandidatePlan(plan).entitlements.resumeTemplateIds.includes(
    String(templateId || "").trim().toLowerCase()
  );

export const getCandidateResumePrintAllowance = (candidate = {}) => {
  const activePlan = getActiveCandidatePlan(candidate.plan);
  const limit = Number(activePlan.entitlements.resumePdfPrintsPerMonth || 0);
  const periodStart = getCandidateApplicationPeriodStart(candidate.plan);
  const storedPeriod = candidate.resumePrintUsage?.periodStart
    ? new Date(candidate.resumePrintUsage.periodStart)
    : null;
  const samePeriod = storedPeriod && storedPeriod.getTime() === periodStart.getTime();
  const used = samePeriod ? Number(candidate.resumePrintUsage?.count || 0) : 0;

  return {
    limit,
    used,
    remaining: Math.max(0, limit - used),
    periodStart,
  };
};

export const assertCandidateFeature = (candidate, feature, message) => {
  const active = getActiveCandidatePlan(candidate?.plan);
  if (!active.entitlements[feature]) throw new ApiError(403, message || `Upgrade your candidate plan to use ${feature}.`, { code: "CANDIDATE_PLAN_UPGRADE_REQUIRED", details: { plan: active.key, feature } });
  return active;
};
