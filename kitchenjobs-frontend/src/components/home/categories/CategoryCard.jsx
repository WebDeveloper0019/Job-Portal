"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";
import { translateEasyProfileOption } from "@/lib/easyProfileOptionTranslation";

export default function CategoryCard({ title, href, Icon }) {
  const { language, localeHref, t } = useLanguage();
  const translatedTitle = translateEasyProfileOption(title.replace(" Jobs", ""), language);
  return (
    <Link href={localeHref(href)} className="kj-card-interactive group relative block overflow-hidden p-6">
      <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-orange-100/60 blur-2xl transition group-hover:bg-orange-200/70" />

      <div className="relative z-10">
        <div className="mb-6 flex items-start justify-between">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-500 transition group-hover:bg-orange-500 group-hover:text-white">
            <Icon size={26} />
          </div>

          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-500 opacity-0 transition group-hover:translate-x-1 group-hover:opacity-100">
            <ArrowRight size={18} />
          </div>
        </div>

        <h3 className="kj-heading text-xl transition group-hover:text-orange-500">
          {translatedTitle}
        </h3>

        <p className="body-font mt-2 text-sm font-medium text-gray-500">
          {t("browseOpenRoles")}
        </p>

        <div className="mt-5 border-t border-orange-100 pt-4">
          <span className="body-font text-sm font-semibold text-orange-500">
            {t("browseRoles")}
          </span>
        </div>
      </div>
    </Link>
  );
}
