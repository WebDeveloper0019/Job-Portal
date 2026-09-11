import { defaultLocale, normalizeLocale } from "@/i18n/localeRegistry";

const siteBase = String(process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in").replace(/\/$/, "");
const homeLabels = { en: "Home", hi: "मुख्य पृष्ठ" };

export function breadcrumbSchema({ locale = defaultLocale, items = [] }) {
  const normalizedLocale = normalizeLocale(locale);
  const homeUrl = `${siteBase}/${normalizedLocale}`;
  const entries = [{ name: homeLabels[normalizedLocale] || homeLabels[defaultLocale], url: homeUrl }, ...items];

  return {
    "@type": "BreadcrumbList",
    itemListElement: entries.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
