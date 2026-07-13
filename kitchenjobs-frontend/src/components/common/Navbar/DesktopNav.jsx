import Link from "next/link";
import { Building2, Loader2 } from "lucide-react";

import { INTERNSHIP_MENU } from "@/constants/internshipMegaMenu";
import { JOBS_MENU } from "@/constants/jobsMegaMenu";
import CategoryMegaMenu from "./mega-menu/CategoryMegaMenu";
import MegaMenu from "./mega-menu/MegaMenu";
import Dropdown from "./dropdowns/Dropdown";
import AuthProfileMenu from "./AuthProfileMenu";
import { useAppSelector } from "@/redux/hooks";

const resourceLinks = [
  { name: "Career Guide", href: "/career-guide" },
  { name: "Resume Tips", href: "/resume-tips" },
  { name: "Interview Tips", href: "/interview-tips" },
  { name: "Success Stories", href: "/success-stories" },
  { name: "Blog", href: "/blog" },
  { name: "Contact Us", href: "/contact" },
];

const employerLinks = [
  { name: "Hiring Solutions", href: "/hiring-solutions" },
  { name: "Recruiter FAQs", href: "/recruiter-faqs" },
  { name: "Contact Sales", href: "/contact-sales" },
];

export default function DesktopNav() {
  const { hasHydrated, isAuthenticated, user } = useAppSelector(
    (state) => state.auth
  );
  return (
    <nav className="hidden heading-font items-center lg:flex">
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

        <Link
          href="/companies"
          className="flex items-center gap-2 text-[15px] font-medium text-gray-700 transition-colors duration-300 hover:text-[#F97316]"
        >
          <Building2 size={16} />
          Companies
        </Link>

        <Dropdown title="Resources" links={resourceLinks} />

        <Dropdown title="For Employers" links={employerLinks} />
      </div>

      <div className="ml-8 flex items-center gap-3 xl:ml-12">
        {hasHydrated && isAuthenticated ? (
          <AuthProfileMenu user={user} />
        ) : hasHydrated ? (
          <>
            <Link
          href="/login"
          className="hidden items-center justify-center rounded-xl px-4 py-2.5 font-medium text-gray-700 transition-all hover:bg-orange-50 xl:flex"
        >
          Login
        </Link>

            <Link
          href="/register"
          className="hidden items-center justify-center rounded-xl border border-orange-200 px-5 py-2.5 font-medium transition-all hover:bg-orange-50 xl:flex"
        >
          Register
        </Link>

            <Link
          href="/recruiter"
          className="flex items-center justify-center rounded-xl bg-[#F97316] px-6 py-3 font-semibold text-white shadow-lg shadow-orange-200 transition-all duration-300 hover:bg-orange-600 hover:shadow-xl hover:shadow-orange-300"
        >
          Hire Talent
        </Link>
          </>
        ) : (
          <div className="grid h-11 w-36 place-items-center rounded-xl bg-orange-50 text-[#F97316]"><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /></div>
        )}
      </div>
    </nav>
  );
}

