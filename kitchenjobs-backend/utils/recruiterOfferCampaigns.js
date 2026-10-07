import cron from "node-cron";
import PromotionCoupon from "../models/PromotionCoupon.js";
import RecruiterOfferRecipient from "../models/RecruiterOfferRecipient.js";
import Recruiter from "../models/Recruiter.js";
import Candidate from "../models/Candidate.js";
import User from "../models/user.model.js";
import { sendEmail } from "./sendEmail.js";
import { promotionOfferEmail } from "./emailTemplates.js";

let task = null;
let running = false;
const batchSize = () => Math.max(1, Math.min(100, Number(process.env.PROMOTION_OFFER_EMAIL_BATCH_SIZE || process.env.RECRUITER_OFFER_EMAIL_BATCH_SIZE || 25)));
const clientUrl = () => String(process.env.CLIENT_URL || "https://kitchenjobs.in").replace(/\/+$/, "");
const hasMarketingConsent = (user) => user?.status === "active"
  && user?.isEmailVerified === true
  && user?.consents?.jobAlertsAndNewsletter?.accepted === true;

const candidateRecipients = async (coupon, now) => {
  const campaign = coupon.emailCampaign || {};
  const filter = {};
  if (campaign.audience === "candidate_free") {
    filter.$or = [
      { "plan.name": "free" },
      { "plan.expiresAt": null },
      { "plan.expiresAt": { $lte: now } },
    ];
  } else if (campaign.audience === "candidate_expiring") {
    filter["plan.expiresAt"] = { $gt: now, $lte: new Date(now.getTime() + 30 * 86400000) };
  } else if (campaign.audience === "candidate_selected") {
    const users = await User.find({ role: "candidate", email: { $in: campaign.selectedEmails || [] } }).select("_id").lean();
    filter.user = { $in: users.map((user) => user._id) };
  }
  const candidates = await Candidate.find(filter)
    .select("user plan")
    .populate("user", "name email status isEmailVerified consents")
    .limit(50000)
    .lean();
  return candidates.filter((candidate) => hasMarketingConsent(candidate.user)).map((candidate) => ({
    coupon: coupon._id,
    accountType: "candidate",
    candidate: candidate._id,
    user: candidate.user._id,
    email: candidate.user.email,
    name: candidate.user.name,
  }));
};

const recruiterRecipients = async (coupon, now) => {
  const campaign = coupon.emailCampaign || {};
  const recruiterFilter = { "verification.status": "verified" };
  if (campaign.audience === "verified_free") {
    recruiterFilter.$or = [
      { "plan.name": { $regex: /^free$/i } },
      { "plan.expiresAt": null },
      { "plan.expiresAt": { $lte: now } },
    ];
  } else if (campaign.audience === "verified_expiring") {
    recruiterFilter["plan.expiresAt"] = { $gt: now, $lte: new Date(now.getTime() + 30 * 86400000) };
  } else if (campaign.audience === "selected") {
    const users = await User.find({
      role: "recruiter",
      email: { $in: campaign.selectedEmails || [] },
    }).select("_id").lean();
    recruiterFilter.user = { $in: users.map((user) => user._id) };
  }

  const recruiters = await Recruiter.find(recruiterFilter)
    .select("user companyName verification.status plan")
    .populate("user", "name email status isEmailVerified consents")
    .limit(50000)
    .lean();
  return recruiters
    .filter((recruiter) => hasMarketingConsent(recruiter.user))
    .map((recruiter) => ({
      coupon: coupon._id,
      accountType: "recruiter",
      recruiter: recruiter._id,
      user: recruiter.user._id,
      email: recruiter.user.email,
      name: recruiter.user.name,
    }));
};

const seedRecipients = async (coupon) => {
  const now = new Date();
  const recipients = coupon.accountType === "candidate"
    ? await candidateRecipients(coupon, now)
    : await recruiterRecipients(coupon, now);
  if (recipients.length) {
    await RecruiterOfferRecipient.insertMany(recipients, { ordered: false }).catch((error) => {
      if (error?.code !== 11000 && !error?.writeErrors?.every((item) => item.code === 11000)) throw error;
    });
  }
  coupon.emailCampaign.seededAt = new Date();
  coupon.emailCampaign.startedAt ||= new Date();
  coupon.emailCampaign.status = "running";
  await coupon.save();
};

