import { HOSPITALITY_INTERNSHIP_TITLES } from "./hospitalityRoles";

export const INTERNSHIP_PROFILE_OPTIONS = HOSPITALITY_INTERNSHIP_TITLES.map(
  (value) => ({ label: value, value })
);

export const INTERNSHIP_DURATION_OPTIONS = [
  { label: "1 Month", value: "1" },
  { label: "2-3 Months", value: "2-3" },
  { label: "4-6 Months", value: "4-6" },
  { label: "6+ Months", value: "6-plus" },
];

export const DEFAULT_INTERNSHIP_FILTERS = {
  durationBands: [],
  stipendMin: 0,
  stipendMax: 50000,
  locations: [],
  categories: [],
  postedDate: "any",
};
