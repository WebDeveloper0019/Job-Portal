"use client";

import { useEffect } from "react";
import { Provider } from "react-redux";
import { store } from "@/redux/store";
import {
  logout,
  setAuthHydrated,
  setCredentials,
} from "@/redux/slices/authSlice";
import { apiFetch } from "@/lib/apiClient";
import { normalizeAvatarUrl } from "@/lib/normalizeAvatarUrl";
import { ConnectionStatus } from "@/components/ui/kitchen";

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

const mergeCandidateProfile = (user, candidate) => {
  if (!candidate) return user;

  const preferences = candidate.jobPreferences || {};

  return {
    ...user,
    candidateId: candidate._id || candidate.id,
    avatar: normalizeAvatarUrl(candidate.user?.avatar || user.avatar),
    city: candidate.currentCity || "",
    location: candidate.currentCity || "",
    headline: candidate.headline || "",
    profileTitle: candidate.headline || "",
    preferredRole: preferences.preferredRoles?.[0] || "",
    preferredLocation: preferences.preferredLocations?.[0] || "",
    jobType: preferences.jobTypes?.[0] || "",
    experience: formatExperience(candidate.totalExperienceMonths),
    profileCompletion: candidate.profileCompletion,
    resume: candidate.resume,
    aiProcessingConsent: Boolean(candidate.settings?.aiProcessingConsent),
  };
};

async function fetchCurrentUser() {
  const authResponse = await apiFetch("/auth/me");
  const authResult = await authResponse.json().catch(() => ({}));

  if (authResponse.status === 401) {
    return null;
  }
  if (!authResponse.ok) throw new Error("Authentication service unavailable.");
  if (!authResult.success || !authResult.data?.user) return null;

  let user = authResult.data.user;

  if (user.role === "candidate") {
    const candidateResponse = await apiFetch("/candidate/me");
    const candidateResult = await candidateResponse.json().catch(() => ({}));
    const candidate = candidateResult?.success
      ? candidateResult.data?.candidate
      : null;

    user = mergeCandidateProfile(user, candidate);
  }

  return user;
}

function AuthHydrator({ children }) {
  useEffect(() => {
    let active = true;
    let sessionEnded = false;

    const applyUser = (user) => {
      if (!active || sessionEnded) return;

      if (user) {
        store.dispatch(setCredentials({ user }));
      } else {
        store.dispatch(logout());
      }

      if (!store.getState().auth.hasHydrated) {
        store.dispatch(setAuthHydrated());
      }
    };

    localStorage.removeItem("kitchenjobs_user");
    localStorage.removeItem("kitchenjobs_access_token");
    if (!store.getState().auth.hasHydrated) {
      store.dispatch(setAuthHydrated());
    }

    const refreshUser = async () => {
      try {
        applyUser(await fetchCurrentUser());
      } catch {
        // Keep the last confirmed in-memory user during transient network or API
        // failures. Only a confirmed invalid session may dispatch logout.
        if (!store.getState().auth.hasHydrated) {
          store.dispatch(setAuthHydrated());
        }
      }
    };

    const idleCallback =
      typeof window.requestIdleCallback === "function"
        ? window.requestIdleCallback(refreshUser, { timeout: 1200 })
        : window.setTimeout(refreshUser, 0);

    const handleSessionRefreshed = (event) => {
      if (!sessionEnded) applyUser(event.detail?.user);
    };
    const handleSessionEnded = () => {
      sessionEnded = true;
      store.dispatch(logout());
      if (!store.getState().auth.hasHydrated) store.dispatch(setAuthHydrated());
    };

    window.addEventListener("kitchenjobs:session-refreshed", handleSessionRefreshed);
    window.addEventListener("kitchenjobs:session-ended", handleSessionEnded);

    return () => {
      active = false;
      if (typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleCallback);
      } else {
        window.clearTimeout(idleCallback);
      }
      window.removeEventListener(
        "kitchenjobs:session-refreshed",
        handleSessionRefreshed
      );
      window.removeEventListener("kitchenjobs:session-ended", handleSessionEnded);
    };
  }, []);

  return children;
}

export default function AppProviders({ children }) {
  return (
    <Provider store={store}>
      <AuthHydrator>{children}</AuthHydrator>
      <ConnectionStatus />
    </Provider>
  );
}

