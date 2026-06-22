import Image from "next/image";
import {
  Search,
  MapPin,
  ChefHat,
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
          left-1/2
          -translate-x-1/2

          w-[700px]
          h-[700px]

          rounded-full

          bg-orange-200/20

          blur-[140px]
        "
      />

      <div
        className="
          relative

          max-w-[1400px]
          mx-auto

          px-4
          sm:px-6
          lg:px-8

          pt-16
          lg:pt-24
        "
      >
        {/* Content */}

        <div
          className="
            max-w-4xl
            mx-auto

            text-center
          "
        >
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
              lg:text-7xl

              font-bold

              leading-tight

              text-[#1F2937]
            "
          >
            Find Hospitality Jobs
            <br />

            <span className="text-[#F97316]">
              You&apos;ll Actually Love
            </span>
          </h1>

          {/* Description */}

          <p
            className="
              body-font

              mt-6

              text-lg
              lg:text-xl

              text-gray-600

              max-w-2xl
              mx-auto

              leading-8
            "
          >
            Discover opportunities from top
            hotels, restaurants, cafes,
            bakeries and hospitality brands
            across India.
          </p>

          {/* Glass Search */}

          <div
            className="
              mt-10

              bg-white/70
              backdrop-blur-2xl

              border
              border-white/50

              shadow-[0_20px_60px_rgba(0,0,0,0.08)]

              rounded-[32px]

              p-4

              max-w-4xl
              mx-auto
            "
          >
            <div
              className="
                grid

                md:grid-cols-[1fr_1fr_auto]

                gap-3
              "
            >
              {/* Keyword */}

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
                  placeholder="Chef, Cook, Bakery..."
                  className="
                    w-full
                    h-14

                    rounded-2xl

                    border
                    border-gray-200

                    pl-11
                    pr-4

                    bg-white

                    outline-none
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

                    rounded-2xl

                    border
                    border-gray-200

                    pl-11
                    pr-4

                    bg-white

                    outline-none
                  "
                />
              </div>

              {/* Search */}

              <button
                className="
                  h-14

                  px-8

                  rounded-2xl

                  bg-[#F97316]

                  text-white

                  font-semibold

                  hover:bg-orange-600

                  transition-all
                "
              >
                Search Jobs
              </button>

            </div>
          </div>

          {/* Categories */}

          <div
            className="
              mt-8

              flex
              flex-wrap

              justify-center

              gap-3
            "
          >
            {[
              "Chef",
              "Cook",
              "Bakery",
              "Barista",
              "Hotel",
              "Restaurant",
            ].map((item) => (
              <span
                key={item}
                className="
                  px-4
                  py-2

                  rounded-full

                  bg-white

                  border

                  border-orange-100

                  text-sm

                  hover:border-orange-300

                  transition
                "
              >
                {item}
              </span>
            ))}
          </div>
        </div>

        {/* Hero Image */}

      </div>
    </section>
  );
}
