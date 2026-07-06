import test from "node:test";
import assert from "node:assert/strict";
import {
  extractPublicJobId,
  generatePublicJobId,
  getPublicIdType,
  isValidPublicJobUrl,
} from "../utils/publicJobId.js";

test("permanent ID is extracted from modified SEO text", () => {
  assert.equal(
    extractPublicJobId("random-text-anything-here-intern-061"),
    "intern-061"
  );
  assert.equal(
    extractPublicJobId("changed-job-title-job-a7f3c91d2e"),
    "job-a7f3c91d2e"
  );
});

test("malformed public URLs are rejected", () => {
  assert.equal(isValidPublicJobUrl("kitchen-operations-intern-delhi"), false);
  assert.equal(
    isValidPublicJobUrl("kitchen-operations-intern-delhi-intern"),
    false
  );
  assert.equal(isValidPublicJobUrl("chef-delhi-job-061"), true);
});

test("generated IDs use type prefixes and collision-resistant values", () => {
  const jobId = generatePublicJobId("full_time");
  const internshipId = generatePublicJobId("internship");

  assert.match(jobId, /^job-[a-f0-9]{10}$/);
  assert.match(internshipId, /^intern-[a-f0-9]{10}$/);
  assert.equal(getPublicIdType(jobId), "job");
  assert.equal(getPublicIdType(internshipId), "internship");
});
