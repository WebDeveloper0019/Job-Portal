import mongoose from "mongoose";
import Candidate from "../models/Candidate.js";
import JobAlert from "../models/JobAlert.js";
import JobAlertConfig from "../models/JobAlertConfig.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { getSafePagination } from "../utils/querySafety.js";
import { verifyTrackingToken } from "../services/jobAlerts/trackingToken.js";
import { markJobEngagement, getJobAlertConfig } from "../services/jobAlerts/service.js";

export const trackJobAlertClick = asyncHandler(async (req, res) => {
  const alertId = verifyTrackingToken(req.params.token);
  const fallback = `${process.env.CLIENT_URL || "http://localhost:3000"}/jobs`;
  if (!alertId || !mongoose.isValidObjectId(alertId)) return res.redirect(302, fallback);
  const alert = await JobAlert.findById(alertId).populate("job", "slug publicId jobType status moderationStatus expiresAt");
  if (!alert?.job) return res.redirect(302, fallback);
  await markJobEngagement({ candidateUser: alert.candidateUser, job: alert.job._id, type: "viewed" });
  const section = alert.job.jobType === "internship" ? "internships" : "jobs";
  return res.redirect(302, `${process.env.CLIENT_URL || "http://localhost:3000"}/${section}/${alert.job.slug}`);
});

export const unsubscribeJobAlertEmail = asyncHandler(async (req, res) => {
  const alertId = verifyTrackingToken(req.params.token);
  if (!alertId || !mongoose.isValidObjectId(alertId)) throw new ApiError(400, "This unsubscribe link is invalid.");
  const alert = await JobAlert.findById(alertId).select("candidate");
  if (!alert) throw new ApiError(404, "This job alert no longer exists.");
  await Candidate.updateOne({ _id: alert.candidate }, { $set: { "settings.emailJobAlertsConsent": false }, $unset: { "settings.emailJobAlertsConsentedAt": 1 } });
  res.type("html").send("<main style='font-family:Arial,sans-serif;max-width:560px;margin:80px auto;padding:24px'><h1>Job-alert emails disabled</h1><p>You will no longer receive job-alert emails. You can opt in again from Candidate Settings.</p></main>");
});

export const markJobAlertViewed = asyncHandler(async (req, res) => {
  await markJobEngagement({ candidateUser: req.user._id, job: req.params.jobId, type: "viewed" });
  res.json({ success: true });
});

export const getCandidateJobAlerts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  const filter = { candidateUser: req.user._id };
  if (req.query.status && req.query.status !== "all") filter.status = req.query.status;
  const [alerts, total] = await Promise.all([
    JobAlert.find(filter).populate("job", "title slug publicId jobType company location status expiresAt").populate("notification", "isRead readAt").sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    JobAlert.countDocuments(filter),
  ]);
  res.json({ success: true, data: { alerts, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } } });
});

export const getCandidateJobAlertPreferences = asyncHandler(async (req, res) => {
  const candidate = await Candidate.findOne({ user: req.user._id }).select("settings jobPreferences").lean();
  if (!candidate) throw new ApiError(404, "Candidate profile not found.");
  res.json({ success: true, data: { settings: candidate.settings, jobPreferences: candidate.jobPreferences } });
});

