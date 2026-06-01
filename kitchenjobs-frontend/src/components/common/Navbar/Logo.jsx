import Link from "next/link";
import { ChefHat } from "lucide-react";

export default function Logo() {
  return (
    <Link
      href="/"
      className="
        flex
        items-center
        gap-3
        group
        shrink-0 heading-font
      "
    >
      {/* Logo Icon */}

      <div
        className="
          relative
          flex
          items-center
          justify-center

          w-12
          h-12

          rounded-2xl

          bg-gradient-to-br
          from-[#F97316]
          to-[#EA580C]

          text-white

          shadow-lg
          shadow-orange-200

          transition-all
          duration-300

          group-hover:scale-105
          group-hover:shadow-xl
          group-hover:shadow-orange-300
        "
      >
        <ChefHat size={24} strokeWidth={2.2} />
      </div>

      {/* Logo Text */}

      <div className="leading-tight">
        <h1
          className="
            text-xl
            lg:text-2xl
            font-bold
            tracking-tight
            text-[#1F2937]
          "
        >
          KitchenJobs
          <span className="text-[#F97316]">
            .in
          </span>
        </h1>

        <p
          className="
            hidden
            md:block

            text-xs
            font-medium
            text-gray-500
          "
        >
          Hospitality Careers & Hiring
        </p>
      </div>
    </Link>
  );
}