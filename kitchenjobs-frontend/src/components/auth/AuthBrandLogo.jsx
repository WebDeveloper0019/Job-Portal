"use client";

import Image from "next/image";
import Link from "next/link";

export default function AuthBrandLogo() {
  return (
    <Link
      href="/"
      className="group inline-flex items-center justify-center rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-100"
      aria-label="KitchenJobs home"
    >
      <Image
        src="/images/logo/kitchenjobs-logo.svg"
        alt="KitchenJobs.in"
        width={210}
        height={58}
        priority
        className="h-14 w-auto object-contain transition duration-300 group-hover:scale-[1.02]"
      />
    </Link>
  );
}
