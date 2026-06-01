"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";

const resources = [
  {
    name: "Career Guide",
    href: "/career-guide",
  },
  {
    name: "Resume Tips",
    href: "/resume-tips",
  },
  {
    name: "Interview Tips",
    href: "/interview-tips",
  },
  {
    name: "Success Stories",
    href: "/success-stories",
  },
  {
    name: "Blog",
    href: "/blog",
  },
  {
    name: "Contact Us",
    href: "/contact",
  },
];

export default function ResourcesDropdown() {
  return (
    <div className="relative group">

      <button
        className="
          flex
          items-center
          gap-1

          text-[15px]
          font-medium

          text-gray-700
          hover:text-[#F97316]

          transition-colors
        "
      >
        Resources

        <ChevronDown
          size={16}
          className="
            transition-transform
            duration-300
            group-hover:rotate-180
          "
        />
      </button>

      <div
        className="
          absolute
          top-full
          left-0

          mt-2

          hidden
          group-hover:block

          w-64

          bg-white/80
          backdrop-blur-2xl

          rounded-2xl

          border
          border-orange-100

          shadow-xl

          overflow-hidden

          z-[999]
        "
      >
        <div className="p-2">

          {resources.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className="
                block

                px-4
                py-3

                rounded-xl

                hover:bg-orange-50

                transition
              "
            >
              {item.name}
            </Link>
          ))}

        </div>
      </div>

    </div>
  );
}