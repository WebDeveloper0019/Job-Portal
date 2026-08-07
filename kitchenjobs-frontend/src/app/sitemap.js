const siteBase = String(
  process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in"
).replace(/\/$/, "");
const apiBase = String(
  process.env.BACKEND_API_URL || "http://127.0.0.1:5000/api/v1"
).replace(/\/$/, "");

export default async function sitemap() {
  const staticRoutes = [
    "",
    "/jobs",
    "/internships",
    "/companies",
    "/about",
    "/contact",
    "/blog",
  ].map((path) => ({
    url: `${siteBase}${path}`,
    lastModified: new Date(),
    changeFrequency: path ? "daily" : "hourly",
    priority: path ? 0.8 : 1,
  }));

  try {
    const response = await fetch(`${apiBase}/jobs/sitemap`, {
      next: { revalidate: 900 },
    });
    if (!response.ok) return staticRoutes;
    const payload = await response.json();
    const jobs = payload.data?.jobs || [];
    return [
      ...staticRoutes,
      ...jobs.map((job) => ({
        url: `${siteBase}/${job.jobType === "internship" ? "internships" : "jobs"}/${job.slug}`,
        lastModified: job.updatedAt || job.publishedAt,
        changeFrequency: "daily",
        priority: 0.9,
      })),
    ];
  } catch {
    return staticRoutes;
  }
}
