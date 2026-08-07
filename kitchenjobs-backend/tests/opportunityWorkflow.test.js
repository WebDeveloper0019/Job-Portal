import test from "node:test";
import assert from "node:assert/strict";
import {
  assertApplicationTransition,
  getAllowedApplicationTransitions,
} from "../utils/applicationStateMachine.js";
import { validatePublishableJob } from "../utils/jobPostingValidation.js";

test("application workflow permits only forward recruiter actions", () => {
  assert.deepEqual(getAllowedApplicationTransitions("under_review"), [
    "shortlisted",
    "rejected",
  ]);
  assert.doesNotThrow(() =>
    assertApplicationTransition("under_review", "shortlisted")
  );
  assert.throws(
    () => assertApplicationTransition("shortlisted", "hired"),
    /cannot move/i
  );
  assert.throws(
    () => assertApplicationTransition("rejected", "under_review"),
    /cannot move/i
  );
});

test("interview transition requires a future schedule and valid mode", () => {
  assert.throws(
    () => assertApplicationTransition("shortlisted", "interview_scheduled"),
    /future interview/i
  );
  assert.doesNotThrow(() =>
    assertApplicationTransition("shortlisted", "interview_scheduled", {
      interview: {
        scheduledAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        mode: "online",
      },
    })
  );
});

test("published jobs require meaningful details and consistent ranges", () => {
  assert.throws(
    () =>
      validatePublishableJob({
        title: "Cook",
        description: "Too short",
        jobType: "full_time",
        workMode: "onsite",
        location: {},
        salary: { min: 30000, max: 20000 },
        experience: { min: 3, max: 1 },
        openings: 0,
      }),
    /highlighted job details/i
  );

  assert.doesNotThrow(() =>
    validatePublishableJob({
      title: "Commis Chef",
      description:
        "Prepare ingredients, maintain food safety and support daily kitchen service.",
      jobType: "full_time",
      workMode: "onsite",
      location: { city: "Pune" },
      salary: { min: 18000, max: 24000 },
      experience: { min: 0, max: 2 },
      openings: 2,
    })
  );
});

test("normal jobs reject internship-only data", () => {
  assert.throws(
    () =>
      validatePublishableJob({
        title: "Kitchen Helper",
        description:
          "Support food preparation, cleaning, stock handling and kitchen hygiene tasks.",
        jobType: "full_time",
        workMode: "onsite",
        location: { city: "Pune" },
        openings: 1,
        internshipDetails: { durationMonths: 3 },
      }),
    /highlighted job details/i
  );
});
