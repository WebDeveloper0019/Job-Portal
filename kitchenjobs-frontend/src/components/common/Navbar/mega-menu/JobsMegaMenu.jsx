"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { JOBS_MENU } from "@/constants/jobsMegaMenu";

export default function JobsMegaMenu() {
    const [activeCategory, setActiveCategory] =
        useState(Object.keys(JOBS_MENU)[0]);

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
                Jobs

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

          bg-white/75
          backdrop-blur-2xl

          rounded-3xl

          shadow-[0_20px_60px_rgba(0,0,0,0.12)]

          border
          border-orange-100

          overflow-hidden

          z-[999]
        "
            >
                {/* LEFT */}

                <div
                    className="
            w-[240px]

            bg-orange-50/80

            p-5
          "
                >
                    {Object.entries(JOBS_MENU).map(
                        ([key, category]) => {
                            const Icon = category.icon;

                            return (
                                <div
                                    key={key}
                                    onMouseEnter={() =>
                                        setActiveCategory(key)
                                    }
                                    className={`
          flex
          items-center
          gap-3

          p-4

          rounded-xl

          cursor-pointer

          transition-all

          ${activeCategory === key
                                            ? `
                bg-white
                shadow-sm
                text-[#F97316]
              `
                                            : `
                hover:bg-white
              `
                                        }
        `}
                                >
                                    <Icon
                                        size={18}
                                        strokeWidth={2}
                                        className="shrink-0"
                                    />

                                    <span className="font-medium">
                                        {category.label}
                                    </span>
                                </div>
                            );
                        }
                    )}
                </div>

                {/* RIGHT */}

                <div className="flex-1 p-8">

                    <h3
                        className="
              text-lg
              font-semibold

              mb-5
            "
                    >
                        Popular Roles
                    </h3>

                    <div className="grid grid-cols-2 gap-3">

                        {JOBS_MENU[activeCategory].featured.map(
                            (job) => {
                                const RoleIcon = job.icon;

                                return (
                                    <Link
                                        key={job.label}
                                        href={job.href}
                                        className="
          flex
          items-center
          gap-3

          p-4

          rounded-2xl

          hover:bg-orange-50

          transition
        "
                                    >
                                        <RoleIcon
                                            size={18}
                                            className="
            text-orange-500
            shrink-0
          "
                                        />

                                        <span>
                                            {job.label}
                                        </span>
                                    </Link>
                                );
                            }
                        )}

                    </div>

                    <div
                        className="
              mt-6
              pt-6

              border-t

              flex
              items-center
              justify-between
            "
                    >
                        <Link
                            href="/jobs"
                            className="
                text-[#F97316]
                font-semibold
              "
                        >
                            Browse All Jobs →
                        </Link>

                        <Link
                            href="/companies"
                            className="
                text-sm
                text-gray-500

                hover:text-gray-700
              "
                        >
                            View Hiring Companies
                        </Link>
                    </div>

                </div>
            </div>
        </div>
    );
}