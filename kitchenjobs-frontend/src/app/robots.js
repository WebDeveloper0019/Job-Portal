import { liveLocales } from "@/i18n/localeRegistry";

export default function robots() {
  const siteBase = String(
    process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in"
  ).replace(/\/$/, "");

  const privatePaths = [
    "/api/", "/kj-ops-console/", "/candidate/", "/recruiter/", "/auth/",
    ...liveLocales.flatMap((locale) => [`/${locale}/candidate/`, `/${locale}/notifications/`]),
  ];
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: privatePaths },
      {
        userAgent: ["OAI-SearchBot", "ChatGPT-User", "GPTBot", "PerplexityBot", "ClaudeBot", "Google-Extended", "bingbot"],
        allow: ["/", "/llms.txt", "/sitemap.xml", "/sitemap-index.xml", "/feed.xml"],
        disallow: privatePaths,
      },
    ],
    sitemap: [`${siteBase}/sitemap-index.xml`, `${siteBase}/sitemap.xml`],
    host: siteBase,
  };
}
