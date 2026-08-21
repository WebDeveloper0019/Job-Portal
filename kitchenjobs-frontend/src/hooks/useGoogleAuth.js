"use client";

import { useCallback, useEffect, useState } from "react";
import { getFriendlyErrorMessage } from "@/lib/apiErrors";
import {
  createGoogleAuthAttempt,
  getGoogleRedirectUri,
  subscribeToGoogleAuthReturn,
} from "@/lib/googleAuthRedirect";

const GOOGLE_SCRIPT_SRC = "https://accounts.google.com/gsi/client";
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
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState("");

  useEffect(
    () => subscribeToGoogleAuthReturn(() => setIsGoogleLoading(false)),
    []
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

      const state = createGoogleAuthAttempt({
        role,
        mode,
        redirectTo: redirectTo || "",
        intent,
        registrationConsents: registrationConsents || {},
      });

      const codeClient = window.google.accounts.oauth2.initCodeClient({
        client_id: clientId,
        scope: "openid email profile",
        ux_mode: "redirect",
        redirect_uri: getGoogleRedirectUri(),
        state,
        select_account: true,
      });

      codeClient.requestCode();
    } catch (error) {
      setIsGoogleLoading(false);
      setGoogleError(
        getFriendlyErrorMessage(
          error,
          "Google sign-in could not start. Please try again."
        )
      );
    }
  }, [intent, mode, redirectTo, registrationConsents, role]);

  return {
    googleError,
    isGoogleLoading,
    startGoogleAuth,
  };
};
