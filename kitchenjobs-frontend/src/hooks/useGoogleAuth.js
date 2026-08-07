"use client";

import { useCallback, useRef, useState } from "react";
import { apiFetch } from "@/lib/apiClient";
import { getFriendlyErrorMessage, readApiJson } from "@/lib/apiErrors";
import { useAppDispatch } from "@/redux/hooks";
import { setCredentials } from "@/redux/slices/authSlice";
import { getPostLoginPath } from "@/lib/authNavigation";
import {
  completeLoginNavigation,
  verifyLoginSession,
} from "@/lib/completeLogin";

const GOOGLE_SCRIPT_SRC = "https://accounts.google.com/gsi/client";
const GOOGLE_POPUP_TIMEOUT_MS = 45000;
const silentGoogleErrorTypes = new Set([
  "popup_closed",
  "popup_closed_by_user",
  "popup_closed_by_browser",
  "popup_failed_to_open",
]);

let googleScriptPromise;

const loadGoogleScript = () => {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google auth is only available in browser."));
  }

  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }

  if (!googleScriptPromise) {
    googleScriptPromise = new Promise((resolve, reject) => {
      const existingScript = document.querySelector(
        `script[src="${GOOGLE_SCRIPT_SRC}"]`
      );

      if (existingScript) {
        existingScript.addEventListener("load", resolve, { once: true });
        existingScript.addEventListener("error", reject, { once: true });
        return;
      }

      const script = document.createElement("script");
      script.src = GOOGLE_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.onload = resolve;
      script.onerror = () =>
        reject(new Error("Unable to load Google authentication."));
      document.head.appendChild(script);
    });
  }

  return googleScriptPromise;
};

export const useGoogleAuth = ({ role = "candidate", redirectTo, intent = "", mode = "login", registrationConsents } = {}) => {
  const dispatch = useAppDispatch();
  const timeoutRef = useRef(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState("");

  const clearGoogleTimeout = useCallback(() => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const stopGoogleLoading = useCallback(() => {
    clearGoogleTimeout();
    setIsGoogleLoading(false);
  }, [clearGoogleTimeout]);

  const authenticateGoogleToken = useCallback(
    async (accessToken) => {
      const response = await apiFetch("/auth/google", {
        method: "POST",
        body: JSON.stringify({
          accessToken,
          role,
          googleMode: mode,
          ...(registrationConsents || {}),
        }),
      });

      await readApiJson(
        response,
        "Google sign-in could not be completed. Please try again."
      );

      const verifiedUser = await verifyLoginSession();
      dispatch(setCredentials({ user: verifiedUser }));
      completeLoginNavigation({
        user: verifiedUser,
        destination: getPostLoginPath({
          callbackUrl: redirectTo,
          intent,
          role: verifiedUser.role || role,
          user: verifiedUser,
        }),
      });
    },
    [dispatch, intent, mode, redirectTo, role, registrationConsents]
  );

  const startGoogleAuth = useCallback(async () => {
    setIsGoogleLoading(true);
    setGoogleError("");

    try {
      const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

      if (!clientId) {
        throw new Error("Google client ID is missing.");
      }

      await loadGoogleScript();

      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: "openid email profile",
        error_callback: (error) => {
          stopGoogleLoading();

          const errorText = `${error?.message || ""} ${error?.type || ""}`
            .trim()
            .toLowerCase();

          if (
            silentGoogleErrorTypes.has(error?.type) ||
            errorText.includes("popup window closed") ||
            errorText.includes("popup closed")
          ) {
            setGoogleError("");
            return;
          }

          setGoogleError("Google sign-in could not start. Please try again.");
        },
        callback: async (response) => {
          try {
            clearGoogleTimeout();

            if (response.error) {
              throw new Error(response.error_description || response.error);
            }

            if (!response.access_token) {
              throw new Error("Google did not return an access token.");
            }

            await authenticateGoogleToken(response.access_token);
          } catch (error) {
            if (error?.code === "GOOGLE_ACCOUNT_NOT_FOUND") {
              const registrationPath = role === "recruiter" ? "/recruiter/register" : "/register";
              const query = new URLSearchParams({ from: "google" });
              if (redirectTo) query.set("callbackUrl", redirectTo);
              if (intent) query.set("intent", intent);
              window.location.assign(`${registrationPath}?${query.toString()}`);
              return;
            }
            setGoogleError(
              getFriendlyErrorMessage(
                error,
                "Google sign-in could not be completed. Please try again."
              )
            );
          } finally {
            stopGoogleLoading();
          }
        },
      });

      tokenClient.requestAccessToken({ prompt: "select_account" });

      timeoutRef.current = window.setTimeout(() => {
        setGoogleError("Google sign-in timed out. Please try again.");
        setIsGoogleLoading(false);
        timeoutRef.current = null;
      }, GOOGLE_POPUP_TIMEOUT_MS);
    } catch (error) {
      stopGoogleLoading();
      setGoogleError(
        getFriendlyErrorMessage(
          error,
          "Google sign-in could not start. Please try again."
        )
      );
    }
  }, [authenticateGoogleToken, clearGoogleTimeout, intent, redirectTo, role, stopGoogleLoading]);

  return {
    googleError,
    isGoogleLoading,
    startGoogleAuth,
  };
};
