import CategoryCard from "./CategoryCard";
import { CATEGORIES } from "@/constants/categories";
import { SectionHeader } from "@/components/ui/kitchen";

export default function PopularCategories() {
  return (
    <section className="kj-section">
      <div className="absolute -left-24 top-20 h-72 w-72 rounded-full bg-orange-100/60 blur-3xl" />
      <div className="absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-blue-100/50 blur-3xl" />

      <div className="kj-container relative">
        <div className="mb-14">
          <SectionHeader
            align="center"
            eyebrow="Popular Categories"
            title="Explore jobs by"
            accent="hospitality category"
            description="Find opportunities tailored to your skills across hotels, restaurants, cafes, bakeries and cloud kitchens."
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
