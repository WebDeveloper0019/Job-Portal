"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  UserRound,
  Settings,
  LogOut,
  X,
  ChevronRight,
  Sparkles,
  Search,
  Loader2,
  Crown,
  MessageSquare,
  FileText,
  Bookmark,
  ListFilter,
  Bell,
  BellRing,
  GraduationCap,
  LifeBuoy,
  Menu,
} from "lucide-react";

import { apiFetch, clearClientSession } from "@/lib/apiClient";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { logout } from "@/redux/slices/authSlice";
import DashboardNotificationButton from "../common/DashboardNotificationButton";
import SupportUnreadBadge from "@/components/support/SupportUnreadBadge";
import { LanguageSelector, useLanguage } from "@/i18n/useLanguage";
import { translateOpportunityText } from "@/lib/opportunityTranslation";
import { useCandidateDashboard } from "./CandidateDashboardProvider";
import { resolveCandidateDisplayRole } from "@/lib/candidateDisplayRole";
import { CANDIDATE_LOCALE_PATTERN } from "@/lib/candidateLocale";

const primaryLinks = [
  { key: "home", href: "/candidate/dashboard" },
  { key: "jobs", href: "/jobs" },
  { key: "internships", href: "/internships" },
  { key: "applications", href: "/candidate/applications" },
  { key: "resume", href: "/candidate/resume" },
  { key: "profile", href: "/candidate/profile" },
];

const drawerLinks = [
  { key: "savedSearches", descriptionKey: "savedSearchesNavHelp", href: "/candidate/saved-searches", icon: ListFilter },
  { key: "savedJobs", descriptionKey: "jobsToReviewLater", href: "/candidate/saved-jobs", icon: Bookmark },
  { key: "jobAlerts", descriptionKey: "jobAlertsText", href: "/candidate/job-alerts", icon: BellRing },
  { key: "notifications", descriptionKey: "notificationSettingsText", href: "/candidate/notifications", icon: Bell },
  {
    key: "plans",
    descriptionKey: "candidatePlansDescription",
    href: "/candidate/plans",
    icon: Crown,
  },
  {
    key: "settings",
    descriptionKey: "privacyPreferences",
    href: "/candidate/settings",
    icon: Settings,
  },
  {
    key: "support",
    descriptionKey: "helpCenter",
    href: "/support",
    icon: LifeBuoy,
  },
];

const subscribeToClientRuntime = () => () => {};



