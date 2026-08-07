export const getDashboardPath = (role) =>
  role === "recruiter" ? "/recruiter/dashboard" : "/candidate/dashboard";

export const getRoleHomePath = (user = {}) =>
  user.role === "recruiter" && user.onboarding?.completed !== true
    ? "/recruiter/onboarding"
    : getDashboardPath(user.role);

const allowedJobIntents = new Set(["apply", "save"]);
const jobOrInternshipDetailPath = /^\/(?:jobs|internships)\/[^/?#]+\/?$/;

export const getSafeCallbackUrl = (value, intent) => {
  if (!allowedJobIntents.has(intent)) return "";
  if (!value || typeof value !== "string") return "";
  if (!value.startsWith("/") || value.startsWith("//")) return "";
  try {
    const url = new URL(value, "http://kitchenjobs.local");
    return url.origin === "http://kitchenjobs.local" &&
      jobOrInternshipDetailPath.test(url.pathname)
      ? `${url.pathname}${url.search}${url.hash}`
      : "";
  } catch {
    return "";
  }
};

export const getPostLoginPath = ({ callbackUrl, intent, role, user }) =>
  getSafeCallbackUrl(callbackUrl, intent) ||
  (user ? getRoleHomePath(user) : getDashboardPath(role));

export const getProfileLinks = (role) =>
  role === "recruiter"
    ? [
        { name: "Dashboard", href: "/recruiter/dashboard" },
        { name: "Company Profile", href: "/recruiter/settings" },
        { name: "Posted Jobs", href: "/recruiter/dashboard" },
        { name: "Applicants", href: "/recruiter/dashboard" },
        { name: "Subscription", href: "/recruiter/billing" },
        { name: "Settings", href: "/recruiter/settings" },
      ]
    : [
        { name: "Dashboard", href: "/candidate/dashboard" },
        { name: "My Profile", href: "/candidate/profile" },
        { name: "Applications", href: "/candidate/applications" },
        { name: "Hiring Inbox", href: "/candidate/inbox" },
        { name: "Saved Jobs", href: "/candidate/saved-jobs" },
        { name: "Resume", href: "/candidate/resume" },
        { name: "Plans", href: "/candidate/plans" },
        { name: "Career Tools", href: "/candidate/career-tools" },
        { name: "Settings", href: "/candidate/settings" },
      ];
