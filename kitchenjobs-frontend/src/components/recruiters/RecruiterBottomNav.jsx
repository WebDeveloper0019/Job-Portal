"use client";

import Link from "next/link";
import { BriefcaseBusiness, CreditCard, Home, MessageSquare, Settings } from "lucide-react";
import { usePathname } from "next/navigation";
import { useAppSelector } from "@/redux/hooks";

const items = [
  { label: "Home", href: "/recruiter/dashboard", icon: Home },
  { label: "Post", href: "/recruiter/jobs/new", icon: BriefcaseBusiness },
  { label: "Messages", href: "/recruiter/messages", icon: MessageSquare },
  { label: "Plans", href: "/recruiter/billing", icon: CreditCard },
  { label: "Settings", href: "/recruiter/settings", icon: Settings },
];

export default function RecruiterBottomNav({ initialUser }) {
  const pathname = usePathname();
  const { hasHydrated, user } = useAppSelector((state) => state.auth);
  const effectiveUser = hasHydrated ? user : initialUser;
  if (effectiveUser?.role !== "recruiter" || effectiveUser?.onboarding?.completed !== true) return null;

  return (
    <nav aria-label="Recruiter navigation" className="fixed inset-x-0 bottom-0 z-[9000] border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur lg:hidden">
      <div className="grid min-h-16 grid-cols-5">
        {items.map(({ label, href, icon: Icon }) => {
          const active = pathname === href || (href !== "/recruiter/dashboard" && pathname.startsWith(`${href}/`));
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex min-w-0 flex-col items-center justify-center gap-1 px-1 text-[clamp(10px,2.8vw,12px)] font-bold leading-none ${active ? "bg-orange-50/70 text-orange-600" : "text-slate-500"}`}>
              <Icon aria-hidden="true" size={21} strokeWidth={active ? 2.6 : 2} />
              <span className="max-w-full truncate">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
