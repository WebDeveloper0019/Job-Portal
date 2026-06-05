import Link from "next/link";
import {
  ChevronDown,
  BriefcaseBusiness,
  Building2,
  BookOpen,
} from "lucide-react";
import { INTERNSHIP_MENU } from "@/constants/internshipMegaMenu";
import { JOBS_MENU } from "@/constants/jobsMegaMenu";
import CategoryMegaMenu from "./mega-menu/CategoryMegaMenu";
import MegaMenu from "./mega-menu/MegaMenu";
import Dropdown from "./dropdowns/Dropdown";



const resourceLinks = [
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


const employerLinks = [
  {
    name: "Post a Job",
    href: "/post-job",
  },
  {
    name: "Search Candidates",
    href: "/search-candidates",
  },
  {
    name: "Recruiter Dashboard",
    href: "/recruiter/dashboard",
  },
  {
    name: "Pricing",
    href: "/pricing",
  },
  {
    name: "Employer Guide",
    href: "/employer-guide",
  },
];
export default function DesktopNav() {
  return (
    <nav className="hidden heading-font lg:flex items-center">

      {/* Navigation */}

      <div className="flex items-center gap-4 xl:gap-7">

        <CategoryMegaMenu
      title="Jobs"
      menuData={JOBS_MENU}
      rightTitle="Popular Roles"
      rightKey="featured"
      browseText="Browse All Jobs"
      browseHref="/jobs"
      secondaryText="View Hiring Companies"
      secondaryHref="/companies"
      leftWidth="w-[240px]"
    />

        <MegaMenu
      title="Internships"
      menuData={INTERNSHIP_MENU}
      rightTitle="Popular Internships"
      rightKey="internships"
      browseText="Browse All Internships"
      browseHref="/internships"
      leftWidth="w-[280px]"
    />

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

      
        <Dropdown
  title="Resources"
  links={resourceLinks}
/>

        {/* Employers */}

      
       <Dropdown
  title="For Employers"
  links={employerLinks}
/>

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