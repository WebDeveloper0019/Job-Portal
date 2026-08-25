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
        bg-white
        overflow-visible
      "
    >
      <div
        className="
          mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 overflow-visible
        "
      >
        <div
          className="
           flex h-16 items-center justify-between overflow-visible lg:h-20
          "
        >
          {/* Logo */}

          <Logo />

          {/* Desktop */}

          <DesktopNav />

          {/* Mobile */}

          <div className="hidden md:block lg:hidden"><MobileNav /></div>
          <Link href="/login" aria-label="Open profile or login" className="grid h-11 w-11 place-items-center rounded-xl bg-orange-50 text-orange-600 md:hidden"><UserRound size={22} /></Link>
        </div>
      </div>
      <MobileBottomNav />
    </header>
  );
}
