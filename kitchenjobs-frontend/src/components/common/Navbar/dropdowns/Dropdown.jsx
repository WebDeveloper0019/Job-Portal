"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useRef, useState } from "react";

export default function Dropdown({
  title,
  links = [],
  width = "w-64",
}) {
  const [open, setOpen] = useState(false);
  const closeTimer = useRef(null);

  const handleMouseEnter = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }

    setOpen(true);
  };

  const handleMouseLeave = () => {
    closeTimer.current = setTimeout(() => {
      setOpen(false);
    }, 150);
  };

  return (
    <div
      className="relative group"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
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
          className={`transition-transform duration-300 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <>
          <div className="absolute left-0 top-full h-3 w-full" />

          <div
            className={`
              absolute top-full left-0 mt-2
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
        </>
      )}
    </div>
  );
}