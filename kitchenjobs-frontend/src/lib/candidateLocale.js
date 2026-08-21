export const CANDIDATE_LOCALES = ["en", "hi", "hinglish"];
export const DEFAULT_CANDIDATE_LOCALE = "en";
export const CANDIDATE_LOCALE_COOKIE = "kj_candidate_locale";

const LOCALIZED_EXPERIENCE_ROOTS =
  "candidate|jobs|internships|companies|career-guide|resume-tips|interview-tips|blog|contact|notifications";

export const normalizeCandidateLocale = (value) =>
  CANDIDATE_LOCALES.includes(String(value || "").toLowerCase())
    ? String(value).toLowerCase()
    : DEFAULT_CANDIDATE_LOCALE;

export const getCandidateLocaleFromPathname = (pathname = "") => {
  const firstSegment = String(pathname).split("/").filter(Boolean)[0];
  return CANDIDATE_LOCALES.includes(firstSegment) ? firstSegment : "";
};

export const isCandidateUiPath = (pathname = "") =>
  /^\/candidate(?:\/|$)/.test(String(pathname)) ||
  /^\/(?:en|hi|hinglish)\/candidate(?:\/|$)/.test(String(pathname));

export const stripCandidateLocale = (pathname = "") =>
  String(pathname).replace(/^\/(?:en|hi|hinglish)(?=\/candidate(?:\/|$))/, "");

export const isLocalizedPublicOpportunityPath = (pathname = "") =>
  new RegExp(`^/(?:en|hi|hinglish)/(?:${LOCALIZED_EXPERIENCE_ROOTS})(?:/|$)`).test(String(pathname));

export const stripExperienceLocale = (pathname = "") =>
  String(pathname).replace(
    new RegExp(`^/(?:en|hi|hinglish)(?=/(?:${LOCALIZED_EXPERIENCE_ROOTS})(?:/|$))`),
    ""
  );

export const localizeExperiencePath = (path = "", locale = DEFAULT_CANDIDATE_LOCALE) => {
  const value = String(path || "");
  const match = value.match(/^([^?#]*)([?#].*)?$/u);
  const pathname = match?.[1] || value;
  const suffix = match?.[2] || "";
  const unlocalizedPath = stripExperienceLocale(pathname);
  if (!new RegExp(`^/(?:${LOCALIZED_EXPERIENCE_ROOTS})(?:/|$)`).test(unlocalizedPath)) return value;
  return `/${normalizeCandidateLocale(locale)}${unlocalizedPath}${suffix}`;
};

export const localizeCandidatePath = (path = "", locale = DEFAULT_CANDIDATE_LOCALE) => {
  const value = String(path || "");
  const localized = localizeExperiencePath(value, locale);
  return /^\/(?:en|hi|hinglish)\/candidate(?:\/|$)/.test(localized)
    ? localized
    : value;
};

export const candidateDocumentLanguage = (locale) => ({
  en: "en-IN",
  hi: "hi-IN",
  hinglish: "hi-Latn",
})[normalizeCandidateLocale(locale)];
