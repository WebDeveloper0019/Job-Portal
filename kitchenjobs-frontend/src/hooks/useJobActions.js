"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/redux/hooks";
import { apiFetch } from "@/lib/apiClient";

const POST_LOGIN_INTENT_KEY = "kitchenjobs_post_login_intent";

const readJson = async (response) => {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || "Something went wrong. Please try again.");
  }
  return payload;
};

export const useJobActions = (jobId) => {
  const router = useRouter();
  const { isAuthenticated, hasHydrated, user } = useAppSelector(
    (state) => state.auth
  );
  const [saved, setSaved] = useState(false);
  const [applied, setApplied] = useState(false);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const isCandidate = user?.role === "candidate";

  useEffect(() => {
    if (!jobId || !hasHydrated || !isAuthenticated || !isCandidate) return;
    let active = true;

    Promise.all([
      apiFetch(`/candidate/saved-jobs/${jobId}/status`).then(readJson),
      apiFetch(`/candidate/jobs/${jobId}/application-status`).then(readJson),
    ])
      .then(([savedResult, applicationResult]) => {
        if (!active) return;
        setSaved(Boolean(savedResult.data?.saved));
        setApplied(Boolean(applicationResult.data?.applied));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [jobId, hasHydrated, isAuthenticated, isCandidate]);

  const requireCandidate = useCallback((intent) => {
    if (!hasHydrated) return false;
    if (!isAuthenticated) {
      const callbackUrl = `${window.location.pathname}${window.location.search}`;
      sessionStorage.setItem(
        POST_LOGIN_INTENT_KEY,
        JSON.stringify({ intent, callbackUrl })
      );
      const query = new URLSearchParams({ callbackUrl, intent });
      router.push(`/login?${query.toString()}`);
      return false;
    }
    if (!isCandidate) {
      setMessage("Only candidate accounts can use this action.");
      return false;
    }
    return true;
  }, [hasHydrated, isAuthenticated, isCandidate, router]);

  const toggleSaved = useCallback(async () => {
    if (!jobId || !requireCandidate("save") || busy) return;
    setBusy("save");
    setMessage("");
    try {
      const response = await apiFetch(`/candidate/saved-jobs/${jobId}`, {
        method: saved ? "DELETE" : "POST",
      });
      const result = await readJson(response);
      setSaved((value) => !value);
      setMessage(result.message || "");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy("");
    }
  }, [busy, jobId, requireCandidate, saved]);

  const apply = useCallback(async () => {
    if (!jobId || !requireCandidate("apply") || busy || applied) return;
    setBusy("apply");
    setMessage("");
    try {
      const response = await apiFetch(`/jobs/${jobId}/apply`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      const result = await readJson(response);
      setApplied(true);
      setMessage(result.message || "Application submitted.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy("");
    }
  }, [applied, busy, jobId, requireCandidate]);

  useEffect(() => {
    if (
      !jobId ||
      !hasHydrated ||
      !isAuthenticated ||
      !isCandidate ||
      busy
    ) {
      return;
    }

    const rawIntent = sessionStorage.getItem(POST_LOGIN_INTENT_KEY);
    if (!rawIntent) return;

    try {
      const pending = JSON.parse(rawIntent);
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (pending.callbackUrl !== currentUrl) return;

      sessionStorage.removeItem(POST_LOGIN_INTENT_KEY);
      if (pending.intent === "save" && !saved) {
        window.setTimeout(() => toggleSaved(), 0);
      } else if (pending.intent === "apply" && !applied) {
        window.setTimeout(() => apply(), 0);
      }
    } catch {
      sessionStorage.removeItem(POST_LOGIN_INTENT_KEY);
    }
  }, [
    applied,
    apply,
    busy,
    hasHydrated,
    isAuthenticated,
    isCandidate,
    jobId,
    saved,
    toggleSaved,
  ]);

  return { applied, apply, busy, message, saved, toggleSaved };
};
