import { defaultLocale, isLiveLocale, normalizeLocale } from "./localeRegistry.js";

// An explicit URL wins. A browser suggestion must never silently change UI text.
export function resolvePreference({ route, explicit, cookie, account } = {}) {
  for (const value of [route, explicit, account, cookie]) {
    if (isLiveLocale(value)) return normalizeLocale(value);
  }
  return defaultLocale;
}
