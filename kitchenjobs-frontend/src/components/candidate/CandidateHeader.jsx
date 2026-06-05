"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChefHat,
  LayoutDashboard,
  BriefcaseBusiness,
  Bookmark,
  FileText,
  UserRound,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
} from "lucide-react";

import { INTERNSHIP_MENU } from "@/constants/internshipMegaMenu";
import { JOBS_MENU } from "@/constants/jobsMegaMenu";
import Dropdown from "../common/Navbar/dropdowns/Dropdown";
import MegaMenu from "../common/Navbar/mega-menu/MegaMenu";
import CategoryMegaMenu from "../common/Navbar/mega-menu/CategoryMegaMenu";

const companyLinks = [
  { name: "Top Hotels", href: "/companies/hotels" },
  { name: "Restaurants", href: "/companies/restaurants" },
  { name: "Cloud Kitchens", href: "/companies/cloud-kitchens" },
  { name: "Cafes & Bakeries", href: "/companies/cafes" },
  { name: "Hiring Companies", href: "/companies/hiring" },
];

const resourceLinks = [
  { name: "Career Guide", href: "/career-guide" },
  { name: "Resume Tips", href: "/resume-tips" },
  { name: "Interview Tips", href: "/interview-tips" },
  { name: "Success Stories", href: "/success-stories" },
  { name: "Blog", href: "/blog" },
  { name: "Contact Us", href: "/contact" },
];

const drawerLinks = [
  { name: "Dashboard", href: "/candidate/dashboard", icon: LayoutDashboard },
  { name: "Applications", href: "/candidate/applications", icon: BriefcaseBusiness },
  { name: "Saved Jobs", href: "/candidate/saved-jobs", icon: Bookmark },
  { name: "Resume", href: "/candidate/resume", icon: FileText },
  { name: "Settings", href: "/candidate/settings", icon: Settings },
];

export default function CandidateHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-[1000] border-b border-orange-100 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-20 items-center justify-between">
            <Link
              href="/candidate/dashboard"
              className="group flex shrink-0 items-center gap-3 heading-font"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F97316] to-[#EA580C] text-white shadow-lg shadow-orange-200 transition-all duration-300 group-hover:scale-105">
                <ChefHat size={24} strokeWidth={2.2} />
              </div>

              <div className="leading-tight">
                <h1 className="text-xl font-bold tracking-tight text-[#1F2937] lg:text-2xl">
                  KitchenJobs<span className="text-[#F97316]">.in</span>
                </h1>
                <p className="hidden text-xs font-medium text-gray-500 md:block">
                  Hospitality Careers & Jobs
                </p>
              </div>
            </Link>

            <nav className="hidden items-center gap-4 heading-font lg:flex xl:gap-7">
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

              <Dropdown title="Companies" links={companyLinks} width="w-72" />
              <Dropdown title="Resources" links={resourceLinks} width="w-64" />
            </nav>

            <div className="flex items-center gap-3">
              <button className="relative hidden h-11 w-11 items-center justify-center rounded-xl border border-orange-100 bg-white text-gray-600 shadow-sm transition-all hover:bg-orange-50 hover:text-[#F97316] lg:flex">
                <Bell size={19} />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#F97316]" />
              </button>

             <button
  type="button"
  onClick={() => setOpen(true)}
  className="
    group
    flex
    h-12
    items-center
    gap-3
    rounded-2xl
    border
    border-orange-100
    bg-white
    px-3
    shadow-sm
    transition-all
    duration-300
    hover:-translate-y-0.5
    hover:border-orange-200
    hover:shadow-lg
    hover:shadow-orange-100
    active:scale-[0.98]
  "
>
  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#F97316] to-[#EA580C] text-white shadow-md shadow-orange-200">
    <UserRound size={18} />
  </div>

  <div className="hidden text-left sm:block">
    <p className="text-sm font-bold leading-none text-[#1F2937]">
      Candidate
    </p>
    <p className="mt-1 text-xs leading-none text-gray-500">
      Profile menu
    </p>
  </div>

  <Menu
    size={20}
    className="text-gray-500 transition group-hover:text-[#F97316]"
  />
</button>
            </div>
          </div>
        </div>
      </header>

     <div
  className={`
    fixed inset-0 z-[9999]
    transition-all duration-500 ease-out
    ${open ? "visible opacity-100" : "invisible opacity-0"}
  `}
>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className={`
            absolute inset-0 bg-black/40 backdrop-blur-[2px]
            transition-opacity duration-300
            ${open ? "opacity-100" : "opacity-0"}
          `}
        />

        <aside
          className={`
            absolute right-0 top-0 h-full w-[340px] max-w-[88vw]
            bg-white
            p-6
            shadow-2xl
            transition-transform duration-300 ease-out
            ${open ? "translate-x-0" : "translate-x-full"}
          `}
        >
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#1F2937]">
                Candidate Menu
              </h2>
              <p className="text-sm text-gray-500">
                Manage your job journey
              </p>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#F97316] transition hover:bg-orange-100"
            >
              <X size={20} />
            </button>
          </div>

          <div className="mb-6 rounded-3xl bg-gradient-to-br from-orange-50 to-white p-5 border border-orange-100">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F97316] text-white shadow-lg shadow-orange-200">
                <UserRound size={22} />
              </div>

              <div>
                <p className="text-sm font-bold text-[#1F2937]">
                  Candidate
                </p>
                <p className="text-xs text-gray-500">
                  Complete your profile
                </p>
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-2 flex justify-between text-xs">
                <span className="text-gray-500">Profile strength</span>
                <span className="font-bold text-[#F97316]">35%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-orange-100">
                <div className="h-full w-[35%] rounded-full bg-[#F97316]" />
              </div>
            </div>

            <Link
              href="/candidate/profile"
              onClick={() => setOpen(false)}
              className="mt-4 flex h-10 items-center justify-center rounded-xl bg-[#F97316] text-sm font-semibold text-white transition hover:bg-orange-600"
            >
              View Profile
            </Link>
          </div>

          <nav className="space-y-2">
            {drawerLinks.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all ${
                    isActive
                      ? "bg-orange-50 text-[#F97316]"
                      : "text-gray-700 hover:bg-orange-50 hover:text-[#F97316]"
                  }`}
                >
                  <Icon size={18} />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          <button className="mt-8 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-500 transition hover:bg-red-50">
            <LogOut size={18} />
            Logout
          </button>
        </aside>
      </div>
    </>
  );
}