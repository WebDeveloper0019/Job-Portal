import crypto from "crypto";
import PromotionCoupon from "../models/PromotionCoupon.js";
import RecruiterOfferRecipient from "../models/RecruiterOfferRecipient.js";
import Recruiter from "../models/Recruiter.js";
import User from "../models/user.model.js";
import OfferCampaignReservation from "../models/OfferCampaignReservation.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { buildOfferCampaignId } from "../utils/offerReservations.js";
import { ensureLaunchPromotionCoupon, ensureRecruiterLaunchPromotionCoupon, normalizeCouponCode } from "../utils/launchPromotion.js";
import { recordAdminAuditEvent } from "../utils/adminAudit.js";
import { getPromotionAudiencePreview, runRecruiterOfferCampaigns } from "../utils/recruiterOfferCampaigns.js";

const cleanName = (value) => String(value || "").trim().replace(/\s+/g, " ").slice(0, 100);
const date = (value) => value ? new Date(value) : null;
const couponPayload = (body = {}) => ({
  code: normalizeCouponCode(body.code),
  name: cleanName(body.name),
  accountType: body.accountType === "recruiter" ? "recruiter" : "candidate",
  planKey: body.accountType === "recruiter"
    ? (["starter", "growth", "professional"].includes(body.planKey) ? body.planKey : "growth")
    : (body.planKey === "pro" ? "pro" : "premium"),
  billingCycle: body.accountType === "recruiter"
    ? (body.billingCycle === "annual" ? "annual" : "monthly")
    : (body.billingCycle === "yearly" ? "yearly" : "monthly"),
  discountPercent: 100,
  maxRedemptions: Math.max(1, Math.min(50000, Math.floor(Number(body.maxRedemptions || 100)))),
  perUserLimit: Math.max(1, Math.min(10, Math.floor(Number(body.perUserLimit || 1)))),
  durationDays: Math.max(1, Math.min(365, Math.floor(Number(body.durationDays || (body.billingCycle === "yearly" ? 365 : 30))))),
  startsAt: date(body.startsAt) || new Date(),
  endsAt: date(body.endsAt),
  enabled: body.enabled !== false,
  featuredOnHomepage: body.featuredOnHomepage === true,
});

const validatePayload = (payload) => {
  if (!payload.code || payload.code.length < 4) throw new ApiError(400, "Coupon code must contain at least 4 letters or numbers.");
  if (!payload.name) throw new ApiError(400, "Coupon name is required.");
  if (payload.endsAt && payload.endsAt <= payload.startsAt) throw new ApiError(400, "Coupon end date must be after its start date.");
};

const withUsage = async (coupons) => {
  const ids = coupons.map((coupon) => buildOfferCampaignId(coupon.accountType, coupon.campaignKey));
  const campaigns = await OfferCampaignReservation.find({ _id: { $in: ids } }).select("_id activeCount reservations").lean();
  const byId = new Map(campaigns.map((item) => [item._id, item]));
  const emailStats = await RecruiterOfferRecipient.aggregate([
    { $match: { coupon: { $in: coupons.map((coupon) => coupon._id) } } },
    { $group: { _id: { coupon: "$coupon", status: "$status" }, count: { $sum: 1 } } },
  ]);
  const emailByCoupon = new Map();
  emailStats.forEach((item) => {
    const key = String(item._id.coupon);
    const current = emailByCoupon.get(key) || { total: 0, pending: 0, sent: 0, failed: 0, skipped: 0, claimed: 0 };
    current[item._id.status] = item.count;
    current.total += item.count;
    emailByCoupon.set(key, current);
  });
  return coupons.map((coupon) => {
    const campaign = byId.get(buildOfferCampaignId(coupon.accountType, coupon.campaignKey));
    const redeemed = (campaign?.reservations || []).filter((item) => item.status === "redeemed").length;
    const reserved = (campaign?.reservations || []).filter((item) => item.status === "reserved").length;
    const emailUsage = emailByCoupon.get(String(coupon._id)) || { total: 0, pending: 0, sent: 0, failed: 0, skipped: 0, claimed: 0 };
    const normalizedEmailCampaign = coupon.emailCampaign?.status === "completed" && emailUsage.total === 0
      ? { ...coupon.emailCampaign, status: "no_recipients" }
      : coupon.emailCampaign;
    return { ...coupon, emailCampaign: normalizedEmailCampaign, usage: { redeemed, reserved, claimed: Number(campaign?.activeCount || 0), remaining: Math.max(0, coupon.maxRedemptions - Number(campaign?.activeCount || 0)) }, emailUsage };
  });
};

