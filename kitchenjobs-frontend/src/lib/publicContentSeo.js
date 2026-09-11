import "server-only";
import { cache } from "react";
import { normalizeLocale } from "@/i18n/localeRegistry";
import { publicAlternates, siteUrl } from "@/lib/publicPageSeo";
import { breadcrumbSchema } from "@/lib/breadcrumbSchema";

const apiBase = String(process.env.BACKEND_API_URL || "http://127.0.0.1:5000/api/v1").replace(/\/$/, "");

const plainText = (value, fallback = "") => String(value || fallback)
  .replace(/<[^>]*>/g, " ")
  .replace(/[#*_>`\[\]()~-]+/g, " ")
  .replace(/\s+/g, " ")
  .trim();

const absoluteUrl = (value) => {
  if (!value) return undefined;
  try { return new URL(value, siteUrl).toString(); } catch { return undefined; }
};

const safeExternalUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : undefined;
  } catch { return undefined; }
};

const fetchPublicJson = async (path) => {
  try {
    const response = await fetch(`${apiBase}${path}`, {
      next: { revalidate: 60 },
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    return (await response.json()).data || null;
  } catch {
    return null;
  }
};

export const getPublicCompanySeoData = cache((slug, requestedLocale) => {
  const locale = normalizeLocale(requestedLocale);
  return fetchPublicJson(`/companies/public/${encodeURIComponent(slug)}?language=${encodeURIComponent(locale)}`);
});

export const getPublicBlogListing = cache((requestedLocale) => {
  const locale = normalizeLocale(requestedLocale);
  return fetchPublicJson(`/blogs?limit=30&language=${encodeURIComponent(locale)}`);
});

export const getPublicBlogSeoData = cache((slug, requestedLocale) => {
  const locale = normalizeLocale(requestedLocale);
  return fetchPublicJson(`/blogs/${encodeURIComponent(slug)}?language=${encodeURIComponent(locale)}&recordView=false`);
});

export function companyMetadata({ data, slug, locale }) {
  const company = data?.company;
  const alternates = publicAlternates(`/companies/${slug}`, locale);
  if (!company) return { title: "Company unavailable", robots: { index: false, follow: false }, alternates };
  const title = `${company.name} Jobs & Company Profile | KitchenJobs.in`;
  const description = plainText(company.headline || company.description, `View ${company.name} company information and active vacancies on KitchenJobs.in.`).slice(0, 154);
  return {
    title: { absolute: title.slice(0, 59) }, description, alternates,
    openGraph: { title, description, url: alternates.canonical, type: "website", siteName: "KitchenJobs.in", images: company.logo ? [{ url: absoluteUrl(company.logo) }] : undefined },
    twitter: { card: company.logo ? "summary_large_image" : "summary", title, description, images: company.logo ? [absoluteUrl(company.logo)] : undefined },
  };
}

export function companyStructuredData({ data, slug, locale }) {
  const company = data?.company;
  if (!company) return null;
  const url = publicAlternates(`/companies/${slug}`, locale).canonical;
  const organization = {
    "@type": "Organization", "@id": `${url}#organization`, name: company.name, url,
    logo: absoluteUrl(company.logo),
    description: plainText(company.description || company.headline) || undefined,
    address: company.headquarters ? { "@type": "PostalAddress", addressLocality: company.headquarters.city || undefined, addressRegion: company.headquarters.state || undefined, addressCountry: "IN" } : undefined,
    sameAs: safeExternalUrl(company.website) ? [safeExternalUrl(company.website)] : undefined,
  };
  return { "@context": "https://schema.org", "@graph": [organization, { "@type": "WebPage", "@id": `${url}#webpage`, url, name: company.name, about: { "@id": organization["@id"] } }, breadcrumbSchema({ locale, items: [{ name: "Companies", url: publicAlternates("/companies", locale).canonical }, { name: company.name, url }] })] };
}

export function blogPostMetadata({ data, slug, locale }) {
  const post = data?.post;
  const alternates = publicAlternates(`/blog/${slug}`, locale);
  if (!post) return { title: "Article unavailable", robots: { index: false, follow: false }, alternates };
  const title = `${plainText(post.seo?.title || post.title).slice(0, 39)} | KitchenJobs.in`;
  const description = plainText(post.seo?.description || post.excerpt || post.summary).slice(0, 154);
  return {
    title: { absolute: title }, description, alternates,
    openGraph: { title, description, url: alternates.canonical, type: "article", siteName: "KitchenJobs.in", publishedTime: post.publishedAt, modifiedTime: post.updatedAt, images: post.coverImage?.url ? [{ url: post.coverImage.url, alt: post.coverImage.alt || post.title }] : undefined },
    twitter: { card: post.coverImage?.url ? "summary_large_image" : "summary", title, description, images: post.coverImage?.url ? [post.coverImage.url] : undefined },
  };
}

export function blogPostStructuredData({ data, slug, locale }) {
  const post = data?.post;
  if (!post) return null;
  const url = publicAlternates(`/blog/${slug}`, locale).canonical;
  const article = {
    "@type": "BlogPosting", "@id": `${url}#article`, url,
    headline: post.title, description: plainText(post.excerpt || post.summary),
    image: post.coverImage?.url || undefined, datePublished: post.publishedAt, dateModified: post.updatedAt || post.publishedAt,
    author: { "@type": "Person", name: post.author || "KitchenJobs Team" },
    publisher: { "@type": "Organization", "@id": `${siteUrl}/#organization`, name: "KitchenJobs.in", logo: { "@type": "ImageObject", url: `${siteUrl}/images/logo/logo-icon.svg` } },
    inLanguage: post.contentLanguage === "hi" ? "hi-IN" : "en-IN",
    mainEntityOfPage: { "@id": `${url}#webpage` },
  };
  return { "@context": "https://schema.org", "@graph": [article, breadcrumbSchema({ locale, items: [{ name: "Blog", url: publicAlternates("/blog", locale).canonical }, { name: post.title, url }] })] };
}