export const updateCandidateJobAlertPreferences = asyncHandler(async (req, res) => {
  const allowed = ["emailNotifications", "whatsappNotifications", "jobAlerts", "jobAlertReminderHours", "emailJobAlertsConsent", "whatsappJobAlertsConsent", "timezone"];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] === undefined) continue;
    if (key === "jobAlertReminderHours") updates[`settings.${key}`] = Math.max(1, Math.min(720, Number(req.body[key]) || 24));
    else if (key === "timezone") {
      const timezone = String(req.body[key] || "Asia/Kolkata");
      try { new Intl.DateTimeFormat("en", { timeZone: timezone }).format(); } catch { throw new ApiError(400, "Select a valid timezone."); }
      updates[`settings.${key}`] = timezone;
    } else updates[`settings.${key}`] = Boolean(req.body[key]);
  }
  if (req.body.emailJobAlertsConsent === true) updates["settings.emailJobAlertsConsentedAt"] = new Date();
  if (req.body.emailJobAlertsConsent === false) updates["settings.emailJobAlertsConsentedAt"] = null;
  if (req.body.whatsappJobAlertsConsent === true) updates["settings.whatsappJobAlertsConsentedAt"] = new Date();
  if (req.body.whatsappJobAlertsConsent === false) updates["settings.whatsappJobAlertsConsentedAt"] = null;
  if (req.body.jobTypes !== undefined) {
    if (!Array.isArray(req.body.jobTypes)) throw new ApiError(400, "Employment types must be an array.");
    const permitted = new Set(["full_time", "part_time", "internship", "contract", "freelance", "temporary"]);
    const jobTypes = [...new Set(req.body.jobTypes.map(String))];
    if (jobTypes.some((type) => !permitted.has(type))) throw new ApiError(400, "One or more employment types are invalid.");
    updates["jobPreferences.jobTypes"] = jobTypes;
  }
  const candidate = await Candidate.findOneAndUpdate({ user: req.user._id }, { $set: updates }, { returnDocument: "after", runValidators: true }).select("settings");
  if (!candidate) throw new ApiError(404, "Candidate profile not found.");
  res.json({ success: true, message: "Job alert preferences updated.", data: { settings: candidate.settings } });
});

export const getAdminJobAlertAnalytics = asyncHandler(async (req, res) => {
  const [total, emailSent, emailDelivered, whatsappSent, viewed, applied, saved, reminderEngaged, history] = await Promise.all([
    JobAlert.countDocuments(), JobAlert.countDocuments({ "email.status": "sent" }), JobAlert.countDocuments({ "email.status": "delivered" }), JobAlert.countDocuments({ "whatsapp.status": "sent" }), JobAlert.countDocuments({ "engagement.viewed": true }), JobAlert.countDocuments({ "engagement.applied": true }), JobAlert.countDocuments({ "engagement.saved": true }),
    JobAlert.countDocuments({ "whatsapp.status": "sent", $or: [{ "engagement.viewed": true }, { "engagement.applied": true }, { "engagement.saved": true }] }),
    JobAlert.find().populate("candidateUser", "name email phone").populate("job", "title company jobType").sort({ createdAt: -1 }).limit(100).lean(),
  ]);
  res.json({ success: true, data: { summary: { total, emailSent, emailDelivered, whatsappSent, viewed, applied, saved, clickThroughRate: emailSent ? Math.round(viewed / emailSent * 1000) / 10 : 0, reminderSuccessRate: whatsappSent ? Math.round(reminderEngaged / whatsappSent * 1000) / 10 : 0 }, history } });
});

export const getAdminJobAlertConfig = asyncHandler(async (req, res) => res.json({ success: true, data: { config: await getJobAlertConfig() } }));
export const updateAdminJobAlertConfig = asyncHandler(async (req, res) => {
  const allowed = ["enabled", "minimumScore", "reminderDelayHours", "maxWhatsappReminders", "candidateBatchSize", "maxEmailsPerCandidatePerDay", "maxWhatsappPerCandidatePerDay", "jobCooldownMinutes", "dailyPriorityLimit", "quietHoursStart", "quietHoursEnd", "requireVerifiedEmail", "requireVerifiedPhone", "verifiedEmployerBoost", "premiumEmployerBoost", "learningBoostMax", "learningIgnoreAfterDays", "weights"];
  const updates = {};
  for (const key of allowed) if (req.body[key] !== undefined) updates[key] = req.body[key];
  updates.updatedBy = req.user._id;
  const config = await JobAlertConfig.findOneAndUpdate({ key: "default" }, { $set: updates }, { returnDocument: "after", upsert: true, runValidators: true });
  res.json({ success: true, message: "Job alert configuration updated.", data: { config } });
});
