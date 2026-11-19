const hasText = (value) => Boolean(String(value || "").trim());

const hasResume = (candidate = {}) => Boolean(
  candidate.resume?.publicId ||
  candidate.resume?.url ||
  ["completed", "downloaded"].includes(candidate.resume?.studio?.status)
);

export const buildCandidateActivationChecklist = (candidate = {}) => {
  const user = candidate.user || {};
  const preferences = candidate.jobPreferences || {};
  const items = [
    {
      key: "contact",
      completed: Boolean(
        (user.email && (user.isEmailVerified || user.emailOtpVerified)) ||
        (user.phone && user.isPhoneVerified)
      ),
      href: "/candidate/settings",
    },
    {
      key: "workPreference",
      completed: Boolean(
        preferences.preferredRoles?.length && preferences.jobTypes?.length
      ),
      href: "/candidate/profile",
    },
    {
      key: "location",
      completed: Boolean(
        hasText(candidate.currentCity) || preferences.preferredLocations?.length
      ),
      href: "/candidate/profile",
    },
    {
      key: "availability",
      completed: Boolean(
        preferences.availableFrom || hasText(preferences.noticePeriod)
      ),
      href: "/candidate/profile",
    },
    {
      key: "resume",
      completed: hasResume(candidate),
      href: "/candidate/resume",
    },
  ];

  const completedCount = items.filter((item) => item.completed).length;
  const nextItem = items.find((item) => !item.completed) || null;

  return {
    items,
    completedCount,
    totalCount: items.length,
    ready: completedCount === items.length,
    nextItem,
  };
};

