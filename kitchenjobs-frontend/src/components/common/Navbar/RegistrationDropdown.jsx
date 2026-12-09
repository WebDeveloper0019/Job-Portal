"use client";

import Link from "next/link";
import { BriefcaseBusiness, ChevronDown, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useLanguage } from "@/i18n/useLanguage";

export default function RegistrationDropdown() {
  const { localeHref, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative hidden xl:block">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((current) => !current)}
        className="flex items-center justify-center gap-1.5 rounded-xl border border-orange-200 px-5 py-2.5 font-medium text-gray-800 transition hover:bg-orange-50"
      >
        {t("register")}
        <ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open ? (
        <div role="menu" className="absolute right-0 top-full z-[1000] mt-2 w-80 overflow-hidden rounded-2xl border border-orange-100 bg-white p-2 shadow-xl">
          <Link
            role="menuitem"
            href={localeHref("/register")}
            onClick={() => setOpen(false)}
            className="flex gap-3 rounded-xl p-3 transition hover:bg-orange-50 focus:bg-orange-50 focus:outline-none"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-100 text-orange-600"><UserRound size={20} /></span>
            <span><strong className="block text-sm text-gray-950">{t("lookingForJob")}</strong><span className="mt-0.5 block text-xs leading-5 text-gray-500">{t("candidateRegistrationHelp")}</span></span>
          </Link>
          <Link
            role="menuitem"
            href="/recruiter/register"
            onClick={() => setOpen(false)}
            className="flex gap-3 rounded-xl p-3 transition hover:bg-orange-50 focus:bg-orange-50 focus:outline-none"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-700"><BriefcaseBusiness size={20} /></span>
            <span><strong className="block text-sm text-gray-950">{t("hiringStaff")}</strong><span className="mt-0.5 block text-xs leading-5 text-gray-500">{t("recruiterRegistrationHelp")}</span></span>
          </Link>
        </div>
      ) : null}
    </div>
  );
}
