import { liveLocales, defaultLocale } from "@/i18n/localeRegistry";
import { xmlEscape, xmlResponse, fetchDiscoveryData, siteBase } from "@/lib/discoveryFeeds";
import { sitemapPublicPaths } from "@/lib/publicSeoPolicy";

export const dynamic = "force-dynamic";

const localizedEntries = (path, lastModified, availableLocales = liveLocales) => {
  const locales = liveLocales.filter((locale) => availableLocales.includes(locale));
  const languages = Object.fromEntries(locales.map((locale) => [locale, `${siteBase}/${locale}${path}`]));
  return locales.map((locale) => ({
    url: languages[locale],
    ...(lastModified && Number.isFinite(Date.parse(lastModified)) ? { lastModified } : {}),
    languages: { ...languages, "x-default": `${siteBase}/${defaultLocale}${path}` },
  }));
};

export async function GET() {
  const staticRoutes = sitemapPublicPaths.flatMap((path) => localizedEntries(path));
  const [jobData, companyData, blogData] = await Promise.all([
    fetchDiscoveryData("/jobs/sitemap"),
    fetchDiscoveryData("/companies/public/sitemap"),
    fetchDiscoveryData("/blogs/sitemap"),
  ]);
  const jobs = (jobData?.jobs || [])
    .filter((job) => job.slug && (!job.effectiveExpiresAt || Date.parse(job.effectiveExpiresAt) > Date.now()))
    .flatMap((job) => localizedEntries(`/${job.jobType === "internship" ? "internships" : "jobs"}/${encodeURIComponent(job.slug)}`, job.updatedAt || job.publishedAt, job.availableLocales || ["en"]));
  const companiesById = new Map((companyData?.companies || []).map((company) => [String(company.id), company]));
  const companies = (companyData?.companies || []).flatMap((company) => [
    ...localizedEntries(`/companies/${encodeURIComponent(company.slug)}`, company.updatedAt, company.availableLocales || ["en"]),
    ...(company.activeJobsCount > 0 ? localizedEntries(`/companies/${encodeURIComponent(company.slug)}/jobs`, company.updatedAt, company.availableLocales || ["en"]) : []),
  ]);
  const locations = (companyData?.locations || []).flatMap((location) => {
    const company = companiesById.get(String(location.companyId));
    return company ? localizedEntries(`/companies/${encodeURIComponent(company.slug)}/locations/${encodeURIComponent(location.id)}`, location.updatedAt, company.availableLocales || ["en"]) : [];
  });
  const blogs = (blogData?.posts || []).filter((post) => post.slug)
    .flatMap((post) => localizedEntries(`/blog/${encodeURIComponent(post.slug)}`, post.updatedAt || post.publishedAt, post.availableLocales || ["en"]));
  const rows = [...staticRoutes, ...jobs, ...companies, ...locations, ...blogs]
    .map((entry) => `<url><loc>${xmlEscape(entry.url)}</loc>${entry.lastModified ? `<lastmod>${xmlEscape(entry.lastModified)}</lastmod>` : ""}${Object.entries(entry.languages).map(([language, href]) => `<xhtml:link rel="alternate" hreflang="${xmlEscape(language)}" href="${xmlEscape(href)}" />`).join("")}</url>`)
    .join("");
  return xmlResponse(`<?xml version="1.0" encoding="UTF-8"?>\n<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${rows}</urlset>`);
}
