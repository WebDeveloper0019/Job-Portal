const CANDIDATE_LINKED_PUBLIC_ROOTS = [
  "jobs",
  "internships",
  "companies",
  "career-guide",
  "resume-tips",
  "interview-tips",
  "blog",
  "contact",
  "help-center",
  "support",
  "notifications",
  "privacy-policy",
  "terms-conditions",
  "cookie-policy",
  "fraud-alert",
];

const CANDIDATE_ACCOUNT_FLOW_ROOTS = [
  "auth",
  "create-password",
  "forgot-password",
  "reset-password",
  "verify-email",
];

const matchesRoot = (pathname, roots) => {
  const expression = new RegExp(`^/(?:${roots.join("|")})(?:/|$)`);
  return expression.test(String(pathname || ""));
};

export const isCandidateLinkedPublicPath = (pathname = "") =>
  new RegExp(`^/(?:${CANDIDATE_LOCALE_PATTERN})/(?:jobs|internships|companies|career-guide|resume-tips|interview-tips|blog|contact|help-center|support|notifications)(?:/|$)`).test(pathname) ||
  matchesRoot(pathname, CANDIDATE_LINKED_PUBLIC_ROOTS);

export const isCandidateAllowedPath = (pathname = "") =>
  new RegExp(`^/(?:${CANDIDATE_LOCALE_PATTERN})/candidate(?:/|$)`).test(pathname) ||
  /^\/candidate(?:\/|$)/.test(pathname) ||
  isCandidateLinkedPublicPath(pathname) ||
  matchesRoot(pathname, CANDIDATE_ACCOUNT_FLOW_ROOTS);
import { CANDIDATE_LOCALE_PATTERN } from "./candidateLocale.js";
