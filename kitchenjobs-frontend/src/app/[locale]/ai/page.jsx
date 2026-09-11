import { getLocaleConfig, normalizeLocale } from "@/i18n/localeRegistry";
import { getTranslations } from "next-intl/server";

const siteBase = String(process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in").replace(/\/$/, "");

export async function generateMetadata({ params }) {
  const { locale: requestedLocale } = await params;
  const locale = normalizeLocale(requestedLocale);
  const t = await getTranslations({ locale, namespace: "seo.ai" });
  const canonical = `${siteBase}/${locale}/ai`;
  return {
    title: { absolute: `${t("title")} | KitchenJobs.in` },
    description: t("description"),
    alternates: { canonical, languages: Object.fromEntries([["en", `${siteBase}/en/ai`], ["hi", `${siteBase}/hi/ai`], ["x-default", `${siteBase}/en/ai`]]) },
    openGraph: { title: t("title"), description: t("description"), url: canonical, type: "website", siteName: "KitchenJobs.in", locale: getLocaleConfig(locale).tag.replace("-", "_") },
    twitter: { card: "summary", title: t("title"), description: t("description") },
  };
}

export default async function AiDocumentationPage({ params }) {
  const { locale: requestedLocale } = await params;
  const locale = normalizeLocale(requestedLocale);
  const t = await getTranslations({ locale, namespace: "seo.ai" });
  const canonical = `${siteBase}/${locale}/ai`;
  const schema = { "@context": "https://schema.org", "@graph": [
    { "@type": "TechArticle", headline: t("title"), description: t("description"), url: canonical, inLanguage: getLocaleConfig(locale).tag, publisher: { "@id": `${siteBase}/#organization` } },
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: t("home"), item: `${siteBase}/${locale}` }, { "@type": "ListItem", position: 2, name: t("title"), item: canonical }] },
  ] };
  const sections = [["publicTitle", "publicText"], ["localeTitle", "localeText"], ["freshnessTitle", "freshnessText"]];
  return <main className="mx-auto max-w-4xl px-5 py-16 text-slate-900"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} /><p className="text-sm font-bold uppercase tracking-wider text-orange-600">KitchenJobs.in</p><h1 className="mt-3 text-4xl font-black">{t("title")}</h1><p className="mt-6 text-lg leading-8 text-slate-600">{t("intro")}</p><div className="mt-10 space-y-8">{sections.map(([title, text]) => <section key={title}><h2 className="text-2xl font-bold">{t(title)}</h2><p className="mt-3 leading-7 text-slate-600">{t(text)}</p></section>)}</div><nav className="mt-12 flex flex-wrap gap-4 text-sm font-bold text-orange-700"><a href={`/${locale}/jobs`}>{t("jobs")}</a><a href={`/${locale}/internships`}>{t("internships")}</a><a href={`/${locale}/companies`}>{t("companies")}</a><a href={`/${locale}/blog`}>{t("blog")}</a><a href="/llms.txt">llms.txt</a></nav></main>;
}
