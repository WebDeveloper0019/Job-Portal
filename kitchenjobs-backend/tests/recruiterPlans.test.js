import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  assertRecruiterCanPublishJob,
  assertRecruiterCanScheduleInterview,
  assertRecruiterScreeningQuestionLimit,
  getRecruiterPlanEntitlements,
} from "../utils/recruiterPlans.js";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("recruiter plan catalog exposes job, unlock and AI entitlements", () => {
  const growth = getRecruiterPlanEntitlements({ name: "Growth" });

  assert.equal(growth.activeJobLimit, 20);
  assert.equal(growth.featuredJobCredits, 5);
  assert.equal(growth.candidateUnlocks, 200);
  assert.equal(growth.aiCredits, 1000);
  assert.equal(growth.customScreeningQuestionsPerJob, 5);
  assert.equal(growth.analyticsLevel, "advanced");
});

test("custom screening questions follow the recruiter plan per job", () => {
  assert.throws(
    () => assertRecruiterScreeningQuestionLimit(
      { plan: { name: "Free" } },
      [{ question: "Custom question" }]
    ),
    /default screening questions only/
  );

  assert.doesNotThrow(() => assertRecruiterScreeningQuestionLimit(
    { plan: { name: "Starter" } },
    Array.from({ length: 3 }, (_, index) => ({ question: `Question ${index + 1}` }))
  ));

  assert.throws(
    () => assertRecruiterScreeningQuestionLimit(
      { plan: { name: "Starter" } },
      Array.from({ length: 4 }, (_, index) => ({ question: `Question ${index + 1}` }))
    ),
    /allows 3 custom screening questions/
  );

  assert.doesNotThrow(() => assertRecruiterScreeningQuestionLimit(
    { plan: { name: "Free" } },
    Array.from({ length: 2 }, (_, index) => ({ question: `Legacy ${index + 1}` })),
    { existingQuestionCount: 2 }
  ));
});

test("recruiter cannot publish without verification or job credits", () => {
  assert.throws(
    () =>
      assertRecruiterCanPublishJob({
        recruiter: {
          verification: { status: "pending" },
          plan: { name: "Growth", availableJobCredits: 10 },
        },
      }),
    /Complete company verification/
  );

  assert.throws(
    () =>
      assertRecruiterCanPublishJob({
        recruiter: {
          verification: { status: "verified" },
          plan: { name: "Growth", availableJobCredits: 0 },
        },
      }),
    /job posting credits/
  );
});

test("recruiter create job flow commits the credit and job atomically", async () => {
  const recruiter = await read("../controllers/recruiterController.js");
  const model = await read("../models/Recruiter.js");

  assert.match(recruiter, /assertRecruiterCanPublishJob/);
  assert.match(
    recruiter,
    /getActiveRecruiterCreditFilter\("availableJobCredits"\)/
  );
  assert.match(recruiter, /\$inc: \{ "plan\.availableJobCredits": -1 \}/);
  assert.match(recruiter, /session\.withTransaction/);
  assert.match(recruiter, /Job\.create\(\[buildJobDocument\(\)\], \{ session \}\)/);
  assert.match(model, /candidateUnlocks/);
  assert.match(model, /aiCredits/);
  assert.match(model, /featuredJobCredits/);
});

test("a job already pending review cannot be published or charged again", async () => {
  const recruiter = await read("../controllers/recruiterController.js");

  assert.match(
    recruiter,
    /job\.status === "draft" && job\.moderationStatus === "pending"/
  );
  assert.match(recruiter, /This job is already pending review/);
});

test("approved jobs allow one description-only recruiter correction", async () => {
  const recruiter = await read("../controllers/recruiterController.js");
  const jobModel = await read("../models/Job.js");

  assert.match(jobModel, /recruiterDescriptionEditedAt/);
  assert.match(recruiter, /only the job description can be edited once/);
  assert.match(recruiter, /job\.recruiterDescriptionEditedAt = new Date\(\)/);
  assert.match(recruiter, /The job remains active/);
});

