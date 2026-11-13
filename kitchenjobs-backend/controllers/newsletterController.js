import crypto from "crypto";
import NewsletterSubscription from "../models/NewsletterSubscription.js";
import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { isValidEmail } from "../utils/sanitizeAuthInput.js";
import { getSafePagination } from "../utils/querySafety.js";
import { getVerifiedRequestIp } from "../middlewares/verifiedProxyIp.js";

const secret = () => {
  const value = process.env.NEWSLETTER_TOKEN_SECRET || process.env.JWT_ACCESS_SECRET;
  if (!value) throw new Error("NEWSLETTER_TOKEN_SECRET or JWT_ACCESS_SECRET must be configured.");
  return value;
};
export const createNewsletterUnsubscribeToken = (id) => {
  const payload = Buffer.from(String(id)).toString("base64url");
  const signature = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
};
const verifyToken = (token) => {
  const [payload, signature] = String(token || "").split(".");
  if (!payload || !signature) return null;
  const expected = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  return Buffer.from(payload, "base64url").toString();
};

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  if (!isValidEmail(email)) throw new ApiError(400, "Enter a valid email address.");
  if (req.body?.consent !== true) throw new ApiError(400, "Please consent to newsletter emails before subscribing.");
  const now = new Date();
  const user = await User.findOne({ email }).select("_id").lean();
  const subscription = await NewsletterSubscription.findOneAndUpdate(
    { email },
    { $set: { user: user?._id, status: "subscribed", consent: { accepted: true, acceptedAt: now, policyVersion: process.env.NEWSLETTER_CONSENT_VERSION || "2026-07-15", source: "footer", ipAddress: getVerifiedRequestIp(req), userAgent: String(req.get("user-agent") || "").slice(0, 500) } }, $unset: { unsubscribedAt: 1 } },
    { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.status(201).json({ success: true, message: "You are subscribed to the KitchenJobs newsletter.", data: { subscription: { email: subscription.email, status: subscription.status } } });
});

export const unsubscribeNewsletter = asyncHandler(async (req, res) => {
  const id = verifyToken(req.params.token);
  if (!id) throw new ApiError(400, "This unsubscribe link is invalid.");
  const subscription = await NewsletterSubscription.findByIdAndUpdate(id, { $set: { status: "unsubscribed", unsubscribedAt: new Date() } }, { returnDocument: "after" });
  if (!subscription) throw new ApiError(404, "Newsletter subscription not found.");
  res.type("html").send("<main style='font-family:Arial,sans-serif;max-width:560px;margin:80px auto;padding:24px'><h1>Newsletter unsubscribed</h1><p>You will no longer receive the KitchenJobs newsletter.</p></main>");
});

export const getAdminNewsletterSubscriptions = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, { defaultLimit: 50, maxLimit: 100 });
  const filter = req.query.status && req.query.status !== "all" ? { status: req.query.status } : {};
  const [subscriptions, total, subscribed, unsubscribed] = await Promise.all([
    NewsletterSubscription.find(filter).populate("user", "name role status").sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
    NewsletterSubscription.countDocuments(filter), NewsletterSubscription.countDocuments({ status: "subscribed" }), NewsletterSubscription.countDocuments({ status: "unsubscribed" }),
  ]);
  res.json({ success: true, data: { subscriptions, summary: { subscribed, unsubscribed, total: subscribed + unsubscribed }, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } } });
});
