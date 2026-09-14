import "server-only";
import { cache } from "react";
import { defaultLocale, liveLocales, normalizeLocale } from "@/i18n/localeRegistry";
import { breadcrumbSchema } from "@/lib/breadcrumbSchema";

const apiBase = String(
  process.env.BACKEND_API_URL || "http://127.0.0.1:5000/api/v1"
).replace(/\/$/, "");
const siteBase = String(
  process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in"
).replace(/\/$/, "");
const translatedLocales = new Set(["hi"]);
const isUntranslatedLocale = (locale, job) => {
  const normalized = normalizeLocale(locale);
  return translatedLocales.has(normalized) && (job?.translationFallback === true || job?.contentLanguage !== normalized);
};

export const getPublicOpportunity = cache(async (slug, requestedLocale = defaultLocale) => {
  if (!slug) return null;
  const locale = normalizeLocale(requestedLocale);
  try {
    const response = await fetch(`${apiBase}/jobs/${encodeURIComponent(slug)}?language=${encodeURIComponent(locale)}`, {
      next: { revalidate: 60 },
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    const payload = await response.json();
    return payload.data?.job || null;
  } catch {
    return null;
  }
});

const absoluteUrl = (value) => {
  if (!value) return undefined;
  if (/^https?:\/\//i.test(value)) return value;
  return `${siteBase}/${String(value).replace(/^\/+/, "")}`;
};

const employmentType = (value = "") => {
  const key = value.toLowerCase().replaceAll(" ", "_");
  return {
    full_time: "FULL_TIME",
    part_time: "PART_TIME",
    contract: "CONTRACTOR",
    temporary: "TEMPORARY",
    internship: "INTERN",
    freelance: "CONTRACTOR",
  }[key];
};

const opportunityAlternates = (section, slug, requestedLocale) => {
  const locale = normalizeLocale(requestedLocale);
  const languages = Object.fromEntries(liveLocales.map((value) => [value, `${siteBase}/${value}/${section}/${slug}`]));
  return { canonical: languages[locale], languages: { ...languages, "x-default": languages[defaultLocale] } };
};

export const buildOpportunityMetadata = ({ job, slug, section, locale = defaultLocale }) => {
  const alternates = opportunityAlternates(section, slug, locale);
  if (isUntranslatedLocale(locale, job)) {
    alternates.languages = { en: alternates.languages.en, "x-default": alternates.languages["x-default"] };
  }
  const canonical = alternates.canonical;
  if (!job) {
    return {
      title: "Opportunity unavailable",
      description: "This opportunity is no longer available on KitchenJobs.in.",
      robots: { index: false, follow: false },
      alternates,
    };
  }

  const description = String(job.description || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
  const opportunityLabel = job.jobType === "internship" ? "Internship" : "Job";
  const title = `${job.title} ${opportunityLabel} in ${job.location} at ${job.company}`;
  const seoTitle = `${title.slice(0, 40).trim()} | KitchenJobs.in`;

  return {
    title: { absolute: seoTitle },
    description:
      description || `Apply for ${job.title} at ${job.company} in ${job.location}.`,
    alternates,
    ...(isUntranslatedLocale(locale, job) ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: seoTitle,
      description,
      url: canonical,
      type: "website",
      images: job.logo ? [{ url: absoluteUrl(job.logo) }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: seoTitle,
      description,
      images: job.logo ? [absoluteUrl(job.logo)] : undefined,
    },
  };
};

export const buildJobPostingJsonLd = ({ job, slug, section, locale = defaultLocale }) => {
  if (!job) return null;
  const isInternship = job.jobType === "internship";
  if ((section === "internships") !== isInternship) return null;
  const canonical = opportunityAlternates(section, slug, locale).canonical;
  const remote = job.workMode === "remote" || /remote|work from home/i.test(`${job.location} ${job.type}`);
  const salary = job.salaryDetails || {};
  const periodUnit = {
    monthly: "MONTH",
    yearly: "YEAR",
    daily: "DAY",
    hourly: "HOUR",
  }[salary.period];
  const location = job.locationDetails || {};

  const posting = {
    "@type": "JobPosting",
    inLanguage: normalizeLocale(locale) === "hi" ? "hi-IN" : "en-IN",
    title: job.title,
    description: job.description,
    identifier: {
      "@type": "PropertyValue",
      name: "KitchenJobs.in",
      value: job.publicId || job.id,
    },
    url: canonical,
    datePosted: job.publishedAt || job.createdAt,
    validThrough: job.expiresAt || undefined,
    employmentType: employmentType(job.type),
    directApply: true,
    hiringOrganization: {
      "@type": "Organization",
      name: job.company,
      logo: absoluteUrl(job.logo),
    },
    ...(remote
      ? {
          jobLocationType: "TELECOMMUTE",
          applicantLocationRequirements: {
            "@type": "Country",
            name: "India",
          },
        }
      : {
          jobLocation: {
            "@type": "Place",
            address: {
              "@type": "PostalAddress",
              streetAddress: location.address || undefined,
              addressLocality: location.city || job.location,
              addressRegion: location.state || undefined,
              addressCountry: "IN",
            },
          },
        }),
    ...(salary.isDisclosed === true && periodUnit && (salary.min !== undefined || salary.max !== undefined)
      ? {
          baseSalary: {
            "@type": "MonetaryAmount",
            currency: salary.currency || "INR",
            value: {
              "@type": "QuantitativeValue",
              minValue: salary.min,
              maxValue: salary.max,
              unitText: periodUnit,
            },
          },
        }
      : {}),
  };
  return {
    "@context": "https://schema.org",
    "@graph": [
      posting,
      breadcrumbSchema({
        locale,
        items: [
          { name: section === "internships" ? "Internships" : "Jobs", url: `${siteBase}/${normalizeLocale(locale)}/${section}` },
          { name: job.title, url: canonical },
        ],
      }),
    ],
  };
};

export const serializeStructuredData = (value) =>
  JSON.stringify(value).replace(/</g, "\\u003c");
