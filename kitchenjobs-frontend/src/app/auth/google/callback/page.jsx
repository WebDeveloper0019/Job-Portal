"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { getFriendlyErrorMessage, readApiJson } from "@/lib/apiErrors";
import { verifyLoginSession, completeLoginNavigation } from "@/lib/completeLogin";
import { getPostLoginPath } from "@/lib/authNavigation";
import {
  clearGoogleAuthAttempt,
  getGoogleRedirectUri,
  readGoogleAuthAttempt,
} from "@/lib/googleAuthRedirect";
import { useAppDispatch } from "@/redux/hooks";
import { setCredentials } from "@/redux/slices/authSlice";

function GoogleCallbackContent() {
  const params = useSearchParams();
  const dispatch = useAppDispatch();
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;

    const finishSignIn = async () => {
      const state = params.get("state") || "";
      const attempt = readGoogleAuthAttempt(state);
      const googleError = params.get("error");

      if (googleError) {
        clearGoogleAuthAttempt(state);
        throw new Error(
          googleError === "access_denied"
            ? "Google sign-in was cancelled."
            : "Google sign-in could not be completed. Please try again."
        );
      }

      const code = params.get("code");
      if (!code || !attempt) {
        throw new Error("This Google sign-in request is invalid or has expired. Please try again.");
      }

      try {
        const response = await apiFetch("/auth/google", {
          method: "POST",
          body: JSON.stringify({
            authorizationCode: code,
            redirectUri: getGoogleRedirectUri(),
            role: attempt.role,
            googleMode: attempt.mode,
            ...(attempt.registrationConsents || {}),
          }),
        });

        await readApiJson(
          response,
          "Google sign-in could not be completed. Please try again."
        );

        clearGoogleAuthAttempt(state);
        const user = await verifyLoginSession();
        dispatch(setCredentials({ user }));
        completeLoginNavigation({
          destination: getPostLoginPath({
            callbackUrl: attempt.redirectTo,
            intent: attempt.intent,
            role: user.role || attempt.role,
            user,
          }),
        });
      } catch (error) {
        clearGoogleAuthAttempt(state);
        if (error?.code === "GOOGLE_ACCOUNT_NOT_FOUND") {
          const registrationPath =
            attempt.role === "recruiter" ? "/recruiter/register" : "/register";
          const query = new URLSearchParams({ from: "google" });
          if (attempt.redirectTo) query.set("callbackUrl", attempt.redirectTo);
          if (attempt.intent) query.set("intent", attempt.intent);
          window.location.replace(`${registrationPath}?${query.toString()}`);
          return;
        }
        throw error;
      }
    };

    finishSignIn().catch((error) => {
      if (active) {
        setErrorMessage(
          getFriendlyErrorMessage(
            error,
            "Google sign-in could not be completed. Please try again."
          )
        );
      }
    });

    return () => {
      active = false;
    };
  }, [dispatch, params]);

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#FFFCFA] px-4 py-16">
      <section className="w-full max-w-md rounded-2xl border border-orange-100 bg-white p-8 text-center shadow-sm">
        {errorMessage ? (
          <>
            <h1 className="text-xl font-bold text-gray-900">Google sign-in did not finish</h1>
            <p className="mt-3 text-sm leading-6 text-red-600">{errorMessage}</p>
            <Link
              href="/login"
              className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-[#FF5A0A] px-6 text-sm font-bold text-white hover:bg-[#E94F00]"
            >
              Return to login
            </Link>
          </>
        ) : (
          <>
            <LoaderCircle className="mx-auto animate-spin text-[#FF5A0A]" size={34} />
            <h1 className="mt-4 text-xl font-bold text-gray-900">Completing Google sign-in</h1>
            <p className="mt-2 text-sm text-gray-500">You will continue automatically.</p>
          </>
        )}
      </section>
    </main>
  );
}

export default function GoogleCallbackPage() {
  return (
    <Suspense fallback={null}>
      <GoogleCallbackContent />
    </Suspense>
  );
}
