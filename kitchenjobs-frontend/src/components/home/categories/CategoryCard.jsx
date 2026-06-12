import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

export default function CategoryCard({
  title,
  jobs,
  href,
  Icon,
  illustration,
}) {
  return (
    <Link
      href={href}
      className="
        group
        relative
        overflow-hidden

        rounded-[30px]
        border
        border-orange-100

        bg-white

        p-6

        shadow-sm

        transition-all
        duration-300

        hover:-translate-y-2
        hover:border-orange-200
        hover:shadow-[0_22px_60px_rgba(249,115,22,0.14)]
      "
    >
      {/* Glow */}

      <div
        className="
          absolute
          -right-10
          -top-10

          h-32
          w-32

          rounded-full

          bg-orange-100/60

          blur-2xl

          transition

          group-hover:bg-orange-200/70
        "
      />

      {/* Illustration */}

      {illustration && (
        <div
          className="
            absolute
            right-0
            bottom-0

            opacity-[0.62]

            transition-all
            duration-300

            group-hover:opacity-[0.68]
            group-hover:scale-105
          "
        >
          <Image
            src={illustration}
            alt={title}
            width={180}
            height={180}
            className="object-contain "
          />
        </div>
      )}

      <div className="relative z-10">
        <div className="mb-6 flex items-start justify-between">
          <div
            className="
              flex
              h-14
              w-14

              items-center
              justify-center

              rounded-2xl

              bg-orange-50

              text-[#F97316]

              transition-all

              group-hover:bg-[#F97316]
              group-hover:text-white
            "
          >
            <Icon size={26} />
          </div>

          <div
            className="
              flex
              h-10
              w-10

              items-center
              justify-center

              rounded-xl

              bg-orange-50

              text-[#F97316]

              opacity-0

              transition-all

              group-hover:translate-x-1
              group-hover:opacity-100
            "
          >
            <ArrowRight size={18} />
          </div>
        </div>

        <h3
          className="
            heading-font

            text-xl
            font-bold

            text-[#1F2937]

            transition

            group-hover:text-[#F97316]
          "
        >
          {title}
        </h3>

        <p
          className="
            mt-2

            body-font

            text-sm
            font-medium

            text-gray-500
          "
        >
          {jobs}
        </p>

        <div
          className="
            mt-5

            border-t
            border-orange-100

            pt-4
          "
        >
          <span
            className="
              body-font

              text-sm
              font-semibold

              text-[#F97316]
            "
          >
            Browse roles
          </span>
        </div>
      </div>
    </Link>
  );
}