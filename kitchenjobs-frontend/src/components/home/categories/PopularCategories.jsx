import CategoryCard from "./CategoryCard";
import { CATEGORIES } from "@/constants/categories";

export default function PopularCategories() {
  return (
    <section
      className="
        py-20

        bg-white
      "
    >
      <div
        className="
          max-w-7xl
          mx-auto

          px-4
          sm:px-6
          lg:px-8
        "
      >
        {/* Heading */}

        <div
          className="
            text-center

            max-w-2xl
            mx-auto

            mb-14
          "
        >
          <h2
            className="
              font-heading
              heading-font
              text-3xl
              md:text-4xl

              font-bold

              text-[#1F2937]
            "
          >
            Explore Jobs By Category
          </h2>

          <p
            className="
              font-body
              body-font
              mt-4

              text-gray-600

              leading-7
            "
          >
            Find opportunities tailored
            to your hospitality skills.
          </p>
        </div>

        {/* Categories Grid */}

        <div
          className="
            grid

            grid-cols-1
            sm:grid-cols-2
            lg:grid-cols-4

            gap-6
          "
        >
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