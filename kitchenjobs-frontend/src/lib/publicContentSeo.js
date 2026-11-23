import "server-only";
import { cache } from "react";
import { defaultLocale, getLocaleConfig, liveLocales, normalizeLocale } from "@/i18n/localeRegistry";
import { publicAlternates, siteUrl } from "@/lib/publicPageSeo";
import { breadcrumbSchema } from "@/lib/breadcrumbSchema";

const apiBase = String(process.env.BACKEND_API_URL || "http://127.0.0.1:5000/api/v1").replace(/\/$/, "");
const translatedLocales = new Set(liveLocales.filter((locale) => locale !== defaultLocale));

const isUntranslatedLocale = (locale, contentLanguage) => {
  const normalized = normalizeLocale(locale);
  return translatedLocales.has(normalized) && contentLanguage !== normalized;
};

const contentAlternates = (path, locale, contentLanguage) => {
  const alternates = publicAlternates(path, locale);
  if (!isUntranslatedLocale(locale, contentLanguage)) return alternates;
  return { canonical: alternates.canonical, languages: { en: alternates.languages.en, "x-default": alternates.languages["x-default"] } };
};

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

export const getPublicCompanyJobsSeoData = cache((slug, requestedLocale) => {
  const locale = normalizeLocale(requestedLocale);
  return fetchPublicJson(`/companies/public/${encodeURIComponent(slug)}/jobs?limit=12&language=${encodeURIComponent(locale)}`);
});

