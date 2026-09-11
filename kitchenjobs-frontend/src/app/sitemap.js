import { liveLocales, defaultLocale } from "@/i18n/localeRegistry";
import { sitemapPublicPaths } from "@/lib/publicSeoPolicy";

const siteBase = String(
  process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in"
).replace(/\/$/, "");
const apiBase = String(
  process.env.BACKEND_API_URL || "http://127.0.0.1:5000/api/v1"
).replace(/\/$/, "");

export default async function sitemap() {
  const localizedEntries = (path, lastModified) => {
    const languages = Object.fromEntries(liveLocales.map((locale) => [locale, `${siteBase}/${locale}${path}`]));
    return liveLocales.map((locale) => ({
      url: languages[locale],
      ...(lastModified && Number.isFinite(Date.parse(lastModified)) ? { lastModified } : {}),
      alternates: { languages: { ...languages, "x-default": languages[defaultLocale] } },
    }));
  };
  const staticRoutes = sitemapPublicPaths.flatMap((path) => localizedEntries(path));

  try {
    const response = await fetch(`${apiBase}/jobs/sitemap`, {
      next: { revalidate: 900 },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return staticRoutes;
    const payload = await response.json();
    const jobs = payload.data?.jobs || [];
    return [
      ...staticRoutes,
      ...jobs.filter((job) => job.slug && (!job.expiresAt || Date.parse(job.expiresAt) > Date.now()))
        .flatMap((job) => localizedEntries(
          `/${job.jobType === "internship" ? "internships" : "jobs"}/${encodeURIComponent(job.slug)}`,
          job.updatedAt || job.publishedAt
        )),
    ];
  } catch {
    return staticRoutes;
  }
}
