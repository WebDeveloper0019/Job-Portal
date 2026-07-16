const jobTypeSlugs = {
  full_time: "full-time",
  part_time: "part-time",
  contract: "contract",
  internship: "internship",
  temporary: "temporary",
  freelance: "freelance",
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

const departmentSlugs = {
  kitchen_operations: "kitchen-operations",
  bakery_pastry: "bakery-pastry",
  fb_service: "fb-service",
  housekeeping: "housekeeping",
  front_office: "front-office",
  restaurant_management: "restaurant-management",
  hotel_operations: "hotel-operations",
};

const profileSlugs = {
  "Commis Chef": "commis-chef",
  "Demi Chef": "demi-chef",
  "Chef de Partie": "chef-de-partie",
  "Sous Chef": "sous-chef",
  "Executive Chef": "executive-chef",
  "Pastry Chef": "pastry-chef",
  "Bakery Chef": "bakery-chef",
  "Kitchen Helper": "kitchen-helper",
  Steward: "steward",
  Bartender: "bartender",
  Waiter: "waiter",
  "Restaurant Manager": "restaurant-manager",
  "Hotel Manager": "hotel-manager",
  "Housekeeping Staff": "housekeeping-staff",
  "Front Office Executive": "front-office-executive",
};

const reverseLookup = (values) =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [value, key]));

const jobTypesBySlug = reverseLookup(jobTypeSlugs);
const categoriesBySlug = reverseLookup(categorySlugs);
const departmentsBySlug = reverseLookup(departmentSlugs);
const profilesBySlug = reverseLookup(profileSlugs);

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
const knownExperienceBands = new Set([
  "fresher",
  "0-1",
  "1-2",
  "2-4",
  "3-5",
  "5-plus",
]);

const toArray = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (value === undefined || value === null || value === "") return [];
  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
};

const encodePathSegment = (segment) =>
  encodeURIComponent(segment).replace(/%2C/gi, ",");

