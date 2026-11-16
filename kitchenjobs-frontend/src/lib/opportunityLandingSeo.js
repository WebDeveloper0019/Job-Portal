import { HOSPITALITY_INTERNSHIP_TITLES, HOSPITALITY_JOB_TITLES } from "../constants/hospitalityRoles.js";
import { parseInternshipFilterPath } from "./internshipFilterUrl.js";
import { parseJobFilterPath } from "./jobFilterUrl.js";

const CATEGORY_OPTIONS = [
  ["kitchen_operations", "Kitchen Operations"], ["bakery_pastry", "Bakery & Pastry"],
  ["fb_service", "F&B Service"], ["housekeeping", "Housekeeping"],
  ["front_office", "Front Office"], ["restaurant_management", "Restaurant Management"],
  ["hotel_operations", "Hotel Operations"],
].map(([value, label]) => ({ value, label }));
const JOB_TYPE_OPTIONS = [["full_time", "Full Time"], ["part_time", "Part Time"], ["contract", "Contract"]].map(([value, label]) => ({ value, label }));
const JOB_PROFILE_OPTIONS = HOSPITALITY_JOB_TITLES.map((label) => ({ label, value: label }));
const INTERNSHIP_PROFILE_OPTIONS = HOSPITALITY_INTERNSHIP_TITLES.map((label) => ({ label, value: label }));
const INTERNSHIP_DURATION_OPTIONS = [["1", "1 Month"], ["2-3", "2-3 Months"], ["4-6", "4-6 Months"], ["6-plus", "6+ Months"]].map(([value, label]) => ({ value, label }));

const values = (value) => Array.isArray(value) ? value.filter(Boolean) : value ? [value] : [];
const single = (value) => values(value).length === 1 ? values(value)[0] : "";
const optionLabel = (options, value) => options.find((option) => option.value === value)?.label || "";
const titleCase = (value) => String(value || "").replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
const knownLabel = (options, value) => options.find((option) => option.label.toLowerCase() === String(value || "").toLowerCase())?.label || "";
const hasMultiple = (filters) => Object.values(filters).some((value) => Array.isArray(value) && value.length > 1);

export function getIndexableJobLanding(prettyPath = "") {
  if (!/^\/jobs\//.test(prettyPath)) return null;
  const filters = parseJobFilterPath(prettyPath);
  if (!Object.keys(filters).length || hasMultiple(filters)) return null;
  if (filters.experience || filters.experienceBands || filters.experienceMin || filters.experienceMax || filters.salaryMin || filters.salaryMax || filters.salaryMinLpa || filters.salaryMaxLpa || filters.postedDate || filters.sort) return null;

  const location = single(filters.location);
  const keyword = filters.keyword ? knownLabel(JOB_PROFILE_OPTIONS, filters.keyword) : "";
  if (filters.keyword && !keyword) return null;
  const department = optionLabel(CATEGORY_OPTIONS, single(filters.departments));
  const jobTypeValue = single(filters.jobType);
  const jobType = optionLabel(JOB_TYPE_OPTIONS, jobTypeValue);
  const workModeValue = single(filters.workMode);
  const workMode = workModeValue ? titleCase(workModeValue === "remote" ? "Work From Home" : workModeValue) : "";
  const legacyCategory = single(filters.category) ? titleCase(single(filters.category)) : "";
  const dimensions = [keyword || department || legacyCategory, jobType || workMode, location].filter(Boolean);
  if (!dimensions.length || dimensions.length > 2) return null;

  const role = keyword || department || legacyCategory || "Kitchen & Hospitality";
  const heading = `${jobType ? `${jobType} ` : ""}${role} Jobs${location ? ` in ${location}` : ""}${workMode ? ` — ${workMode}` : ""}`;
  const apiParams = new URLSearchParams({ limit: "20", sort: "latest", opportunityType: "jobs" });
  apiParams.set("jobType", jobTypeValue || "full_time,part_time,contract,freelance,temporary");
  if (keyword) apiParams.set("keyword", keyword);
  if (single(filters.departments)) apiParams.set("departments", single(filters.departments));
  if (single(filters.category)) apiParams.set("category", single(filters.category));
  if (workModeValue) apiParams.set("workMode", workModeValue);
  if (location) apiParams.set("location", location);
  return {
    path: prettyPath,
    heading,
    description: `Explore current verified ${heading.toLowerCase()}. Compare employers, role requirements and application details before applying on KitchenJobs.in.`,
    apiParams,
  };
}

export function getIndexableInternshipLanding(prettyPath = "") {
  if (!/^\/internships\//.test(prettyPath)) return null;
  const filters = parseInternshipFilterPath(prettyPath);
  if (!Object.keys(filters).length || hasMultiple(filters)) return null;
  if (filters.stipendMin || filters.stipendMax || filters.postedDate || filters.sort) return null;

  const location = single(filters.location);
  const keyword = filters.keyword ? knownLabel(INTERNSHIP_PROFILE_OPTIONS, filters.keyword) : "";
  if (filters.keyword && !keyword) return null;
  const department = optionLabel(CATEGORY_OPTIONS, single(filters.departments));
  const durationValue = single(filters.durationBands);
  const duration = optionLabel(INTERNSHIP_DURATION_OPTIONS, durationValue);
  const dimensions = [keyword || department, duration, location].filter(Boolean);
  if (!dimensions.length || dimensions.length > 2) return null;

  const role = keyword || department || "Kitchen & Hospitality";
  const heading = `${duration ? `${duration} ` : ""}${role} Internships${location ? ` in ${location}` : ""}`;
  const apiParams = new URLSearchParams({ limit: "20", sort: "latest", opportunityType: "internships", jobType: "internship" });
  if (keyword) apiParams.set("keyword", keyword);
  if (single(filters.departments)) apiParams.set("departments", single(filters.departments));
  if (durationValue) apiParams.set("durationBands", durationValue);
  if (location) apiParams.set("location", location);
  return {
    path: prettyPath,
    heading,
    description: `Explore current verified ${heading.toLowerCase()}, including training details, duration and application requirements on KitchenJobs.in.`,
    apiParams,
  };
}
