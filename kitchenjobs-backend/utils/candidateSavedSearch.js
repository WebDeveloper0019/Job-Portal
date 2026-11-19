import ApiError from "./ApiError.js";

const ALLOWED_PATH = /^\/(?:(?:en|hi)\/)?(jobs|internships)(?:\/|$)/;

export const normalizeSavedSearchPath = (rawPath) => {
  const value = String(rawPath || "").trim();
  if (!value || value.length > 1200 || value.includes("\\")) {
    throw new ApiError(400, "Choose a valid KitchenJobs search to save.");
  }

  let parsed;
  try {
    parsed = new URL(value, "https://kitchenjobs.invalid");
  } catch {
    throw new ApiError(400, "Choose a valid KitchenJobs search to save.");
  }

  if (parsed.origin !== "https://kitchenjobs.invalid") {
    throw new ApiError(400, "Only KitchenJobs searches can be saved.");
  }

  const match = parsed.pathname.match(ALLOWED_PATH);
  if (!match) {
    throw new ApiError(400, "Only job and internship searches can be saved.");
  }

  parsed.hash = "";
  return {
    path: `${parsed.pathname}${parsed.search}`,
    opportunityType: match[1],
  };
};

export const normalizeSavedSearchName = (rawName, opportunityType) => {
  const fallback = opportunityType === "internships" ? "Internship search" : "Job search";
  const value = String(rawName || fallback)
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!value) return fallback;
  return value.slice(0, 100);
};
