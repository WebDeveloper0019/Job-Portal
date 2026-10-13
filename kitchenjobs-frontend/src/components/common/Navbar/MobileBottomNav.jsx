"use client";

import Link from "next/link";
import { BriefcaseBusiness, ClipboardList, GraduationCap, Home, LifeBuoy, UserRound } from "lucide-react";
import { usePathname } from "next/navigation";
import { useAppSelector } from "@/redux/hooks";
import { useLanguage } from "@/i18n/useLanguage";
import { CANDIDATE_LOCALE_PATTERN } from "@/lib/candidateLocale";
import SupportUnreadBadge from "@/components/support/SupportUnreadBadge";

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const { t, localeHref } = useLanguage();
  const isCandidate = isAuthenticated && user?.role === "candidate";
  const normalizedPath = pathname?.replace(new RegExp(`^/(?:${CANDIDATE_LOCALE_PATTERN})(?=/)`), "") || "/";
  const profileHref = isAuthenticated ? (isCandidate ? localeHref("/candidate/profile") : user?.role === "recruiter" ? "/recruiter/dashboard" : localeHref("/login")) : localeHref("/login");
  const profileMatch = isCandidate ? "/candidate/profile" : user?.role === "recruiter" ? "/recruiter/dashboard" : "/login";
  const publicItems = [
    { label: t("home"), href: localeHref("/"), match: "/", icon: Home },
    { label: t("jobs"), href: localeHref("/jobs"), match: "/jobs", icon: BriefcaseBusiness },
    { label: t("internships"), href: localeHref("/internships"), match: "/internships", icon: GraduationCap },
    { label: t("support"), href: localeHref("/help-center"), match: "/help-center", icon: LifeBuoy },
    { label: t("profile"), href: profileHref, match: profileMatch, icon: UserRound },
  ];
  const candidateItems = [
    { label: t("home"), href: localeHref("/candidate/dashboard"), match: "/candidate/dashboard", icon: Home },
    { label: t("findJobs"), href: localeHref("/jobs"), match: "/jobs", icon: BriefcaseBusiness },
    { label: t("applications"), href: localeHref("/candidate/applications"), match: "/candidate/applications", icon: ClipboardList },
    { label: t("support"), href: localeHref("/support"), match: "/support", icon: LifeBuoy },
    { label: t("profile"), href: localeHref("/candidate/profile"), match: "/candidate/profile", icon: UserRound },
  ];
  const items = isCandidate ? candidateItems : publicItems;
  return <nav aria-label={t("candidateNavigation")} className="fixed inset-x-0 bottom-0 z-[9000] border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur md:hidden"><div className="grid min-h-16 grid-cols-5">{items.map(({ label, href, match, icon: Icon }) => { const active = match === "/" ? normalizedPath === "/" : Boolean(match) && (normalizedPath === match || normalizedPath.startsWith(`${match}/`)); const supportItem = isCandidate && match === "/support"; return <Link key={match || label} href={href} aria-current={active ? "page" : undefined} className={`relative flex min-w-0 flex-col items-center justify-center gap-1 px-1 text-[clamp(10px,2.8vw,12px)] font-bold leading-none ${active ? "bg-orange-50/70 text-orange-600" : "text-slate-500"}`}><span className="relative"><Icon aria-hidden="true" size={21} strokeWidth={active ? 2.6 : 2} />{supportItem ? <SupportUnreadBadge className="absolute -right-3 -top-2" /> : null}</span><span className="max-w-full truncate">{label}</span></Link>; })}</div></nav>;
}
