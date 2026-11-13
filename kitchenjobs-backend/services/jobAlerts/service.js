import Candidate from "../../models/Candidate.js";
import Company from "../../models/Company.js";
import Job from "../../models/Job.js";
import JobAlert from "../../models/JobAlert.js";
import JobAlertConfig from "../../models/JobAlertConfig.js";
import Notification from "../../models/Notification.js";
import Recruiter from "../../models/Recruiter.js";
import { sendEmail } from "../../utils/sendEmail.js";
import { sendWhatsappJobAlert } from "../../utils/msg91.js";
import { evaluateJobMatch } from "./matchingEngine.js";
import { createTrackingToken } from "./trackingToken.js";
import { enqueueAlertEmail, enqueueWhatsappReminder } from "./queues.js";
import { hasApplied, isJobNotifiable, isTopRankedForToday, nextAllowedDeliveryAt, releaseDailyQuota, reserveDailyQuota } from "./deliveryPolicy.js";

export const getJobAlertConfig = async () => JobAlertConfig.findOneAndUpdate({ key: "default" }, { $setOnInsert: { key: "default" } }, { returnDocument: "after", upsert: true });
const publicApiBase = () => String(process.env.API_PUBLIC_URL || `${process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5000}`}/api/v1`).replace(/\/$/, "");
export const trackingUrlFor = (alertId) => `${publicApiBase()}/job-alerts/track/${createTrackingToken(alertId)}`;
export const unsubscribeUrlFor = (alertId) => `${publicApiBase()}/job-alerts/unsubscribe/${createTrackingToken(alertId)}`;
const isEngaged = (alert) => Boolean(alert.engagement?.viewed || alert.engagement?.applied || alert.engagement?.saved);
const escapeHtml = (value) => String(value || "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[character]);
const bounded = (value, min, max) => Math.max(min, Math.min(max, value));
const formatSalary = (salary = {}) => {
  const minimum = Number(salary.min || 0);
  const maximum = Number(salary.max || 0);
  const amount = minimum && maximum && minimum !== maximum
    ? `INR ${minimum.toLocaleString("en-IN")} - ${maximum.toLocaleString("en-IN")}`
    : `INR ${(maximum || minimum).toLocaleString("en-IN")}`;
  const period = ({ monthly: "month", yearly: "year", daily: "day", hourly: "hour" })[salary.period] || "month";
  return minimum || maximum ? `${amount} per ${period}` : "Salary disclosed in job details";
};
const formatLocation = (location = {}) => [location.city, location.state].filter(Boolean).join(", ") || "See job details";
const roleTokens = (job) => [...new Set(String(`${job.canonicalRoleName || ""} ${job.canonicalRoleKey || ""} ${job.title || ""} ${job.category || ""}`).toLowerCase().split(/[^a-z0-9]+/).filter((token) => token.length > 2))].slice(0, 12);
const claimChannel = (alertId, channel) => JobAlert.findOneAndUpdate(
  { _id: alertId, $or: [{ [`${channel}.status`]: { $in: ["queued", "failed", "not_queued"] } }, { [`${channel}.status`]: "processing", [`${channel}.processingAt`]: { $lte: new Date(Date.now() - 15 * 60000) } }] },
  { $set: { [`${channel}.status`]: "processing", [`${channel}.processingAt`]: new Date() } },
  { returnDocument: "after" }
);

const loadAlert = (alertId) => JobAlert.findById(alertId)
  .populate("candidate")
  .populate("candidateUser", "name email phone status isEmailVerified emailOtpVerified isPhoneVerified consents")
  .populate({ path: "job", populate: [{ path: "companyId", select: "moderationStatus verification.status" }, { path: "postedBy", select: "status" }] });

const deferEmail = async (alert, at) => {
  const delay = Math.max(1000, at.getTime() - Date.now());
  alert.nextEmailAttemptAt = at;
  alert.email.status = "queued";
  alert.email.processingAt = undefined;
  await alert.save();
  await enqueueAlertEmail(alert._id, delay);
};

const learningScoresForCategory = async (category, currentRoleTokens, maxBoost, ignoreAfterDays) => {
  if ((!category && !currentRoleTokens.length) || !maxBoost) return new Map();
  const ignoredBefore = new Date(Date.now() - Number(ignoreAfterDays || 7) * 86400000);
  const rows = await JobAlert.aggregate([
    { $match: { $and: [{ $or: [{ jobCategory: category }, { jobRoleTokens: { $in: currentRoleTokens } }] }, { "email.sentAt": { $exists: true } }, { $or: [{ "engagement.viewed": true }, { "engagement.applied": true }, { "engagement.saved": true }, { "email.sentAt": { $lte: ignoredBefore } }] }] } },
    { $group: { _id: "$candidateUser", total: { $sum: 1 }, engaged: { $sum: { $cond: [{ $or: ["$engagement.viewed", "$engagement.applied", "$engagement.saved"] }, 1, 0] } } } },
  ]);
  return new Map(rows.map((row) => {
    if (row.total < 2) return [String(row._id), 0];
    const engagementRate = row.engaged / row.total;
    return [String(row._id), Math.round(bounded((engagementRate - 0.25) * maxBoost * 2, -maxBoost, maxBoost) * 10) / 10];
  }));
};

export const processPublishedJob = async (jobId) => {
  const [job, config] = await Promise.all([Job.findById(jobId).lean(), getJobAlertConfig()]);
  if (!config.enabled || !isJobNotifiable(job)) return { matched: 0 };
  const currentRoleTokens = roleTokens(job);
  const [company, recruiter, learningScores] = await Promise.all([
    job.companyId ? Company.findById(job.companyId).select("verification.status moderationStatus").lean() : null,
    job.postedBy ? Recruiter.findOne({ user: job.postedBy }).select("verification.status plan.name plan.expiresAt").lean() : null,
    learningScoresForCategory(job.category, currentRoleTokens, config.learningBoostMax, config.learningIgnoreAfterDays),
  ]);
  if (job.companyId && !company) return { matched: 0 };
  const verified = company?.verification?.status === "verified" || recruiter?.verification?.status === "verified";
  const premium = recruiter?.plan?.name && String(recruiter.plan.name).toLowerCase() !== "free" && (!recruiter.plan.expiresAt || new Date(recruiter.plan.expiresAt) > new Date());
  const candidates = Candidate.find({ openToWork: true, "settings.jobAlerts": { $ne: false }, "jobPreferences.availabilityStatus": { $ne: "not_looking" } })
    .populate({ path: "user", match: { status: "active" }, select: "name email phone status isEmailVerified emailOtpVerified isPhoneVerified consents" }).lean().cursor({ batchSize: config.candidateBatchSize });
  let matched = 0;
  for await (const candidate of candidates) {
    if (!candidate.user) continue;
    const result = evaluateJobMatch(candidate, job, config.toObject());
    if (!result.eligible) continue;
    const learning = learningScores.get(String(candidate.user._id)) || 0;
    const priorityBreakdown = { match: result.score, verifiedEmployer: verified ? config.verifiedEmployerBoost : 0, premiumEmployer: premium ? config.premiumEmployerBoost : 0, learning };
    const priorityScore = Math.round(bounded(Object.values(priorityBreakdown).reduce((sum, value) => sum + Number(value || 0), 0), 0, 125) * 10) / 10;
    const emailAllowed = candidate.settings?.emailNotifications !== false && candidate.settings?.emailJobAlertsConsent === true;
    const whatsappAllowed = candidate.settings?.whatsappNotifications !== false &&
      candidate.settings?.whatsappJobAlertsConsent === true &&
      config.maxWhatsappReminders > 0 &&
      candidate.user.consents?.contactByPhoneAndEmail?.accepted === true &&
      candidate.user.consents?.jobAlertsAndNewsletter?.accepted === true &&
      Boolean(candidate.user.phone) &&
      (!config.requireVerifiedPhone || candidate.user.isPhoneVerified);
    let alert;
    let created = false;
    try {
      alert = await JobAlert.create({ candidate: candidate._id, candidateUser: candidate.user._id, job: job._id, jobCategory: job.category, jobType: job.jobType, jobRoleTokens: currentRoleTokens, matchScore: result.score, matchBreakdown: result.breakdown, priorityScore, priorityBreakdown, email: { status: emailAllowed ? "queued" : "skipped" }, whatsapp: { status: whatsappAllowed ? "queued" : "skipped" } });
      created = true;
    } catch (error) {
      if (error?.code !== 11000) throw error;
      alert = await JobAlert.findOne({ candidateUser: candidate.user._id, job: job._id });
    }
    if (!alert) continue;
    if (!alert.notification) {
      const notification = await Notification.create({ recipient: candidate.user._id, type: "job_alert", title: `${result.score}% match: ${job.title}`, message: `${job.company?.name || "A company"} is hiring in ${job.location?.city || "your preferred location"}.`, entityType: "job", entityId: job._id, actionUrl: trackingUrlFor(alert._id) });
      alert.notification = notification._id;
      await alert.save();
    }
    const cooldownAt = new Date(new Date(job.updatedAt || job.createdAt).getTime() + config.jobCooldownMinutes * 60000);
    const sendAt = nextAllowedDeliveryAt(cooldownAt > new Date() ? cooldownAt : new Date(), candidate.settings?.timezone, config);
    if (emailAllowed && ["queued", "failed"].includes(alert.email.status)) {
      await enqueueAlertEmail(alert._id, Math.max(0, sendAt.getTime() - Date.now()));
    }
    if (whatsappAllowed && ["queued", "failed", "not_queued"].includes(alert.whatsapp.status)) {
      alert.nextReminderAt = sendAt;
      await alert.save();
      await enqueueWhatsappReminder(alert._id, Math.max(0, sendAt.getTime() - Date.now()));
    }
    if (created) matched += 1;
  }
  return { matched };
};

export const processEmailAlert = async (alertId) => {
  const [alert, config] = await Promise.all([loadAlert(alertId), getJobAlertConfig()]);
  if (!alert || alert.email.status === "sent" || isEngaged(alert)) return;
  if (alert.email.status === "processing" && alert.email.processingAt && alert.email.processingAt > new Date(Date.now() - 15 * 60000)) return;
  if (!isJobNotifiable(alert.job) || await hasApplied(alert.candidateUser?._id, alert.job?._id)) { alert.status = "cancelled"; return alert.save(); }
  const settings = alert.candidate?.settings || {};
  const user = alert.candidateUser;
  if (!user || user.status !== "active" || (config.requireVerifiedEmail && !user.emailOtpVerified) || settings.emailNotifications === false || settings.emailJobAlertsConsent !== true || !user.email) { alert.email.status = "skipped"; alert.status = "completed"; return alert.save(); }
  const timezone = settings.timezone || "Asia/Kolkata";
  const cooldownAt = new Date(new Date(alert.job.updatedAt || alert.job.createdAt).getTime() + config.jobCooldownMinutes * 60000);
  const allowedAt = nextAllowedDeliveryAt(cooldownAt > new Date() ? cooldownAt : new Date(), timezone, config);
  if (allowedAt.getTime() > Date.now() + 1000) return deferEmail(alert, allowedAt);
  if (!await isTopRankedForToday(alert, config.dailyPriorityLimit)) return deferEmail(alert, nextAllowedDeliveryAt(new Date(), timezone, config, true));
  const dailyLimit = Math.min(config.maxEmailsPerCandidatePerDay, config.dailyPriorityLimit);
  if (!await reserveDailyQuota({ candidateUser: user._id, channel: "email", timezone, limit: dailyLimit })) return deferEmail(alert, nextAllowedDeliveryAt(new Date(), timezone, config, true));
  if (!await claimChannel(alert._id, "email")) { await releaseDailyQuota({ candidateUser: user._id, channel: "email", timezone }).catch(() => null); return; }
  const url = trackingUrlFor(alert._id);
  const unsubscribeUrl = unsubscribeUrlFor(alert._id);
  try {
    const result = await sendEmail({ to: user.email, subject: `${alert.matchScore}% job match: ${alert.job.title}`, html: `<div style="font-family:Arial,sans-serif;max-width:620px;margin:auto"><h2>${escapeHtml(alert.job.title)}</h2><p>Hi ${escapeHtml(user.name || "there")}, this role at <strong>${escapeHtml(alert.job.company?.name || "a hiring company")}</strong> matches your profile (${alert.matchScore}%).</p><p>${escapeHtml(alert.job.location?.city || "")} &middot; ${escapeHtml(String(alert.job.jobType).replaceAll("_", " "))}</p><a href="${url}" style="display:inline-block;background:#f97316;color:white;padding:12px 20px;border-radius:8px;text-decoration:none">View matched job</a><p style="margin-top:24px;font-size:12px;color:#6b7280">You received this because you opted in to job alerts. <a href="${unsubscribeUrl}">Unsubscribe from job-alert emails</a>.</p></div>`, tags: [{ name: "category", value: "job_alert" }], headers: { "List-Unsubscribe": `<${unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }, idempotencyKey: `job-alert-${alert._id}` });
    alert.email.status = "sent"; alert.email.processingAt = undefined; alert.email.sentAt = new Date(); alert.email.providerMessageId = result?.id || ""; alert.status = "email_sent"; alert.nextEmailAttemptAt = undefined;
    alert.nextReminderAt = undefined;
    await alert.save();
  } catch (error) {
    await releaseDailyQuota({ candidateUser: user._id, channel: "email", timezone }).catch(() => null);
    alert.email.status = "failed"; alert.email.processingAt = undefined; alert.email.error = error.message; alert.status = "failed"; await alert.save(); throw error;
  }
};

