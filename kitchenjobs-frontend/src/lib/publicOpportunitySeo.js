import "server-only";
import { cache } from "react";

const apiBase = String(
  process.env.BACKEND_API_URL || "http://127.0.0.1:5000/api/v1"
).replace(/\/$/, "");
const siteBase = String(
  process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in"
).replace(/\/$/, "");

export const getPublicOpportunity = cache(async (slug) => {
  if (!slug) return null;
  try {
    const response = await fetch(`${apiBase}/jobs/${encodeURIComponent(slug)}`, {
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

export const buildOpportunityMetadata = ({ job, slug, section }) => {
  const canonical = `${siteBase}/${section}/${slug}`;
  if (!job) {
    return {
      title: "Opportunity unavailable",
      description: "This opportunity is no longer available on KitchenJobs.in.",
      robots: { index: false, follow: false },
      alternates: { canonical },
    };
  }

  const description = String(job.description || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
  const opportunityLabel = job.jobType === "internship" ? "Internship" : "Job";
  const title = `${job.title} ${opportunityLabel} in ${job.location} at ${job.company} | KitchenJobs`;

  return {
    title,
    description:
      description || `Apply for ${job.title} at ${job.company} in ${job.location}.`,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      images: job.logo ? [{ url: absoluteUrl(job.logo) }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: job.logo ? [absoluteUrl(job.logo)] : undefined,
    },
  };
};

export const buildJobPostingJsonLd = ({ job, slug, section }) => {
  if (!job) return null;
  const isInternship = job.jobType === "internship";
  if ((section === "internships") !== isInternship) return null;
  const canonical = `${siteBase}/${section}/${slug}`;
  const remote = job.workMode === "remote" || /remote|work from home/i.test(`${job.location} ${job.type}`);
  const salary = job.salaryDetails || {};
  const periodUnit = {
    monthly: "MONTH",
    yearly: "YEAR",
    daily: "DAY",
    hourly: "HOUR",
  }[salary.period];
  const location = job.locationDetails || {};

  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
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
};

export const serializeStructuredData = (value) =>
  JSON.stringify(value).replace(/</g, "\\u003c");
