const GENERIC_ROLE_LABELS = new Set([
  "candidate",
  "job seeker",
  "jobseeker",
  "profile",
]);

const meaningfulRole = (value) => {
  const role = String(value || "").trim();
  return role && !GENERIC_ROLE_LABELS.has(role.toLowerCase()) ? role : "";
};

export const resolveCandidateDisplayRole = (user = {}, profile = {}) => {
  const safeUser = user && typeof user === "object" ? user : {};
  const safeProfile = profile && typeof profile === "object" ? profile : {};
  const candidates = [
    safeUser.headline,
    safeUser.profileTitle,
    safeProfile.headline,
    safeUser.preferredRole,
    safeProfile.preferredRole,
    safeProfile.jobPreferences?.preferredRoles?.[0],
  ];

  return candidates.map(meaningfulRole).find(Boolean) || "";
};
