import Link from "next/link";

import JobsMegaMenu from "./mega-menu/JobsMegaMenu";
import InternshipMegaMenu from "./mega-menu/InternshipMegaMenu";

import {
  ChevronDown,
  BriefcaseBusiness,
  Building2,
  BookOpen,
} from "lucide-react";
import ResourcesDropdown from "./dropdowns/ResourcesDropdown";
import EmployersDropdown from "./dropdowns/EmployersDropdown";

export default function DesktopNav() {
  return (
    <nav className="hidden heading-font lg:flex items-center">

      {/* Navigation */}

      <div className="flex items-center gap-4 xl:gap-7">

        <JobsMegaMenu />

        <InternshipMegaMenu />

        {/* Companies */}

        <Link
          href="/companies"
          className="
            flex
            items-center
            gap-2

            text-[15px]
            font-medium

            text-gray-700
            hover:text-[#F97316]

            transition-colors
            duration-300
          "
        >
          <Building2 size={16} />

          Companies
        </Link>

        {/* Resources */}

      
        <ResourcesDropdown />

        {/* Employers */}

      
        <EmployersDropdown />

      </div>

      {/* Right Side */}

      <div
        className="
          flex
          items-center

          gap-3

          ml-8
          xl:ml-12
        "
      >
        {/* Login */}

        <Link
          href="/login"
          className="
            hidden
            xl:flex

            items-center
            justify-center

            px-4
            py-2.5

            rounded-xl

            font-medium

            text-gray-700

            hover:bg-orange-50

            transition-all
          "
        >
          Login
        </Link>

        {/* Register */}

        <Link
          href="/register"
          className="
            hidden
            xl:flex

            items-center
            justify-center

            px-5
            py-2.5

            rounded-xl

            border
            border-orange-200

            font-medium heading-font

            hover:bg-orange-50

            transition-all
          "
        >
          Register
        </Link>

        {/* CTA */}

        <Link
          href="/post-job"
          className="
            flex heading-font
            items-center
            justify-center

            px-6
            py-3

            rounded-xl

            bg-[#F97316]
            text-white

            font-semibold

            shadow-lg
            shadow-orange-200

            hover:bg-orange-600
            hover:shadow-xl
            hover:shadow-orange-300

            transition-all
            duration-300
          "
        >
          Post a Job
        </Link>
      </div>
    </nav>
  );
}