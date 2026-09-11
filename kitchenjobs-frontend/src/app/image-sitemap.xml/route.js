import { fetchDiscoveryData, siteBase, xmlEscape, xmlResponse } from "@/lib/discoveryFeeds";

export const revalidate = 900;

const imageUrl = (value) => {
  if (!value) return null;
  try { return new URL(value, siteBase).toString(); } catch { return null; }
};

export async function GET() {
  const [jobsData, companiesData, blogsData] = await Promise.all([
    fetchDiscoveryData("/jobs/sitemap"),
    fetchDiscoveryData("/companies/public?limit=50"),
    fetchDiscoveryData("/blogs?limit=50"),
  ]);
  const entries = [];
  for (const job of jobsData?.jobs || []) {
    const image = imageUrl(job.logo || job.companyLogo);
    if (job.slug && image) entries.push({ page: `${siteBase}/en/${job.jobType === "internship" ? "internships" : "jobs"}/${job.slug}`, image, title: job.title });
  }
  for (const company of companiesData?.companies || []) {
    const image = imageUrl(company.logo);
    if (company.slug && image) entries.push({ page: `${siteBase}/en/companies/${company.slug}`, image, title: company.name });
  }
  for (const post of blogsData?.posts || []) {
    const image = imageUrl(post.coverImage?.url);
    if (post.slug && image) entries.push({ page: `${siteBase}/en/blog/${post.slug}`, image, title: post.coverImage?.alt || post.title });
  }
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.map(({ page, image, title }) => `  <url><loc>${xmlEscape(page)}</loc><image:image><image:loc>${xmlEscape(image)}</image:loc>${title ? `<image:title>${xmlEscape(title)}</image:title>` : ""}</image:image></url>`).join("\n")}
</urlset>`;
  return xmlResponse(body);
}
