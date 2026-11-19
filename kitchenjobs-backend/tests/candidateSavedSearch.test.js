import test from "node:test";
import assert from "node:assert/strict";

import {
  normalizeSavedSearchName,
  normalizeSavedSearchPath,
} from "../utils/candidateSavedSearch.js";

test("normalizes local job and internship search paths", () => {
  assert.deepEqual(normalizeSavedSearchPath("/en/jobs/in-delhi?sort=latest#results"), {
    path: "/en/jobs/in-delhi?sort=latest",
    opportunityType: "jobs",
  });
  assert.deepEqual(normalizeSavedSearchPath("/internships?location=Delhi"), {
    path: "/internships?location=Delhi",
    opportunityType: "internships",
  });
});

test("rejects external and unrelated saved-search paths", () => {
  assert.throws(() => normalizeSavedSearchPath("https://example.com/jobs"), /Only KitchenJobs/);
  assert.throws(() => normalizeSavedSearchPath("/candidate/profile"), /Only job and internship/);
  assert.throws(() => normalizeSavedSearchPath("//example.com/jobs"), /Only KitchenJobs/);
  assert.throws(() => normalizeSavedSearchPath("/enjobs"), /Only job and internship/);
});

test("normalizes saved-search names without control characters", () => {
  assert.equal(normalizeSavedSearchName("  Chef\n jobs   Delhi  ", "jobs"), "Chef jobs Delhi");
  assert.equal(normalizeSavedSearchName("", "internships"), "Internship search");
});
