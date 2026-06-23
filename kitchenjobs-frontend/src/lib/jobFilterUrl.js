const jobTypeSlugs = {
  full_time: "full-time",
  part_time: "part-time",
  contract: "contract",
  internship: "internship",
  temporary: "temporary",
};

const categorySlugs = {
  chef: "chef",
  bakery: "bakery",
  kitchen_staff: "kitchen-staff",
  hotel: "hotel",
  restaurant: "restaurant",
  barista: "barista",
  housekeeping: "housekeeping",
  front_office: "front-office",
  other: "other",
};

const reverseLookup = (values) =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [value, key]));

const jobTypesBySlug = reverseLookup(jobTypeSlugs);
const categoriesBySlug = reverseLookup(categorySlugs);

const slugify = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const humanize = (value) =>
  String(value || "")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const titleize = (value) =>
  humanize(value).replace(/\b\w/g, (character) => character.toUpperCase());

export const buildJobFilterPath = (filters = {}) => {
  const segments = [];
  const primaryParts = [];

  if (filters.jobType && jobTypeSlugs[filters.jobType]) {
    primaryParts.push(jobTypeSlugs[filters.jobType]);
  }

  if (filters.keyword) {
    primaryParts.push(slugify(filters.keyword));
  } else if (filters.category && categorySlugs[filters.category]) {
    primaryParts.push(categorySlugs[filters.category]);
  }

  primaryParts.push("jobs");
  segments.push(primaryParts.filter(Boolean).join("-") || "all-jobs");

  if (filters.location) {
    segments.push(`in-${slugify(filters.location)}`);
  }

  if (filters.workMode === "remote") {
    segments.push("work-from-home");
  } else if (filters.workMode) {
    segments.push(`work-mode-${slugify(filters.workMode)}`);
  }

  if (filters.experience === "fresher") {
    segments.push("fresher");
  } else if (filters.experienceMin || filters.experienceMax) {
    const min = filters.experienceMin || "0";
    const max = filters.experienceMax ? `-${filters.experienceMax}` : "-plus";
    segments.push(`experience-${min}${max}`);
  }

  if (filters.salaryMin) {
    segments.push(`salary-${filters.salaryMin}`);
  }

  if (filters.sort && filters.sort !== "latest") {
    segments.push(`sort-${slugify(filters.sort)}`);
  }

  return `/jobs/${segments.map(encodeURIComponent).join("/")}`;
};

export const parseJobFilterPath = (pathname = "") => {
  const pathSegments = pathname
    .split("/")
    .filter(Boolean)
    .slice(1)
    .map((segment) => decodeURIComponent(segment).toLowerCase());

  if (pathSegments.length < 1) return {};

  const filters = {};
  const primary = pathSegments[0].replace(/-jobs$/, "");
  let remainingPrimary = primary;

  for (const [slug, value] of Object.entries(jobTypesBySlug).sort(
    ([a], [b]) => b.length - a.length
  )) {
    if (remainingPrimary === slug || remainingPrimary.startsWith(`${slug}-`)) {
      filters.jobType = value;
      remainingPrimary = remainingPrimary.slice(slug.length).replace(/^-/, "");
      break;
    }
  }

  if (categoriesBySlug[remainingPrimary]) {
    filters.category = categoriesBySlug[remainingPrimary];
  } else if (remainingPrimary && remainingPrimary !== "all") {
    filters.keyword = humanize(remainingPrimary);
  }

  pathSegments.slice(1).forEach((segment) => {
    if (segment.startsWith("in-")) {
      filters.location = titleize(segment.slice(3));
    } else if (segment === "work-from-home") {
      filters.workMode = "remote";
    } else if (segment.startsWith("work-mode-")) {
      filters.workMode = humanize(segment.slice(10)).replace(/\s+/g, "_");
    } else if (segment === "fresher") {
      filters.experience = "fresher";
    } else if (segment.startsWith("experience-")) {
      const range = segment.slice(11);
      const [min, max] = range.split("-");
      if (min) filters.experienceMin = min;
      if (max && max !== "plus") filters.experienceMax = max;
    } else if (segment.startsWith("salary-")) {
      filters.salaryMin = segment.slice(7);
    } else if (segment.startsWith("sort-")) {
      filters.sort = segment.slice(5).replace(/-/g, "_");
    }
  });

  return filters;
};

export const isPrettyJobFilterPath = (pathname = "") =>
  (() => {
    const segments = pathname.split("/").filter(Boolean);
    return (
      segments.length > 2 ||
      (segments.length === 2 && segments[1].toLowerCase().endsWith("-jobs"))
    );
  })();
