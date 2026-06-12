import CategoryCard from "./CategoryCard";
import { CATEGORIES } from "@/constants/categories";

export default function PopularCategories() {
  return (
    <section className="relative overflow-hidden bg-white py-24">
      <div className="absolute -left-24 top-20 h-72 w-72 rounded-full bg-orange-100/60 blur-3xl" />
      <div className="absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-blue-100/50 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <p className="body-font text-sm font-bold uppercase tracking-[0.2em] text-[#F97316]">
            Popular Categories
          </p>

          <h2 className="mt-4 heading-font text-3xl font-bold text-[#1F2937] md:text-5xl">
            Explore jobs by
            <span className="block text-[#F97316]">hospitality category</span>
          </h2>

          <p className="mt-5 body-font text-sm leading-7 text-gray-500">
            Find opportunities tailored to your skills across hotels,
            restaurants, cafes, bakeries and cloud kitchens.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((category) => (
            <CategoryCard
              key={category.title}
              title={category.title}
              jobs={category.jobs}
              href={category.href}
              Icon={category.icon}
              illustration={category.illustration}
            />
          ))}
        </div>
      </div>
    </section>
  );
}