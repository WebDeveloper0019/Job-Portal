"use client";
import { NextIntlClientProvider, useLocale, useMessages } from "next-intl";
import { readableMessageFallback } from "@/i18n/messageFallback";

export default function IntlErrorHandling({ children }) {
  const messages = useMessages();
  const locale = useLocale();
  return <NextIntlClientProvider locale={locale} messages={messages}
    onError={(error) => { if (process.env.NODE_ENV !== "production") console.warn("[i18n]", error.message); }}
    getMessageFallback={readableMessageFallback}>
    {children}
  </NextIntlClientProvider>;
}
