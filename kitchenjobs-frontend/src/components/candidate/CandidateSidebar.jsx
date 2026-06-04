"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  UserRound,
  BriefcaseBusiness,
  Bookmark,
  FileText,
  Settings,
  LogOut,
  ChefHat,
} from "lucide-react";

const menuItems = [
  {
    name: "Dashboard",
    href: "/candidate/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "My Profile",
    href: "/candidate/profile",
    icon: UserRound,
  },
  {
    name: "Applications",
    href: "/candidate/applications",
    icon: BriefcaseBusiness,
  },
  {
    name: "Saved Jobs",
    href: "/candidate/saved-jobs",
    icon: Bookmark,
  },
  {
    name: "Resume",
    href: "/candidate/resume",
    icon: FileText,
  },
  {
    name: "Settings",
    href: "/candidate/settings",
    icon: Settings,
  },
];

export default function CandidateSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-[280px] border-r border-orange-100 bg-white px-5 py-6 shadow-sm lg:flex lg:flex-col">
      <Link href="/" className="mb-8 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F97316] to-[#EA580C] text-white shadow-lg shadow-orange-200">
          <ChefHat size={23} strokeWidth={2.2} />
        </div>

        <div className="leading-tight">
          <h2 className="text-xl font-bold tracking-tight text-[#1F2937]">
            KitchenJobs<span className="text-[#F97316]">.in</span>
          </h2>
          <p className="text-xs font-medium text-gray-500">
            Candidate Panel
          </p>
        </div>
      </Link>

      <nav className="flex flex-1 flex-col gap-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`
                flex
                items-center
                gap-3
                rounded-xl
                px-4
                py-3
                text-sm
                font-medium
                transition-all
                duration-300

                ${
                  isActive
                    ? "bg-orange-50 text-[#F97316] shadow-sm"
                    : "text-gray-600 hover:bg-orange-50 hover:text-[#F97316]"
                }
              `}
            >
              <Icon size={18} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <button className="mt-6 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-600 transition-all duration-300 hover:bg-red-50 hover:text-red-600">
        <LogOut size={18} />
        Logout
      </button>
    </aside>
  );
}