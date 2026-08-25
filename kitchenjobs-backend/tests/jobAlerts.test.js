import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import JobAlert from "../models/JobAlert.js";
import JobAlertConfig from "../models/JobAlertConfig.js";
import JobAlertQuota from "../models/JobAlertQuota.js";
import DeliveryLog from "../models/DeliveryLog.js";
import { evaluateJobMatch } from "../services/jobAlerts/matchingEngine.js";
import { isJobNotifiable, nextAllowedDeliveryAt } from "../services/jobAlerts/deliveryPolicy.js";

const config = {
  minimumScore: 60,
  weights: { role: 25, skills: 20, experience: 15, location: 15, salary: 10, employmentType: 10, availability: 5 },
};

const candidate = {
  openToWork: true,
  totalExperienceMonths: 36,
  skills: ["Indian cuisine", "food safety", "kitchen operations"],
  jobPreferences: {
    preferredRoles: ["Commis Chef"],
    preferredLocations: ["New Delhi"],
    jobTypes: ["full_time"],
    expectedSalaryMin: 25000,
    salaryPeriod: "monthly",
    availabilityStatus: "actively_looking",
  },
};

const job = {
  title: "Commis Chef - Indian Cuisine",
  category: "Kitchen Operations",
  skills: ["Indian cuisine", "food safety"],
  jobType: "full_time",
  experience: { min: 1 },
  location: { city: "New Delhi", state: "Delhi", country: "India" },
  salary: { min: 30000, max: 40000, period: "monthly" },
  company: { industry: "Hospitality" },
};

test("employment preference is a strict eligibility gate", () => {
  const result = evaluateJobMatch(candidate, { ...job, jobType: "internship" }, config);
  assert.equal(result.eligible, false);
  assert.equal(result.reason, "employment_type");
});

test("a strongly relevant job meets the configured score", () => {
  const result = evaluateJobMatch(candidate, job, config);
  assert.equal(result.eligible, true);
  assert.ok(result.score >= config.minimumScore);
  assert.equal(result.breakdown.location, 100);
  assert.equal(result.breakdown.employmentType, 100);
});

test("one alert per candidate and job is enforced by a unique index", () => {
  const index = JobAlert.schema.indexes().find(([fields]) => fields.candidateUser === 1 && fields.job === 1);
  assert.ok(index);
  assert.equal(index[1].unique, true);
});

test("reminders use job engagement and not notification read state", async () => {
  const service = await readFile(new URL("../services/jobAlerts/service.js", import.meta.url), "utf8");
  assert.match(service, /engagement\?\.viewed/);
  assert.match(service, /engagement\?\.applied/);
  assert.match(service, /engagement\?\.saved/);
  assert.doesNotMatch(service, /notification.*isRead|isRead.*notification/i);
});

