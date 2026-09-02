import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { isLiveLocale } from "@/i18n/localeRegistry";

export default async function LocaleLayout({ children, params }) {
  const { locale } = await params;
  if (!isLiveLocale(locale)) notFound();
  setRequestLocale(locale);
  return children;
}
