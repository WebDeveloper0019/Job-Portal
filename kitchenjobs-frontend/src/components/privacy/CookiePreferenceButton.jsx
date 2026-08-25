"use client";

import { COOKIE_PREFERENCE_EVENT } from "./CookieConsent";

export default function CookiePreferenceButton({ className = "" }) {
  return (
    <button
      type="button"
      onClick={() => document.dispatchEvent(new Event(COOKIE_PREFERENCE_EVENT))}
      className={className}
    >
      Review cookie preferences
    </button>
  );
}
