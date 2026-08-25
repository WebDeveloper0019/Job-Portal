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
  return <nav aria-label="Primary mobile navigation" className="fixed inset-x-0 bottom-0 z-[9000] border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur md:hidden"><div className="grid grid-cols-5">{items.map(({ label, href, icon: Icon }) => { const active = href === "/" ? pathname === "/" : pathname?.startsWith(href.split("?")[0]); return <Link key={label} href={href} aria-current={active ? "page" : undefined} className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[11px] font-bold ${active ? "text-orange-600" : "text-slate-500"}`}><Icon size={21} strokeWidth={active ? 2.6 : 2} /><span>{label}</span></Link>; })}</div></nav>;
}
