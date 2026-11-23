
import PopularCategories from '@/components/home/categories/PopularCategories';
import TopHiringCompanies from '@/components/home/companies/TopHiringCompanies';
import CTASection from '@/components/home/CTA/CTASection';
import Employers from '@/components/home/Employers/Employers';
import FeaturedJobs from '@/components/home/featured-jobs/FeaturedJobs';
import HeroSection from '@/components/home/Hero/HeroSection'
import WhyKitchenJobs from '@/components/home/WhyKitchenJobs/WhyKitchenJobs';
import LaunchOfferPopup from '@/components/home/LaunchOfferPopup';
import MobileHome from '@/components/home/MobileHome';
import HomeHowItWorks from '@/components/home/HomeHowItWorks';
import HomeTrustAndFaq from '@/components/home/HomeTrustAndFaq';
import { defaultLocale, getLocaleConfig, normalizeLocale } from '@/i18n/localeRegistry';
import { getTranslations } from 'next-intl/server';
import { headers } from 'next/headers';
import React from 'react'
import { getPublicListing } from '@/lib/publicListingData';
import { configuredSocialUrls, getPublicSiteSettings } from '@/lib/publicSiteSettings';

const siteBase = String(process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in").replace(/\/$/, "");

export async function generateMetadata({ params } = {}) {
  const resolvedParams = params ? await params : {};
  const locale = normalizeLocale(resolvedParams?.locale || defaultLocale);
  const t = await getTranslations({ locale, namespace: "ui" });
  const seo = { title: t("homeMetaTitle"), description: t("homeMetaDescription") };
  const canonical = `${siteBase}/${locale}`;
  return {
    title: { absolute: seo.title },
    description: seo.description,
    alternates: {
      canonical,
      languages: Object.fromEntries([
        ["en", `${siteBase}/en`],
        ["hi", `${siteBase}/hi`],
        ["x-default", `${siteBase}/en`],
      ]),
    },
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: canonical,
      siteName: "KitchenJobs.in",
      type: "website",
      locale: getLocaleConfig(locale).tag.replace("-", "_"),
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
    },
  };
}

const page = async ({ params } = {}) => {
  const resolvedParams = params ? await params : {};
  const locale = normalizeLocale(resolvedParams?.locale || defaultLocale);
  const t = await getTranslations({ locale, namespace: "ui" });
  const faqKeys = ["apply", "fees", "verified", "post", "suspicious"];
  const [jobData, internshipData, siteSettings] = await Promise.all([
    getPublicListing("jobs", new URLSearchParams({ limit: "9", sort: "latest", opportunityType: "jobs", jobType: "full_time,part_time,contract,freelance,temporary", language: locale })),
    getPublicListing("jobs", new URLSearchParams({ limit: "5", sort: "latest", opportunityType: "internships", jobType: "internship", language: locale })),
    getPublicSiteSettings(),
  ]);
  const socialUrls = configuredSocialUrls(siteSettings);
  const requestHeaders = await headers();
  const userAgent = requestHeaders.get("user-agent") || "";
  const mobileRequest = /android|iphone|ipad|ipod|mobile|opera mini|iemobile/i.test(userAgent);
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${siteBase}/${locale}#webpage`,
        url: `${siteBase}/${locale}`,
        name: t("homeMetaTitle"),
        description: t("homeMetaDescription"),
        inLanguage: getLocaleConfig(locale).tag,
        isPartOf: { "@id": `${siteBase}/#website` },
        publisher: { "@id": `${siteBase}/#organization` },
      },
      {
        "@type": "Organization",
        "@id": `${siteBase}/#organization`,
        name: "KitchenJobs.in",
        url: siteBase,
        logo: {
          "@type": "ImageObject",
          url: `${siteBase}/images/logo/logo-icon-512.png`,
          width: 512,
          height: 512,
        },
        email: "support@kitchenjobs.in",
        ...(socialUrls.length ? { sameAs: socialUrls } : {}),
      },
      {
        "@type": "WebSite",
        "@id": `${siteBase}/#website`,
        name: "KitchenJobs.in",
        url: siteBase,
        publisher: { "@id": `${siteBase}/#organization` },
        inLanguage: getLocaleConfig(locale).tag,
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${siteBase}/${locale}/jobs?keyword={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [{
          "@type": "ListItem",
          position: 1,
          name: t("home"),
          item: `${siteBase}/${locale}`,
        }],
      },
      {
        "@type": "FAQPage",
        "@id": `${siteBase}/${locale}#faq`,
        inLanguage: getLocaleConfig(locale).tag,
        mainEntity: faqKeys.map((key) => ({
          "@type": "Question",
          name: t(`homeFaq${key[0].toUpperCase()}${key.slice(1)}Question`),
          acceptedAnswer: {
            "@type": "Answer",
            text: t(`homeFaq${key[0].toUpperCase()}${key.slice(1)}Answer`),
          },
        })),
      },
    ],
  };

  return (
    <main id="main-content">
      <h1 className="sr-only">{t("homeHeroTitlePrefix")} {t("homeHeroTitleAccent")}</h1>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <LaunchOfferPopup />
      {mobileRequest ? (
        <MobileHome
          initialJobs={jobData?.jobs}
          initialInternships={internshipData?.jobs}
          howItWorks={<HomeHowItWorks compact />}
          trustAndFaq={<HomeTrustAndFaq compact />}
        />
      ) : (
      <div>
        <HeroSection />
        <PopularCategories />
        <FeaturedJobs initialJobs={jobData?.jobs} />
        <HomeHowItWorks />
        <TopHiringCompanies />
        <Employers />
        <WhyKitchenJobs />
        <HomeTrustAndFaq />
        <CTASection />
      </div>
      )}
    </main>
  )
}

export default page
