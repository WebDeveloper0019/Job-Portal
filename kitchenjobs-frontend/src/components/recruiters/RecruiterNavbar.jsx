"use client";



import Logo from "../common/Navbar/Logo";
import RecruiterHeader from "./RecruiterHeader";
import RecruiterMobileNav from "./RecruiterMobileNav";

export default function RecruiterNavbar({ initialUser }) {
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
          mx-auto max-w-7xl px-4 pt-[env(safe-area-inset-top)] sm:px-6 lg:px-8 overflow-visible
        "
      >
        <div
          className="
           flex min-h-16 min-w-0 items-center justify-between gap-3 overflow-visible lg:min-h-20
          "
        >
          {/* Logo */}

          <Logo />

          {/* Desktop */}

          <RecruiterHeader initialUser={initialUser} />

          <RecruiterMobileNav initialUser={initialUser} />
        </div>
      </div>
    </header>
  );
}
