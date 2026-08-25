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
  "notifications",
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
  /^\/(?:en|hi|hinglish)\/(?:jobs|internships|companies|career-guide|resume-tips|interview-tips|blog|contact|notifications)(?:\/|$)/.test(pathname) ||
  matchesRoot(pathname, CANDIDATE_LINKED_PUBLIC_ROOTS);

export const isCandidateAllowedPath = (pathname = "") =>
  /^\/(?:en|hi|hinglish)\/candidate(?:\/|$)/.test(pathname) ||
  /^\/candidate(?:\/|$)/.test(pathname) ||
  isCandidateLinkedPublicPath(pathname) ||
  matchesRoot(pathname, CANDIDATE_ACCOUNT_FLOW_ROOTS);
