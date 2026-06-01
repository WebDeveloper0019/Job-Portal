"use client";

import Logo from "./Logo";
import DesktopNav from "./DesktopNav";
import MobileNav from "./MobileNav";

export default function Navbar() {
  return (
    <header
      className="
        sticky
        top-0
        z-[100]
        border-b
        border-orange-100
        bg-white/80
        backdrop-blur-xl
      "
    >
      <div
        className="
          max-w-7xl
          mx-auto
          px-4
          sm:px-6
          lg:px-8
        "
      >
        <div
          className="
            h-20
            flex
            items-center
            justify-between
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