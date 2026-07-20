import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { candidatePlanRenewalEmail } from "../utils/emailTemplates.js";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("candidate paid tools are protected by server-side entitlements", async () => {
  const controller = await read("../controllers/candidateController.js");
  for (const feature of ["atsResumeScore", "coverLetterGenerator", "interviewPrepAi", "careerGuidanceAi"]) {
    assert.match(controller, new RegExp(`assertCandidateFeature\\(candidate, "${feature}"`));
  }
});

test("candidate billing exposes invoice, refund, cancellation and reconciliation routes", async () => {
  const routes = await read("../routes/candidateRoutes.js");
  assert.match(routes, /billing\/invoices\/:transactionId/);
  assert.match(routes, /billing\/transactions\/:transactionId\/refund/);
  assert.match(routes, /billing\/transactions\/:transactionId\/reconcile/);
  assert.match(routes, /billing\/cancellation/);
});

test("candidate checkout uses the official AES-128 iframe integration and secure result route", async () => {
  const controller = await read("../controllers/candidateBillingController.js");
  for (const field of ["billing_address", "billing_city", "billing_state", "billing_zip", "billing_country"]) {
    assert.match(controller, new RegExp(`${field}:`));
  }
  assert.match(controller, /integration_type: "iframe_normal"/);
  assert.match(controller, /CCAVENUE_CANDIDATE_CHECKOUT_MODE/);
  assert.match(controller, /candidate\/payment-result\?payment=/);
  assert.match(controller, /quoteCandidatePlan\(req\.body\?\.planKey, req\.body\?\.billingCycle\)/);
});

test("candidate CCAvenue callback is registered before CSRF middleware", async () => {
  const app = await read("../app.js");
  const callbackRoute = app.indexOf('"/api/v1/candidate/billing/ccavenue/return"');
  const csrfRegistration = app.indexOf('app.use("/api/v1", csrfMiddleware)');
  assert.notEqual(callbackRoute, -1);
  assert.notEqual(csrfRegistration, -1);
  assert.ok(callbackRoute < csrfRegistration, "CCAvenue callback must bypass browser CSRF validation");
});

test("resume templates and PDF printing are protected by plan limits", async () => {
  const controller = await read("../controllers/candidateController.js");
  const routes = await read("../routes/candidateRoutes.js");
  assert.match(routes, /resume\/print-authorize/);
  assert.match(controller, /isCandidateResumeTemplateAllowed/);
  assert.match(controller, /CANDIDATE_RESUME_PRINT_LIMIT_REACHED/);
  assert.match(controller, /resumePrintUsage/);
});

test("candidate renewal email escapes account and plan content", () => {
  const html = candidatePlanRenewalEmail({ name: "<script>alert(1)</script>", planName: "<img src=x>", expiresAt: new Date("2027-01-01T00:00:00Z"), plansUrl: "https://kitchenjobs.in/candidate/plans" });
  assert.doesNotMatch(html, /<script>|<img src=x>/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /&lt;img src=x&gt;/);
});

test("candidate plan operations include reminders and payment reconciliation", async () => {
  const [operations, reconciliation] = await Promise.all([
    read("../utils/candidatePlanOperations.js"),
    read("../utils/paymentReconciliation.js"),
  ]);
  assert.match(operations, /renewalReminderSentAt/);
  assert.match(reconciliation, /getCcavenueOrderStatus/);
  assert.match(reconciliation, /activateCandidatePlanFromTransaction/);
  assert.match(reconciliation, /activateRecruiterPlanFromTransaction/);
});
