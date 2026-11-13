import Application from "../../models/Application.js";
import JobAlert from "../../models/JobAlert.js";
import JobAlertQuota from "../../models/JobAlertQuota.js";

export const isJobNotifiable = (job) => {
  if (!job || job.status !== "active" || job.moderationStatus !== "approved" || job.isFilled) return false;
  const now = Date.now();
  if (job.expiresAt && new Date(job.expiresAt).getTime() <= now) return false;
  if (job.internshipDetails?.applicationDeadline && new Date(job.internshipDetails.applicationDeadline).getTime() <= now) return false;
  if (job.companyId === null || job.postedBy === null) return false;
  if (job.companyId && (job.companyId.moderationStatus === "suspended" || job.companyId.verification?.status === "suspended")) return false;
  if (job.postedBy && job.postedBy.status && job.postedBy.status !== "active") return false;
  return true;
};

export const hasApplied = async (candidateUser, job) => Boolean(await Application.exists({ candidateUser, job }));

const localParts = (date, timezone) => {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone || "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(date);
    return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  } catch {
    return localParts(date, "Asia/Kolkata");
  }
};

export const localDateKey = (date, timezone) => {
  const part = localParts(date, timezone);
  return `${part.year}-${part.month}-${part.day}`;
};

const isQuietHour = (hour, start, end) => start === end ? false : start < end ? hour >= start && hour < end : hour >= start || hour < end;

export const nextAllowedDeliveryAt = (from, timezone, config, forceNextDay = false) => {
  let candidate = new Date(from.getTime() + (forceNextDay ? 24 * 60 * 60 * 1000 : 0));
  const start = Number(config.quietHoursStart ?? 22);
  const end = Number(config.quietHoursEnd ?? 9);
  for (let index = 0; index < 192; index += 1) {
    const hour = Number(localParts(candidate, timezone).hour);
    if (!isQuietHour(hour, start, end)) return candidate;
    candidate = new Date(candidate.getTime() + 15 * 60 * 1000);
  }
  return candidate;
};

export const reserveDailyQuota = async ({ candidateUser, channel, timezone, limit }) => {
  if (limit <= 0) return false;
  const dateKey = localDateKey(new Date(), timezone);
  const field = channel === "whatsapp" ? "whatsappCount" : "emailCount";
  const filter = { candidateUser, dateKey, [field]: { $lt: limit } };
  let quota = await JobAlertQuota.findOneAndUpdate(filter, { $inc: { [field]: 1 } }, { returnDocument: "after" });
  if (quota) return true;
  try {
    await JobAlertQuota.create({ candidateUser, dateKey, [field]: 1, expiresAt: new Date(Date.now() + 8 * 86400000) });
    return true;
  } catch (error) {
    if (error?.code !== 11000) throw error;
    quota = await JobAlertQuota.findOneAndUpdate(filter, { $inc: { [field]: 1 } }, { returnDocument: "after" });
    return Boolean(quota);
  }
};

export const releaseDailyQuota = ({ candidateUser, channel, timezone }) => {
  const dateKey = localDateKey(new Date(), timezone);
  const field = channel === "whatsapp" ? "whatsappCount" : "emailCount";
  return JobAlertQuota.updateOne({ candidateUser, dateKey, [field]: { $gt: 0 } }, { $inc: { [field]: -1 } });
};

export const isTopRankedForToday = async (alert, limit, channel = "email") => {
  const queued = await JobAlert.find({ candidateUser: alert.candidateUser._id || alert.candidateUser, [`${channel}.status`]: { $in: ["queued", "failed"] } })
    .populate({ path: "job", populate: [{ path: "companyId", select: "moderationStatus verification.status" }, { path: "postedBy", select: "status" }] })
    .sort({ priorityScore: -1, matchScore: -1, createdAt: 1 })
    .limit(200);
  const eligible = queued.filter((item) => !item.engagement?.viewed && !item.engagement?.applied && !item.engagement?.saved && isJobNotifiable(item.job));
  return eligible.slice(0, limit).some((item) => String(item._id) === String(alert._id));
};
