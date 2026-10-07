import { liveLocales, defaultLocale } from "@/i18n/localeRegistry";
import { sitemapPublicPaths } from "@/lib/publicSeoPolicy";

const siteBase = String(
  process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in"
).replace(/\/$/, "");
const apiBase = String(
  process.env.BACKEND_API_URL || "http://127.0.0.1:5000/api/v1"
).replace(/\/$/, "");

export default async function sitemap() {
  const localizedEntries = (path, lastModified, availableLocales = liveLocales) => {
    const locales = liveLocales.filter((locale) => availableLocales.includes(locale));
    const languages = Object.fromEntries(locales.map((locale) => [locale, `${siteBase}/${locale}${path}`]));
    return locales.map((locale) => ({
      url: languages[locale],
      ...(lastModified && Number.isFinite(Date.parse(lastModified)) ? { lastModified } : {}),
      alternates: { languages: { ...languages, "x-default": `${siteBase}/${defaultLocale}${path}` } },
    }));
  };
  const staticRoutes = sitemapPublicPaths.flatMap((path) => localizedEntries(path));

  const fetchSitemapData = async (path) => {
    try {
      const response = await fetch(`${apiBase}${path}`, {
      next: { revalidate: 900 },
      signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) return null;
      return (await response.json()).data || null;
    } catch { return null; }
  };
  const [jobData, companyData, blogData] = await Promise.all([
    fetchSitemapData("/jobs/sitemap"),
    fetchSitemapData("/companies/public/sitemap"),
    fetchSitemapData("/blogs/sitemap"),
  ]);
  const jobs = (jobData?.jobs || []).filter((job) => job.slug && (!job.effectiveExpiresAt || Date.parse(job.effectiveExpiresAt) > Date.now()))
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
  return [...staticRoutes, ...jobs, ...companies, ...locations, ...blogs];
}

export const dynamic = "force-dynamic";
