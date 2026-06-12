"use client";

import { ArrowRight, ChevronDown } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
export default function RecruiterMegaMenu({
  title,
  promoTitle,
  promoText,
  promoCta,
  promoHref,
  menuData,
  leftTitle,
  rightTitle,
}) {
  const section = menuData ? Object.values(menuData)[0] : null;

  if (!section) return null;

  return (
    <div className="group relative">
      <button
        className="
          flex
          items-center
          gap-1

          text-[15px]
          font-semibold

          text-gray-700

          transition
          hover:text-[#F97316]
        "
      >
        {title}
        <ChevronDown size={16} />
      </button>

      <div
        className="
          invisible
          absolute
          left-1/2
          top-full

          z-[999]

          mt-5

          w-[850px]

          -translate-x-1/2

          rounded-[30px]

          border
          border-orange-100

          bg-white

          opacity-0

          shadow-[0_30px_80px_rgba(0,0,0,0.08)]

          transition-all
          duration-200

          group-hover:visible
          group-hover:opacity-100
        "
      >
        <div className="grid grid-cols-[280px_1fr_280px]">
          {/* Left Promo */}

          <div
            className="
              relative

              overflow-hidden

              rounded-l-[30px]

              border-r
              border-orange-100

              bg-gradient-to-b
              from-orange-50
              to-white

              p-7
            "
          >
            <h3 className="text-[34px] font-bold leading-tight text-[#1F2937]">
              {promoTitle}
            </h3>

            <p className="mt-4 text-sm leading-6 text-gray-500">
              {promoText}
            </p>

            <Link
              href={promoHref}
              className="
                mt-5
                inline-flex

                items-center
                gap-2

                text-sm
                font-bold

                text-[#F97316]
              "
            >
              {promoCta}
              <ArrowRight size={15} />
            </Link>

            <div className="mt-8">
              <Image
                src="/images/recruiter-mega-menu.png"
                alt="Recruiters"
                width={260}
                height={220}
                className="h-auto w-full object-contain"
              />
            </div>
          </div>

          {/* Center */}

          <div className="p-7">
            <p className="mb-6 text-xs font-bold uppercase tracking-wider text-gray-400">
              {leftTitle}
            </p>

            <div className="space-y-5">
              {section.items.map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="block"
                  >
                    <div className="flex gap-3">
                      {Icon && (
                        <Icon
                          size={18}
                          className="mt-1 text-[#F97316]"
                        />
                      )}

                      <div>
                        <h4 className="font-bold text-[#1F2937]">
                          {item.label}
                        </h4>

                        <p className="mt-1 text-sm text-gray-500">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Right */}

          <div className="border-l border-orange-100 p-7">
            <p className="mb-6 text-xs font-bold uppercase tracking-wider text-gray-400">
              {rightTitle}
            </p>

            <div className="space-y-5">
              {section.featured.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="
                    block

                    font-bold

                    text-[#1F2937]

                    transition
                    hover:text-[#F97316]
                  "
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}