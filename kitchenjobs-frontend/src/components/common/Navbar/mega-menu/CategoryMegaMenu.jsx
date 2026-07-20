"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

export default function CategoryMegaMenu({
  title,
  menuData,
  rightTitle = "Popular Roles",
  rightKey = "featured",
  browseText = "Browse All",
  browseHref = "/",
  secondaryText,
  secondaryHref,
  leftWidth = "w-[240px]",
}) {
   const router = useRouter();
  const [open, setOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState(
    Object.keys(menuData)[0]
  );

  const closeTimer = useRef(null);

  const openMenu = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }

    setOpen(true);
  };

  const closeMenu = () => {
    closeTimer.current = setTimeout(() => {
      setOpen(false);
      closeTimer.current = null;
    }, 150);
  };

  return (
    <div
      className="relative group"
      onMouseEnter={openMenu}
      onMouseLeave={closeMenu}
    >
     <div
  className="flex items-center gap-1 cursor-pointer text-[15px] font-medium text-gray-700 hover:text-[#F97316] transition-colors"
  onClick={() => router.push("/jobs")}
>
  {title}

  <ChevronDown
    size={16}
    className={`transition-transform duration-300 ${
      open ? "rotate-180" : ""
    }`}
  />
</div>

      {open && (
        <div className="absolute left-1/2 -translate-x-1/3 top-full mt-2 flex w-[82vw] max-w-[760px] bg-white rounded-2xl shadow-[0_18px_45px_rgba(15,23,42,0.14)] border border-orange-100 overflow-hidden z-[999]">
          <div className={`${leftWidth} bg-orange-50 p-3`}>
            {Object.entries(menuData).map(([key, category]) => {
              const Icon = category.icon;

              return (
                <div
                  key={key}
                  onMouseEnter={() => setActiveCategory(key)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${
                    activeCategory === key
                      ? "bg-white shadow-sm text-[#F97316]"
                      : "hover:bg-white"
                  }`}
                >
                  {Icon && (
                    <Icon
                      size={18}
                      strokeWidth={2}
                      className="shrink-0"
                    />
                  )}

                  <span className="font-medium">
                    {category.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex-1 p-5">
            <h3 className="text-base font-semibold mb-3">
              {rightTitle}
            </h3>

            <div className="grid grid-cols-2 gap-2">
              {menuData[activeCategory][rightKey].map((item) => {
                const label = item.label;
                const href =
                  /^\/jobs\/[^/]+$/.test(item.href || "") &&
                  !item.href.endsWith("-jobs")
                    ? `${item.href}-jobs`
                    : item.href;
                const RoleIcon = item.icon;

                return (
                  <Link
                    key={label}
                    href={href}
                    className="flex cursor-pointer items-center text-sm body-font font-medium text-gray-700 gap-2.5 px-3 py-2.5 rounded-xl hover:bg-orange-50 transition"
                  >
                    {RoleIcon && (
                      <RoleIcon
                        size={18}
                        className="text-orange-500 shrink-0"
                      />
                    )}

                    <span>{label}</span>
                  </Link>
                );
              })}
            </div>

            <div className="mt-4 pt-4 border-t flex items-center justify-between">
              <Link
                href={browseHref}
                className="text-[#F97316] cursor-pointer font-semibold"
              >
                {browseText} →
              </Link>

              {secondaryText && secondaryHref && (
                <Link
                  href={secondaryHref}
                  className="text-sm text-gray-500 cursor-pointer hover:text-gray-700"
                >
                  {secondaryText}
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
