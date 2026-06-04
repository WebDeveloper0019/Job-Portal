import Link from "next/link";

import JobCard from "./JobCard";
import { FEATURED_JOBS } from "@/constants/jobs";

export default function FeaturedJobs() {
  return (
    <section
      className="
        py-20

        bg-orange-50/40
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
            flex
            flex-col
            md:flex-row

            items-start
            md:items-end

            justify-between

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
              Featured Hospitality Jobs
            </h2>

            <p
              className="
                mt-3

                text-gray-600

                max-w-xl
              "
            >
              Discover handpicked opportunities
              from leading hospitality brands.
            </p>
          </div>

          <Link
            href="/jobs"
            className="
              text-[#F97316]

              font-semibold
            "
          >
            View All Jobs →
          </Link>
        </div>

        {/* Jobs Grid */}

        <div
          className="
            grid

            sm:grid-cols-2
            lg:grid-cols-3

            gap-6
          "
        >
          {FEATURED_JOBS.map((job) => (
            <JobCard
              key={job.id}
              job={job}
            />
          ))}
        </div>
      </div>
    </section>
  );
}