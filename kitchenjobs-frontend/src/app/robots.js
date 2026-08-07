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
        "/candidate/",
        "/recruiter/",
        "/kj-ops-console/",
        "/auth/",
        "/checkout",
        "/cart",
      ],
    },
    sitemap: `${siteBase}/sitemap.xml`,
    host: siteBase,
  };
}
