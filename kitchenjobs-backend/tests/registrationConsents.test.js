import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import User from "../models/user.model.js";
import PendingRegistration from "../models/pendingRegistration.model.js";

test("user registration consent decisions are durable audit fields", () => {
  assert.ok(User.schema.path("consents.terms.accepted"));
  assert.ok(User.schema.path("consents.terms.decidedAt"));
  assert.ok(User.schema.path("consents.terms.policyVersion"));
  assert.ok(User.schema.path("consents.contactByPhoneAndEmail.accepted"));
  assert.ok(User.schema.path("consents.jobAlertsAndNewsletter.accepted"));
  assert.ok(User.schema.path("consents.registrationSource"));
  assert.ok(PendingRegistration.schema.path("consents"));
});

test("backend requires terms and carries all consent decisions through OTP and Google signup", async () => {
  const source = await readFile(new URL("../controllers/auth.controller.js", import.meta.url), "utf8");
  assert.match(source, /TERMS_CONSENT_REQUIRED/);
  assert.match(source, /termsAccepted === true/);
  assert.match(source, /contactConsent === true/);
  assert.match(source, /jobAlertsNewsletterConsent === true/);
  assert.match(source, /consents: pendingRegistration\.consents/);
  assert.match(source, /buildRegistrationConsents\(req, "google"\)/);
});

test("candidate and recruiter registration checkboxes default unchecked and link policies", async () => {
  const [candidate, recruiter] = await Promise.all([
    readFile(new URL("../../kitchenjobs-frontend/src/components/auth/RegisterForm.jsx", import.meta.url), "utf8"),
    readFile(new URL("../../kitchenjobs-frontend/src/app/recruiter/register/page.jsx", import.meta.url), "utf8"),
  ]);
  for (const source of [candidate, recruiter]) {
    assert.match(source, /termsAccepted: false/);
    assert.match(source, /contactConsent: false/);
    assert.match(source, /jobAlertsNewsletterConsent: false/);
    assert.match(source, /href="\/terms-conditions"/);
    assert.match(source, /href="\/privacy-policy"/);
  }
});

test("admin candidate and recruiter detail pages expose consent audits", async () => {
  const [admin, candidatePage, recruiterPage] = await Promise.all([
    readFile(new URL("../controllers/adminController.js", import.meta.url), "utf8"),
    readFile(new URL("../../kitchenjobs-frontend/src/app/kj-ops-console/users/candidates/[id]/page.jsx", import.meta.url), "utf8"),
    readFile(new URL("../../kitchenjobs-frontend/src/app/kj-ops-console/users/recruiters/[id]/page.jsx", import.meta.url), "utf8"),
  ]);
  assert.match(admin, /consents: user\?\.consents/);
  assert.match(candidatePage, /Registration consent audit/);
  assert.match(recruiterPage, /Registration consent audit/);
});