export const getFeaturedPromotion = asyncHandler(async (_req, res) => {
  await Promise.all([ensureLaunchPromotionCoupon(), ensureRecruiterLaunchPromotionCoupon()]);
  const now = new Date();
  const coupons = await PromotionCoupon.find({ enabled: true, featuredOnHomepage: true, archivedAt: null, startsAt: { $lte: now }, $or: [{ endsAt: null }, { endsAt: { $gt: now } }] }).sort({ createdAt: -1 }).lean();
  const results = await withUsage(coupons);
  const promotions = results.filter((item) => item.usage.remaining > 0).reduce((all, item) => {
    if (!all[item.accountType]) all[item.accountType] = { code: item.code, name: item.name, accountType: item.accountType, planKey: item.planKey, billingCycle: item.billingCycle, durationDays: item.durationDays, maxRedemptions: item.maxRedemptions, remaining: item.usage.remaining };
    return all;
  }, {});
  res.json({ success: true, data: { promotions } });
});

export const getAdminPromotionCoupons = asyncHandler(async (_req, res) => {
  await Promise.all([ensureLaunchPromotionCoupon(), ensureRecruiterLaunchPromotionCoupon()]);
  const coupons = await PromotionCoupon.find({}).sort({ archivedAt: 1, createdAt: -1 }).lean();
  res.json({ success: true, data: { coupons: await withUsage(coupons) } });
});

export const createAdminPromotionCoupon = asyncHandler(async (req, res) => {
  const payload = couponPayload(req.body);
  validatePayload(payload);
  const coupon = await PromotionCoupon.create({ ...payload, campaignKey: `coupon-${crypto.randomUUID()}`, createdBy: req.user._id, updatedBy: req.user._id });
  await recordAdminAuditEvent({ actor: req.user._id, action: "promotion_coupon_created", entityType: "PromotionCoupon", entityId: coupon._id, message: `Coupon ${coupon.code} was created.`, ipAddress: req.ip, userAgent: req.get("user-agent") || "", metadata: { coupon: coupon.toObject() } });
  res.status(201).json({ success: true, message: "Coupon created.", data: { coupon } });
});

export const updateAdminPromotionCoupon = asyncHandler(async (req, res) => {
  const coupon = await PromotionCoupon.findById(req.params.couponId);
  if (!coupon) throw new ApiError(404, "Coupon not found.");
  const previous = coupon.toObject();
  const payload = couponPayload(req.body);
  validatePayload(payload);
  Object.assign(coupon, payload, { updatedBy: req.user._id });
  await coupon.save();
  await recordAdminAuditEvent({ actor: req.user._id, action: "promotion_coupon_updated", entityType: "PromotionCoupon", entityId: coupon._id, message: `Coupon ${coupon.code} was updated.`, ipAddress: req.ip, userAgent: req.get("user-agent") || "", metadata: { previous, next: coupon.toObject() } });
  res.json({ success: true, message: "Coupon updated.", data: { coupon } });
});

