"use client";



import Logo from "../common/Navbar/Logo";
import RecruiterHeader from "./RecruiterHeader";

export default function RecruiterNavbar() {
  return (
    <header
      className="
        sticky top-0 z-[100]
        w-full
        border-b border-orange-100
        bg-white/80 backdrop-blur-xl
        overflow-visible
      "
    >
      <div
        className="
          mx-auto max-w-[1536px] max-w-7xl px-4 sm:px-6 lg:px-8 overflow-visible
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

          <RecruiterHeader />

          {/* Mobile */}

          {/* <MobileNav /> */}
        </div>
      </div>
    </header>
  );
}