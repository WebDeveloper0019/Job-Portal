"use client";

import Logo from "./Logo";
import DesktopNav from "./DesktopNav";
import MobileNav from "./MobileNav";
import MobileBottomNav from "./MobileBottomNav";
import Link from "next/link";
import { UserRound } from "lucide-react";

export default function Navbar() {
  return (
    <header
      className="
        sticky top-0 z-[9999]
        w-full
        border-b border-orange-100
        bg-white/95
        overflow-visible
      "
    >
      <div
        className="
          mx-auto max-w-7xl px-4 pt-[env(safe-area-inset-top)] sm:px-6 lg:px-8 overflow-visible
        "
      >
        <div
          className="
           flex min-h-16 items-center justify-between gap-3 overflow-visible lg:min-h-20
          "
        >
          {/* Logo */}

          <Logo />

          {/* Desktop */}

          <DesktopNav />

          {/* Mobile */}

          <div className="flex items-center gap-2 lg:hidden">
            <MobileNav />
            <Link href="/login" aria-label="Open profile or login" className="grid h-11 w-11 place-items-center rounded-xl bg-orange-50 text-orange-600 md:hidden"><UserRound size={22} /></Link>
          </div>
        </div>
      </div>
      <MobileBottomNav />
    </header>
  );
}
