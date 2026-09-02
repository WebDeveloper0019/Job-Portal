"use client";

import CategoryCard from "./CategoryCard";
import { CATEGORIES } from "@/constants/categories";
import { SectionHeader } from "@/components/ui/kitchen";
import { useLanguage } from "@/i18n/useLanguage";

export default function PopularCategories() {
  const { t } = useLanguage();
  return (
    <section className="kj-section">
      <div className="absolute -left-24 top-20 h-72 w-72 rounded-full bg-orange-100/60 blur-3xl" />
      <div className="absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-blue-100/50 blur-3xl" />

      <div className="kj-container relative">
        <div className="mb-14">
          <SectionHeader
            align="center"
            eyebrow={t("popularCategories")}
            title={t("exploreJobsBy")}
            accent={t("kitchenRole")}
            description={t("categorySectionDescription")}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((category) => (
            <CategoryCard
              key={category.title}
              title={category.title}
              jobs={category.jobs}
              href={category.href}
              Icon={category.icon}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
