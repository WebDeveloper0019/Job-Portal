import Candidate from "../models/Candidate.js";
import ApiError from "./ApiError.js";
import {
  getActiveCandidatePlan,
  getCandidateApplicationDayWindow,
  getCandidateApplicationPeriodStart,
} from "./candidatePlans.js";

const positiveInteger = (value, fallback) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

export const FREE_RESUME_DOWNLOADS_PER_DAY = positiveInteger(
  process.env.FREE_RESUME_DOWNLOADS_PER_DAY,
  1
);
export const getResumeDayKey = (now = new Date()) => {
  const { timeZone, resetsAt } = getCandidateApplicationDayWindow(now);
  const dayKey = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return { dayKey, timeZone, resetsAt };
};

export const getResumeUsage = (candidate, now = new Date()) => {
  const { dayKey, timeZone, resetsAt } = getResumeDayKey(now);
  const current = candidate?.resumeDailyUsage?.dayKey === dayKey;
  const activePlan = getActiveCandidatePlan(candidate?.plan);
  const free = activePlan.key === "free";
  const pdfDownloads = current ? Number(candidate?.resumeDailyUsage?.pdfDownloads || 0) : 0;
  const aiLimit = Number(activePlan.entitlements.aiRequestsPerMonth || 0);
  const aiPeriodStart = getCandidateApplicationPeriodStart(candidate?.plan);
  const aiUsageIsCurrent =
    candidate?.aiUsage?.periodStart &&
    new Date(candidate.aiUsage.periodStart).getTime() === aiPeriodStart.getTime();
  const aiGenerations = aiUsageIsCurrent ? Number(candidate?.aiUsage?.total || 0) : 0;
  return {
    dayKey,
    timeZone,
    resetsAt,
    plan: activePlan.key,
    pdf: {
      limit: free ? FREE_RESUME_DOWNLOADS_PER_DAY : null,
      used: pdfDownloads,
      remaining: free ? Math.max(0, FREE_RESUME_DOWNLOADS_PER_DAY - pdfDownloads) : null,
    },
    ai: {
      limit: aiLimit,
      used: aiGenerations,
      remaining: Math.max(0, aiLimit - aiGenerations),
      periodStart: aiPeriodStart,
    },
  };
};

export const consumeResumeUsage = async (candidate, type, now = new Date()) => {
  if (type !== "pdf") {
    throw new Error("Resume daily usage only supports PDF downloads.");
  }
  const field = type === "pdf" ? "pdfDownloads" : "aiGenerations";
  const usage = getResumeUsage(candidate, now);
  const allowance = usage[type];
  if (allowance.limit === null) return getResumeUsage(candidate, now);
  if (allowance.remaining <= 0) {
    throw new ApiError(429, type === "pdf" ? "Daily resume download limit reached." : "Daily AI resume generation limit reached.", {
      code: type === "pdf" ? "RESUME_DOWNLOAD_DAILY_LIMIT_REACHED" : "RESUME_AI_DAILY_LIMIT_REACHED",
      details: { ...allowance, resetsAt: usage.resetsAt },
    });
  }

  const updated = await Candidate.findOneAndUpdate(
    {
      _id: candidate._id,
      $or: [
        { "resumeDailyUsage.dayKey": usage.dayKey, [`resumeDailyUsage.${field}`]: { $lt: allowance.limit } },
        { "resumeDailyUsage.dayKey": { $ne: usage.dayKey } },
      ],
    },
    candidate.resumeDailyUsage?.dayKey === usage.dayKey
      ? { $inc: { [`resumeDailyUsage.${field}`]: 1 } }
      : { $set: { resumeDailyUsage: { dayKey: usage.dayKey, pdfDownloads: type === "pdf" ? 1 : 0, aiGenerations: type === "ai" ? 1 : 0 } } },
    { returnDocument: "after" }
  );
  if (!updated) {
    throw new ApiError(429, type === "pdf" ? "Daily resume download limit reached." : "Daily AI resume generation limit reached.");
  }
  return getResumeUsage(updated, now);
};
