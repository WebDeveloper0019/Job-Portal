import test from "node:test";
import assert from "node:assert/strict";

process.env.NODE_ENV = "test";

const source = await import("node:fs/promises").then(({ readFile }) =>
  readFile(new URL("../utils/seedJobs.js", import.meta.url), "utf8")
);

test("100-job seed covers all active job-page filter values", () => {
  assert.match(source, /buildJobs\(100\)/);
  assert.match(source, /publicId = `job-/);

  for (const value of [
    "full_time",
    "part_time",
    "contract",
    "temporary",
    "fresher",
    "Delhi",
    "Gurgaon",
    "Noida",
    "Mumbai",
    "Bengaluru",
    "Goa",
    "Pune",
    "Hyderabad",
    "Chennai",
    "Kolkata",
    "chef",
    "bakery",
    "kitchen_staff",
    "hotel",
    "restaurant",
    "housekeeping",
    "front_office",
  ]) {
    assert.ok(source.includes(`"${value}"`), `Missing seed coverage for ${value}`);
  }
});

test("seed replaces only demo jobs and cannot delete recruiter jobs", () => {
  assert.match(
    source,
    /Job\.deleteMany\(\{ seedSource: "demo_jobs" \}\)/
  );
  assert.match(source, /seedSource: "demo_jobs"/);
  assert.doesNotMatch(source, /deleteMany\(\{ jobType:/);
  assert.match(source, /Job\.collection\.insertMany/);
  assert.match(source, /bumpCacheVersion\("jobs"\)/);
  assert.doesNotMatch(source, /User\.deleteMany|Application\.deleteMany/);
});
