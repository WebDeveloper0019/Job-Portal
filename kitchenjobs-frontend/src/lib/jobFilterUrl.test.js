import test from "node:test";
import assert from "node:assert/strict";
import {
  buildJobFilterPath,
  isPrettyJobFilterPath,
  parseJobFilterPath,
} from "./jobFilterUrl.js";

test("multiple job types survive URL encoding and parsing", () => {
  const path = buildJobFilterPath({
    jobType: ["full_time", "part_time"],
  });

  assert.equal(path, "/jobs/full-time,part-time-jobs");
  assert.deepEqual(parseJobFilterPath(path), {
    jobType: ["full_time", "part_time"],
  });
});

test("multiple job types and categories round-trip together", () => {
  const path = buildJobFilterPath({
    jobType: ["part_time", "contract"],
    category: ["chef", "bakery"],
    location: "Delhi",
  });

  assert.deepEqual(parseJobFilterPath(path), {
    jobType: ["part_time", "contract"],
    category: ["chef", "bakery"],
    location: "Delhi",
  });
});

test("multiple locations remain separate path values", () => {
  const path = buildJobFilterPath({
    location: ["Delhi", "Mumbai"],
  });

  assert.equal(path, "/jobs/all-jobs/in-delhi,mumbai");
  assert.deepEqual(parseJobFilterPath(path), {
    location: ["Delhi", "Mumbai"],
  });
});

test("multiple experience bands and salary values round-trip", () => {
  const path = buildJobFilterPath({
    experienceBands: ["fresher", "1-2", "5-plus"],
    salaryMin: ["10000", "30000"],
  });

  assert.equal(
    path,
    "/jobs/all-jobs/experience-fresher,1-2,5-plus/salary-10000,30000"
  );
  assert.deepEqual(parseJobFilterPath(path), {
    experienceBands: ["fresher", "1-2", "5-plus"],
    salaryMin: ["10000", "30000"],
  });
});

test("advanced filters round-trip through readable path segments", () => {
  const path = buildJobFilterPath({
    salaryMinLpa: 3,
    salaryMaxLpa: 12,
    departments: ["kitchen_operations", "front_office"],
    jobProfiles: ["Sous Chef", "Hotel Manager"],
    postedDate: "7d",
    workMode: ["onsite", "hybrid"],
  });

  assert.deepEqual(parseJobFilterPath(path), {
    workMode: ["onsite", "hybrid"],
    salaryMinLpa: "3",
    salaryMaxLpa: "12",
    departments: ["kitchen_operations", "front_office"],
    jobProfiles: ["Sous Chef", "Hotel Manager"],
    postedDate: "7d",
  });
});

test("all active jobs-page filters survive a shareable URL round-trip", () => {
  const path = buildJobFilterPath({
    keyword: "sous chef",
    jobType: ["full_time", "contract"],
    location: ["Delhi"],
    experienceBands: ["2-4"],
    salaryMinLpa: 4,
    salaryMaxLpa: 18,
    departments: ["kitchen_operations", "hotel_operations"],
    postedDate: "3d",
    sort: "salary_high_to_low",
  });

  assert.deepEqual(parseJobFilterPath(path), {
    keyword: "sous chef",
    jobType: ["full_time", "contract"],
    location: "Delhi",
    experienceBands: ["2-4"],
    salaryMinLpa: "4",
    salaryMaxLpa: "18",
    departments: ["kitchen_operations", "hotel_operations"],
    postedDate: "3d",
    sort: "salary_high_to_low",
  });
});


test("pretty job matcher only accepts jobs routes", () => {
  assert.equal(isPrettyJobFilterPath("/jobs/full-time-jobs"), true);
  assert.equal(isPrettyJobFilterPath("/jobs/all-jobs/in-delhi"), true);
  assert.equal(isPrettyJobFilterPath("/candidate/saved-jobs"), false);
  assert.equal(isPrettyJobFilterPath("/recruiter/posted-jobs"), false);
});
