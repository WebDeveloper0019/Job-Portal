"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  Bookmark,
  FileText,
  UserRound,
  Settings,
  LogOut,
  X,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Search,
  ShieldCheck,
} from "lucide-react";

import { INTERNSHIP_MENU } from "@/constants/internshipMegaMenu";
import { JOBS_MENU } from "@/constants/jobsMegaMenu";
import { apiFetch } from "@/lib/apiClient";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { logout } from "@/redux/slices/authSlice";
import Dropdown from "../common/Navbar/dropdowns/Dropdown";
import MegaMenu from "../common/Navbar/mega-menu/MegaMenu";
import CategoryMegaMenu from "../common/Navbar/mega-menu/CategoryMegaMenu";
import DashboardNotificationButton from "../common/DashboardNotificationButton";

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
  {
    name: "Dashboard",
    href: "/candidate/dashboard",
    icon: LayoutDashboard,
    description: "Overview and recommendations",
  },
  {
    name: "Applications",
    href: "/candidate/applications",
    icon: BriefcaseBusiness,
    description: "Track applied jobs",
  },
  {
    name: "Saved Jobs",
    href: "/candidate/saved-jobs",
    icon: Bookmark,
    description: "Jobs to review later",
  },
  // {
  //   name: "Resume",
  //   href: "/candidate/resume",
  //   icon: FileText,
  //   description: "Upload and improve resume",
  // },
  {
    name: "Settings",
    href: "/candidate/settings",
    icon: Settings,
    description: "Privacy and preferences",
  },
];



