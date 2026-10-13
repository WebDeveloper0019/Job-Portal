"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, LifeBuoy, LogOut, Menu, Settings, UserCog, X } from "lucide-react";
import { useEffect, useState } from "react";
import MobileNav from "@/components/common/Navbar/MobileNav";
import { apiFetch, clearClientSession } from "@/lib/apiClient";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { logout } from "@/redux/slices/authSlice";
import SupportUnreadBadge from "@/components/support/SupportUnreadBadge";

const primaryLinks = [
  { name: "Dashboard", href: "/recruiter/dashboard" },
  { name: "Interviews", href: "/recruiter/interviews", entitlement: "interviews" },
  { name: "Plans", href: "/recruiter/billing" },
  { name: "Notifications", href: "/recruiter/notifications", icon: Bell },
];

const accountLinks = [
  { name: "Company & Team", normalName: "Company Profile", href: "/recruiter/company", icon: UserCog },
  { name: "Account Settings", href: "/recruiter/settings", icon: Settings },
  { name: "Help & Support", href: "/support", icon: LifeBuoy },
];

export default function RecruiterMobileNav({ initialUser }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const effectiveUser = user?.role === "recruiter" ? user : initialUser?.role === "recruiter" ? initialUser : null;
  const [open, setOpen] = useState(false);
  const [plan, setPlan] = useState(effectiveUser?.recruiterContext?.plan || {});
  const [accountMode, setAccountMode] = useState(effectiveUser?.recruiterContext?.accountMode || "normal");
  const isRecruiterLoggedIn =
    (isAuthenticated && user?.role === "recruiter") || effectiveUser?.role === "recruiter";
  const onboardingIncomplete = isRecruiterLoggedIn && effectiveUser?.onboarding?.completed !== true;

  useEffect(() => {
    if (!isRecruiterLoggedIn) return undefined;
    let active = true;
    apiFetch("/recruiter/profile")
      .then((response) => response.json())
      .then((result) => {
        if (!active) return;
        setPlan(result.data?.recruiter?.plan || {});
        setAccountMode(result.data?.recruiter?.accountMode || "normal");
      })
      .catch(() => {});
    return () => { active = false; };
  }, [isRecruiterLoggedIn]);

  const planName = String(plan?.name || "Free").trim().toLowerCase();
  const hasPaidPlan = planName !== "" && planName !== "free";
  const visiblePrimaryLinks = primaryLinks.filter(
    (item) => !onboardingIncomplete && (item.entitlement !== "interviews" || hasPaidPlan || Number(plan?.interviewCredits || 0) > 0)
  );
  const visibleAccountLinks = onboardingIncomplete
    ? accountLinks.filter((item) => item.href === "/support")
    : accountLinks;

  if (!isRecruiterLoggedIn) return <MobileNav />;

  const closeMenu = () => setOpen(false);
  const handleLogout = async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // Local session cleanup still completes if the request is unavailable.
    }
    clearClientSession({ code: "USER_LOGOUT" });
    dispatch(logout());
    closeMenu();
    router.replace("/recruiter");
    router.refresh();
  };

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="grid h-11 w-11 place-items-center rounded-xl text-slate-700 transition hover:bg-orange-50 hover:text-[#F97316]"
        aria-label="Open recruiter navigation"
        aria-expanded={open}
      >
        <Menu size={24} />
      </button>

      <div
        className={`fixed inset-0 z-[2000] transition ${
          open ? "visible bg-black/40" : "invisible bg-transparent"
        }`}
        onClick={closeMenu}
      >
        <aside
          className={`absolute right-0 top-0 flex h-full w-[86%] max-w-sm flex-col bg-white shadow-2xl transition-transform duration-300 ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
          onClick={(event) => event.stopPropagation()}
          aria-label="Recruiter navigation menu"
        >
          <div className="flex items-center justify-between border-b border-orange-100 px-5 py-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-950">
                {effectiveUser?.name || "Recruiter"}
              </p>
              <p className="truncate text-xs text-slate-500">Recruiter workspace</p>
            </div>
            <button
              type="button"
              onClick={closeMenu}
              className="grid h-10 w-10 place-items-center rounded-xl hover:bg-orange-50"
              aria-label="Close recruiter navigation"
            >
              <X size={22} />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto p-4" aria-label="Recruiter workspace">
            {!onboardingIncomplete ? (
              <Link
                href="/recruiter/jobs/new"
                onClick={closeMenu}
                aria-current={pathname === "/recruiter/jobs/new" ? "page" : undefined}
                className={`mb-1 flex w-full items-center rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  pathname === "/recruiter/jobs/new"
                    ? "bg-orange-50 text-[#F97316]"
                    : "text-slate-700 hover:bg-orange-50 hover:text-[#F97316]"
                }`}
              >
                Post Job/Internship
              </Link>
            ) : null}

            <div className="space-y-1">
              {visiblePrimaryLinks.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={closeMenu}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                      active
                        ? "bg-orange-50 text-[#F97316]"
                        : "text-slate-700 hover:bg-orange-50 hover:text-[#F97316]"
                    }`}
                  >
                    {Icon ? <Icon size={18} /> : null}
                    {item.name}
                  </Link>
                );
              })}
            </div>

            {visibleAccountLinks.length ? (
              <>
                <p className="mb-2 mt-6 px-4 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Account
                </p>
                <div className="space-y-1">
                  {visibleAccountLinks.map((item) => {
                const Icon = item.icon;
                const itemName = accountMode === "normal" && item.normalName ? item.normalName : item.name;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={closeMenu}
                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-orange-50 hover:text-[#F97316]"
                  >
                    <Icon size={18} />
                    {itemName}
                    {item.href === "/support" ? <SupportUnreadBadge className="relative right-auto top-auto ml-auto" /> : null}
                  </Link>
                );
                  })}
                </div>
              </>
            ) : null}
          </nav>

          <div className="border-t border-orange-100 p-4">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50"
            >
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
