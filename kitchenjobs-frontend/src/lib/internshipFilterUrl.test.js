import test from "node:test";
import assert from "node:assert/strict";
import {
  buildInternshipFilterPath,
  parseInternshipFilterPath,
} from "./internshipFilterUrl.js";

test("internship filters survive readable URL round-trip", () => {
  const path = buildInternshipFilterPath({
    keyword: "kitchen intern",
    location: ["Delhi", "Mumbai"],
    durationBands: ["2-3", "6-plus"],
    stipendMin: 10000,
    stipendMax: 30000,
    departments: ["kitchen_operations", "hotel_operations"],
    postedDate: "7d",
    sort: "salary_high_to_low",
  });

  assert.equal(
    path,
    "/internships/kitchen-intern-internships/in-delhi,mumbai/duration-2-3,6-plus/stipend-10000-30000/departments-kitchen-operations,hotel-operations/posted-7d/sort-salary-high-to-low"
  );
  assert.deepEqual(parseInternshipFilterPath(path), {
    keyword: "kitchen intern",
    location: ["Delhi", "Mumbai"],
    durationBands: ["2-3", "6-plus"],
    stipendMin: "10000",
    stipendMax: "30000",
    departments: ["kitchen_operations", "hotel_operations"],
    postedDate: "7d",
    sort: "salary_high_to_low",
  });
});
