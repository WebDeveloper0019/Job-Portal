"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

export const COOKIE_PREFERENCE_EVENT = "kitchenjobs:open-cookie-preferences";
const STORAGE_KEY = "kitchenjobs_cookie_preferences_v1";
const subscribeToClientRuntime = () => () => {};

const readPreference = () => {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "null");
    return typeof parsed?.advertising === "boolean" ? parsed : null;
  } catch {
    return null;
  }
};

export default function CookieConsent() {
  const isClient = useSyncExternalStore(
    subscribeToClientRuntime,
    () => true,
    () => false
  );
  const [sessionPreference, setSessionPreference] = useState(null);
  const [showPreferences, setShowPreferences] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const preference = sessionPreference || (isClient ? readPreference() : undefined);
  useEffect(() => {
    const openPreferences = () => {
      setShowPreferences(true);
      setManageOpen(true);
    };
    document.addEventListener(COOKIE_PREFERENCE_EVENT, openPreferences);
    return () =>
      document.removeEventListener(COOKIE_PREFERENCE_EVENT, openPreferences);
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
    setManageOpen(false);
  };

  if (!isClient || (!showPreferences && preference !== null)) return null;

  return (
    <section
      aria-label="Cookie preferences"
      className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] left-3 right-3 z-[8500] max-h-[calc(100dvh-6.5rem-env(safe-area-inset-bottom))] overflow-y-auto rounded-2xl border border-orange-200 bg-white p-4 shadow-xl shadow-slate-950/15 sm:left-5 sm:right-auto sm:w-[calc(100%-2.5rem)] sm:max-w-md md:bottom-5 md:z-[9500]"
    >
      <h2 className="text-base font-black text-slate-950">Your cookie choice</h2>
      <p className="mt-1 text-sm leading-5 text-slate-600">
        We use essential cookies to keep the site working. Read our{" "}
        <Link
          href="/cookie-policy"
          className="font-bold text-orange-600 underline underline-offset-4"
        >
          Cookie Policy
        </Link>
        .
      </p>
      {manageOpen ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => save(false)}
            className="min-h-11 rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
          >
            Essential only
          </button>
          <button
            type="button"
            onClick={() => save(true)}
            className="min-h-11 rounded-lg bg-orange-500 px-3 py-2 text-sm font-bold text-white transition-colors hover:bg-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
          >
            Accept all
          </button>
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setManageOpen(true)}
            className="min-h-11 rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
          >
            Manage cookies
          </button>
          <button
            type="button"
            onClick={() => save(true)}
            className="min-h-11 rounded-lg bg-orange-500 px-3 py-2 text-sm font-bold text-white transition-colors hover:bg-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
          >
            Accept
          </button>
        </div>
      )}
    </section>
  );
}
