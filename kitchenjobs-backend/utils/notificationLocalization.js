import english from "../locales/en/notifications.json" with { type: "json" };
import hindi from "../locales/hi/notifications.json" with { type: "json" };
import { normalizeLocale, localeRegistry } from "../config/localeRegistry.js";
const catalogues = { en: english, hi: hindi };

// Historical snapshots remain intact; only explicit versioned events are rendered.
export function localizeNotification(notification, locale) {
  const safeLocale = normalizeLocale(locale);
  const catalogue = catalogues[safeLocale] || english;
  const fallback = { ...notification, contentLanguage:"en", translationFallback:safeLocale !== "en" };
  const template = notification.eventVersion === catalogue.version && catalogue.events[notification.eventCode];
  if (!template) return fallback;
  const values = { ...(notification.eventData || {}) };
  if (values.status) values.status = catalogue.statuses[values.status] || english.statuses[values.status] || values.status;
  if (values.scheduledAt && Number.isFinite(new Date(values.scheduledAt).getTime())) values.scheduledAt = new Intl.DateTimeFormat(localeRegistry[safeLocale].tag, {dateStyle:"medium", timeStyle:"short", timeZone:"Asia/Kolkata"}).format(new Date(values.scheduledAt));
  const required = [...template.message.matchAll(/\{(\w+)\}/g)].map((match) => match[1]);
  if (required.some((key) => values[key] === undefined || values[key] === null)) return fallback;
  const interpolate = (text) => text.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ""));
  return { ...notification, title:interpolate(template.title), message:interpolate(template.message), contentLanguage:safeLocale, translationFallback:false };
}