test("job credit is charged once and retained across moderation resubmission", async () => {
  const recruiter = await read("../controllers/recruiterController.js");
  const jobModel = await read("../models/Job.js");

  assert.match(jobModel, /postingCreditChargedAt/);
  assert.match(recruiter, /shouldChargeCredit = shouldPublish && !job\.postingCreditChargedAt/);
  assert.match(recruiter, /job\.postingCreditChargedAt = job\.postingCreditChargedAt \|\| new Date\(\)/);
});

test("recruiter interview scheduling requires credits except unlimited plans", () => {
  assert.throws(
    () =>
      assertRecruiterCanScheduleInterview({
        plan: { name: "Starter", interviewCredits: 0 },
      }),
    /interview scheduling credits/
  );

  assert.equal(
    assertRecruiterCanScheduleInterview({
      plan: { name: "Starter", interviewCredits: 2 },
    }).availableInterviewCredits,
    2
  );

  assert.equal(
    assertRecruiterCanScheduleInterview({
      plan: { name: "Professional", interviewCredits: 0 },
    }).availableInterviewCredits,
    Number.POSITIVE_INFINITY
  );
});

test("recruiter interview flow uses atomic credit deduction and interview email", async () => {
  const recruiter = await read("../controllers/recruiterController.js");
  const templates = await read("../utils/emailTemplates.js");

  assert.match(recruiter, /assertRecruiterCanScheduleInterview/);
  assert.match(recruiter, /getActiveRecruiterCreditFilter\("interviewCredits"\)/);
  assert.match(recruiter, /\$inc: \{ "plan\.interviewCredits": -1 \}/);
  assert.match(recruiter, /\$inc: \{ "plan\.interviewCredits": 1 \}/);
  assert.match(recruiter, /interviewScheduledEmail/);
  assert.match(templates, /export const interviewScheduledEmail/);
});

test("recruiter interviews endpoint lists active and completed recruiter interviews", async () => {
  const recruiter = await read("../controllers/recruiterController.js");
  const routes = await read("../routes/recruiterRoutes.js");

  assert.match(routes, /router\.get\("\/interviews", getRecruiterInterviews\)/);
  assert.match(recruiter, /export const getRecruiterInterviews/);
  assert.match(recruiter, /"interview\.status": \{ \$in: \["scheduled", "rescheduled", "completed"\] \}/);
  assert.match(recruiter, /"interview\.scheduledAt": \{ \$exists: true \}/);
  assert.match(recruiter, /getSafeSearchRegex\(req\.query\.keyword\)/);
  assert.match(recruiter, /formatRecruiterInterview/);
});

test("interview reminder scheduler claims each reminder stage once", async () => {
  const model = await read("../models/Application.js");
  const notification = await read("../models/Notification.js");
  const reminders = await read("../utils/interviewReminders.js");
  const templates = await read("../utils/emailTemplates.js");
  const server = await read("../server.js");

  assert.match(model, /reminderSentAt: Date/);
  assert.match(model, /reminder24SentAt: Date/);
  assert.match(model, /reminder2SentAt: Date/);
  assert.match(model, /followupSentAt: Date/);
  assert.match(notification, /"interview_reminder"/);
  assert.match(templates, /export const interviewReminderEmail/);
  assert.match(reminders, /export const runInterviewReminderSweep/);
  assert.match(reminders, /"interview\.reminder24SentAt": \{ \$exists: false \}/);
  assert.match(reminders, /"interview\.reminder2SentAt": \{ \$exists: false \}/);
  assert.match(reminders, /"interview\.followupSentAt": \{ \$exists: false \}/);
  assert.match(reminders, /\[claimField\]: \{ \$exists: false \}/);
  assert.match(reminders, /type: "interview_reminder"/);
  assert.match(reminders, /sendEmailSafely/);
  assert.match(server, /startInterviewReminderScheduler\(\)/);
  assert.match(server, /stopInterviewReminderScheduler\(\)/);
});
