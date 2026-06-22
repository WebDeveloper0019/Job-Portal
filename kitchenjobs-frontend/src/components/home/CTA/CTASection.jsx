import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  Search,
} from "lucide-react";

export default function CTASection() {
  return (
    <section
      className="
        py-24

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
        <div
          className="
            relative

            overflow-hidden

            rounded-[40px]

            bg-gradient-to-r
            from-[#F97316]
            to-[#EA580C]

            p-8
            md:p-12
            lg:p-16

            text-white
          "
        >
          {/* Background Glow */}

          <div
            className="
              absolute
              -top-20
              -right-20

              w-80
              h-80

              rounded-full

              bg-white/10

              blur-3xl
            "
          />

          <div
            className="
              relative

              text-center

              max-w-4xl
              mx-auto
            "
          >
            <span
              className="
                inline-flex

                px-4
                py-2

                rounded-full

                bg-white/15

                backdrop-blur-md

                text-sm
                font-medium
              "
            >
              Join KitchenJobs Today
            </span>

            <h2
              className="
                mt-6

                font-heading

                text-4xl
                md:text-5xl

                font-bold

                leading-tight
              "
            >
              Ready To Take The Next
              Step In Your Career?
            </h2>

            <p
              className="
                mt-5

                text-lg

                text-orange-100

                leading-8

                max-w-2xl
                mx-auto
              "
            >
              Whether you&apos;re looking for your
              next hospitality opportunity or
              searching for talented professionals,
              KitchenJobs is here to help.
            </p>

            {/* Buttons */}

            <div
              className="
                mt-10

                flex
                flex-col
                sm:flex-row

                justify-center

                gap-4
              "
            >
              <Link
                href="/jobs"
                className="
                  inline-flex
                  items-center
                  justify-center

                  gap-2

                  px-7
                  py-4

                  rounded-2xl

                  bg-white

                  text-[#F97316]

                  font-semibold

                  hover:scale-[1.02]

                  transition-all
                "
              >
                <Search size={18} />

                Find Jobs

                <ArrowRight size={18} />
              </Link>

              <Link
                href="/post-job"
                className="
                  inline-flex
                  items-center
                  justify-center

                  gap-2

                  px-7
                  py-4

                  rounded-2xl

                  border
                  border-white/20

                  bg-white/10

                  backdrop-blur-md

                  font-semibold

                  hover:bg-white/20

                  transition-all
                "
              >
                <BriefcaseBusiness size={18} />

                Post a Job

                <ArrowRight size={18} />
              </Link>
            </div>

            {/* Small Trust Text */}

            <p
              className="
                mt-8

                text-sm

                text-orange-100
              "
            >
              Trusted by hospitality professionals,
              restaurants, hotels, cafes and bakery brands
              across India.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
