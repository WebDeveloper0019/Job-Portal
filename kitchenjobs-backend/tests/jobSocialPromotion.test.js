import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  buildJobSocialDestinationUrl,
  buildLinkedInJobCaption,
  jobSocialPromotionEligibility,
  normalizeLinkedInPostUrl,
} from "../utils/jobSocialPromotion.js";

const sampleJob = {
  _id: "job-id",
  publicId: "job-abc1234567",
  slug: "commis-chef-delhi-job-abc1234567",
  title: "Commis Chef",
  company: { name: "ABC Restaurant" },
  jobType: "full_time",
  status: "active",
  moderationStatus: "approved",
  isFilled: false,
  expiresAt: "2026-12-31T00:00:00.000Z",
  location: { city: "Delhi", state: "Delhi" },
  salary: { min: 18000, max: 22000, period: "monthly", isDisclosed: true },
  experience: { min: 1, max: 2, level: "experienced" },
  openings: 2,
  socialPromotion: { allowed: true },
};

test("only approved, active and recruiter-authorized opportunities are shareable", () => {
  const now = new Date("2026-10-07T00:00:00.000Z");
  assert.equal(jobSocialPromotionEligibility(sampleJob, now).eligible, true);
  assert.equal(jobSocialPromotionEligibility({ ...sampleJob, status: "paused" }, now).eligible, false);
  assert.equal(jobSocialPromotionEligibility({ ...sampleJob, moderationStatus: "pending" }, now).eligible, false);
  assert.equal(jobSocialPromotionEligibility({ ...sampleJob, isFilled: true }, now).eligible, false);
  assert.equal(jobSocialPromotionEligibility({ ...sampleJob, socialPromotion: { allowed: false } }, now).eligible, false);
  assert.equal(jobSocialPromotionEligibility({ ...sampleJob, expiresAt: "2026-10-01T00:00:00.000Z" }, now).eligible, false);
});

test("LinkedIn promotion uses a tracked KitchenJobs URL and identifies the real employer", () => {
  const destination = buildJobSocialDestinationUrl(sampleJob);
  const caption = buildLinkedInJobCaption(sampleJob, destination);
  assert.match(destination, /\/en\/jobs\/commis-chef-delhi-job-abc1234567/);
  assert.match(destination, /utm_source=linkedin/);
  assert.match(destination, /utm_content=job-abc1234567/);
  assert.match(caption, /ABC Restaurant is hiring through KitchenJobs/);
  assert.match(caption, /Apply on KitchenJobs|apply on KitchenJobs/i);
  assert.match(caption, /#KitchenJobs/);
});

test("only real HTTPS LinkedIn post URLs can be recorded", () => {
  assert.equal(normalizeLinkedInPostUrl("https://www.linkedin.com/posts/kitchenjobs_example"), "https://www.linkedin.com/posts/kitchenjobs_example");
  assert.equal(normalizeLinkedInPostUrl("http://www.linkedin.com/posts/example"), "");
  assert.equal(normalizeLinkedInPostUrl("https://linkedin.example.com/posts/example"), "");
});

test("recruiter consent, admin routes and audited share history are connected", async () => {
  const [model, recruiterController, adminController, routes] = await Promise.all([
    readFile(new URL("../models/Job.js", import.meta.url), "utf8"),
    readFile(new URL("../controllers/recruiterController.js", import.meta.url), "utf8"),
    readFile(new URL("../controllers/adminController.js", import.meta.url), "utf8"),
    readFile(new URL("../routes/adminRoutes.js", import.meta.url), "utf8"),
  ]);
  assert.match(model, /socialPromotion/);
  assert.match(model, /recruiter_job_form/);
  assert.match(recruiterController, /socialPromotionAllowed/);
  assert.match(adminController, /job_shared_on_linkedin/);
  assert.match(routes, /jobs\/:jobId\/social-promotion/);
  assert.match(routes, /jobs\/:jobId\/social-promotion\/linkedin/);
});