export const processWhatsappReminder = async (alertId) => {
  const [alert, config] = await Promise.all([loadAlert(alertId), getJobAlertConfig()]);
  if (!alert || isEngaged(alert) || alert.whatsapp.status === "sent" || alert.reminderCount >= config.maxWhatsappReminders) return;
  if (alert.whatsapp.status === "processing" && alert.whatsapp.processingAt && alert.whatsapp.processingAt > new Date(Date.now() - 15 * 60000)) return;
  if (!isJobNotifiable(alert.job) || await hasApplied(alert.candidateUser?._id, alert.job?._id)) { alert.status = "cancelled"; alert.nextReminderAt = undefined; return alert.save(); }
  const settings = alert.candidate?.settings || {};
  const user = alert.candidateUser;
  if (!user || user.status !== "active" || (config.requireVerifiedPhone && !user.isPhoneVerified) || settings.whatsappNotifications === false || settings.whatsappJobAlertsConsent !== true || user.consents?.contactByPhoneAndEmail?.accepted !== true || user.consents?.jobAlertsAndNewsletter?.accepted !== true || !user.phone) { alert.whatsapp.status = "skipped"; alert.status = "completed"; return alert.save(); }
  const timezone = settings.timezone || "Asia/Kolkata";
  const allowedAt = nextAllowedDeliveryAt(new Date(), timezone, config);
  if (allowedAt.getTime() > Date.now() + 1000) { alert.nextReminderAt = allowedAt; await alert.save(); return enqueueWhatsappReminder(alert._id, allowedAt.getTime() - Date.now()); }
  if (!await isTopRankedForToday(alert, config.dailyPriorityLimit, "whatsapp")) {
    const tomorrow = nextAllowedDeliveryAt(new Date(), timezone, config, true); alert.nextReminderAt = tomorrow; await alert.save(); return enqueueWhatsappReminder(alert._id, tomorrow.getTime() - Date.now());
  }
  if (!await reserveDailyQuota({ candidateUser: user._id, channel: "whatsapp", timezone, limit: config.maxWhatsappPerCandidatePerDay })) {
    const tomorrow = nextAllowedDeliveryAt(new Date(), timezone, config, true); alert.nextReminderAt = tomorrow; await alert.save(); return enqueueWhatsappReminder(alert._id, tomorrow.getTime() - Date.now());
  }
  if (!await claimChannel(alert._id, "whatsapp")) { await releaseDailyQuota({ candidateUser: user._id, channel: "whatsapp", timezone }).catch(() => null); return; }
  try {
    const result = await sendWhatsappJobAlert({ phone: user.phone, recipientUser: user._id, candidateName: user.name || "Candidate", jobTitle: alert.job.title, location: formatLocation(alert.job.location), salary: formatSalary(alert.job.salary), companyName: alert.job.company?.name || "Hiring company", trackingUrl: trackingUrlFor(alert._id) });
    alert.whatsapp.status = "sent"; alert.whatsapp.processingAt = undefined; alert.whatsapp.sentAt = new Date(); alert.whatsapp.providerMessageId = result.providerMessageId; alert.reminderCount += 1; alert.status = "reminded"; alert.nextReminderAt = undefined; await alert.save();
  } catch (error) { alert.whatsapp.status = "failed"; alert.whatsapp.processingAt = undefined; alert.whatsapp.error = error.message; await alert.save(); throw error; }
};

export const markJobEngagement = async ({ candidateUser, job, type }) => {
  const field = type === "applied" ? "applied" : type === "saved" ? "saved" : "viewed";
  const now = new Date();
  return JobAlert.findOneAndUpdate({ candidateUser, job }, { $set: { [`engagement.${field}`]: true, [`engagement.${field}At`]: now, status: "engaged", nextReminderAt: null } }, { returnDocument: "after" });
};
