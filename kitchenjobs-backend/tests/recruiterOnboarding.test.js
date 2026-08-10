import test from "node:test";
import assert from "node:assert/strict";
import {
  getRequiredRecruiterProfileErrors,
  getRecruiterOnboardingStatus,
  syncRecruiterOnboardingStatus,
} from "../utils/recruiterOnboarding.js";

const completeProfile = {
  companyName: "Annapurna Foods",
  businessType: "restaurant",
  description: "A neighbourhood restaurant hiring its kitchen team.",
  contactPerson: { name: "Riya Shah", designation: "Owner" },
  address: {
    line1: "12 FC Road",
    city: "Pune",
    state: "Maharashtra",
    country: "India",
    pincode: "411004",
  },
};

test("required profile completion ignores optional fields", () => {
  assert.deepEqual(getRequiredRecruiterProfileErrors(completeProfile), {});
});

test("required profile errors use field paths consumed by the UI", () => {
  const errors = getRequiredRecruiterProfileErrors({});
  assert.equal(errors.companyName, "Company display name is required.");
  assert.equal(errors.businessType, "Choose a business category.");
  assert.equal(errors["contactPerson.name"], "Contact name is required.");
  assert.equal(errors["address.city"], "Hiring city is required.");
});

test("onboarding advances verification, profile, then completion", () => {
  assert.equal(getRecruiterOnboardingStatus(completeProfile).nextStep, "hiring_mode");

  const modeSelected = {
    ...completeProfile,
    onboarding: { hiringModeSelected: true },
  };
  assert.equal(getRecruiterOnboardingStatus(modeSelected).nextStep, "verification");

  const submitted = {
    ...modeSelected,
    verification: { status: "pending" },
  };
  assert.equal(getRecruiterOnboardingStatus(submitted).nextStep, "submitted");

  const verified = {
    ...submitted,
    verification: { status: "verified" },
  };
  assert.equal(getRecruiterOnboardingStatus(verified).nextStep, "complete");

  const recruiter = { ...verified };
  const synced = syncRecruiterOnboardingStatus(recruiter, new Date("2026-08-04T00:00:00Z"));
  assert.equal(synced.completed, true);
  assert.equal(recruiter.onboarding.requiredProfileCompleted, true);
  assert.equal(recruiter.onboarding.completedAt.toISOString(), "2026-08-04T00:00:00.000Z");
});