export const archiveAdminPromotionCoupon = asyncHandler(async (req, res) => {
  const coupon = await PromotionCoupon.findByIdAndUpdate(req.params.couponId, { $set: { enabled: false, featuredOnHomepage: false, archivedAt: new Date(), updatedBy: req.user._id } }, { returnDocument: "after" });
  if (!coupon) throw new ApiError(404, "Coupon not found.");
  await recordAdminAuditEvent({ actor: req.user._id, action: "promotion_coupon_archived", entityType: "PromotionCoupon", entityId: coupon._id, message: `Coupon ${coupon.code} was archived.`, ipAddress: req.ip, userAgent: req.get("user-agent") || "" });
  res.json({ success: true, message: "Coupon archived without deleting redemption history." });
});

const campaignAudiences = {
  candidate: new Set(["candidate_selected", "all_candidates", "candidate_free", "candidate_expiring"]),
  recruiter: new Set(["selected", "all_verified", "verified_free", "verified_expiring"]),
};
const normalizeEmails = (value) => [...new Set((Array.isArray(value) ? value : String(value || "").split(/[\s,;]+/))
  .map((item) => item.trim().toLowerCase()).filter(Boolean))].slice(0, 500);

const audienceInput = (coupon, body = {}) => {
  const audience = String(body.audience || "");
  if (!campaignAudiences[coupon.accountType]?.has(audience)) throw new ApiError(400, `Select a valid ${coupon.accountType} audience.`);
  const selectedEmails = normalizeEmails(body.selectedEmails);
  const isSelected = audience === "selected" || audience === "candidate_selected";
  if (isSelected && !selectedEmails.length) throw new ApiError(400, `Add at least one ${coupon.accountType} email for a selected campaign.`);
  return { audience, selectedEmails: isSelected ? selectedEmails : [], isSelected };
};

const publicAudiencePreview = (preview) => ({
  eligible: preview.eligible,
  evaluated: preview.evaluated,
  requested: preview.requested,
  exclusions: preview.exclusions,
  checkedAt: new Date(),
});

export const previewPromotionOfferCampaign = asyncHandler(async (req, res) => {
  const coupon = await PromotionCoupon.findById(req.params.couponId);
  if (!coupon || coupon.archivedAt) throw new ApiError(404, "Active coupon not found.");
  const { audience, selectedEmails } = audienceInput(coupon, req.body);
  const preview = await getPromotionAudiencePreview({ coupon, audience, selectedEmails });
  res.json({ success: true, data: { preview: publicAudiencePreview(preview) } });
});