export const buildJobFilterPath = (filters = {}) => {
  const segments = [];
  const primaryParts = [];
  const jobTypes = toArray(filters.jobType)
    .map((jobType) => jobTypeSlugs[jobType])
    .filter(Boolean);
  const categories = toArray(filters.category)
    .map((category) => categorySlugs[category])
    .filter(Boolean);
  const locations = toArray(filters.location).map(slugify).filter(Boolean);
  const workModes = toArray(filters.workMode).map(slugify).filter(Boolean);
  const experienceBands = toArray(filters.experienceBands)
    .map(slugify)
    .filter(Boolean);
  const salaryMinimums = toArray(filters.salaryMin)
    .map((value) => String(value).replace(/\D/g, ""))
    .filter(Boolean);
  const salaryMinLpa = String(filters.salaryMinLpa ?? "").replace(/\D/g, "");
  const salaryMaxLpa = String(filters.salaryMaxLpa ?? "").replace(/\D/g, "");
  const departments = toArray(filters.departments)
    .map((value) => departmentSlugs[value])
    .filter(Boolean);
  const jobProfiles = toArray(filters.jobProfiles)
    .map((value) => profileSlugs[value] || slugify(value))
    .filter(Boolean);

  primaryParts.push(...jobTypes);

  if (filters.keyword) {
    primaryParts.push(slugify(filters.keyword));
  } else {
    primaryParts.push(...categories);
  }

  primaryParts.push("jobs");
  segments.push(
    `${primaryParts.slice(0, -1).filter(Boolean).join(",") || "all"}-jobs`
  );

  if (locations.length) {
    segments.push(`in-${locations.join(",")}`);
  }

  if (workModes.length === 1 && workModes[0] === "remote") {
    segments.push("work-from-home");
  } else if (workModes.length) {
    segments.push(`work-mode-${workModes.join(",")}`);
  }

  if (experienceBands.length) {
    segments.push(`experience-${experienceBands.join(",")}`);
  } else if (filters.experience === "fresher") {
    segments.push("fresher");
  } else if (filters.experienceMin || filters.experienceMax) {
    const min = filters.experienceMin || "0";
    const max = filters.experienceMax ? `-${filters.experienceMax}` : "-plus";
    segments.push(`experience-${min}${max}`);
  }

  if (salaryMinLpa || salaryMaxLpa) {
    segments.push(`salary-lpa-${salaryMinLpa || "0"}-${salaryMaxLpa || "50"}`);
  } else if (salaryMinimums.length) {
    const salaryMaximums = toArray(filters.salaryMax)
      .map((value) => String(value).replace(/\D/g, ""))
      .filter(Boolean);
    segments.push(
      `salary-${salaryMinimums.join(",")}${
        salaryMaximums.length ? `-${salaryMaximums.join(",")}` : ""
      }`
    );
  }

  if (departments.length) {
    segments.push(`departments-${departments.join(",")}`);
  }

  if (jobProfiles.length) {
    segments.push(`profiles-${jobProfiles.join(",")}`);
  }

  if (filters.postedDate && filters.postedDate !== "any") {
    segments.push(`posted-${slugify(filters.postedDate)}`);
  }

  if (filters.sort && filters.sort !== "latest") {
    segments.push(`sort-${slugify(filters.sort)}`);
  }

  return `/jobs/${segments.map(encodePathSegment).join("/")}`;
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
  const jobTypes = [];
  const categories = [];
  const keywordParts = [];

  primary
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .forEach((part) => {
      if (jobTypesBySlug[part]) {
        jobTypes.push(jobTypesBySlug[part]);
      } else if (categoriesBySlug[part]) {
        categories.push(categoriesBySlug[part]);
      } else if (part !== "all") {
        keywordParts.push(part);
      }
    });

  if (jobTypes.length) filters.jobType = jobTypes;
  if (categories.length) filters.category = categories;
  if (keywordParts.length) {
    filters.keyword = humanize(keywordParts.join(" "));
  }

  pathSegments.slice(1).forEach((segment) => {
    if (segment.startsWith("in-")) {
      const locations = segment
        .slice(3)
        .split(",")
        .map(titleize)
        .filter(Boolean);
      filters.location = locations.length === 1 ? locations[0] : locations;
    } else if (segment === "work-from-home") {
      filters.workMode = "remote";
    } else if (segment.startsWith("work-mode-")) {
      const workModes = segment
        .slice(10)
        .split(",")
        .map((value) => humanize(value).replace(/\s+/g, "_"))
        .filter(Boolean);
      filters.workMode =
        workModes.length === 1 ? workModes[0] : workModes;
    } else if (segment === "fresher") {
      filters.experience = "fresher";
    } else if (segment.startsWith("experience-")) {
      const range = segment.slice(11);
      const possibleBands = range
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean);
      if (
        possibleBands.length > 1 ||
        knownExperienceBands.has(possibleBands[0])
      ) {
        filters.experienceBands = possibleBands;
      } else {
        const [min, max] = range.split("-");
        if (min) filters.experienceMin = min;
        if (max && max !== "plus") filters.experienceMax = max;
      }
    } else if (segment.startsWith("salary-lpa-")) {
      const [min, max] = segment.slice(11).split("-");
      if (min) filters.salaryMinLpa = min;
      if (max) filters.salaryMaxLpa = max;
    } else if (segment.startsWith("salary-")) {
      const salaryRange = segment.slice(7);
      const rangeParts = salaryRange.split("-");
      const salaryMinimums = rangeParts[0]
        .split(",")
        .map((value) => value.replace(/\D/g, ""))
        .filter(Boolean);
      filters.salaryMin =
        salaryMinimums.length === 1 ? salaryMinimums[0] : salaryMinimums;
      if (rangeParts[1]) {
        const salaryMaximums = rangeParts[1]
          .split(",")
          .map((value) => value.replace(/\D/g, ""))
          .filter(Boolean);
        filters.salaryMax =
          salaryMaximums.length === 1 ? salaryMaximums[0] : salaryMaximums;
      }
    } else if (segment.startsWith("departments-")) {
      const departments = segment
        .slice(12)
        .split(",")
        .map((value) => departmentsBySlug[value])
        .filter(Boolean);
      filters.departments = departments;
    } else if (segment.startsWith("profiles-")) {
      filters.jobProfiles = segment
        .slice(9)
        .split(",")
        .map((value) => profilesBySlug[value] || titleize(value))
        .filter(Boolean);
    } else if (segment.startsWith("posted-")) {
      filters.postedDate = segment.slice(7);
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
      segments[0] === "jobs" &&
      (segments.length > 2 ||
        (segments.length === 2 && segments[1].toLowerCase().endsWith("-jobs")))
    );
  })();
