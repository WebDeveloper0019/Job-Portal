import { liveLocales, defaultLocale } from "@/i18n/localeRegistry";
import { sitemapPublicPaths } from "@/lib/publicSeoPolicy";
import { buildJobFilterPath } from "@/lib/jobFilterUrl";
import { buildInternshipFilterPath } from "@/lib/internshipFilterUrl";
import { getIndexableInternshipLanding, getIndexableJobLanding } from "@/lib/opportunityLandingSeo";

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
  const landingPages = new Map();
  const addLanding = (path, updatedAt, kind) => {
    const valid = kind === "internship" ? getIndexableInternshipLanding(path) : getIndexableJobLanding(path);
    if (!valid) return;
    const existing = landingPages.get(path);
    if (!existing || Date.parse(updatedAt || 0) > Date.parse(existing || 0)) landingPages.set(path, updatedAt);
  };
  const roleName = (job) => String(job.canonicalRoleKey || job.title || "").replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
  (jobData?.jobs || []).forEach((job) => {
    const updatedAt = job.updatedAt || job.publishedAt;
    const city = job.location?.city;
    const role = roleName(job);
    if (job.jobType === "internship") {
      const months = Number(job.internshipDetails?.durationMonths || 0);
      const durationBand = months === 1 ? "1" : months <= 3 ? "2-3" : months <= 6 ? "4-6" : months > 6 ? "6-plus" : "";
      if (city) addLanding(buildInternshipFilterPath({ location: city }), updatedAt, "internship");
      if (role) addLanding(buildInternshipFilterPath({ keyword: role }), updatedAt, "internship");
      if (role && city) addLanding(buildInternshipFilterPath({ keyword: role, location: city }), updatedAt, "internship");
      if (durationBand) addLanding(buildInternshipFilterPath({ durationBands: durationBand }), updatedAt, "internship");
      if (durationBand && city) addLanding(buildInternshipFilterPath({ durationBands: durationBand, location: city }), updatedAt, "internship");
      return;
    }
    if (city) addLanding(buildJobFilterPath({ location: city }), updatedAt, "job");
    if (job.category) addLanding(buildJobFilterPath({ category: job.category }), updatedAt, "job");
    if (job.jobType) addLanding(buildJobFilterPath({ jobType: job.jobType }), updatedAt, "job");
    if (job.workMode) addLanding(buildJobFilterPath({ workMode: job.workMode }), updatedAt, "job");
    if (role) addLanding(buildJobFilterPath({ keyword: role }), updatedAt, "job");
    if (role && city) addLanding(buildJobFilterPath({ keyword: role, location: city }), updatedAt, "job");
    if (job.category && city) addLanding(buildJobFilterPath({ category: job.category, location: city }), updatedAt, "job");
    if (job.jobType && city) addLanding(buildJobFilterPath({ jobType: job.jobType, location: city }), updatedAt, "job");
    if (job.workMode && city) addLanding(buildJobFilterPath({ workMode: job.workMode, location: city }), updatedAt, "job");
  });
  const opportunityLandings = [...landingPages.entries()].flatMap(([path, updatedAt]) => localizedEntries(path, updatedAt, ["en"]));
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
  return [...staticRoutes, ...opportunityLandings, ...jobs, ...companies, ...locations, ...blogs];
}

export const dynamic = "force-dynamic";
