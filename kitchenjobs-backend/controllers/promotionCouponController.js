import crypto from "crypto";
import PromotionCoupon from "../models/PromotionCoupon.js";
import OfferCampaignReservation from "../models/OfferCampaignReservation.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { buildOfferCampaignId } from "../utils/offerReservations.js";
import { ensureLaunchPromotionCoupon, ensureRecruiterLaunchPromotionCoupon, normalizeCouponCode } from "../utils/launchPromotion.js";
import { recordAdminAuditEvent } from "../utils/adminAudit.js";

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
  return coupons.map((coupon) => {
    const campaign = byId.get(buildOfferCampaignId(coupon.accountType, coupon.campaignKey));
    const redeemed = (campaign?.reservations || []).filter((item) => item.status === "redeemed").length;
    const reserved = (campaign?.reservations || []).filter((item) => item.status === "reserved").length;
    return { ...coupon, usage: { redeemed, reserved, claimed: Number(campaign?.activeCount || 0), remaining: Math.max(0, coupon.maxRedemptions - Number(campaign?.activeCount || 0)) } };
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
  const coupon = await PromotionCoupon.findByIdAndUpdate(req.params.couponId, { $set: { enabled: false, featuredOnHomepage: false, archivedAt: new Date(), updatedBy: req.user._id } }, { new: true });
  if (!coupon) throw new ApiError(404, "Coupon not found.");
  await recordAdminAuditEvent({ actor: req.user._id, action: "promotion_coupon_archived", entityType: "PromotionCoupon", entityId: coupon._id, message: `Coupon ${coupon.code} was archived.`, ipAddress: req.ip, userAgent: req.get("user-agent") || "" });
  res.json({ success: true, message: "Coupon archived without deleting redemption history." });
});
