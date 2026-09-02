import { headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { defaultLocale, isLiveLocale } from "./localeRegistry";
import { loadMessages } from "./messages";
import { readableMessageFallback } from "./messageFallback";

export default getRequestConfig(async ({ requestLocale }) => {
  const routeLocale = await requestLocale;
  const requestHeaders = await headers();
  const headerLocale = requestHeaders.get("x-kj-locale");
  const locale = isLiveLocale(routeLocale)
    ? routeLocale
    : isLiveLocale(headerLocale)
      ? headerLocale
      : defaultLocale;

  const messages = await loadMessages(locale);
  return {
    locale,
    messages,
    timeZone: "Asia/Kolkata",
    now: new Date(),
    formats: {
      number: { currency: { style: "currency", currency: "INR", maximumFractionDigits: 0 } },
      dateTime: { short: { year: "numeric", month: "short", day: "numeric" } },
    },
    onError(error) {
      if (process.env.NODE_ENV !== "production") console.warn("[i18n]", error.message);
    },
    getMessageFallback({ namespace, key }) {
      return process.env.NODE_ENV === "production" ? readableMessageFallback({namespace, key}) : `[missing:${namespace ? `${namespace}.` : ""}${key}]`;
    },
  };
});
