import { cookies } from "next/headers";
import { cache } from "react";
import { normalizeAvatarUrl } from "@/lib/normalizeAvatarUrl";

const SERVER_AUTH_TIMEOUT_MS = Number(
  process.env.SERVER_AUTH_TIMEOUT_MS || 12000
);

const getBackendBaseUrl = () => {
  const baseUrl = process.env.BACKEND_API_URL;

  if (!baseUrl) return null;

  return baseUrl.replace(/\/$/, "");
};

const buildCookieHeader = async () => {
  const cookieStore = await cookies();
  const allCookies = cookieStore.getAll();

  return allCookies
    .map((cookie) => `${cookie.name}=${encodeURIComponent(cookie.value)}`)
    .join("; ");
};

const fetchServerApi = async (path, cookieHeader) => {
  const baseUrl = getBackendBaseUrl();

  if (!baseUrl || !cookieHeader) {
    return { ok: false, status: 0, data: null, unavailable: true };
  }

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(`${baseUrl}${path}`, {
        headers: {
          Cookie: cookieHeader,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(SERVER_AUTH_TIMEOUT_MS),
      });
      const data = await response.json().catch(() => null);

      if (response.status >= 500 && attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 150));
        continue;
      }

      return {
        ok: response.ok,
        status: response.status,
        data,
        unavailable: response.status >= 500,
      };
    } catch {
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 150));
        continue;
      }
    }
  }

  return { ok: false, status: 0, data: null, unavailable: true };
};

const formatExperience = (months) => {
  const value = Number(months || 0);

  if (!value) return "";
  if (value < 12) return `${value} Month${value === 1 ? "" : "s"}`;

  const years = Math.floor(value / 12);
  const remainingMonths = value % 12;

  return remainingMonths
    ? `${years} Year${years === 1 ? "" : "s"} ${remainingMonths} Month${
        remainingMonths === 1 ? "" : "s"
      }`
    : `${years} Year${years === 1 ? "" : "s"}`;
};

const formatExpectedSalary = (preferences = {}) => {
  const min = preferences.expectedSalaryMin;
  const max = preferences.expectedSalaryMax;

  if (min && max) return `Rs. ${min} - ${max}/month`;
  if (min) return `Rs. ${min}+/month`;
  if (max) return `Up to Rs. ${max}/month`;

  return "";
};

const mergeCandidateProfile = (user, candidate) => {
  if (!candidate) return user;

  const preferences = candidate.jobPreferences || {};
  const candidateAvatar = candidate.user?.avatar;
  const avatar = normalizeAvatarUrl(candidateAvatar || user.avatar);

  return {
    ...user,
    candidateId: candidate._id || candidate.id,
    avatar,
    city: candidate.currentCity || "",
    location: candidate.currentCity || "",
    dateOfBirth: candidate.dateOfBirth || "",
    headline: candidate.headline || "",
    profileTitle: candidate.headline || "",
    preferredRole: preferences.preferredRoles?.[0] || "",
    preferredLocation: preferences.preferredLocations?.[0] || "",
    expectedSalary: formatExpectedSalary(preferences),
    jobType: preferences.jobTypes?.[0] || "",
    experience: formatExperience(candidate.totalExperienceMonths),
    education: candidate.education || [],
    skills: candidate.skills || [],
    languages: candidate.languages || [],
    openToWork: candidate.openToWork,
    profileCompletion: candidate.profileCompletion,
    resume: candidate.resume,
    aiProcessingConsent: Boolean(candidate.aiProcessing?.consentCurrent),
  };
};

const mergeRecruiterContext = (user, recruiter) => {
  if (!recruiter) return user;
  return {
    ...user,
    recruiterContext: {
      accountMode: recruiter.accountMode || "normal",
      agencyVerified:
        recruiter.accountMode === "agency" && recruiter.verification?.status === "verified",
      plan: recruiter.plan || {},
    },
  };
};

export const getServerAuthUser = cache(async () => {
  const cookieHeader = await buildCookieHeader();
  const hasUserSession = /(?:^|;\s*)kj_(?:access|refresh)_token=/.test(cookieHeader);
  if (!hasUserSession) return null;
  const authResponse = await fetchServerApi("/auth/me", cookieHeader);
  if (authResponse.unavailable) {
    throw new Error("Authentication service is temporarily unavailable.");
  }
  const authResult = authResponse.data;
  const user = authResponse.ok && authResult?.success
    ? authResult.data?.user
    : null;

  if (!user) return null;

  if (user.role === "recruiter") {
    const recruiterResponse = await fetchServerApi("/recruiter/profile", cookieHeader);
    const recruiterResult = recruiterResponse.data;
    const recruiter = recruiterResponse.ok && recruiterResult?.success
      ? recruiterResult.data?.recruiter
      : null;
    return mergeRecruiterContext(user, recruiter);
  }

  if (user.role !== "candidate") return user;

  const candidateResponse = await fetchServerApi("/candidate/me", cookieHeader);
  const candidateResult = candidateResponse.data;
  const candidate = candidateResponse.ok && candidateResult?.success
    ? candidateResult.data?.candidate
    : null;

  return mergeCandidateProfile(user, candidate);
});

export const getServerAdminUser = cache(async () => {
  const cookieHeader = await buildCookieHeader();
  if (!/(?:^|;\s*)kj_admin_access_token=/.test(cookieHeader)) return null;
  const authResponse = await fetchServerApi("/admin-auth/me", cookieHeader);
  const authResult = authResponse.data;
  const admin = authResponse.ok && authResult?.success
    ? authResult.data?.admin
    : null;

  return admin?.role === "admin" ? admin : null;
});
