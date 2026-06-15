"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bell,
  BriefcaseBusiness,
  ChevronDown,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldCheck,
  User,
  UserCog,
  Users,
} from "lucide-react";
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

const profileLinks = [
  { name: "Dashboard", href: "/recruiter/dashboard", icon: LayoutDashboard },
  { name: "Manage Job Posts", href: "/recruiter/dashboard", icon: BriefcaseBusiness },
  { name: "Applications", href: "/recruiter/applications", icon: FileText },
  { name: "Edit Profile", href: "/recruiter/profile/edit", icon: UserCog },
  { name: "Company Profile", href: "/recruiter/profile", icon: User },
  { name: "Team Members", href: "/recruiter/team", icon: Users },
  { name: "Account Settings", href: "/recruiter/settings", icon: Settings },
  { name: "Billing & Plans", href: "/recruiter/billing", icon: CreditCard },
  { name: "Verification", href: "/recruiter/verification", icon: ShieldCheck },
];

export default function RecruiterHeader() {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileRef = useRef(null);

  // Replace this with your real auth value.
  const isRecruiterLoggedIn = true;

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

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
        {!isRecruiterLoggedIn ? (
          <>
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
          </>
        ) : (
          <>
            <button
              type="button"
              className="relative grid h-11 w-11 place-items-center rounded-xl border border-gray-200 text-gray-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#F97316]"
              aria-label="Notifications"
            >
              <Bell size={20} />
              <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#F97316]" />
            </button>

            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setIsProfileOpen((value) => !value)}
                className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-2 py-2 transition hover:border-orange-200 hover:bg-orange-50"
              >
                <span className="grid h-9 w-9 place-items-center rounded-full bg-orange-100 text-[#F97316]">
                  <User size={19} />
                </span>

                <ChevronDown
                  size={16}
                  className={`text-gray-500 transition ${
                    isProfileOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isProfileOpen && (
                <div className="absolute right-0 top-full z-[1000] mt-3 w-72 overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-xl">
                  <div className="border-b border-gray-100 px-4 py-4">
                    <p className="text-sm font-semibold text-gray-900">
                      Recruiter Account
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Manage hiring, profile and job posts
                    </p>
                  </div>

                  <div className="p-2">
                    {profileLinks.map((item) => {
                      const Icon = item.icon;

                      return (
                        <Link
                          key={item.name}
                          href={item.href}
                          onClick={() => setIsProfileOpen(false)}
                          className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-gray-700 transition hover:bg-orange-50 hover:text-[#F97316]"
                        >
                          <Icon size={18} />
                          {item.name}
                        </Link>
                      );
                    })}
                  </div>

                  <div className="border-t border-gray-100 p-2">
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50"
                    >
                      <LogOut size={18} />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </nav>
  );
}