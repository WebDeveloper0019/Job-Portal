import registry from "./localeRegistry.generated.json" with { type: "json" };

export const localeRegistry = Object.freeze(registry.locales);
export const defaultLocale = registry.defaultLocale;
export const locales = Object.freeze(Object.keys(localeRegistry));
export const liveLocales = Object.freeze(
  locales.filter((locale) => localeRegistry[locale].status === "live")
);

export const isKnownLocale = (locale) => locales.includes(String(locale || "").toLowerCase());
export const isLiveLocale = (locale) => liveLocales.includes(String(locale || "").toLowerCase());
export const normalizeLocale = (locale) => isLiveLocale(locale) ? String(locale).toLowerCase() : defaultLocale;
export const getLocaleConfig = (locale) => localeRegistry[normalizeLocale(locale)];
