import Image from "next/image";
import {
  BadgeCheck,
  BriefcaseBusiness,
  Rocket,
  ShieldCheck,
} from "lucide-react";

const FEATURES = [
  {
    icon: BriefcaseBusiness,
    title: "Hospitality Focused",
    description:
      "Find chef, cook, bakery, cafe, restaurant and hotel jobs all in one place.",
  },

  {
    icon: ShieldCheck,
    title: "Verified Employers",
    description:
      "Apply confidently to trusted restaurants, hotels and hospitality brands.",
  },

  {
    icon: BadgeCheck,
    title: "Easy Applications",
    description:
      "Create your profile once and apply to multiple jobs within minutes.",
  },

  {
    icon: Rocket,
    title: "Career Growth",
    description:
      "Discover opportunities from entry-level positions to leadership roles.",
  },
];

export default function WhyKitchenJobs() {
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
            grid
            lg:grid-cols-2

            gap-16

            items-center
          "
        >
          {/* Left Image */}

          <div className="relative">
            <div
              className="
                absolute
                inset-0

                bg-orange-200/20

                blur-[100px]

                rounded-full
              "
            />

            <div
              className="
                relative

                rounded-[32px]

                overflow-hidden

                border
                border-orange-100

                shadow-xl
              "
            >
              <Image
                src="/images/hero-chef.png"
                alt="KitchenJobs"
                width={1000}
                height={1200}
                className="
                  w-full
                  h-auto
                "
              />
            </div>
          </div>

          {/* Right Content */}

          <div>
            <span
              className="
                inline-flex

                px-4
                py-2

                rounded-full

                bg-orange-100

                text-orange-700

                text-sm
                font-medium
              "
            >
              Why KitchenJobs
            </span>

            <h2
              className="
                mt-6

                font-heading

                text-4xl
                lg:text-5xl

                font-bold

                leading-tight

                text-[#1F2937]
              "
            >
              Built For Hospitality
              Professionals
            </h2>

            <p
              className="
                mt-5

                text-lg

                text-gray-600

                leading-8
              "
            >
              KitchenJobs is designed specifically
              for chefs, cooks, bakers, hotel staff,
              restaurants, cafes and hospitality
              employers across India.
            </p>

            {/* Features */}

            <div
              className="
                mt-10

                space-y-6
              "
            >
              {FEATURES.map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.title}
                    className="
                      flex
                      gap-4
                    "
                  >
                    <div
                      className="
                        w-14
                        h-14

                        shrink-0

                        rounded-2xl

                        bg-orange-50

                        text-[#F97316]

                        flex
                        items-center
                        justify-center
                      "
                    >
                      <Icon size={24} />
                    </div>

                    <div>
                      <h3
                        className="
                          font-heading

                          text-xl

                          font-semibold

                          text-[#1F2937]
                        "
                      >
                        {item.title}
                      </h3>

                      <p
                        className="
                          mt-1

                          text-gray-600

                          leading-7
                        "
                      >
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}