export default function CandidateHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [open, setOpen] = useState(false);
  const openerRef = useRef(null);
  const drawerRef = useRef(null);
  const closeButtonRef = useRef(null);
  const { data: dashboardData, loading: dashboardLoading } = useCandidateDashboard();
  const dashboardStats = {
    totalApplications: Number(dashboardData?.stats?.totalApplications) || 0,
    shortlisted: Number(dashboardData?.stats?.shortlisted) || 0,
    savedJobs: Number(dashboardData?.stats?.savedJobs) || 0,
    profileCompletion: Number(dashboardData?.profile?.profileCompletion) || 0,
  };
  const { t, language, localeHref } = useLanguage();
  const { hasHydrated, user } = useAppSelector((state) => state.auth);
  const isClient = useSyncExternalStore(
    subscribeToClientRuntime,
    () => true,
    () => false
  );
  const isAuthReady = isClient && hasHydrated;
  const candidateName =
    isAuthReady
      ? user?.name ||
        user?.fullName ||
        user?.username ||
        user?.email?.split("@")[0] ||
        t("candidate")
      : "";
  const resolvedCandidateRole = isAuthReady
    ? resolveCandidateDisplayRole(user, dashboardData?.profile)
    : "";
  const candidateRole = resolvedCandidateRole
    ? translateOpportunityText(resolvedCandidateRole, language)
    : dashboardLoading
      ? t("pleaseWait")
      : t("roleNotAdded");
  const candidateAvatar = isAuthReady
    ? user?.avatar
    : null;
  const quickStats = [
    {
      label: t("applied"),
      value: String(dashboardStats.totalApplications || 0),
      href: "/candidate/applications?status=applied",
    },
    {
      label: t("shortlisted"),
      value: String(dashboardStats.shortlisted || 0),
      href: "/candidate/applications?status=shortlisted",
    },
    {
      label: t("saved"),
      value: String(dashboardStats.savedJobs || 0),
      href: "/candidate/saved-jobs",
    },
  ];
  const initials = candidateName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();


  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    const previousPosition = document.body.style.position;
    const previousTop = document.body.style.top;
    const previousWidth = document.body.style.width;
    const scrollPosition = window.scrollY;
    const opener = openerRef.current;
    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollPosition}px`;
    document.body.style.width = "100%";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }

      if (event.key !== "Tab" || !drawerRef.current) return;
      const focusable = Array.from(
        drawerRef.current.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.position = previousPosition;
      document.body.style.top = previousTop;
      document.body.style.width = previousWidth;
      window.scrollTo(0, scrollPosition);
      document.removeEventListener("keydown", handleKeyDown);
      opener?.focus();
    };
  }, [open]);
  const handleLogout = async () => {
    try {
      await apiFetch("/auth/logout", {
        method: "POST",
      });
    } catch {
      // Local logout still clears the UI if the network request fails.
    }

    clearClientSession({ code: "USER_LOGOUT" });
    dispatch(logout());
    setOpen(false);
    router.replace("/login");
  };

  return (
    <>
      <header className="sticky top-0 z-[1000] overflow-visible border-b border-orange-100 bg-white/95">
        <div className="mx-auto max-w-7xl px-1 pt-[env(safe-area-inset-top)] sm:px-6 lg:px-8">
          <div className="flex min-h-16 min-w-0 items-center justify-between gap-2 lg:min-h-20">
            <Link
              href={localeHref("/candidate/dashboard")}
              className="group flex shrink-0 items-center rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-100"
              aria-label={t("dashboard")}
            >
              <Image
        src="/images/logo/kitchenjobs.svg"
        alt="KitchenJobs.in"
        width={110}
        height={110}
        priority
        className="h-11 w-11 object-contain transition duration-300 group-hover:scale-[1.02] sm:h-14 sm:w-14 lg:h-20 lg:w-20"
      />
            </Link>

            <nav aria-label={t("candidateNavigation")} className="hidden items-center gap-1 lg:flex">
              {primaryLinks.map((item) => {
                const localizedHref = localeHref(item.href);
                const normalizedPath = pathname.replace(new RegExp(`^/(?:${CANDIDATE_LOCALE_PATTERN})(?=/)`), "");
                const active = ["/jobs", "/internships"].includes(item.href)
                  ? normalizedPath === item.href || normalizedPath.startsWith(`${item.href}/`)
                  : normalizedPath === item.href || normalizedPath.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.key}
                    href={localizedHref}
                    aria-current={active ? "page" : undefined}
                    className={`rounded-xl px-3 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 ${
                      active ? "bg-orange-50 text-[#F97316]" : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                    }`}
                  >
                    {t(item.key)}
                  </Link>
                );
              })}
            </nav>

            <div className="flex min-w-0 items-center gap-1 sm:gap-3">
              <div className="md:hidden">
                <LanguageSelector mobile />
              </div>
              <div className="hidden md:block">
                <LanguageSelector compact />
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Link
                  href={localeHref("/support")}
                  aria-label="Help and support"
                  title="Help and support"
                  className="relative hidden h-11 w-11 items-center justify-center rounded-xl border border-orange-100 bg-white text-slate-600 shadow-sm transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#F97316] lg:inline-flex"
                >
                  <LifeBuoy className="h-5 w-5" />
                  <SupportUnreadBadge />
                </Link>
                <Link
                  href={localeHref("/candidate/inbox")}
                  aria-label={t("openMessages")}
                  className="hidden h-11 w-11 items-center justify-center rounded-xl border border-orange-100 bg-white text-slate-600 shadow-sm transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#F97316] lg:inline-flex"
                >
                  <MessageSquare className="h-5 w-5" />
                </Link>
                <DashboardNotificationButton activityHref="/notifications" />
              </div>

              <div className="flex min-h-11 shrink-0 items-stretch overflow-hidden rounded-[18px] border border-orange-100 bg-white shadow-[0_10px_30px_rgba(249,115,22,0.08)] transition hover:border-orange-200 hover:shadow-[0_16px_38px_rgba(249,115,22,0.14)]">
              <Link href={localeHref("/candidate/profile")} className="group flex min-w-0 items-center gap-2 px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-400 sm:px-2" aria-label={t("viewProfile")}>
                <span className="relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-[#111827] via-[#334155] to-[#F97316] text-sm font-black text-white shadow-md shadow-orange-100 sm:h-10 sm:w-10">
                  {!isAuthReady ? (
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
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
                      <span className="text-xs font-semibold text-gray-400">{t("loading")}</span>
                    )}
                  </span>
                  <span className="mt-1.5 block truncate text-[11px] font-semibold leading-none text-gray-500">
                    {isAuthReady ? candidateRole : t("pleaseWait")}
                  </span>
                </span>

              </Link>
              <button
                ref={openerRef}
                type="button"
                onClick={() => setOpen(true)}
                className="grid min-h-11 w-9 shrink-0 place-items-center border-l border-orange-100 text-slate-600 transition hover:bg-orange-50 hover:text-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-400 sm:w-11"
                aria-label={t("openCandidateMenu")}
                aria-expanded={open}
                aria-controls="candidate-mobile-menu"
                aria-haspopup="dialog"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              </div>
            </div>
          </div>
        </div>
      </header>

     <div
  className={`
    fixed inset-0 z-[9999] h-[100dvh]
    transition-all duration-500 ease-out
    ${open ? "visible opacity-100" : "invisible opacity-0"}
  `}
>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label={t("closeCandidateMenu")}
          tabIndex={open ? 0 : -1}
          className={`
            absolute inset-0 bg-black/40 backdrop-blur-[2px]
            transition-opacity duration-300
            ${open ? "opacity-100" : "opacity-0"}
          `}
        />

        <aside
          id="candidate-mobile-menu"
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="candidate-menu-title"
          className={`
            absolute right-0 top-0 flex h-[100dvh] w-[360px] max-w-[92vw] flex-col overscroll-contain
            bg-white
            shadow-2xl
            transition-transform duration-300 ease-out
            ${open ? "translate-x-0" : "translate-x-full"}
          `}
        >
          <div className="border-b border-slate-200 bg-white px-5 pb-4 pt-[calc(1rem+env(safe-area-inset-top))] sm:px-6 sm:py-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 id="candidate-menu-title" className="text-lg font-bold text-[#111827]">
                {t("candidateMenu")}
              </h2>
              <p className="text-sm text-gray-500">
                {t("manageJobJourney")}
              </p>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("closeCandidateMenu")}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-[#F97316] transition hover:bg-orange-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
            >
              <X size={20} />
            </button>
          </div>
          </div>

          <div className="flex-1 overscroll-contain overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          <div className="mb-5 border-b border-slate-200 pb-5">
            <div>
            <div className="flex items-center gap-3">
              <div className="relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-slate-800 text-sm font-bold text-white">
                {!isAuthReady ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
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


            <Link
              href={localeHref("/candidate/profile")}
              onClick={() => setOpen(false)}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#F97316] transition hover:text-orange-700"
            >
              {t("viewProfile")}
              <ChevronRight size={16} />
            </Link>
            </div>
          </div>

          <div className="mb-5 grid grid-cols-3 divide-x divide-slate-200 border-y border-slate-200 py-3">
            {quickStats.map((item) => (
              <Link
                key={item.label}
                href={localeHref(item.href)}
                onClick={() => setOpen(false)}
                aria-label={`${item.label}: ${item.value}`}
                className="group px-2 py-1 text-center transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
              >
                <p className="text-base font-bold text-slate-900 transition group-hover:text-[#F97316]">
                  {item.value}
                </p>
                <p className="mt-1 text-[11px] font-semibold text-gray-500 transition group-hover:text-orange-700">
                  {item.label}
                </p>
              </Link>
            ))}
          </div>

          <div className="mb-2 px-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
              {t("candidateNavigation")}
            </p>
          </div>

          <nav className="space-y-1">
            {primaryLinks.map((item) => {
              const Icon = item.key === "home" ? LayoutDashboard : item.key === "jobs" ? Search : item.key === "internships" ? GraduationCap : item.key === "applications" ? FileText : item.key === "resume" ? FileText : UserRound;
              const normalizedPath = pathname.replace(new RegExp(`^/(?:${CANDIDATE_LOCALE_PATTERN})(?=/)`), "");
              const isActive = ["/jobs", "/internships"].includes(item.href)
                ? normalizedPath === item.href || normalizedPath.startsWith(`${item.href}/`)
                : normalizedPath === item.href || normalizedPath.startsWith(`${item.href}/`);
              return (
                <Link key={item.key} href={localeHref(item.href)} onClick={() => setOpen(false)} aria-current={isActive ? "page" : undefined} className={`group flex items-center gap-3 rounded-lg border-l-2 px-3 py-3 transition-colors ${isActive ? "border-l-[#F97316] bg-orange-50/70 text-[#F97316]" : "border-l-transparent text-slate-700 hover:bg-slate-50 hover:text-slate-950"}`}>
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${isActive ? "bg-white text-[#F97316]" : "bg-slate-100 text-slate-500"}`}><Icon size={18} /></span>
                  <span className="text-sm font-bold">{t(item.key)}</span>
                </Link>
              );
            })}

            <p className="px-1 pb-1 pt-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">{t("more")}</p>
            {drawerLinks.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.key}
                  href={localeHref(item.href)}
                  onClick={() => setOpen(false)}
                  className={`group flex items-center gap-3 rounded-lg border-l-2 px-3 py-3 transition-colors ${
                    isActive
                      ? "border-l-[#F97316] bg-orange-50/70 text-[#F97316]"
                      : "border-l-transparent text-slate-700 hover:bg-slate-50 hover:text-slate-950"
                  }`}
                >
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg transition ${
                      isActive
                        ? "bg-white text-[#F97316]"
                        : "bg-slate-100 text-slate-500 group-hover:text-slate-700"
                    }`}
                  >
                    <Icon size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">
                      {t(item.key)}
                    </span>
                    <span className="mt-0.5 block truncate text-xs font-medium text-gray-500">
                      {t(item.descriptionKey)}
                    </span>
                  </span>
                  {item.key === "support" ? <SupportUnreadBadge className="relative right-auto top-auto shrink-0" /> : null}
                  <ChevronRight
                    size={16}
                    className="text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-[#F97316]"
                  />
                </Link>
              );
            })}
          </nav>
          </div>

          <div className="border-t border-slate-200 bg-white px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:py-4">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center justify-between rounded-lg px-2 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
            >
              <span className="flex items-center gap-3">
                <LogOut size={18} />
                {t("logout")}
              </span>
              <ChevronRight size={16} />
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}







