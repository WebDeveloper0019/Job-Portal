export const LAUNCH_PROMOTION_CAMPAIGN = "kitchenjobs-launch-premium-100";
export const LAUNCH_PROMOTION_MAX_REDEMPTIONS = 100;
export const LAUNCH_PROMOTION_PLAN_KEY = "premium";
export const LAUNCH_PROMOTION_BILLING_CYCLE = "monthly";

export const getLaunchPromotionCoupon = () =>
  String(process.env.CANDIDATE_LAUNCH_COUPON_CODE || "KJPREMIUM100")
    .trim()
    .toUpperCase();

export const normalizeCouponCode = (value) =>
  String(value || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "")
    .slice(0, 40);

export const isLaunchPromotionCoupon = (value) =>
  normalizeCouponCode(value) === getLaunchPromotionCoupon();

export const launchPromotionConditions = Object.freeze({
  audience: "new_customers",
  maxRedemptions: LAUNCH_PROMOTION_MAX_REDEMPTIONS,
  perUserLimit: 1,
});

export const ensureLaunchPromotionCoupon = async () => {
  const existing = await PromotionCoupon.findOne({ accountType: "candidate" });
  if (existing) return existing;
  return PromotionCoupon.findOneAndUpdate(
  { campaignKey: LAUNCH_PROMOTION_CAMPAIGN },
  { $setOnInsert: {
    code: getLaunchPromotionCoupon(),
    name: "First 100 candidates - Premium free",
    accountType: "candidate",
    planKey: LAUNCH_PROMOTION_PLAN_KEY,
    billingCycle: LAUNCH_PROMOTION_BILLING_CYCLE,
    discountPercent: 100,
    maxRedemptions: LAUNCH_PROMOTION_MAX_REDEMPTIONS,
    perUserLimit: 1,
    durationDays: 30,
    startsAt: new Date(),
    enabled: true,
    featuredOnHomepage: true,
    campaignKey: LAUNCH_PROMOTION_CAMPAIGN,
  } },
  { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );
};

export const ensureRecruiterLaunchPromotionCoupon = async () => {
  const existing = await PromotionCoupon.findOne({ accountType: "recruiter" });
  if (existing) return existing;
  return PromotionCoupon.findOneAndUpdate(
  { campaignKey: "kitchenjobs-launch-recruiter-100" },
  { $setOnInsert: {
    code: String(process.env.RECRUITER_LAUNCH_COUPON_CODE || "KJHIRE100").trim().toUpperCase(),
    name: "First 100 recruiters - Growth free",
    accountType: "recruiter",
    planKey: "growth",
    billingCycle: "monthly",
    discountPercent: 100,
    maxRedemptions: 100,
    perUserLimit: 1,
    durationDays: 30,
    startsAt: new Date(),
    enabled: true,
    featuredOnHomepage: true,
    campaignKey: "kitchenjobs-launch-recruiter-100",
  } },
  { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );
};

export const getRedeemableCandidateCoupon = async ({ code, planKey, billingCycle, now = new Date() }) => {
  await ensureLaunchPromotionCoupon();
  const coupon = await PromotionCoupon.findOne({ code: normalizeCouponCode(code), accountType: "candidate", archivedAt: null });
  if (!coupon || !coupon.enabled) throw new ApiError(400, "This coupon code is invalid or not active.");
  if (coupon.startsAt && coupon.startsAt > now) throw new ApiError(400, "This coupon is not active yet.");
  if (coupon.endsAt && coupon.endsAt < now) throw new ApiError(400, "This coupon has expired.");
  if (coupon.planKey !== String(planKey || "").toLowerCase() || coupon.billingCycle !== String(billingCycle || "").toLowerCase()) {
    throw new ApiError(400, `This coupon is only for the ${coupon.billingCycle} Candidate ${coupon.planKey === "premium" ? "Premium" : "Pro"} plan.`);
  }
  return coupon;
};

export const getRedeemableRecruiterCoupon = async ({ code, planKey, billingCycle, now = new Date() }) => {
  await ensureRecruiterLaunchPromotionCoupon();
  const coupon = await PromotionCoupon.findOne({ code: normalizeCouponCode(code), accountType: "recruiter", archivedAt: null });
  if (!coupon || !coupon.enabled) throw new ApiError(400, "This recruiter coupon code is invalid or not active.");
  if (coupon.startsAt && coupon.startsAt > now) throw new ApiError(400, "This coupon is not active yet.");
  if (coupon.endsAt && coupon.endsAt < now) throw new ApiError(400, "This coupon has expired.");
  if (coupon.planKey !== String(planKey || "").toLowerCase() || coupon.billingCycle !== String(billingCycle || "").toLowerCase()) {
    throw new ApiError(400, `This coupon is only for the ${coupon.billingCycle} Recruiter ${coupon.planKey} plan.`);
  }
  return coupon;
};
import PromotionCoupon from "../models/PromotionCoupon.js";
import ApiError from "./ApiError.js";
