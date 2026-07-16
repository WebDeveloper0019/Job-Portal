import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import Company from "../models/Company.js";
import CompanyLocation from "../models/CompanyLocation.js";
import CompanyMembership from "../models/CompanyMembership.js";
import CompanyFollow from "../models/CompanyFollow.js";
import CompanyReview from "../models/CompanyReview.js";
import Job from "../models/Job.js";
import { COMPANY_ROLE_PERMISSIONS, membershipCan } from "../utils/companyWorkspace.js";

test("company is a first-class organization with dual account modes", () => {
  assert.ok(Company.schema.path("accountMode"));
  assert.deepEqual(Company.schema.path("accountMode").enumValues, ["normal", "enterprise", "agency"]);
  assert.ok(Company.schema.path("verification.status"));
  assert.ok(Company.schema.path("metrics.activeJobsCount"));
});

test("company memberships support enterprise roles and authorization", () => {
  assert.ok(CompanyMembership.schema.path("company"));
  assert.ok(CompanyMembership.schema.path("user"));
  assert.equal(membershipCan({ role: "owner" }, "company:update"), true);
  assert.equal(membershipCan({ role: "recruiter" }, "job:manage"), true);
  assert.equal(membershipCan({ role: "interviewer" }, "billing:manage"), false);
  assert.ok(COMPANY_ROLE_PERMISSIONS.admin.includes("member:manage"));
});

test("company locations and jobs preserve canonical company ownership", () => {
  assert.ok(CompanyLocation.schema.path("company"));
  assert.ok(CompanyLocation.schema.path("address.city"));
  assert.ok(Job.schema.path("companyId"));
  assert.ok(Job.schema.path("outletId"));
  assert.ok(Job.schema.path("moderationStatus"));
});

test("public company marketplace content is eligibility and moderation aware", () => {
  assert.ok(Company.schema.path("coverImageReview.status"));
  assert.ok(Company.schema.path("media").schema.path("moderationStatus"));
  assert.ok(CompanyFollow.schema.path("alerts.newJobs"));
  assert.ok(CompanyFollow.schema.path("alerts.categories"));
  assert.deepEqual(CompanyReview.schema.path("type").enumValues, ["employment", "interview"]);
  assert.deepEqual(CompanyReview.schema.path("moderationStatus").enumValues, ["pending", "approved", "rejected", "flagged"]);
  assert.ok(CompanyReview.schema.path("verifiedRelationship"));
});

test("admin job moderation exposes and filters the real moderation state", async () => {
  const adminController = await readFile(
    new URL("../controllers/adminController.js", import.meta.url),
    "utf8"
  );

  assert.match(adminController, /moderationStatus: job\.moderationStatus/);
  assert.match(adminController, /filter\.moderationStatus = req\.query\.moderationStatus/);
  assert.match(adminController, /Only active jobs can be featured/);
});