const emailFor = (coupon, recipient, reminder = false) => {
  const campaign = coupon.emailCampaign;
  const candidate = coupon.accountType === "candidate";
  const claimPath = candidate ? "/en/candidate/checkout" : "/recruiter/checkout";
  const claimUrl = `${clientUrl()}${claimPath}?plan=${encodeURIComponent(coupon.planKey)}&cycle=${encodeURIComponent(coupon.billingCycle)}&coupon=${encodeURIComponent(coupon.code)}`;
  const type = candidate ? "candidate" : "recruiter";
  return {
    to: recipient.email,
    subject: reminder ? `Reminder: ${campaign.subject}` : campaign.subject,
    html: promotionOfferEmail({
      accountType: type,
      name: recipient.name,
      offerName: coupon.name,
      planName: coupon.planKey.replace(/^./, (value) => value.toUpperCase()),
      durationDays: coupon.durationDays,
      couponCode: coupon.code,
      endsAt: coupon.endsAt,
      message: campaign.message,
      claimUrl,
      reminder,
    }),
    tags: [{ name: "message_type", value: reminder ? `${type}_offer_reminder` : `${type}_offer` }],
    idempotencyKey: `${type}-offer-${coupon._id}-${recipient.user}-${reminder ? "reminder" : "initial"}`,
  };
};

const deliverCampaignBatch = async (coupon) => {
  const recipients = await RecruiterOfferRecipient.find({ coupon: coupon._id, status: "pending" })
    .sort({ createdAt: 1 }).limit(batchSize());
  for (const recipient of recipients) {
    try {
      await sendEmail(emailFor(coupon, recipient));
      recipient.status = "sent";
      recipient.sentAt = new Date();
      recipient.failureReason = undefined;
    } catch (error) {
      recipient.status = "failed";
      recipient.failedAt = new Date();
      recipient.failureReason = String(error.message || "Email delivery failed.").slice(0, 500);
    }
    await recipient.save();
  }
  if (!await RecruiterOfferRecipient.exists({ coupon: coupon._id, status: "pending" })) {
    coupon.emailCampaign.status = "completed";
    coupon.emailCampaign.completedAt = new Date();
    await coupon.save();
  }
};

const sendDueReminders = async (now) => {
  const reminderCutoff = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  const coupons = await PromotionCoupon.find({
    accountType: { $in: ["candidate", "recruiter"] },
    "emailCampaign.reminderEnabled": true,
    "emailCampaign.status": { $in: ["running", "completed"] },
    endsAt: { $gt: now, $lte: reminderCutoff },
    archivedAt: null,
  }).limit(20);
  for (const coupon of coupons) {
    const recipients = await RecruiterOfferRecipient.find({
      coupon: coupon._id,
      status: "sent",
      reminderSentAt: null,
    }).limit(batchSize());
    for (const recipient of recipients) {
      try {
        await sendEmail(emailFor(coupon, recipient, true));
        recipient.reminderSentAt = new Date();
        await recipient.save();
      } catch (error) {
        console.error(`Promotion offer reminder failed for ${recipient.email}:`, error.message);
      }
    }
  }
};

export const runRecruiterOfferCampaigns = async ({ now = new Date() } = {}) => {
  if (running) return { skipped: true };
  running = true;
  try {
    const coupons = await PromotionCoupon.find({
      accountType: { $in: ["candidate", "recruiter"] },
      enabled: true,
      archivedAt: null,
      "emailCampaign.status": { $in: ["scheduled", "running"] },
      "emailCampaign.scheduledAt": { $lte: now },
      $or: [{ endsAt: null }, { endsAt: { $gt: now } }],
    }).sort({ "emailCampaign.scheduledAt": 1 }).limit(10);
    for (const coupon of coupons) {
      if (!coupon.emailCampaign.seededAt) await seedRecipients(coupon);
      await deliverCampaignBatch(coupon);
    }
    await sendDueReminders(now);
    return { skipped: false, campaigns: coupons.length };
  } finally {
    running = false;
  }
};

export const startRecruiterOfferCampaigns = () => {
  if (task || (process.env.PROMOTION_OFFER_EMAILS_ENABLED || process.env.RECRUITER_OFFER_EMAILS_ENABLED) === "false") return task;
  task = cron.schedule(process.env.PROMOTION_OFFER_EMAILS_CRON || process.env.RECRUITER_OFFER_EMAILS_CRON || "*/2 * * * *", () => {
    runRecruiterOfferCampaigns().catch((error) => console.error("Promotion offer campaigns failed:", error.message));
  });
  return task;
};

export const stopRecruiterOfferCampaigns = () => {
  if (task) task.stop();
  task = null;
};
