const departmentSlugs = {
  kitchen_operations: "kitchen-operations",
  bakery_pastry: "bakery-pastry",
  fb_service: "fb-service",
  housekeeping: "housekeeping",
  front_office: "front-office",
  restaurant_management: "restaurant-management",
  hotel_operations: "hotel-operations",
};

const departmentsBySlug = Object.fromEntries(
  Object.entries(departmentSlugs).map(([key, value]) => [value, key])
);

const toArray = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (value === undefined || value === null || value === "") return [];
  return String(value).split(",").map((item) => item.trim()).filter(Boolean);
};

const slugify = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const titleize = (value) =>
  String(value || "")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());

const encodePathSegment = (value) =>
  encodeURIComponent(value).replace(/%2C/gi, ",");

export const buildInternshipFilterPath = (filters = {}) => {
  const keyword = slugify(filters.keyword) || "all";
  const segments = [`${keyword}-internships`];
  const locations = toArray(filters.location).map(slugify).filter(Boolean);
  const durations = toArray(filters.durationBands).map(slugify).filter(Boolean);
  const departments = toArray(filters.departments)
    .map((value) => departmentSlugs[value])
    .filter(Boolean);

  if (locations.length) segments.push(`in-${locations.join(",")}`);
  if (durations.length) segments.push(`duration-${durations.join(",")}`);

  if (
    Number(filters.stipendMin) > 0 ||
    Number(filters.stipendMax) < 50000
  ) {
    segments.push(
      `stipend-${Number(filters.stipendMin) || 0}-${
        Number(filters.stipendMax) || 50000
      }`
    );
  }

  if (departments.length) {
    segments.push(`departments-${departments.join(",")}`);
  }
  if (filters.postedDate && filters.postedDate !== "any") {
    segments.push(`posted-${slugify(filters.postedDate)}`);
  }
  if (filters.sort && filters.sort !== "latest") {
    segments.push(`sort-${slugify(filters.sort)}`);
  }

  return `/internships/${segments.map(encodePathSegment).join("/")}`;
};

export const parseInternshipFilterPath = (pathname = "") => {
  const segments = pathname
    .split("/")
    .filter(Boolean)
    .slice(1)
    .map((segment) => decodeURIComponent(segment).toLowerCase());

  if (!segments[0]?.endsWith("-internships")) return {};

  const filters = {};
  const keyword = segments[0].replace(/-internships$/, "");
  if (keyword && keyword !== "all") filters.keyword = keyword.replace(/-/g, " ");

  segments.slice(1).forEach((segment) => {
    if (segment.startsWith("in-")) {
      const values = segment.slice(3).split(",").map(titleize).filter(Boolean);
      filters.location = values.length === 1 ? values[0] : values;
    } else if (segment.startsWith("duration-")) {
      filters.durationBands = segment.slice(9).split(",").filter(Boolean);
    } else if (segment.startsWith("stipend-")) {
      const [min, max] = segment.slice(8).split("-");
      if (min) filters.stipendMin = min;
      if (max) filters.stipendMax = max;
    } else if (segment.startsWith("departments-")) {
      filters.departments = segment
        .slice(12)
        .split(",")
        .map((value) => departmentsBySlug[value])
        .filter(Boolean);
    } else if (segment.startsWith("posted-")) {
      filters.postedDate = segment.slice(7);
    } else if (segment.startsWith("sort-")) {
      filters.sort = segment.slice(5).replace(/-/g, "_");
    }
  });

  return filters;
};

export const isPrettyInternshipFilterPath = (pathname = "") => {
  const segments = pathname.split("/").filter(Boolean);
  return (
    segments[0] === "internships" &&
    (segments.length > 2 ||
      (segments.length === 2 &&
        segments[1].toLowerCase().endsWith("-internships")))
  );
};