export const getPublicCompanyOutletSeoData = cache((slug, locationId, requestedLocale) => {
  const locale = normalizeLocale(requestedLocale);
  return fetchPublicJson(`/companies/public/${encodeURIComponent(slug)}/locations/${encodeURIComponent(locationId)}?language=${encodeURIComponent(locale)}`);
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
  const alternates = contentAlternates(`/companies/${slug}`, locale, company?.contentLanguage);
  if (!company) return { title: "Company unavailable", robots: { index: false, follow: false }, alternates };
  const title = `${company.name} Jobs & Company Profile | KitchenJobs.in`;
  const description = plainText(company.headline || company.description, `View ${company.name} company information and active vacancies on KitchenJobs.in.`).slice(0, 154);
  return {
    title: { absolute: title.slice(0, 59) }, description, alternates,
    ...(isUntranslatedLocale(locale, company.contentLanguage) ? { robots: { index: false, follow: true } } : {}),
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

const companyRouteLabels = {
  en: { jobs: "Jobs", outlet: "Location", at: "at" },
  hi: { jobs: "नौकरियां", outlet: "स्थान", at: "में" },
};

export function companyJobsMetadata({ data, slug, locale }) {
  const company = data?.company;
  const path = `/companies/${slug}/jobs`;
  const alternates = contentAlternates(path, locale, company?.contentLanguage);
  if (!company) return { title: "Company jobs unavailable", robots: { index: false, follow: false }, alternates };
  const labels = companyRouteLabels[normalizeLocale(locale)] || companyRouteLabels.en;
  const title = `${labels.jobs} ${labels.at} ${company.name} | KitchenJobs.in`;
  const description = `Explore current kitchen and hospitality vacancies at ${company.name}. Review role and location details before applying.`;
  return { title: { absolute: title.slice(0, 60) }, description, alternates, ...(isUntranslatedLocale(locale, company.contentLanguage) ? { robots: { index: false, follow: true } } : {}), openGraph: { title, description, url: alternates.canonical, type: "website", siteName: "KitchenJobs.in", images: company.logo ? [{ url: absoluteUrl(company.logo) }] : undefined }, twitter: { card: company.logo ? "summary_large_image" : "summary", title, description, images: company.logo ? [absoluteUrl(company.logo)] : undefined } };
}

export function companyJobsStructuredData({ data, slug, locale }) {
  const company = data?.company;
  if (!company) return null;
  const url = publicAlternates(`/companies/${slug}/jobs`, locale).canonical;
  const companyUrl = publicAlternates(`/companies/${slug}`, locale).canonical;
  return { "@context": "https://schema.org", "@graph": [
    { "@type": "CollectionPage", "@id": `${url}#webpage`, url, name: `${company.name} jobs`, about: { "@id": `${companyUrl}#organization` }, inLanguage: normalizeLocale(locale) === "hi" ? "hi-IN" : "en-IN" },
    breadcrumbSchema({ locale, items: [{ name: "Companies", url: publicAlternates("/companies", locale).canonical }, { name: company.name, url: companyUrl }, { name: "Jobs", url }] }),
  ] };
}

export function companyOutletMetadata({ data, slug, locationId, locale }) {
  const company = data?.company;
  const outlet = data?.outlet;
  const path = `/companies/${slug}/locations/${locationId}`;
  const alternates = contentAlternates(path, locale, company?.contentLanguage);
  if (!company || !outlet) return { title: "Company location unavailable", robots: { index: false, follow: false }, alternates };
  const title = `${outlet.name} — ${company.name} | KitchenJobs.in`;
  const address = plainText([outlet.address?.city, outlet.address?.state].filter(Boolean).join(", "));
  const description = `View ${company.name} at ${outlet.name}${address ? ` in ${address}` : ""}, including workplace details and current vacancies.`;
  return { title: { absolute: title.slice(0, 60) }, description, alternates, ...(isUntranslatedLocale(locale, company.contentLanguage) ? { robots: { index: false, follow: true } } : {}), openGraph: { title, description, url: alternates.canonical, type: "website", siteName: "KitchenJobs.in", images: company.logo ? [{ url: absoluteUrl(company.logo) }] : undefined }, twitter: { card: company.logo ? "summary_large_image" : "summary", title, description, images: company.logo ? [absoluteUrl(company.logo)] : undefined } };
}

export function companyOutletStructuredData({ data, slug, locationId, locale }) {
  const company = data?.company;
  const outlet = data?.outlet;
  if (!company || !outlet) return null;
  const url = publicAlternates(`/companies/${slug}/locations/${locationId}`, locale).canonical;
  const companyUrl = publicAlternates(`/companies/${slug}`, locale).canonical;
  return { "@context": "https://schema.org", "@graph": [
    { "@type": "Place", "@id": `${url}#place`, name: outlet.name, url, address: { "@type": "PostalAddress", streetAddress: [outlet.address?.line1, outlet.address?.line2].filter(Boolean).join(", ") || undefined, addressLocality: outlet.address?.city || undefined, addressRegion: outlet.address?.state || undefined, postalCode: outlet.address?.pincode || undefined, addressCountry: "IN" } },
    { "@type": "WebPage", "@id": `${url}#webpage`, url, name: `${outlet.name} — ${company.name}`, about: { "@id": `${url}#place` } },
    breadcrumbSchema({ locale, items: [{ name: "Companies", url: publicAlternates("/companies", locale).canonical }, { name: company.name, url: companyUrl }, { name: outlet.name, url }] }),
  ] };
}

export function blogPostMetadata({ data, slug, locale }) {
  const post = data?.post;
  const generatedAlternates = contentAlternates(`/blog/${slug}`, locale, post?.contentLanguage);
  const customCanonical = normalizeLocale(locale) === "en" ? absoluteUrl(post?.seo?.canonicalUrl) : undefined;
  const alternates = customCanonical ? { ...generatedAlternates, canonical: customCanonical } : generatedAlternates;
  if (!post) return { title: "Article unavailable", robots: { index: false, follow: false }, alternates };
  const baseTitle = plainText(post.seo?.title || post.title);
  const title = post.seo?.title ? baseTitle.slice(0, 60) : `${baseTitle.slice(0, 39)} | KitchenJobs.in`;
  const description = plainText(post.seo?.description || post.excerpt || post.summary).slice(0, 154);
  const translationMissing = isUntranslatedLocale(locale, post.contentLanguage);
  return {
    title: { absolute: title }, description, alternates,
    keywords: post.seo?.keywords?.length ? post.seo.keywords : post.tags,
    authors: post.editorial?.authorName || post.author ? [{ name: post.editorial?.authorName || post.author }] : undefined,
    robots: {
      index: translationMissing ? false : post.seo?.robotsIndex !== false,
      follow: translationMissing ? true : post.seo?.robotsFollow !== false,
    },
    openGraph: { title, description, url: alternates.canonical, type: "article", siteName: "KitchenJobs.in", publishedTime: post.publishedAt, modifiedTime: post.updatedAt, authors: post.author ? [post.author] : undefined, tags: post.tags, images: post.coverImage?.url ? [{ url: post.coverImage.url, alt: post.coverImage.alt || post.title }] : undefined },
    twitter: { card: post.coverImage?.url ? "summary_large_image" : "summary", title, description, images: post.coverImage?.url ? [post.coverImage.url] : undefined },
  };
}

export function blogPostStructuredData({ data, slug, locale }) {
  const post = data?.post;
  if (!post) return null;
  const generatedUrl = publicAlternates(`/blog/${slug}`, locale).canonical;
  const url = normalizeLocale(locale) === "en" ? absoluteUrl(post.seo?.canonicalUrl) || generatedUrl : generatedUrl;
  const article = {
    "@type": "BlogPosting", "@id": `${url}#article`, url,
    headline: post.title, description: plainText(post.excerpt || post.summary),
    image: post.coverImage?.url || undefined, datePublished: post.publishedAt, dateModified: post.updatedAt || post.publishedAt,
    author: { "@type": "Organization", name: post.editorial?.authorName || post.author || "KitchenJobs Editorial Team", url: siteUrl },
    reviewedBy: post.editorial?.reviewerName ? { "@type": "Person", name: post.editorial.reviewerName } : undefined,
    citation: post.editorial?.sources?.map((source) => source.url).filter(Boolean) || undefined,
    publisher: { "@type": "Organization", "@id": `${siteUrl}/#organization`, name: "KitchenJobs.in", logo: { "@type": "ImageObject", url: `${siteUrl}/images/logo/logo-icon-512.png`, width: 512, height: 512 } },
    inLanguage: getLocaleConfig(post.contentLanguage).tag,
    mainEntityOfPage: { "@id": `${url}#webpage` },
  };
  const graph = [article, breadcrumbSchema({ locale, items: [{ name: "Blog", url: publicAlternates("/blog", locale).canonical }, { name: post.title, url }] })];
  if (post.faqs?.length) graph.push({
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    inLanguage: getLocaleConfig(post.contentLanguage).tag,
    mainEntity: post.faqs.map((faq) => ({
      "@type": "Question",
      name: plainText(faq.question),
      acceptedAnswer: { "@type": "Answer", text: plainText(faq.answer) },
    })),
  });
  return { "@context": "https://schema.org", "@graph": graph };
}
