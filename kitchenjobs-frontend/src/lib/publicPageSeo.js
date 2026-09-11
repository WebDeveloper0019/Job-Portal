import { getTranslations } from "next-intl/server";
import { defaultLocale, getLocaleConfig, liveLocales, normalizeLocale } from "@/i18n/localeRegistry";

export const siteUrl = String(process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in").replace(/\/$/, "");

export function publicAlternates(path, locale) {
  const languages = Object.fromEntries(liveLocales.map((value) => [value, `${siteUrl}/${value}${path}`]));
  return { canonical: languages[normalizeLocale(locale)], languages: { ...languages, "x-default": languages[defaultLocale] } };
}

export async function publicPageMetadata(page, params) {
  const locale = normalizeLocale((await params)?.locale);
  const t = await getTranslations({ locale, namespace: `seo.${page}` });
  const title = `${t("title")} | KitchenJobs.in`;
  const description = t("description");
  const alternates = publicAlternates(`/${page}`, locale);
  return {
    title: { absolute: title }, description, alternates,
    openGraph: { title, description, url: alternates.canonical, type: "website", siteName: "KitchenJobs.in", locale: getLocaleConfig(locale).tag.replace("-", "_") },
    twitter: { card: "summary", title, description },
  };
}
