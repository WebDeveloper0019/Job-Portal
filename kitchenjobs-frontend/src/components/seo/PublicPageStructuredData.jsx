import { getTranslations } from "next-intl/server";
import { publicAlternates, siteUrl } from "@/lib/publicPageSeo";
import { getLocaleConfig } from "@/i18n/localeRegistry";
import { breadcrumbSchema } from "@/lib/breadcrumbSchema";
import { configuredSocialUrls, getPublicSiteSettings } from "@/lib/publicSiteSettings";

export default async function PublicPageStructuredData({ page, locale }) {
  const t = await getTranslations({ locale, namespace: `seo.${page}` });
  const siteSettings = await getPublicSiteSettings();
  const url = publicAlternates(`/${page}`, locale).canonical;
  const socialUrls = configuredSocialUrls(siteSettings);
  const organization = { "@type": "Organization", "@id": `${siteUrl}/#organization`, name: "KitchenJobs.in", url: siteUrl, logo: { "@type": "ImageObject", url: `${siteUrl}/images/logo/logo-icon-512.png`, width: 512, height: 512 }, ...(socialUrls.length ? { sameAs: socialUrls } : {}) };
  const graph = [organization, {
    "@type": "WebPage", "@id": `${url}#webpage`, url,
    name: t("title"), description: t("description"), inLanguage: getLocaleConfig(locale).tag,
    publisher: { "@id": organization["@id"] },
  }, breadcrumbSchema({ locale, items: [{ name: t("title"), url }] })];
  if (page === "hiring-solutions") {
    graph.push({ "@type": "Service", "@id": `${url}#service`, url, name: t("title"), description: t("description"), provider: { "@id": organization["@id"] } });
    graph.push({ "@type": "FAQPage", "@id": `${url}#faq`, inLanguage: getLocaleConfig(locale).tag,
      mainEntity: ["post", "verify", "price", "hire"].map((key) => ({ "@type": "Question", name: t(`${key}Question`), acceptedAnswer: { "@type": "Answer", text: t(`${key}Answer`) } })),
    });
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c") }} />;
}
