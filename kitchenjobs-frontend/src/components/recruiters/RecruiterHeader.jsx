"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import RecruiterMegaMenu from "./RecruiterMegaMenu";
import { HIRING_SOLUTIONS_MENU } from "@/constants/hiringSolutionsMenu";
import { HIRE_BY_ROLE_MENU } from "@/constants/hireByRoleMenu";

const resourceLinks = [
  { name: "Hiring Guide", href: "/employer-guide" },
  { name: "Recruitment Tips", href: "/blog" },
  { name: "Salary Guide", href: "/salary-guide" },
  { name: "Success Stories", href: "/success-stories" },
  { name: "FAQs", href: "/recruiters#faq" },
  { name: "Contact Sales", href: "/contact" },
];

export default function RecruiterHeader() {
  return (
    <nav className="hidden items-center gap-8 heading-font lg:flex">
      <RecruiterMegaMenu
  title="Hiring Solutions"
  promoTitle="Hire hospitality talent faster"
  promoText="Post jobs, discover candidates and manage recruitment from one platform."
  promoCta="Post Job Free"
  promoHref="/recruiter/register"
  menuData={HIRING_SOLUTIONS_MENU}
  leftTitle="By Products"
  rightTitle="By Business Type"
/>

<RecruiterMegaMenu
  title="Hire By Role"
  promoTitle="Find specialized hospitality talent"
  promoText="Hire chefs, cooks, bakers, baristas and hotel staff faster."
  promoCta="Explore Hiring"
  promoHref="/recruiter/register"
  menuData={HIRE_BY_ROLE_MENU}
  leftTitle="Popular Roles"
  rightTitle="Hospitality Teams"
/>

     

      <div className="group relative">
        <button className="flex items-center gap-1 text-[15px] font-semibold text-gray-700 transition hover:text-[#F97316]">
          Resources
          <ChevronDown size={16} />
        </button>

        <div className="invisible absolute left-0 top-full z-[1000] mt-4 w-64 rounded-2xl border border-orange-100 bg-white p-3 opacity-0 shadow-xl transition-all group-hover:visible group-hover:opacity-100">
          {resourceLinks.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className="block rounded-xl px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-orange-50 hover:text-[#F97316]"
            >
              {item.name}
            </Link>
          ))}
        </div>
      </div>

      <div className="ml-6 flex items-center gap-3">
        <Link
          href="/recruiter/login"
          className="rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-orange-50"
        >
          Login
        </Link>

        <Link
          href="/recruiter/register"
          className="rounded-xl bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600"
        >
          Post Job Free
        </Link>
      </div>
    </nav>
  );
}