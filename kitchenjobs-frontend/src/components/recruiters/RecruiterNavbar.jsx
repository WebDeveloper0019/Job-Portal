"use client";



import Logo from "../common/Navbar/Logo";
import MobileNav from "../common/Navbar/MobileNav";
import RecruiterHeader from "./RecruiterHeader";

export default function RecruiterNavbar() {
  return (
    <header
      className="
        sticky top-0 z-[100]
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
           flex h-20 min-w-0 items-center justify-between overflow-visible
          "
        >
          {/* Logo */}

          <Logo />

          {/* Desktop */}

          <RecruiterHeader />

          <MobileNav />
        </div>
      </div>
    </header>
  );
}
