const publicIdPattern =
  /(?:^|-)((?:job|intern)-(?:\d{3}|[a-f0-9]{10}))$/i;

export const extractOpportunityPublicId = (value) => {
  const match = String(value || "").trim().toLowerCase().match(publicIdPattern);
  return match?.[1] || "";
};

export const isValidOpportunityDetailSlug = (value, type) => {
  const publicId = extractOpportunityPublicId(value);
  if (!publicId) return false;
  return type === "internship"
    ? publicId.startsWith("intern-")
    : publicId.startsWith("job-");
};
