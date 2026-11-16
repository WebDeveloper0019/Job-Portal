import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { promotionOfferEmail, recruiterPromotionOfferEmail } from "../utils/emailTemplates.js";

const source = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("recruiter offer campaigns are consent-aware, scheduled and claim-tracked", async () => {
  const [couponModel, recipientModel, worker, controller, billing, routes, server] = await Promise.all([
    source("models/PromotionCoupon.js"),
    source("models/RecruiterOfferRecipient.js"),
    source("utils/recruiterOfferCampaigns.js"),
    source("controllers/promotionCouponController.js"),
    source("controllers/recruiterBillingController.js"),
    source("routes/adminRoutes.js"),
    source("server.js"),
  ]);
  assert.match(couponModel, /emailCampaign/);
  assert.match(recipientModel, /coupon: 1, user: 1.*unique: true/s);
  assert.match(worker, /jobAlertsAndNewsletter\?\.accepted === true/);
  assert.match(worker, /getPromotionAudiencePreview/);
  assert.match(worker, /status = recipients\.length \? "running" : "no_recipients"/);
  assert.match(worker, /reminderSentAt/);
  assert.match(controller, /scheduleRecruiterOfferCampaign/);
  assert.match(controller, /NO_ELIGIBLE_PROMOTION_RECIPIENTS/);
  assert.match(controller, /previewPromotionOfferCampaign/);
  assert.match(controller, /selected.*all_verified.*verified_free.*verified_expiring/s);
  assert.match(billing, /status: "claimed", claimedAt: new Date\(\)/);
  assert.match(routes, /coupons\/:couponId\/email-campaign/);
  assert.match(routes, /coupons\/:couponId\/email-campaign\/preview/);
  assert.match(server, /startRecruiterOfferCampaigns\(\)/);
  assert.match(server, /stopRecruiterOfferCampaigns\(\)/);
});

test("recruiter offer email escapes campaign content and uses a claim action", () => {
  const html = recruiterPromotionOfferEmail({
    name: "<Owner>", offerName: "Growth <script>", planName: "Growth",
    durationDays: 30, couponCode: "HIRE100", message: "<b>unsafe</b>",
    endsAt: "2026-12-01T00:00:00.000Z", claimUrl: "https://kitchenjobs.in/recruiter/checkout?coupon=HIRE100",
  });
  assert.doesNotMatch(html, /<script>/);
  assert.doesNotMatch(html, /<b>unsafe<\/b>/);
  assert.match(html, /Claim recruiter offer/);
  assert.match(html, /HIRE100/);
});

test("candidate offer campaigns use candidate audiences, checkout and claim tracking", async () => {
  const [couponModel, recipientModel, worker, controller, billing, adminPage] = await Promise.all([
    source("models/PromotionCoupon.js"),
    source("models/RecruiterOfferRecipient.js"),
    source("utils/recruiterOfferCampaigns.js"),
    source("controllers/promotionCouponController.js"),
    source("controllers/candidateBillingController.js"),
    readFile(new URL("../../kitchenjobs-frontend/src/app/kj-ops-console/plans-payments/coupons/page.jsx", import.meta.url), "utf8"),
  ]);
  assert.match(couponModel, /candidate_selected.*all_candidates.*candidate_free.*candidate_expiring/s);
  assert.match(recipientModel, /accountType.*candidate.*recruiter/s);
  assert.match(recipientModel, /candidate:.*ref: "Candidate"/);
  assert.match(worker, /accountType === "candidate" \? Candidate : Recruiter/);
  assert.match(worker, /\/en\/candidate\/checkout/);
  assert.match(controller, /candidate_selected.*all_candidates.*candidate_free.*candidate_expiring/s);
  assert.match(billing, /RecruiterOfferRecipient\.findOneAndUpdate/);
  assert.match(billing, /status: "claimed", claimedAt: new Date\(\)/);
  assert.match(adminPage, /All eligible candidates/);
  assert.match(adminPage, /candidate_selected/);
});

test("candidate offer email escapes content and links to candidate claim", () => {
  const html = promotionOfferEmail({
    accountType: "candidate",
    name: "<Candidate>",
    offerName: "Premium <script>",
    planName: "Premium",
    durationDays: 30,
    couponCode: "CAREER100",
    message: "<b>unsafe</b>",
    endsAt: "2026-12-01T00:00:00.000Z",
    claimUrl: "https://kitchenjobs.in/en/candidate/checkout?coupon=CAREER100",
  });
  assert.doesNotMatch(html, /<script>/);
  assert.doesNotMatch(html, /<b>unsafe<\/b>/);
  assert.match(html, /Claim candidate offer/);
  assert.match(html, /CAREER100/);
});

test("opportunity lifetime begins on approval and admin can extend it safely", async () => {
  const [admin, expiry, application, jobs, routes] = await Promise.all([
    source("controllers/adminController.js"),
    source("utils/jobExpiryOperations.js"),
    source("controllers/applicationController.js"),
    source("controllers/jobController.js"),
    source("routes/adminRoutes.js"),
  ]);
  assert.match(admin, /status === "active"[\s\S]*publishedAt = new Date\(\)[\s\S]*postingDurationDays/);
  assert.match(admin, /export const extendAdminJob/);
  assert.match(admin, /currentExpiry\.getTime\(\) \+ days \* 86400000/);
  assert.match(routes, /jobs\/:jobId\/extend/);
  assert.match(expiry, /internshipDetails\.applicationDeadline/);
  assert.match(application, /internshipDetails\.applicationDeadline/);
  assert.match(jobs, /effectiveExpiresAt/);
});
