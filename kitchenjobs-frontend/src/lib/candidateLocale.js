import {
  defaultLocale,
  getLocaleConfig,
  liveLocales,
  normalizeLocale,
} from "../i18n/localeRegistry.js";

export const CANDIDATE_LOCALES = liveLocales;
export const DEFAULT_CANDIDATE_LOCALE = defaultLocale;
export const CANDIDATE_LOCALE_COOKIE = "kj_candidate_locale";
export const CANDIDATE_LOCALE_STORAGE_KEY = "kj_language_chosen";
export const CANDIDATE_LOCALE_PATTERN = CANDIDATE_LOCALES.join("|");

const LOCALIZED_EXPERIENCE_ROOTS =
  "candidate|jobs|internships|companies|career-guide|resume-tips|interview-tips|blog|contact|notifications|login|register|forgot-password|reset-password|verify-email|create-password|help-center|privacy-policy|terms-conditions|cookie-policy|fraud-alert|about|cancellation-refund-policy|contact-sales|employer-guide|hiring-solutions|pricing|recruiter-faqs|recruiter-pricing|sitemap|success-stories";

export const normalizeCandidateLocale = normalizeLocale;

export const getCandidateLocaleFromPathname = (pathname = "") => {
  const firstSegment = String(pathname).split("/").filter(Boolean)[0];
  return CANDIDATE_LOCALES.includes(firstSegment) ? firstSegment : "";
};

export const isCandidateUiPath = (pathname = "") =>
  /^\/candidate(?:\/|$)/.test(String(pathname)) ||
  new RegExp(`^/(?:${CANDIDATE_LOCALE_PATTERN})/candidate(?:/|$)`).test(String(pathname));

export const stripCandidateLocale = (pathname = "") =>
  String(pathname).replace(new RegExp(`^/(?:${CANDIDATE_LOCALE_PATTERN})(?=/candidate(?:/|$))`), "");

export const isLocalizedPublicOpportunityPath = (pathname = "") =>
  new RegExp(`^/(?:${CANDIDATE_LOCALE_PATTERN})/(?:${LOCALIZED_EXPERIENCE_ROOTS})(?:/|$)`).test(String(pathname));

export const isLocalizedExperiencePath = (pathname = "") =>
  new RegExp(`^/(?:${LOCALIZED_EXPERIENCE_ROOTS})(?:/|$)`).test(String(pathname));

export const stripExperienceLocale = (pathname = "") =>
  String(pathname).replace(new RegExp(`^/(?:${CANDIDATE_LOCALE_PATTERN})(?=/|$)`), "") || "/";

export const localizeExperiencePath = (path = "", locale = DEFAULT_CANDIDATE_LOCALE) => {
  const value = String(path || "");
  const match = value.match(/^([^?#]*)([?#].*)?$/u);
  const pathname = match?.[1] || value;
  const suffix = match?.[2] || "";
  const unlocalizedPath = stripExperienceLocale(pathname);
  if (unlocalizedPath === "/") return `/${normalizeCandidateLocale(locale)}${suffix}`;
  if (!new RegExp(`^/(?:${LOCALIZED_EXPERIENCE_ROOTS})(?:/|$)`).test(unlocalizedPath)) return value;
  return `/${normalizeCandidateLocale(locale)}${unlocalizedPath}${suffix}`;
};

export const localizeCandidatePath = (path = "", locale = DEFAULT_CANDIDATE_LOCALE) => {
  const value = String(path || "");
  const localized = localizeExperiencePath(value, locale);
  return new RegExp(`^/(?:${CANDIDATE_LOCALE_PATTERN})/candidate(?:/|$)`).test(localized)
    ? localized
    : value;
};

export const candidateDocumentLanguage = (locale) => getLocaleConfig(locale).tag;
