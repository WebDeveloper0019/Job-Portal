import test from "node:test";
import assert from "node:assert/strict";
import { CANDIDATE_PLAN_CATALOG, getActiveCandidatePlan, getCandidateApplicationDayWindow, quoteCandidatePlan } from "../utils/candidatePlans.js";

test("candidate catalog exposes the configured monthly and yearly prices", () => {
  assert.equal(CANDIDATE_PLAN_CATALOG.free.monthlyAmount, 0);
  assert.equal(CANDIDATE_PLAN_CATALOG.pro.monthlyAmount, 20000);
  assert.equal(CANDIDATE_PLAN_CATALOG.pro.yearlyAmount, 150000);
  assert.equal(CANDIDATE_PLAN_CATALOG.premium.monthlyAmount, 50000);
  assert.equal(CANDIDATE_PLAN_CATALOG.premium.yearlyAmount, 500000);
});

test("candidate plan entitlements enforce application and AI tiers", () => {
  assert.equal(CANDIDATE_PLAN_CATALOG.free.entitlements.applicationsPerDay, 25);
  assert.equal(CANDIDATE_PLAN_CATALOG.free.entitlements.aiResumeBuilder, false);
  assert.deepEqual(CANDIDATE_PLAN_CATALOG.free.entitlements.resumeTemplateIds, ["classic", "compact"]);
  assert.equal(CANDIDATE_PLAN_CATALOG.free.entitlements.resumePdfPrintsPerMonth, 0);
  assert.equal(CANDIDATE_PLAN_CATALOG.pro.entitlements.applicationsPerDay, 100);
  assert.equal(CANDIDATE_PLAN_CATALOG.pro.entitlements.priorityApplications, true);
  assert.equal(CANDIDATE_PLAN_CATALOG.pro.entitlements.resumePdfPrintsPerMonth, 5);
  assert.equal(CANDIDATE_PLAN_CATALOG.premium.entitlements.applicationsPerDay, null);
  assert.equal(CANDIDATE_PLAN_CATALOG.premium.entitlements.coverLetterGenerator, true);
  assert.equal(CANDIDATE_PLAN_CATALOG.premium.entitlements.resumePdfPrintsPerMonth, 20);
  assert.ok(CANDIDATE_PLAN_CATALOG.premium.entitlements.resumeTemplateIds.includes("minimal"));
});

test("candidate checkout quotes are calculated on the server", () => {
  assert.equal(quoteCandidatePlan("pro", "monthly").amount, 20000);
  assert.equal(quoteCandidatePlan("premium", "yearly").amount, 500000);
  assert.throws(() => quoteCandidatePlan("free", "monthly"));
  assert.throws(() => quoteCandidatePlan("pro", "weekly"));
});

test("expired candidate subscriptions safely fall back to Free", () => {
  const active = getActiveCandidatePlan({ name: "premium", billingCycle: "monthly", expiresAt: new Date(Date.now() - 1000) });
  assert.equal(active.key, "free");
  assert.equal(active.entitlements.applicationsPerDay, 25);
});

test("candidate application limits reset daily in the configured timezone", () => {
  const previousTimezone = process.env.CANDIDATE_APPLICATION_TIMEZONE;
  process.env.CANDIDATE_APPLICATION_TIMEZONE = "Asia/Kolkata";
  const window = getCandidateApplicationDayWindow(new Date("2026-07-16T18:45:00.000Z"));
  assert.equal(window.start.toISOString(), "2026-07-16T18:30:00.000Z");
  assert.equal(window.resetsAt.toISOString(), "2026-07-17T18:30:00.000Z");
  assert.equal(window.timeZone, "Asia/Kolkata");
  if (previousTimezone === undefined) delete process.env.CANDIDATE_APPLICATION_TIMEZONE;
  else process.env.CANDIDATE_APPLICATION_TIMEZONE = previousTimezone;
});
