export default function robots() {
  const siteBase = String(
    process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in"
  ).replace(/\/$/, "");

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
      ],
    },
    sitemap: [`${siteBase}/sitemap-index.xml`, `${siteBase}/sitemap.xml`],
    host: siteBase,
  };
}
