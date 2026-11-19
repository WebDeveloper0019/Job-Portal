import assert from "node:assert/strict";
import test from "node:test";

import { buildCandidateActivationChecklist } from "../utils/candidateActivation.js";

test("candidate activation checklist uses real profile evidence", () => {
  const checklist = buildCandidateActivationChecklist({
    user: { email: "candidate@example.com", isEmailVerified: true },
    currentCity: "Delhi",
    jobPreferences: {
      preferredRoles: ["Cook"],
      jobTypes: ["full_time"],
      availableFrom: new Date("2026-11-20T00:00:00.000Z"),
    },
    resume: { publicId: "private/resume.pdf" },
  });

  assert.equal(checklist.ready, true);
  assert.equal(checklist.completedCount, 5);
  assert.equal(checklist.nextItem, null);
});

test("candidate activation checklist returns the first useful next action", () => {
  const checklist = buildCandidateActivationChecklist({
    user: { email: "candidate@example.com", isEmailVerified: true },
    currentCity: "Delhi",
    jobPreferences: {},
  });

  assert.equal(checklist.ready, false);
  assert.equal(checklist.completedCount, 2);
  assert.equal(checklist.nextItem.key, "workPreference");
  assert.equal(checklist.nextItem.href, "/candidate/profile");
});

test("default availability and a draft resume are not treated as answers", () => {
  const checklist = buildCandidateActivationChecklist({
    user: { phone: "9999999999", isPhoneVerified: true },
    currentCity: "Delhi",
    jobPreferences: {
      preferredRoles: ["Cook"],
      jobTypes: ["full_time"],
      availabilityStatus: "actively_looking",
    },
    resume: { studio: { status: "draft" } },
  });

  assert.equal(checklist.items.find((item) => item.key === "availability").completed, false);
  assert.equal(checklist.items.find((item) => item.key === "resume").completed, false);
});

