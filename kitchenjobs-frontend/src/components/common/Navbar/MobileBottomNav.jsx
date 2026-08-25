"use client";

import Link from "next/link";
import { Bookmark, BriefcaseBusiness, GraduationCap, Home, UserRound } from "lucide-react";
import { usePathname } from "next/navigation";
import { useAppSelector } from "@/redux/hooks";

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const profileHref = isAuthenticated ? (user?.role === "candidate" ? "/candidate/profile" : user?.role === "recruiter" ? "/recruiter/dashboard" : "/login") : "/login";
  const savedHref = isAuthenticated && user?.role === "candidate" ? "/candidate/saved-jobs" : "/login?redirect=/candidate/saved-jobs";
  const items = [{ label: "Home", href: "/", icon: Home }, { label: "Jobs", href: "/jobs", icon: BriefcaseBusiness }, { label: "Internships", href: "/internships", icon: GraduationCap }, { label: "Saved", href: savedHref, icon: Bookmark }, { label: "Profile", href: profileHref, icon: UserRound }];
  return <nav aria-label="Primary mobile navigation" className="fixed inset-x-0 bottom-0 z-[9000] border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur md:hidden"><div className="grid min-h-16 grid-cols-5">{items.map(({ label, href, icon: Icon }) => { const active = href === "/" ? pathname === "/" : pathname?.startsWith(href.split("?")[0]); return <Link key={label} href={href} aria-current={active ? "page" : undefined} className={`flex min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-[clamp(9px,2.75vw,11px)] font-bold leading-none ${active ? "bg-orange-50/70 text-orange-600" : "text-slate-500"}`}><Icon aria-hidden="true" size={20} strokeWidth={active ? 2.6 : 2} /><span className="max-w-full truncate">{label}</span></Link>; })}</div></nav>;
}
