"use client";

import { ArrowRight, ChevronDown, Sparkles } from "lucide-react";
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

  const items = section.items || [];
  const featured = section.featured || [];

  return (
    <div className="group relative">
      <button
        type="button"
        className="flex items-center gap-1 text-[15px] font-semibold text-gray-700 transition hover:text-[#F97316]"
      >
        {title}
        <ChevronDown
          size={16}
          className="transition duration-200 group-hover:rotate-180"
        />
      </button>

      <div className="invisible absolute left-1/2 top-full z-[999] mt-4 w-[min(860px,92vw)] -translate-x-1/2 translate-y-2 rounded-[24px] border border-orange-100 bg-white opacity-0 shadow-[0_24px_70px_rgba(15,23,42,0.12)] transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
        <div className="grid min-w-0 grid-cols-[260px_minmax(0,1fr)_220px] overflow-hidden rounded-[24px]">
          <div className="relative overflow-hidden border-r border-orange-100 bg-gradient-to-br from-orange-50 via-white to-amber-50 p-5">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-orange-100 bg-white px-3 py-1.5 text-xs font-bold text-[#F97316] shadow-sm">
              <Sparkles size={14} />
              Recruiter tools
            </div>

            <h3 className="text-2xl font-bold leading-tight text-[#1F2937]">
              {promoTitle}
            </h3>

            <p className="mt-4 text-sm leading-6 text-gray-500">
              {promoText}
            </p>

            <Link
              href={promoHref}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600"
            >
              {promoCta}
              <ArrowRight size={16} />
            </Link>

            <div className="mt-5 rounded-2xl bg-white/70 p-3">
              <Image
                src="/images/recruiter-illustration.webp"
                alt="Recruiter reviewing hospitality candidates"
                width={720}
                height={480}
                className="h-auto w-full object-contain"
              />
            </div>
          </div>

          <div className="min-w-0 p-5">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                {leftTitle}
              </p>
              <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-[#F97316]">
                Popular
              </span>
            </div>

            <div className="grid gap-2">
              {items.map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="group/item rounded-2xl p-3 transition hover:bg-orange-50"
                  >
                    <div className="flex gap-3">
                      {Icon && (
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-100 text-[#F97316] transition group-hover/item:bg-[#F97316] group-hover/item:text-white">
                          <Icon size={18} />
                        </span>
                      )}

                      <div className="min-w-0">
                        <h4 className="font-bold text-[#1F2937] transition group-hover/item:text-[#F97316]">
                          {item.label}
                        </h4>

                        <p className="mt-1 line-clamp-2 text-sm leading-5 text-gray-500">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="border-l border-orange-100 bg-gray-50/50 p-5">
            <p className="mb-4 text-xs font-bold uppercase tracking-wider text-gray-400">
              {rightTitle}
            </p>

            <div className="space-y-2">
              {featured.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-bold text-[#1F2937] transition hover:bg-white hover:text-[#F97316] hover:shadow-sm"
                >
                  <span>{item.label}</span>
                  <ArrowRight
                    size={15}
                    className="opacity-0 transition group-hover:opacity-100"
                  />
                </Link>
              ))}
            </div>

            <div className="mt-7 rounded-2xl border border-orange-100 bg-white p-4">
              <p className="text-sm font-bold text-gray-900">
                Need help choosing?
              </p>
              <p className="mt-1 text-xs leading-5 text-gray-500">
                Compare hiring plans and pick the right setup for your team.
              </p>

              <Link
                href="/contact"
                className="mt-4 inline-flex text-sm font-bold text-[#F97316]"
              >
                Talk to sales
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
