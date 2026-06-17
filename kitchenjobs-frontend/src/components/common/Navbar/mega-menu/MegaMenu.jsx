"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";

export default function MegaMenu({
  title,
  menuData,
  rightTitle,
  rightKey,
  browseText,
  browseHref,
  leftWidth = "w-[280px]",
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
      className="relative  group"
      onMouseEnter={openMenu}
      onMouseLeave={closeMenu}
    >
     <div
  className="flex items-center gap-1 cursor-pointer text-[15px] font-medium text-gray-700 hover:text-[#F97316] transition-colors"
  onClick={() => router.push("/internships")}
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
        <div
          className="
            absolute
            left-1/2
            -translate-x-1/3
            top-full
            mt-2
            flex
            w-[90vw]
            max-w-[900px]
            bg-white/95
            backdrop-blur-xl
            rounded-3xl
            shadow-2xl
            border
            border-orange-100
            overflow-hidden
            z-50
          "
        >
          <div className={`${leftWidth} bg-orange-50 p-5`}>
            {Object.entries(menuData).map(([key, category]) => {
              const Icon = category.icon;

              return (
                <div
                  key={key}
                  onMouseEnter={() => setActiveCategory(key)}
                  className={`
                    flex
                    items-center
                    gap-3
                    p-4
                    rounded-2xl
                    cursor-pointer
                    transition

                    ${
                      activeCategory === key
                        ? "bg-white shadow-md text-[#F97316]"
                        : "hover:bg-white"
                    }
                  `}
                >
                  {Icon && (
                    <Icon
                      size={18}
                      strokeWidth={2}
                      className="shrink-0"
                    />
                  )}

                  <span>{category.label}</span>
                </div>
              );
            })}
          </div>

          <div className="flex-1 p-8">
            <h3 className="text-lg heading-font font-semibold mb-5">
              {rightTitle}
            </h3>

            <div className="grid grid-cols-2 gap-3">
              {menuData[activeCategory][rightKey].map((item) => {
                const isString = typeof item === "string";
                const label = isString ? item : item.label;
                const href = isString ? "#" : item.href;
                const Icon = isString ? null : item.icon;

                return (
                  <Link
                    key={label}
                    href={href}
                    className="
                      flex
                      items-center
                      gap-3
                      p-3
                      rounded-xl
                      hover:bg-orange-50
                      transition
                      text-sm body-font font-medium text-gray-700
                    "
                  >
                    {Icon && (
                      <Icon
                        size={18}
                        className="text-orange-500 shrink-0"
                      />
                    )}

                    <span>{label}</span>
                  </Link>
                );
              })}
            </div>

            <div className="mt-6 pt-6 border-t">
              <Link
                href={browseHref}
                className="
                  text-[#F97316]
                  font-semibold
                "
              >
                {browseText} →
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}