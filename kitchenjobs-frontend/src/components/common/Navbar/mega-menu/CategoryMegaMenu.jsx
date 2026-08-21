"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";
import { translateOpportunityText } from "@/lib/opportunityTranslation";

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
  const { language, localeHref } = useCandidateLanguage();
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
      <Link
        href={localeHref("/jobs")}
        aria-expanded={open}
        aria-haspopup="true"
        onFocus={openMenu}
        className="flex items-center gap-1 text-[15px] font-medium text-gray-700 transition-colors hover:text-[#F97316]"
      >
        {title}

        <ChevronDown
          size={16}
          className={`transition-transform duration-300 ${
            open ? "rotate-180" : ""
          }`}
        />
      </Link>

      {open && (
        <div className="absolute left-1/2 top-full z-[999] mt-2 flex w-[720px] max-w-[calc(100vw-2rem)] -translate-x-1/3 overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-[0_18px_45px_rgba(15,23,42,0.12)]">
          <div className={`${leftWidth} shrink-0 border-r border-orange-100 bg-orange-50/70 p-2.5`}>
            {Object.entries(menuData).map(([key, category]) => {
              const Icon = category.icon;

              return (
                <button
                  type="button"
                  key={key}
                  onMouseEnter={() => setActiveCategory(key)}
                  onFocus={() => setActiveCategory(key)}
                  aria-pressed={activeCategory === key}
                  className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    activeCategory === key
                      ? "border-orange-100 bg-white text-[#F97316]"
                      : "border-transparent text-slate-700 hover:bg-white/80"
                  }`}
                >
                  {Icon && (
                    <Icon
                      size={18}
                      strokeWidth={2}
                      className="shrink-0"
                    />
                  )}

                  <span className="whitespace-nowrap leading-5">
                    {translateOpportunityText(category.label, language)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="min-w-0 flex-1 p-5">
            <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-900">
              {rightTitle}
            </h3>

            <div className="grid grid-cols-2 gap-x-3 gap-y-1">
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
                    href={localeHref(href)}
                    className="body-font flex min-w-0 items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-orange-50 hover:text-orange-700"
                  >
                    {RoleIcon && (
                      <RoleIcon
                        size={18}
                        className="text-orange-500 shrink-0"
                      />
                    )}

                    <span className="truncate">
                      {translateOpportunityText(label, language)}
                    </span>
                  </Link>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between gap-4 border-t border-slate-100 pt-3">
              <Link
                href={localeHref(browseHref)}
                className="text-sm font-semibold text-[#F97316] hover:text-orange-700"
              >
                {browseText} →
              </Link>

              {secondaryText && secondaryHref && (
                <Link
                  href={localeHref(secondaryHref)}
                  className="text-sm text-gray-500 hover:text-gray-700"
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
