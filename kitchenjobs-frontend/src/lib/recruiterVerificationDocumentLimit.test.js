import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = (relative) => readFile(new URL(relative, import.meta.url), "utf8");

test("recruiter onboarding explains and enforces the five other-document limit", async () => {
  const form = await source(
    "../app/recruiter/onboarding/verification/RecruiterOnboardingVerificationForm.jsx"
  );

  assert.match(form, /MAX_OTHER_DOCUMENTS = 5/);
  assert.match(form, /otherDocuments\.length/);
  assert.match(form, /Maximum \$\{MAX_OTHER_DOCUMENTS\} files/);
  assert.match(form, /multiple=\{isOther\}/);
  assert.match(form, /fieldErrors\.otherDocuments/);
});

test("recruiters can remove legacy excess other documents inline", async () => {
  const form = await source(
    "../app/recruiter/onboarding/verification/RecruiterOnboardingVerificationForm.jsx"
  );

  assert.match(form, /deleteOtherDocument/);
  assert.match(form, /verification\/documents\/\$\{documentId\}/);
  assert.match(form, /Trash2/);
  assert.match(form, /Delete/);
});
