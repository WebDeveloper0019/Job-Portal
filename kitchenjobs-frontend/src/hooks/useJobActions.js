"use client";

import { useCallback, useEffect, useState } from "react";
import { useAppSelector } from "@/redux/hooks";
import { apiFetch } from "@/lib/apiClient";
import {
  getFriendlyErrorMessage,
  readApiJson,
} from "@/lib/apiErrors";

const POST_LOGIN_INTENT_KEY = "kitchenjobs_post_login_intent";

const readJson = async (response) => {
  return readApiJson(response, "We could not complete that action. Please try again.");
};

export const useJobActions = (jobId, options = {}) => {
  const { callbackUrl: configuredCallbackUrl, onApplyIntent } = options;
  const { isAuthenticated, hasHydrated, user } = useAppSelector(
    (state) => state.auth
  );
  const [saved, setSaved] = useState(false);
  const [applied, setApplied] = useState(false);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [authPrompt, setAuthPrompt] = useState({
    open: false,
    intent: "",
    callbackUrl: "",
  });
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
      const callbackUrl =
        configuredCallbackUrl ||
        `${window.location.pathname}${window.location.search}`;
      sessionStorage.setItem(
        POST_LOGIN_INTENT_KEY,
        JSON.stringify({ intent, callbackUrl })
      );
      setAuthPrompt({ open: true, intent, callbackUrl });
      return false;
    }
    if (!isCandidate) {
      setMessage("Only candidate accounts can use this action.");
      return false;
    }
    return true;
  }, [configuredCallbackUrl, hasHydrated, isAuthenticated, isCandidate]);

  const dismissAuthPrompt = useCallback(() => {
    sessionStorage.removeItem(POST_LOGIN_INTENT_KEY);
    setAuthPrompt({ open: false, intent: "", callbackUrl: "" });
  }, []);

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
      setMessage(
        getFriendlyErrorMessage(
          error,
          "We could not update your saved jobs. Please try again."
        )
      );
    } finally {
      setBusy("");
    }
  }, [busy, jobId, requireCandidate, saved]);

  const startApply = useCallback(() => {
    if (!jobId || busy || applied) return false;
    setMessage("");
    return requireCandidate("apply");
  }, [applied, busy, jobId, requireCandidate]);

  const apply = useCallback(async (payload = {}) => {
    if (!jobId || !requireCandidate("apply") || busy || applied) return false;
    setBusy("apply");
    setMessage("");
    try {
      const response = await apiFetch(`/jobs/${jobId}/apply`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const result = await readJson(response);
      setApplied(true);
      setMessage(result.message || "Application submitted.");
      return true;
    } catch (error) {
      setMessage(
        getFriendlyErrorMessage(
          error,
          "We could not submit your application. Please try again."
        )
      );
      return false;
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
        window.setTimeout(() => {
          setAuthPrompt({ open: false, intent: "", callbackUrl: "" });
          toggleSaved();
        }, 0);
      } else if (pending.intent === "apply" && !applied) {
        if (typeof onApplyIntent === "function") {
          window.setTimeout(() => {
            setAuthPrompt({ open: false, intent: "", callbackUrl: "" });
            onApplyIntent();
          }, 50);
        }
      } else {
        window.setTimeout(() => {
          setAuthPrompt({ open: false, intent: "", callbackUrl: "" });
        }, 0);
      }
    } catch {
      sessionStorage.removeItem(POST_LOGIN_INTENT_KEY);
      window.setTimeout(() => {
        setAuthPrompt({ open: false, intent: "", callbackUrl: "" });
      }, 0);
    }
  }, [
    applied,
    apply,
    busy,
    hasHydrated,
    isAuthenticated,
    isCandidate,
    jobId,
    onApplyIntent,
    saved,
    toggleSaved,
  ]);

  return {
    applied,
    apply,
    authPrompt,
    busy,
    dismissAuthPrompt,
    message,
    saved,
    startApply,
    toggleSaved,
  };
};
