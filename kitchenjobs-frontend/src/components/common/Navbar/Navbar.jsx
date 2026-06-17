"use client";

import Logo from "./Logo";
import DesktopNav from "./DesktopNav";
import MobileNav from "./MobileNav";

export default function Navbar() {
  return (
    <header
      className="
        sticky top-0 z-[9999]
        w-full
        border-b border-orange-100
        bg-white/80 backdrop-blur-xl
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
           flex h-20 items-center justify-between overflow-visible
          "
        >
          {/* Logo */}

          <Logo />

          {/* Desktop */}

          <DesktopNav />

          {/* Mobile */}

          <MobileNav />
        </div>
      </div>
    </header>
  );
}