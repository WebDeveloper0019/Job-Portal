import cron from "node-cron";
import { markWorkerStopped, registerWorker, runTrackedWorker } from "./workerHealth.js";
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

const selectedAudience = (audience) => audience === "selected" || audience === "candidate_selected";
const freeOrExpired = (plan, now) => String(plan?.name || "free").toLowerCase() === "free"
  || !plan?.expiresAt
  || new Date(plan.expiresAt) <= now;
const expiringSoon = (plan, now) => {
  if (!plan?.expiresAt) return false;
  const expiresAt = new Date(plan.expiresAt);
  return expiresAt > now && expiresAt <= new Date(now.getTime() + 30 * 86400000);
};
const matchesAudience = (accountType, audience, profile, now) => {
  if (selectedAudience(audience)) return true;
  if (accountType === "candidate") {
    if (audience === "candidate_free") return freeOrExpired(profile?.plan, now);
    if (audience === "candidate_expiring") return expiringSoon(profile?.plan, now);
    return audience === "all_candidates";
  }
  if (audience === "verified_free") return freeOrExpired(profile?.plan, now);
  if (audience === "verified_expiring") return expiringSoon(profile?.plan, now);
  return audience === "all_verified";
};

export const getPromotionAudiencePreview = async ({ coupon, audience, selectedEmails = [], now = new Date() }) => {
  const accountType = coupon.accountType;
  const requestedEmails = [...new Set(selectedEmails.map((email) => String(email).trim().toLowerCase()).filter(Boolean))];
  const userFilter = {
    role: accountType,
    ...(selectedAudience(audience) ? { email: { $in: requestedEmails } } : {}),
  };
  const users = await User.find(userFilter)
    .select("name email status isEmailVerified consents")
    .limit(50000)
    .lean();
  const Profile = accountType === "candidate" ? Candidate : Recruiter;
  const profiles = await Profile.find({ user: { $in: users.map((user) => user._id) } })
    .select(accountType === "candidate" ? "user plan" : "user companyName verification.status plan")
    .limit(50000)
    .lean();
  const profilesByUser = new Map(profiles.map((profile) => [String(profile.user), profile]));
  const exclusions = {
    accountInactive: 0,
    emailUnverified: 0,
    marketingConsentMissing: 0,
    profileMissing: 0,
    recruiterUnverified: 0,
    audienceRuleMismatch: 0,
    selectedEmailNotFound: selectedAudience(audience) ? Math.max(0, requestedEmails.length - users.length) : 0,
  };
  const recipients = [];

  for (const user of users) {
    const profile = profilesByUser.get(String(user._id));
    if (!profile) { exclusions.profileMissing += 1; continue; }
    if (user.status !== "active") { exclusions.accountInactive += 1; continue; }
    if (user.isEmailVerified !== true) { exclusions.emailUnverified += 1; continue; }
    if (user.consents?.jobAlertsAndNewsletter?.accepted !== true) { exclusions.marketingConsentMissing += 1; continue; }
    if (accountType === "recruiter" && profile.verification?.status !== "verified") {
      exclusions.recruiterUnverified += 1;
      continue;
    }
    if (!matchesAudience(accountType, audience, profile, now)) {
      exclusions.audienceRuleMismatch += 1;
      continue;
    }
    if (!hasMarketingConsent(user)) continue;
    recipients.push({
      coupon: coupon._id,
      accountType,
      ...(accountType === "candidate" ? { candidate: profile._id } : { recruiter: profile._id }),
      user: user._id,
      email: user.email,
      name: user.name,
    });
  }

  return {
    eligible: recipients.length,
    evaluated: users.length + exclusions.selectedEmailNotFound,
    requested: selectedAudience(audience) ? requestedEmails.length : null,
    exclusions,
    recipients,
  };
};

const seedRecipients = async (coupon) => {
  const now = new Date();
  const preview = await getPromotionAudiencePreview({
    coupon,
    audience: coupon.emailCampaign?.audience,
    selectedEmails: coupon.emailCampaign?.selectedEmails || [],
    now,
  });
  const { recipients } = preview;
  coupon.emailCampaign.eligibilitySnapshot = {
    eligible: preview.eligible,
    evaluated: preview.evaluated,
    exclusions: preview.exclusions,
    checkedAt: now,
  };
  if (recipients.length) {
    await RecruiterOfferRecipient.insertMany(recipients, { ordered: false }).catch((error) => {
      if (error?.code !== 11000 && !error?.writeErrors?.every((item) => item.code === 11000)) throw error;
    });
  }
  coupon.emailCampaign.seededAt = new Date();
  coupon.emailCampaign.startedAt ||= new Date();
  coupon.emailCampaign.status = recipients.length ? "running" : "no_recipients";
  if (!recipients.length) coupon.emailCampaign.completedAt = new Date();
  await coupon.save();
  return recipients.length;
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
      const seeded = coupon.emailCampaign.seededAt ? true : await seedRecipients(coupon);
      if (seeded && coupon.emailCampaign.status === "running") await deliverCampaignBatch(coupon);
    }
    await sendDueReminders(now);
    return { skipped: false, campaigns: coupons.length };
  } finally {
    running = false;
  }
};

export const startRecruiterOfferCampaigns = () => {
  const enabled = (process.env.PROMOTION_OFFER_EMAILS_ENABLED || process.env.RECRUITER_OFFER_EMAILS_ENABLED) !== "false";
  const schedule = process.env.PROMOTION_OFFER_EMAILS_CRON || process.env.RECRUITER_OFFER_EMAILS_CRON || "*/2 * * * *";
  registerWorker("promotion-offer-campaigns", { enabled, schedule, critical: true, staleAfterMs: 10 * 60_000 });
  if (task || !enabled) return task;
  task = cron.schedule(schedule, () => {
    runTrackedWorker("promotion-offer-campaigns", () => runRecruiterOfferCampaigns()).catch((error) => console.error("Promotion offer campaigns failed:", error.message));
  });
  return task;
};

export const stopRecruiterOfferCampaigns = () => {
  if (task) task.stop();
  task = null;
  markWorkerStopped("promotion-offer-campaigns");
};
