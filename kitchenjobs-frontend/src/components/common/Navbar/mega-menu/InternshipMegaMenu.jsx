"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { INTERNSHIP_MENU } from "@/constants/internshipMegaMenu";

export default function InternshipMegaMenu() {
  const [activeCategory, setActiveCategory] =
    useState(Object.keys(INTERNSHIP_MENU)[0]);

  return (
    <div className="relative group">
      <button
        className="
          flex
          items-center
          gap-1
          text-gray-700
          hover:text-[#F97316]
          transition
        "
      >
        Internships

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
         left-1/2
         -translate-x-1/3
          top-full
          mt-2
          hidden
          group-hover:flex
          w-[90vw]
          max-w-[900px]
          bg-white/95
          backdrop-blur-xl
          rounded-3xl
          shadow-2xl
          border
          border-orange-100
          overflow-hidden
          z-50
        "
      >
        {/* LEFT */}

        <div
          className="
            w-[280px]
            bg-orange-50
            p-5
          "
        >
          {Object.entries(INTERNSHIP_MENU).map(
            ([key, category]) => (
              <div
                key={key}
                onMouseEnter={() =>
                  setActiveCategory(key)
                }
                className={`
                  p-4
                  rounded-2xl
                  cursor-pointer
                  transition

                  ${
                    activeCategory === key
                      ? "bg-white shadow-md text-[#F97316]"
                      : "hover:bg-white"
                  }
                `}
              >
                {category.label}
              </div>
            )
          )}
        </div>

        {/* RIGHT */}

        <div className="flex-1 p-8">
          <h3 className="text-lg font-semibold mb-5">
            Popular Internships
          </h3>

          <div className="grid grid-cols-2 gap-3">
            {INTERNSHIP_MENU[
              activeCategory
            ].internships.map((item) => (
              <Link
                key={item}
                href="#"
                className="
                  p-3
                  rounded-xl
                  hover:bg-orange-50
                  transition
                "
              >
                {item}
              </Link>
            ))}
          </div>

          <div className="mt-6 pt-6 border-t">
            <Link
              href="/internships"
              className="
                text-[#F97316]
                font-semibold
              "
            >
              Browse All Internships →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}