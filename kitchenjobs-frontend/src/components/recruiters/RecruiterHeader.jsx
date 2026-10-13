"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BriefcaseBusiness,
  BarChart3,
  ChevronDown,
  CreditCard,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MessageSquare,
  Settings,
  ShieldCheck,
  User,
  UserCog,
} from "lucide-react";
import RecruiterMegaMenu from "./RecruiterMegaMenu";
import { HIRING_SOLUTIONS_MENU } from "@/constants/hiringSolutionsMenu";
import { HIRING_SOLUTIONS_MENU as HIRE_BY_ROLE_MENU } from "@/constants/hireByRoleMenu";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { logout } from "@/redux/slices/authSlice";
import { apiFetch, clearClientSession } from "@/lib/apiClient";
import DashboardNotificationButton from "@/components/common/DashboardNotificationButton";
import SupportUnreadBadge from "@/components/support/SupportUnreadBadge";

const resourceLinks = [
  { name: "Hiring Guide", href: "/employer-guide" },
  { name: "Recruitment Tips", href: "/blog" },
  { name: "Salary Guide", href: "/employer-guide" },
  { name: "How It Works", href: "/recruiter#how-it-works" },
  { name: "FAQs", href: "/recruiter-faqs" },
  { name: "Help Centre", href: "/help-center" },
  { name: "Contact Sales", href: "/contact" },
];

const profileLinks = [
  { name: "Dashboard", href: "/recruiter/dashboard", icon: LayoutDashboard },
  { name: "Manage Job Posts", href: "/recruiter/dashboard", icon: BriefcaseBusiness },
  { name: "Analytics & Reports", href: "/recruiter/analytics", icon: BarChart3 },
  { name: "Endorsements", href: "/recruiter/endorsements", icon: ShieldCheck, entitlement: "endorsements" },
  { name: "Company & Team", normalName: "Company Profile", href: "/recruiter/company", icon: UserCog },
  { name: "Edit Profile", href: "/recruiter/settings", icon: UserCog },
  { name: "Account Settings", href: "/recruiter/settings", icon: Settings },
  { name: "Billing & Plans", href: "/recruiter/billing", icon: CreditCard },
  { name: "Help & Support", href: "/support", icon: LifeBuoy },
];

const workspaceLinks = [
  { name: "Dashboard", href: "/recruiter/dashboard" },
  { name: "Interviews", href: "/recruiter/interviews", entitlement: "interviews" },
  { name: "Plans", href: "/recruiter/billing" },
];

