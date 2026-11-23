import "server-only";
import { cache } from "react";
import { defaultLocale, getLocaleConfig, liveLocales, normalizeLocale } from "@/i18n/localeRegistry";
import { breadcrumbSchema } from "@/lib/breadcrumbSchema";

const apiBase = String(
  process.env.BACKEND_API_URL || "http://127.0.0.1:5000/api/v1"
).replace(/\/$/, "");
const siteBase = String(
  process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in"
).replace(/\/$/, "");
const isUntranslatedLocale = (locale, job) => {
  const normalized = normalizeLocale(locale);
  return normalized !== defaultLocale && (job?.translationFallback === true || job?.contentLanguage !== normalized || !job?.availableLocales?.includes(normalized));
};

export const getPublicOpportunity = cache(async (slug, requestedLocale = defaultLocale) => {
  if (!slug) return null;
  const locale = normalizeLocale(requestedLocale);
  const response = await fetch(`${apiBase}/jobs/${encodeURIComponent(slug)}?language=${encodeURIComponent(locale)}`, {
    next: { revalidate: 60 },
    headers: { Accept: "application/json" },
  });

  if (response.status === 404) {
    const payload = await response.json().catch(() => ({}));
    return payload.data?.archived || null;
  }
  if (!response.ok) {
    throw new Error(`Public opportunity request failed with status ${response.status}.`);
  }

  const payload = await response.json();
  return payload.data?.job || null;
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

const opportunityAlternates = (section, slug, requestedLocale, availableLocales = liveLocales) => {
  const locale = normalizeLocale(requestedLocale);
  const locales = liveLocales.filter((value) => availableLocales.includes(value));
  const languages = Object.fromEntries(locales.map((value) => [value, `${siteBase}/${value}/${section}/${slug}`]));
  const fallback = languages[defaultLocale] || `${siteBase}/${defaultLocale}/${section}/${slug}`;
  return { canonical: languages[locale] || fallback, languages: { ...languages, "x-default": fallback } };
};

const cleanText = (value = "") => String(value).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const isWrongSection = (job, section) => Boolean(job) && ((section === "internships") !== (job.jobType === "internship"));
const validDate = (value) => value && Number.isFinite(Date.parse(value)) ? new Date(value) : null;
const effectiveExpiry = (job) => {
  const dates = [validDate(job?.expiresAt)];
  if (job?.jobType === "internship") dates.push(validDate(job?.internshipDetails?.applicationDeadline));
  return dates.filter(Boolean).sort((a, b) => a - b)[0] || null;
};

export const buildOpportunityMetadata = ({ job, slug, section, locale = defaultLocale }) => {
  const alternates = opportunityAlternates(section, slug, locale, job?.availableLocales);
  if (isUntranslatedLocale(locale, job)) {
    alternates.languages = { en: alternates.languages.en, "x-default": alternates.languages["x-default"] };
  }
  const canonical = alternates.canonical;
  const unavailable = !job || isWrongSection(job, section) || job.isArchived === true || (effectiveExpiry(job)?.getTime() || Infinity) <= Date.now();
  if (unavailable) {
    const archivedTitle = job?.isArchived && job?.title
      ? `${job.title} at ${job.company} — applications closed`
      : "Opportunity unavailable";
    return {
      title: archivedTitle,
      description: job?.isArchived
        ? `Applications are closed for ${job.title} at ${job.company}. Explore similar active opportunities on KitchenJobs.in.`
        : "This opportunity is no longer available on KitchenJobs.in.",
      robots: { index: false, follow: true },
      alternates,
    };
  }

  const description = cleanText(job.description).slice(0, 160);
  const opportunityLabel = job.jobType === "internship" ? "Internship" : "Job";
  const suffix = " | KitchenJobs.in";
  const titleCandidates = [
    `${job.title} ${opportunityLabel} in ${job.location} at ${job.company}`,
    `${job.title} at ${job.company}`,
    `${job.title} ${opportunityLabel} in ${job.location}`,
    job.title,
  ];
  const titleLimit = 60 - suffix.length;
  const title = titleCandidates.find((candidate) => candidate.length <= titleLimit)
    || `${String(job.title).slice(0, titleLimit - 1).trim()}…`;
  const seoTitle = `${title}${suffix}`;
  const seoDescription = description || `Apply for ${job.title} at ${job.company} in ${job.location}.`;

  return {
    title: { absolute: seoTitle },
    description: seoDescription,
    alternates,
    ...(isUntranslatedLocale(locale, job) ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: seoTitle,
      description: seoDescription,
      url: canonical,
      type: "website",
      images: job.logo ? [{ url: absoluteUrl(job.logo) }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: seoTitle,
      description: seoDescription,
      images: job.logo ? [absoluteUrl(job.logo)] : undefined,
    },
  };
};

export const buildJobPostingJsonLd = ({ job, slug, section, locale = defaultLocale }) => {
  if (!job || job.isArchived === true) return null;
  const isInternship = job.jobType === "internship";
  if ((section === "internships") !== isInternship || (effectiveExpiry(job)?.getTime() || Infinity) <= Date.now()) return null;
  const canonical = opportunityAlternates(section, slug, locale, job.availableLocales).canonical;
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
    inLanguage: getLocaleConfig(normalizeLocale(locale)).tag,
    title: job.title,
    description: cleanText(job.description),
    identifier: {
      "@type": "PropertyValue",
      name: "KitchenJobs.in",
      value: job.publicId || job.id,
    },
    url: canonical,
    datePosted: job.publishedAt || job.createdAt,
    validThrough: effectiveExpiry(job)?.toISOString(),
    employmentType: employmentType(job.type),
    directApply: true,
    industry: job.companyIndustry || "Hospitality",
    totalJobOpenings: Number.parseInt(job.openings, 10) || undefined,
    skills: Array.isArray(job.skills) && job.skills.length ? job.skills.join(", ") : undefined,
    responsibilities: Array.isArray(job.responsibilities) && job.responsibilities.length ? job.responsibilities.join("; ") : undefined,
    qualifications: Array.isArray(job.requirements) && job.requirements.length ? job.requirements.join("; ") : undefined,
    jobBenefits: Array.isArray(job.benefits) && job.benefits.length ? job.benefits.join("; ") : undefined,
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
