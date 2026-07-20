"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

export const COOKIE_PREFERENCE_EVENT = "kitchenjobs:open-cookie-preferences";
const STORAGE_KEY = "kitchenjobs_cookie_preferences_v1";
const ADSENSE_SCRIPT_ID = "google-adsense";
const ADSENSE_CLIENT = "ca-pub-9012720481321002";
const subscribeToClientRuntime = () => () => {};

const readPreference = () => {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "null");
    return typeof parsed?.advertising === "boolean" ? parsed : null;
  } catch {
    return null;
  }
};

const removeAdvertisingScript = () => {
  document.getElementById(ADSENSE_SCRIPT_ID)?.remove();
};

const loadAdvertisingScript = () => {
  if (document.getElementById(ADSENSE_SCRIPT_ID)) return;
  const script = document.createElement("script");
  script.id = ADSENSE_SCRIPT_ID;
  script.async = true;
  script.crossOrigin = "anonymous";
  script.src =
    "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" +
    ADSENSE_CLIENT;
  document.head.appendChild(script);
};

export default function CookieConsent() {
  const isClient = useSyncExternalStore(
    subscribeToClientRuntime,
    () => true,
    () => false
  );
  const [sessionPreference, setSessionPreference] = useState(null);
  const [showPreferences, setShowPreferences] = useState(false);
  const preference = sessionPreference || (isClient ? readPreference() : undefined);
  const advertising = preference?.advertising;

  useEffect(() => {
    if (advertising === true) loadAdvertisingScript();
    if (advertising === false) removeAdvertisingScript();
  }, [advertising]);

  useEffect(() => {
    const openPreferences = () => setShowPreferences(true);
    window.addEventListener(COOKIE_PREFERENCE_EVENT, openPreferences);
    return () =>
      window.removeEventListener(COOKIE_PREFERENCE_EVENT, openPreferences);
  }, []);

  const save = (advertising) => {
    const next = { essential: true, advertising, version: 1 };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Keep the in-memory choice for browsers that block local storage.
    }
    setSessionPreference(next);
    setShowPreferences(false);
  };

  if (!isClient || (!showPreferences && preference !== null)) return null;

  return (
    <section
      aria-label="Cookie preferences"
      className="fixed inset-x-4 bottom-4 z-[100] mx-auto max-w-3xl rounded-3xl border border-orange-200 bg-white p-5 shadow-2xl shadow-slate-950/20 sm:p-6"
    >
      <h2 className="text-lg font-black text-slate-950">Your cookie choice</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Essential cookies keep accounts and security working. Advertising
        cookies are optional and Google AdSense is not loaded unless you accept
        them. Read our{" "}
        <Link
          href="/cookie-policy"
          className="font-bold text-orange-600 underline underline-offset-4"
        >
          Cookie Policy
        </Link>
        .
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => save(false)}
          className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-bold text-slate-700"
        >
          Essential only
        </button>
        <button
          type="button"
          onClick={() => save(true)}
          className="rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white hover:bg-orange-600"
        >
          Accept advertising
        </button>
      </div>
    </section>
  );
}