export default function RecruiterHeader({ initialUser }) {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const effectiveUser = user?.role === "recruiter" ? user : initialUser?.role === "recruiter" ? initialUser : null;
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [plan, setPlan] = useState(effectiveUser?.recruiterContext?.plan || null);
  const [accountMode, setAccountMode] = useState(effectiveUser?.recruiterContext?.accountMode || "normal");
  const profileRef = useRef(null);
  const isRecruiterLoggedIn =
    (isAuthenticated && user?.role === "recruiter") || effectiveUser?.role === "recruiter";
  const displayName = effectiveUser?.name || "Recruiter";
  const displayEmail = effectiveUser?.email || "Manage hiring, profile and job posts";
  const avatarInitial = displayName.charAt(0).toUpperCase();
  const onboardingIncomplete = isRecruiterLoggedIn && effectiveUser?.onboarding?.completed !== true;
  const planName = String(plan?.name || "Free").trim().toLowerCase();
  const hasPaidPlan = planName !== "" && planName !== "free";
  const visibleProfileLinks = profileLinks.filter((item) => {
    if (onboardingIncomplete) {
      return item.href === "/support";
    }
    if (item.entitlement === "database") {
      return hasPaidPlan || Number(plan?.resumeSearchCredits || 0) > 0 || Number(plan?.candidateUnlocks || 0) > 0;
    }
    if (item.entitlement === "endorsements") {
      return ["growth", "professional", "enterprise"].includes(planName) || Number(plan?.endorsementCredits || 0) > 0;
    }
    return true;
  });
  const visibleWorkspaceLinks = onboardingIncomplete
    ? []
    : workspaceLinks.filter(
        (item) => item.entitlement !== "interviews" || hasPaidPlan || Number(plan?.interviewCredits || 0) > 0
      );

  const handleLogout = async () => {
    try {
      await apiFetch("/auth/logout", {
        method: "POST",
      });
    } catch {
      // Local cleanup still runs if the network request fails.
    }

    clearClientSession({ code: "USER_LOGOUT" });
    dispatch(logout());
    setIsProfileOpen(false);
    router.replace("/recruiter");
    router.refresh();
  };

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isRecruiterLoggedIn) return;
    let active = true;
    apiFetch("/recruiter/profile")
      .then((response) => response.json())
      .then((result) => {
        if (!active) return;
        setPlan(result.data?.recruiter?.plan || {});
        setAccountMode(result.data?.recruiter?.accountMode || "normal");
      })
      .catch(() => { if (active) setPlan({}); });
    return () => { active = false; };
  }, [isRecruiterLoggedIn]);

  if (isRecruiterLoggedIn) {
    return (
      <nav className="hidden items-center gap-2 lg:flex" aria-label="Recruiter workspace">
        <div className="flex items-center gap-1">
          {visibleWorkspaceLinks.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/recruiter/dashboard" && pathname?.startsWith(`${item.href}/`));

            return (
              <Link
                key={item.name}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`relative rounded-lg px-4 py-3 text-sm font-semibold transition ${
                  isActive
                    ? "text-[#F97316]"
                    : "text-slate-600 hover:bg-orange-50 hover:text-[#F97316]"
                }`}
              >
                {item.name}
                {isActive ? (
                  <span className="absolute inset-x-3 -bottom-[18px] h-0.5 rounded-full bg-[#F97316]" />
                ) : null}
              </Link>
            );
          })}
        </div>

        {!onboardingIncomplete ? (
          <>
            <Link
              href="/recruiter/jobs/new"
              aria-current={pathname === "/recruiter/jobs/new" ? "page" : undefined}
              className={`relative rounded-lg px-4 py-3 text-sm font-semibold transition ${
                pathname === "/recruiter/jobs/new"
                  ? "text-[#F97316]"
                  : "text-slate-600 hover:bg-orange-50 hover:text-[#F97316]"
              }`}
            >
              Post Job/Internship
              {pathname === "/recruiter/jobs/new" ? (
                <span className="absolute inset-x-3 -bottom-[18px] h-0.5 rounded-full bg-[#F97316]" />
              ) : null}
            </Link>

            <Link
              href="/recruiter/messages"
              aria-label="Open messages"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-orange-100 bg-white text-slate-600 shadow-sm transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#F97316]"
            >
              <MessageSquare className="h-5 w-5" />
            </Link>

            <DashboardNotificationButton activityHref="/recruiter/notifications" />
          </>
        ) : null}

        <Link
          href="/support"
          aria-label="Help and support"
          title="Help and support"
          className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-orange-100 bg-white text-slate-600 shadow-sm transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#F97316]"
        >
          <LifeBuoy className="h-5 w-5" />
          <SupportUnreadBadge />
        </Link>

        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setIsProfileOpen((value) => !value)}
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-2 py-2 transition hover:border-orange-200 hover:bg-orange-50"
            aria-label="Open recruiter profile menu"
            aria-expanded={isProfileOpen}
          >
            <span className="grid h-9 w-9 place-items-center rounded-full bg-orange-100 text-sm font-bold text-[#F97316]">
              {avatarInitial || <User size={19} />}
            </span>
            <ChevronDown
              size={16}
              className={`text-gray-500 transition ${isProfileOpen ? "rotate-180" : ""}`}
            />
          </button>

          {isProfileOpen ? (
            <div className="absolute right-0 top-full z-[1000] mt-3 w-72 overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-xl">
              <div className="border-b border-gray-100 px-4 py-4">
                <p className="text-sm font-semibold text-gray-900">{displayName}</p>
                <p className="mt-1 text-xs text-gray-500">{displayEmail}</p>
              </div>

              {visibleProfileLinks.length ? (
                <div className="max-h-[60vh] overflow-y-auto p-2">
                  {visibleProfileLinks.map((item) => {
                  const Icon = item.icon;
                  const itemName = accountMode === "normal" && item.normalName ? item.normalName : item.name;

                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setIsProfileOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-gray-700 transition hover:bg-orange-50 hover:text-[#F97316]"
                    >
                      <Icon size={18} />
                      {itemName}
                      {item.href === "/support" ? <SupportUnreadBadge className="relative right-auto top-auto ml-auto" /> : null}
                    </Link>
                  );
                  })}
                </div>
              ) : null}

              <div className="border-t border-gray-100 p-2">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50"
                >
                  <LogOut size={18} />
                  Logout
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </nav>
    );
  }

  return (
    <nav className="hidden items-center gap-8 lg:flex">
      <RecruiterMegaMenu
        title="Hiring Solutions"
        promoTitle="Hire kitchen talent faster"
        promoText="Post jobs, discover candidates and manage recruitment from one platform."
        promoCta="Explore Solutions"
        promoHref="/recruiter#solutions"
        menuData={HIRING_SOLUTIONS_MENU}
        leftTitle="By Products"
        rightTitle="By Business Type"
      />

      <RecruiterMegaMenu
        title="Hire By Role"
        promoTitle="Find workers for every kitchen role"
        promoText="Hire chefs, cooks, bakers, supervisors, packing staff, helpers and cleaners."
        promoCta="Explore Hiring"
        promoHref="/recruiter/register"
        menuData={HIRE_BY_ROLE_MENU}
        leftTitle="Popular Roles"
        rightTitle="Kitchen Teams"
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
          href="/recruiter-pricing"
          className="rounded-xl border border-orange-200 bg-white px-5 py-2.5 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50"
        >
          View Plans
        </Link>
        <Link
          href="/hiring-solutions"
          className="rounded-xl border border-orange-200 bg-white px-5 py-2.5 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50"
        >
          Explore Solutions
        </Link>
      </div>
    </nav>
  );
}
