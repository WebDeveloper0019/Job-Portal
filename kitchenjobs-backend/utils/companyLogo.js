const LEGACY_PLACEHOLDER_PATTERN =
  /\/images\/dashboard\/company-logo\d+\.svg(?:\?.*)?$/i;

export const normalizeCompanyLogo = (value) => {
  const logo = String(value || "").trim();
  return LEGACY_PLACEHOLDER_PATTERN.test(logo) ? "" : logo;
};