test("BullMQ jobs include retries, backoff, rate limiting and delayed reminders", async () => {
  const queues = await readFile(new URL("../services/jobAlerts/queues.js", import.meta.url), "utf8");
  assert.match(queues, /from "bullmq"/);
  assert.match(queues, /attempts: 5/);
  assert.match(queues, /backoff: \{ type: "exponential"/);
  assert.match(queues, /limiter:/);
  assert.match(queues, /delay: Math\.max\(0, delay\)/);
  assert.match(queues, /worker\.on\("error"/);
  assert.match(queues, /queue\.on\("error"/);
  assert.match(queues, /lastInfrastructureError/);
  assert.match(queues, /isValkeyReady/);
  assert.match(queues, /stableMessage/);
});

test("notification frequency limits and cooldown are configurable", () => {
  assert.equal(JobAlertConfig.schema.path("maxEmailsPerCandidatePerDay").defaultValue, 10);
  assert.equal(JobAlertConfig.schema.path("maxWhatsappPerCandidatePerDay").defaultValue, 2);
  assert.equal(JobAlertConfig.schema.path("jobCooldownMinutes").defaultValue, 30);
  assert.equal(JobAlertConfig.schema.path("dailyPriorityLimit").defaultValue, 10);
  const quotaIndex = JobAlertQuota.schema.indexes().find(([fields]) => fields.candidateUser === 1 && fields.dateKey === 1);
  assert.equal(quotaIndex?.[1]?.unique, true);
});

test("paused, filled, expired and deadline-passed jobs are not notifiable", () => {
  const active = { status: "active", moderationStatus: "approved", expiresAt: new Date(Date.now() + 86400000), internshipDetails: { applicationDeadline: new Date(Date.now() + 86400000) } };
  assert.equal(isJobNotifiable(active), true);
  assert.equal(isJobNotifiable({ ...active, status: "paused" }), false);
  assert.equal(isJobNotifiable({ ...active, isFilled: true }), false);
  assert.equal(isJobNotifiable({ ...active, expiresAt: new Date(Date.now() - 1) }), false);
  assert.equal(isJobNotifiable({ ...active, internshipDetails: { applicationDeadline: new Date(Date.now() - 1) } }), false);
});

test("quiet hours defer delivery until the configured daytime window", () => {
  const atTwoAmIndia = new Date("2026-07-15T20:30:00.000Z");
  const next = nextAllowedDeliveryAt(atTwoAmIndia, "Asia/Kolkata", { quietHoursStart: 22, quietHoursEnd: 9 });
  const hour = Number(new Intl.DateTimeFormat("en", { timeZone: "Asia/Kolkata", hour: "2-digit", hourCycle: "h23" }).format(next));
  assert.equal(hour, 9);
  assert.ok(next > atTwoAmIndia);
});

test("final workers enforce consent, account, application, ranking and daily quota checks", async () => {
  const service = await readFile(new URL("../services/jobAlerts/service.js", import.meta.url), "utf8");
  assert.match(service, /emailJobAlertsConsent !== true/);
  assert.match(service, /whatsappJobAlertsConsent !== true/);
  assert.match(service, /user\.status !== "active"/);
  assert.match(service, /await hasApplied/);
  assert.match(service, /isTopRankedForToday/);
  assert.match(service, /reserveDailyQuota/);
  assert.match(service, /claimChannel/);
  assert.match(service, /unsubscribeUrlFor/);
});

test("WhatsApp job alerts are independent from email and use the six approved variables", async () => {
  const service = await readFile(new URL("../services/jobAlerts/service.js", import.meta.url), "utf8");
  const msg91 = await readFile(new URL("../utils/msg91.js", import.meta.url), "utf8");
  assert.match(service, /whatsappAllowed/);
  assert.match(service, /enqueueWhatsappReminder/);
  assert.match(service, /location: formatLocation/);
  assert.match(service, /salary: formatSalary/);
  assert.match(msg91, /variables: \[candidateName, jobTitle, location, salary, companyName, trackingUrl\]/);
  assert.match(msg91, /MSG91_WHATSAPP_JOB_ALERT_TEMPLATE/);
});

test("WhatsApp delivery logs and webhook statuses are supported", async () => {
  assert.ok(DeliveryLog.schema.path("channel").enumValues.includes("whatsapp"));
  assert.ok(DeliveryLog.schema.path("status").enumValues.includes("read"));
  const webhook = await readFile(new URL("../controllers/msg91WebhookController.js", import.meta.url), "utf8");
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.match(webhook, /whatsappJobAlertsConsent/);
  assert.match(webhook, /STOP/);
  assert.match(webhook, /MSG91_WEBHOOK_SECRET/);
  assert.match(app, /webhooks\/msg91\/whatsapp/);
});

test("all approved event templates are connected", async () => {
  const msg91 = await readFile(new URL("../utils/msg91.js", import.meta.url), "utf8");
  const notifications = await readFile(new URL("../utils/whatsappNotifications.js", import.meta.url), "utf8");
  for (const template of [
    "MSG91_WHATSAPP_INTERVIEW_SCHEDULED_TEMPLATE",
    "MSG91_WHATSAPP_INTERVIEW_REMINDER_TEMPLATE",
    "MSG91_WHATSAPP_APPLICATION_STATUS_TEMPLATE",
    "MSG91_WHATSAPP_APPLICATION_SUBMITTED_TEMPLATE",
    "MSG91_WHATSAPP_CANDIDATE_INVITE_TEMPLATE",
  ]) assert.match(msg91, new RegExp(template));
  assert.match(notifications, /sendApplicationSubmittedWhatsapp/);
  assert.match(notifications, /sendApplicationStatusWhatsapp/);
  assert.match(notifications, /sendInterviewScheduledWhatsapp/);
  assert.match(notifications, /sendInterviewReminderWhatsapp/);
  assert.match(notifications, /sendCandidateInviteWhatsapp/);
});
