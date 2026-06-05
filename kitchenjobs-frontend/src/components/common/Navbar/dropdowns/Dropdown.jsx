"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";

export default function Dropdown({
  title,
  links = [],
  width = "w-64",
}) {
  return (
    <div className="relative group">
      <button
        type="button"
        className=" cursor-pointer
          flex items-center gap-1
          text-[15px] font-medium
          text-gray-700 hover:text-[#F97316]
          transition-colors
        "
      >
        {title}

        <ChevronDown
          size={16}
          className="transition-transform duration-300 group-hover:rotate-180"
        />
      </button>

      <div
        className={`
          absolute top-full left-0 mt-2
          hidden group-hover:block
          ${width}
          bg-white/80 backdrop-blur-2xl
          rounded-2xl border border-orange-100
          shadow-xl overflow-hidden z-[999]
        `}
      >
        <div className="p-2">
          {links.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className="
                block rounded-xl px-4 py-3
                text-sm body-font font-medium text-gray-700
                hover:bg-orange-50 hover:text-[#F97316]
                transition
              "
            >
              {item.name}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}