export const searchRecruiterOfferRecipients = asyncHandler(async (req, res) => {
  const query = String(req.query.q || "").trim().slice(0, 100);
  const userFilter = {
    role: "recruiter",
    status: "active",
    isEmailVerified: true,
    "consents.jobAlertsAndNewsletter.accepted": true,
    ...(query ? { $or: [
      { name: { $regex: query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
      { email: { $regex: query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
    ] } : {}),
  };
  const users = await User.find(userFilter).select("name email").limit(30).lean();
  const recruiters = await Recruiter.find({ user: { $in: users.map((user) => user._id) }, "verification.status": "verified" })
    .select("user companyName plan.name plan.expiresAt").lean();
  const byUser = new Map(recruiters.map((item) => [String(item.user), item]));
  res.json({ success: true, data: { recruiters: users.filter((user) => byUser.has(String(user._id))).map((user) => {
    const recruiter = byUser.get(String(user._id));
    return { id: recruiter._id, userId: user._id, name: user.name, email: user.email, companyName: recruiter.companyName, planName: recruiter.plan?.name, planExpiresAt: recruiter.plan?.expiresAt };
  }) } });
});

export const scheduleRecruiterOfferCampaign = asyncHandler(async (req, res) => {
  const coupon = await PromotionCoupon.findById(req.params.couponId);
  if (!coupon || coupon.archivedAt) throw new ApiError(404, "Active coupon not found.");
  if (!coupon.enabled) throw new ApiError(409, "Activate the coupon before scheduling its email campaign.");
  const { audience, selectedEmails, isSelected: selectedAudience } = audienceInput(coupon, req.body);
  const scheduledAt = req.body?.scheduledAt ? new Date(req.body.scheduledAt) : new Date();
  if (!Number.isFinite(scheduledAt.getTime())) throw new ApiError(400, "Select a valid delivery date and time.");
  if (coupon.endsAt && scheduledAt >= coupon.endsAt) throw new ApiError(400, "Delivery must be scheduled before the coupon ends.");
  const existingSent = await RecruiterOfferRecipient.exists({ coupon: coupon._id, status: { $in: ["sent", "claimed"] } });
  if (existingSent) throw new ApiError(409, "This campaign has already sent emails. Create a new coupon to target a different audience.");
  const preview = await getPromotionAudiencePreview({ coupon, audience, selectedEmails });
  const previewData = publicAudiencePreview(preview);
  if (!preview.eligible) {
    throw new ApiError(409, "No eligible recipients match this audience. Review the eligibility breakdown before scheduling.", {
      code: "NO_ELIGIBLE_PROMOTION_RECIPIENTS",
      details: { preview: previewData },
    });
  }
  await RecruiterOfferRecipient.deleteMany({ coupon: coupon._id });
  coupon.emailCampaign = {
    audience,
    selectedEmails: selectedAudience ? selectedEmails : [],
    subject: cleanName(req.body?.subject || `${coupon.name} from KitchenJobs`).slice(0, 180),
    message: String(req.body?.message || "").trim().slice(0, 1500),
    scheduledAt,
    reminderEnabled: req.body?.reminderEnabled !== false,
    status: "scheduled",
    eligibilitySnapshot: previewData,
  };
  coupon.updatedBy = req.user._id;
  await coupon.save();
  await recordAdminAuditEvent({ actor: req.user._id, action: `${coupon.accountType}_offer_campaign_scheduled`, entityType: "PromotionCoupon", entityId: coupon._id, message: `${coupon.accountType === "candidate" ? "Candidate" : "Recruiter"} offer campaign ${coupon.code} was scheduled.`, ipAddress: req.ip, userAgent: req.get("user-agent") || "", metadata: { accountType: coupon.accountType, audience, selectedCount: selectedEmails.length, scheduledAt } });
  if (scheduledAt <= new Date()) setImmediate(() => runRecruiterOfferCampaigns().catch((error) => console.error("Immediate promotion offer campaign failed:", error.message)));
  res.json({ success: true, message: scheduledAt <= new Date() ? "Offer campaign queued for delivery." : "Offer campaign scheduled.", data: { coupon } });
});

export const updateRecruiterOfferCampaignStatus = asyncHandler(async (req, res) => {
  const coupon = await PromotionCoupon.findById(req.params.couponId);
  if (!coupon?.emailCampaign?.status) throw new ApiError(404, "Offer campaign not found.");
  const action = String(req.body?.action || "");
  if (!new Set(["pause", "resume", "cancel"]).has(action)) throw new ApiError(400, "Select pause, resume, or cancel.");
  if (action === "pause") coupon.emailCampaign.status = "paused";
  if (action === "resume") {
    coupon.emailCampaign.status = coupon.emailCampaign.seededAt ? "running" : "scheduled";
    coupon.emailCampaign.scheduledAt = new Date();
  }
  if (action === "cancel") coupon.emailCampaign.status = "cancelled";
  coupon.updatedBy = req.user._id;
  await coupon.save();
  await recordAdminAuditEvent({ actor: req.user._id, action: `${coupon.accountType}_offer_campaign_${action}d`, entityType: "PromotionCoupon", entityId: coupon._id, message: `${coupon.accountType === "candidate" ? "Candidate" : "Recruiter"} offer campaign ${coupon.code} was ${action}d.`, ipAddress: req.ip, userAgent: req.get("user-agent") || "" });
  if (action === "resume") setImmediate(() => runRecruiterOfferCampaigns().catch((error) => console.error("Resumed promotion offer campaign failed:", error.message)));
  res.json({ success: true, message: `Campaign ${action}d.`, data: { coupon } });
});