export default function CandidateHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [open, setOpen] = useState(false);
  const [dashboardStats, setDashboardStats] = useState({ totalApplications: 0, shortlisted: 0, savedJobs: 0, profileCompletion: 0 });
  const { hasHydrated, user } = useAppSelector((state) => state.auth);
  const isAuthReady = hasHydrated;
  const candidateName =
    isAuthReady
      ? user?.name ||
        user?.fullName ||
        user?.username ||
        user?.email?.split("@")[0] ||
        "Candidate"
      : "";
  const candidateRole =
    isAuthReady
      ? user?.headline ||
        user?.profileTitle ||
        (user?.role === "candidate" ? "Job seeker" : "Candidate")
      : "";
  const candidateAvatar = isAuthReady
    ? user?.avatar
    : null;
  const profileStrength = Number(dashboardStats.profileCompletion || user?.profileCompletion || 0);
  const quickStats = [
    { label: "Applied", value: String(dashboardStats.totalApplications || 0) },
    { label: "Shortlisted", value: String(dashboardStats.shortlisted || 0) },
    { label: "Saved", value: String(dashboardStats.savedJobs || 0) },
  ];
  const countByName = {
    Applications: dashboardStats.totalApplications || 0,
    "Saved Jobs": dashboardStats.savedJobs || 0,
  };
  const initials = candidateName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();


  useEffect(() => {
    if (!isAuthReady || user?.role !== "candidate") return;

    let active = true;

    const loadDashboardStats = async () => {
      try {
        const response = await apiFetch("/candidate/dashboard");
        const result = await response.json().catch(() => ({}));

        if (!active || !response.ok || !result.success) return;

        setDashboardStats({
          totalApplications: Number(result.data?.stats?.totalApplications) || 0,
          shortlisted: Number(result.data?.stats?.shortlisted) || 0,
          savedJobs: Number(result.data?.stats?.savedJobs) || 0,
          profileCompletion: Number(result.data?.profile?.profileCompletion) || 0,
        });
      } catch {
        // Keep zero/cached values if stats cannot load.
      }
    };

    loadDashboardStats();

    return () => {
      active = false;
    };
  }, [isAuthReady, user?.role]);
  const handleLogout = async () => {
    try {
      await apiFetch("/auth/logout", {
        method: "POST",
      });
    } catch {
      // Local logout still clears the UI if the network request fails.
    }

    localStorage.removeItem("kitchenjobs_user");
    localStorage.removeItem("kitchenjobs_access_token");
    dispatch(logout());
    setOpen(false);
    router.replace("/login");
  };

  return (
    <>
      <header className="sticky top-0 z-[1000] overflow-visible border-b border-orange-100 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-20 min-w-0 items-center justify-between">
            <Link
              href="/candidate/dashboard"
              className="group flex shrink-0 items-center rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-100"
              aria-label="KitchenJobs candidate dashboard"
            >
              <Image
        src="/images/logo/kitchenjobs.svg"
        alt="KitchenJobs.in"
        width={110}
        height={80}
        priority
        className="  object-contain transition duration-300 group-hover:scale-[1.02] "
      />
            </Link>

            <nav className="hidden items-center gap-4 lg:flex xl:gap-7">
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

            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <div className="hidden lg:block">
                <DashboardNotificationButton activityHref="/notifications" />
              </div>

              <button
                type="button"
                onClick={() => setOpen(true)}
                className="
                  group
                  flex
                  min-h-12
                  items-center
                  gap-2
                  rounded-[18px]
                  border
                  border-orange-100
                  bg-white
                  px-2
                  py-2
                  shadow-[0_10px_30px_rgba(249,115,22,0.08)]
                  transition-all
                  duration-300
                  hover:-translate-y-0.5
                  hover:border-orange-200
                  hover:bg-orange-50/40
                  hover:shadow-[0_16px_38px_rgba(249,115,22,0.16)]
                  focus:outline-none
                  focus:ring-4
                  focus:ring-orange-100
                  active:translate-y-0
                  active:scale-[0.98]
                "
                aria-label="Open candidate profile menu"
              >
                <span className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-[#111827] via-[#334155] to-[#F97316] text-sm font-black text-white shadow-md shadow-orange-100">
                  {!isAuthReady ? (
                    <span className="h-full w-full animate-pulse bg-white/20" />
                  ) : candidateAvatar ? (
                    <Image
                      src={candidateAvatar}
                      alt={candidateName}
                      fill
                      sizes="40px"
                      className="object-cover"
                      unoptimized
                    />
                  ) : (
                    initials || <UserRound size={18} />
                  )}
                
                </span>

                <span className="hidden min-w-0 text-left sm:block sm:w-[128px]">
                  <span className="flex items-center gap-1.5">
                    {isAuthReady ? (
                      <>
                        <span className="max-w-[92px] truncate text-sm font-bold leading-none text-[#111827]">
                          {candidateName}
                        </span>
                        <Sparkles
                          size={13}
                          className="text-[#F97316] transition group-hover:rotate-12"
                        />
                      </>
                    ) : (
                      <span className="h-3 w-24 animate-pulse rounded-full bg-gray-200" />
                    )}
                  </span>
                  <span className="mt-1.5 flex items-center gap-2">
                    {isAuthReady ? (
                      <>
                        <span className="text-[11px] font-semibold leading-none text-gray-500">
                          {candidateRole}
                        </span>
                        <span className="h-1 w-1 rounded-full bg-gray-300" />
                        <span className="text-[11px] font-bold leading-none text-[#F97316]">
                          {profileStrength}%
                        </span>
                      </>
                    ) : (
                      <span className="h-2.5 w-20 animate-pulse rounded-full bg-gray-100" />
                    )}
                  </span>
                  <span className="mt-2 block h-1 overflow-hidden rounded-full bg-orange-100">
                    <span
                      className="block h-full rounded-full bg-[#F97316]"
                      style={{ width: `${profileStrength}%` }}
                    />
                  </span>
                </span>

                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gray-50 text-gray-500 transition group-hover:bg-white group-hover:text-[#F97316]">
                  <ChevronDown size={17} />
                </span>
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
            absolute right-0 top-0 flex h-full w-[380px] max-w-[92vw] flex-col
            bg-white
            shadow-2xl
            transition-transform duration-300 ease-out
            ${open ? "translate-x-0" : "translate-x-full"}
          `}
        >
          <div className="border-b  bg-white px-5 py-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#111827]">
                Candidate Menu
              </h2>
              <p className="text-sm text-gray-500">
                Manage your job journey
              </p>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-xl  text-[#F97316] transition hover:bg-orange-100"
            >
              <X size={20} />
            </button>
          </div>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-5">
          <div className="mb-5 overflow-hidden rounded-3xl border  bg-white ">
            <div className=" via-white to-amber-50 p-5">
            <div className="flex items-center gap-3">
              <div className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#111827] via-[#334155] to-[#F97316] text-base font-black text-white shadow-lg shadow-orange-200">
                {!isAuthReady ? (
                  <span className="h-full w-full animate-pulse bg-white/20" />
                ) : candidateAvatar ? (
                  <Image
                    src={candidateAvatar}
                    alt={candidateName}
                    fill
                    sizes="56px"
                    className="object-cover"
                    unoptimized
                  />
                ) : (
                  initials || <UserRound size={22} />
                )}
               
              </div>

              <div className="min-w-0">
                <p className="truncate text-base font-bold text-[#111827]">
                  {candidateName}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-gray-500">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  {candidateRole}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-2 flex justify-between text-xs">
                <span className="text-gray-500">Profile strength</span>
                <span className="font-bold text-[#F97316]">
                  {profileStrength}%
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-orange-100">
                <div
                  className="h-full rounded-full bg-[#F97316]"
                  style={{ width: `${profileStrength}%` }}
                />
              </div>
            </div>

            <Link
              href="/candidate/profile"
              onClick={() => setOpen(false)}
              className="mt-4 flex h-11 items-center justify-center gap-2 rounded-xl bg-[#F97316] text-sm font-semibold text-white transition hover:bg-orange-600"
            >
              View Profile
              <ChevronRight size={16} />
            </Link>
            </div>
          </div>

          <div className="mb-5 grid grid-cols-3 gap-2">
            {quickStats.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-gray-100 bg-gray-50 px-3 py-3 text-center"
              >
                <p className="text-base font-black text-[#111827]">
                  {item.value}
                </p>
                <p className="mt-1 text-[11px] font-semibold text-gray-500">
                  {item.label}
                </p>
              </div>
            ))}
          </div>

          <Link
            href="/jobs"
            onClick={() => setOpen(false)}
            className="mb-5 flex items-center justify-between rounded-2xl border  bg-orange-50/70 px-4 py-3 text-sm font-bold text-[#F97316] transition hover:border-orange-200 hover:bg-orange-100"
          >
            <span className="flex items-center gap-2">
              <Search size={18} />
              Find matching jobs
            </span>
            <ChevronRight size={17} />
          </Link>

          <div className="mb-3 flex items-center justify-between px-1">
            <p className="text-xs font-black uppercase tracking-wide text-gray-400">
              Workspace
            </p>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-600">
              Active
            </span>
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
                  className={`group flex items-center gap-3 rounded-2xl border px-4 py-3 transition-all ${
                    isActive
                      ? " bg-orange-50 text-[#F97316] shadow-sm"
                      : "border-transparent text-gray-700 hover:border-gray-300 hover:bg-orange-50 hover:text-[#F97316]"
                  }`}
                >
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition ${
                      isActive
                        ? "bg-white text-[#F97316]"
                        : "bg-gray-50 text-gray-500 group-hover:bg-white group-hover:text-[#F97316]"
                    }`}
                  >
                    <Icon size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">
                      {item.name}
                    </span>
                    <span className="mt-0.5 block truncate text-xs font-medium text-gray-500">
                      {item.description}
                    </span>
                  </span>
                  {countByName[item.name] !== undefined ? (
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-black ${
                        isActive
                          ? "bg-white text-[#F97316]"
                          : "bg-gray-100 text-gray-500 group-hover:bg-white group-hover:text-[#F97316]"
                      }`}
                    >
                      {countByName[item.name]}
                    </span>
                  ) : (
                    <ChevronRight
                      size={16}
                      className="text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-[#F97316]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
          </div>

          <div className="border-t border-gray-100 bg-white px-5 py-4">
            <div className="mb-3 flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700">
              <ShieldCheck size={17} />
              Your account security is active
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center justify-between rounded-2xl px-4 py-3 text-sm font-bold text-red-500 transition hover:bg-red-50"
            >
              <span className="flex items-center gap-3">
                <LogOut size={18} />
                Logout
              </span>
              <ChevronRight size={16} />
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}




