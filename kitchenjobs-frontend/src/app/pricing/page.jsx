import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import PricingCatalog from "@/lib/PricingCatalogAdmin";
import { localizeExperiencePath } from "@/lib/candidateLocale";

export async function generateMetadata() {
  const t = await getTranslations("ui");
  return { title: `${t("pricingEyebrow")} | KitchenJobs`, description: t("pricingDescription") };
}

export default async function PublicPricingPage() {
  const locale = await getLocale();
  const t = await getTranslations("ui");
  return <main className="bg-gray-50">
    <section className="border-b border-gray-200 bg-white px-4 py-14 text-center sm:px-6"><p className="text-sm font-bold uppercase tracking-wide text-orange-600">{t("pricingEyebrow")}</p><h1 className="mx-auto mt-3 max-w-3xl text-4xl font-black tracking-tight text-gray-900">{t("pricingTitle")}</h1><p className="mx-auto mt-4 max-w-2xl text-gray-600">{t("pricingDescription")}</p><div className="mt-6 flex flex-wrap justify-center gap-3"><Link href={localizeExperiencePath("/register?role=recruiter", locale)} className="rounded-xl bg-[#F97316] px-5 py-3 text-sm font-bold text-white">{t("createRecruiterAccount")}</Link><Link href={localizeExperiencePath("/login", locale)} className="rounded-xl border border-gray-300 px-5 py-3 text-sm font-bold text-gray-700">{t("recruiterLogin")}</Link></div></section>
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6"><PricingCatalog /></section>
  </main>;
}
