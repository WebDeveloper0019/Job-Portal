import test from "node:test";
import assert from "node:assert/strict";
import { quoteRecruiterCart } from "../utils/billingCatalog.js";

test("recruiter cart pricing is calculated on the server", () => {
  const quote = quoteRecruiterCart([
    { type: "job_plan", planKey: "starter", billingCycle: "annual" },
    { type: "resume_addon", searches: 100, unlocks: 25, billingCycle: "monthly" },
  ]);
  assert.equal(quote.amount, 1250000);
  assert.equal(quote.items[1].entitlements.searches, 100);
});

test("annual add-ons grant twelve months of credits for ten months price", () => {
  const monthly = quoteRecruiterCart([
    { type: "ai_addon", credits: 100, billingCycle: "monthly" },
  ]);
  const annual = quoteRecruiterCart([
    { type: "ai_addon", credits: 100, billingCycle: "annual" },
  ]);
  assert.equal(annual.amount, monthly.amount * 10);
  assert.equal(annual.items[0].entitlements.credits, 1200);
});

test("duplicate product categories and unknown quantities are rejected", () => {
  assert.throws(() => quoteRecruiterCart([
    { type: "ai_addon", credits: 100, billingCycle: "monthly" },
    { type: "ai_addon", credits: 1000, billingCycle: "monthly" },
  ]), /only one item/);
  assert.throws(() => quoteRecruiterCart([
    { type: "custom_job", jobCredits: 2, featuredCredits: 0, durationDays: 15, customQuestions: 0, billingCycle: "monthly" },
  ]), /valid job credit quantity/);
});
