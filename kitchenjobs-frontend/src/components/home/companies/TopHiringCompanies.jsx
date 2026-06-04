import Link from "next/link";

import CompanyCard from "./CompanyCard";

import { TOP_COMPANIES } from "@/constants/companies";

export default function TopHiringCompanies() {
  return (
    <section
      className="
        py-24

        bg-orange-50/30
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
        {/* Header */}

        <div
          className="
            flex
            flex-col
            lg:flex-row

            justify-between
            items-start
            lg:items-end

            gap-6

            mb-12
          "
        >
          <div>
            <h2
              className="
                font-heading

                text-3xl
                md:text-4xl

                font-bold

                text-[#1F2937]
              "
            >
              Top Hospitality Employers
            </h2>

            <p
              className="
                mt-4

                text-gray-600

                max-w-2xl
              "
            >
              Discover opportunities from
              India's leading hotels,
              restaurants, cafes and
              hospitality brands.
            </p>
          </div>

          <Link
            href="/companies"
            className="
              text-[#F97316]

              font-semibold
            "
          >
            View All Companies →
          </Link>
        </div>

        {/* Companies */}

        <div
          className="
            grid

            sm:grid-cols-2
            lg:grid-cols-3

            gap-6
          "
        >
          {TOP_COMPANIES.map((company) => (
            <CompanyCard
              key={company.id}
              company={company}
            />
          ))}
        </div>
      </div>
    </section>
  );
}