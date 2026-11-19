import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = (relative) => readFile(new URL(relative, import.meta.url), "utf8");

test("high-impact user forms show field-level validation and move to the first error", async () => {
  const [support, checkout, password, newJob, editJob, company, verification, article, application, candidateRegistration, recruiterRegistration, contact] = await Promise.all([
    source("../components/support/NewSupportTicketForm.jsx"),
    source("../app/candidate/checkout/page.jsx"),
    source("../components/auth/CreatePasswordForm.jsx"),
    source("../app/recruiter/jobs/new/page.jsx"),
    source("../app/recruiter/jobs/[jobId]/edit/page.jsx"),
    source("../app/recruiter/onboarding/RecruiterOnboardingDetailsForm.jsx"),
    source("../app/recruiter/onboarding/verification/RecruiterOnboardingVerificationForm.jsx"),
    source("../components/support/HelpArticleEditor.jsx"),
    source("../components/jobs/ApplyOpportunityModal.jsx"),
    source("../components/auth/RegisterForm.jsx"),
    source("../app/recruiter/register/page.jsx"),
    source("../app/contact/page.jsx"),
  ]);

  for (const form of [support, checkout, password, newJob, editJob, company, verification, article, candidateRegistration, recruiterRegistration, contact]) {
    assert.match(form, /fieldErrors|formErrors|validationErrors/);
    assert.match(form, /focusFirstInvalidField|scrollIntoView/);
  }

  assert.match(application, /questionErrors/);
  assert.match(application, /scrollIntoView/);

  assert.match(support, /Explain the problem using at least 20 characters/);
  assert.doesNotMatch(support, /disabled=\{submitting \|\| form\.description/);
  assert.match(checkout, /field\.validationMessage/);
  assert.match(password, /validationErrors\.confirmPassword/);
  assert.match(article, /validationErrors\.content/);
  assert.match(candidateRegistration, /noValidate/);
  assert.match(recruiterRegistration, /noValidate/);
  assert.match(contact, /noValidate/);
});
