import Link from "next/link";
import Image from "next/image";

import {
  Search,
  MapPin,
  ChefHat,
  BriefcaseBusiness,
  UserRound,
  Building2,
} from "lucide-react";

export default function HeroSection() {
  return (
    <section
      className="
        relative
        overflow-hidden

        bg-gradient-to-b
        from-orange-50
        via-white
        to-white
      "
    >
      {/* Background Glow */}

      <div
        className="
          absolute
          top-0
          right-0

          w-[500px]
          h-[500px]

          bg-orange-200/30
          blur-[120px]

          rounded-full
        "
      />

      <div
        className="
          relative

          max-w-7xl
          mx-auto

          px-4
          sm:px-6
          lg:px-8

          py-14
          md:py-20
          lg:py-24
        "
      >
        <div
          className="
            grid

            lg:grid-cols-[1fr_1.1fr]

            gap-10
            lg:gap-16

            items-center
          "
        >
          {/* LEFT CONTENT */}

          <div>
            {/* Badge */}

            <div
              className="
                inline-flex
                items-center
                gap-2

                px-4
                py-2

                rounded-full

                bg-orange-100

                text-orange-700

                body-font
                text-sm
                font-medium

                mb-6
              "
            >
              <ChefHat size={16} />

              India&apos;s Hospitality Career Platform
            </div>

            {/* Heading */}

            <h1
              className="
                heading-font

                text-4xl
                sm:text-5xl
                xl:text-6xl

                font-bold


                heading-font
                leading-tight

                text-[#1F2937]
              "
            >
              Find Your Dream
              <span className="text-orange-700">
                {" "}
                Hospitality Job
              </span>
            </h1>

            {/* Description */}

            <p
              className="
                body-font

                mt-6

                text-lg
                leading-8

                text-gray-600

                max-w-xl
              "
            >
              Discover chef, cook, bakery,
              hotel, restaurant and cafe jobs
              from leading hospitality brands
              across India.
            </p>

            {/* Search Box */}

            <div
              className="
                mt-8

                bg-white/80
                backdrop-blur-xl

                border
                border-orange-100

                rounded-3xl

                p-4

                shadow-xl
              "
            >
              <div
                className="
                  grid

                  grid-cols-1
                  sm:grid-cols-2
                  lg:grid-cols-3

                  gap-3
                "
              >
                {/* Job Search */}

                <div className="relative">
                  <Search
                    size={18}
                    className="
                      absolute
                      left-4
                      top-1/2
                      -translate-y-1/2
                      text-gray-400
                    "
                  />

                  <input
                    type="text"
                    placeholder="Job title or skill"
                    className="
                      w-full
                      h-14
                      heading-font

                      rounded-2xl

                      border
                      border-gray-200

                      pl-11
                      pr-4

                      focus:outline-none
                      focus:border-orange-400
                    "
                  />
                </div>

                {/* Location */}

                <div className="relative">
                  <MapPin
                    size={18}
                    className="
                      absolute
                      left-4
                      top-1/2
                      -translate-y-1/2
                      text-gray-400
                    "
                  />

                  <input
                    type="text"
                    placeholder="Location"
                    className="
                      w-full
                      h-14
                    heading-font

                      rounded-2xl

                      border
                      border-gray-200

                      pl-11
                      pr-4

                      focus:outline-none
                      focus:border-orange-400
                    "
                  />
                </div>

                {/* Button */}

                <button
                  type="button"
                  className="
                    h-14

                    rounded-2xl

                    bg-orange-700

                    text-white

                    heading-font
                    font-semibold

                    hover:bg-orange-800

                    transition-all
                    duration-300
                  "
                >
                  Search Jobs
                </button>
              </div>
            </div>

            {/* Stats */}

            <div
              className="
                flex
                flex-wrap
                   body-font

                gap-8

                mt-8
              "
            >
              <div>
                <p className="font-bold text-2xl text-[#1F2937]">
                  50K+
                </p>

                <p className="text-gray-500 body-font">
                  Jobs Listed
                </p>
              </div>

              <div>
                <p className="font-bold text-2xl  body-font text-[#1F2937]">
                  2K+
                </p>

                <p className="text-gray-500 body-font">
                  Employers
                </p>
              </div>

              <div>
                <p className="font-bold text-2xl  body-font text-[#1F2937]">
                  100+
                </p>

                <p className="text-gray-500">
                  Cities
                </p>
              </div>
            </div>

            {/* Popular Tags */}

            <div className="mt-8">
              <p className="text-sm body-font text-gray-500 mb-3">
                Popular Searches
              </p>

              <div
                className="
                  flex
                  flex-wrap 
                  gap-3
                "
              >
                {[
                  "Chef",
                  "Cook",
                  "Bakery",
                  "Hotel",
                  "Barista",
                ].map((tag) => (
                  <span
                    key={tag}
                    className="
                      px-4
                      py-2

                      rounded-full

                      bg-white

                      border
                       body-font
 
                      text-sm

                      hover:border-orange-300

                      transition
                    "
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* CTA */}

              <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-orange-700 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-800"
              >
                <UserRound size={17} />
                Register as Candidate
              </Link>

              <Link
                href="/recruiters"
                className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-orange-700 transition hover:bg-orange-50"
              >
                <Building2 size={17} />
                Hire Talent
              </Link>
            </div>
          </div>

          {/* RIGHT IMAGE */}

          <div
            className="
              relative

              flex
              justify-center
            "
          >
            <Image
              src="/images/hero-chef.png"
              alt="KitchenJobs Hero"
              width={1200}
              height={1400}
              priority
              sizes="(max-width: 640px) 92vw, (max-width: 1024px) 55vw, 650px"
              className="
                w-full
                max-w-[650px]
                h-auto
              "
            />
          </div>
        </div>
      </div>
    </section>
  );
}
