"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Globe2, Volume2, X } from "lucide-react";
import { usePathname } from "next/navigation";

import {
  LANGUAGE_OPTIONS,
  useLanguage,
} from "@/i18n/useLanguage";
import {
  CANDIDATE_LOCALE_STORAGE_KEY,
  candidateDocumentLanguage,
  stripExperienceLocale,
} from "@/lib/candidateLocale";
import { liveLocales, localeRegistry, defaultLocale } from "@/i18n/localeRegistry";

const isExcludedArea = (pathname) =>
  /^\/(?:recruiter|kj-ops-access|kj-ops-console|privacy-policy|terms-conditions|cookie-policy|fraud-alert|help-center)(?:\/|$)/.test(stripExperienceLocale(pathname));

export default function FirstVisitLanguageDialog() {
  const pathname = usePathname();
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(language);
  const [suggested, setSuggested] = useState("en");
  const continueRef = useRef(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    if (isExcludedArea(pathname)) return;

    const savedLanguage = window.localStorage.getItem(CANDIDATE_LOCALE_STORAGE_KEY);
    const requiresConfirmation = document.cookie
      .split(";")
      .map((part) => part.trim())
      .some((part) => part === "kj_locale_confirmation_required=1");

    const suggestedLocale = String(window.navigator.language || defaultLocale).toLowerCase().split("-")[0];
    const browserLanguage = liveLocales.includes(suggestedLocale) ? suggestedLocale : defaultLocale;
    if (!requiresConfirmation && LANGUAGE_OPTIONS.some((option) => option.value === savedLanguage)) return;
    const timer = window.setTimeout(() => {
      setSuggested(browserLanguage);
      setSelected(language);
      setOpen(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [pathname, language]);

  useEffect(() => {
    const confirm = () => { if (!isExcludedArea(pathname)) setOpen(true); };
    window.addEventListener("kitchenjobs:confirm-language", confirm);
    return () => window.removeEventListener("kitchenjobs:confirm-language", confirm);
  }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => continueRef.current?.focus(), 50);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = previousOverflow;
      window.speechSynthesis?.cancel();
      previousFocus?.focus?.();
    };
  }, [open]);

  const selectedOption = useMemo(
    () => LANGUAGE_OPTIONS.find((option) => option.value === selected),
    [selected]
  );

  const finish = (nextLanguage = selected) => {
    document.cookie = "kj_locale_confirmation_required=; Path=/; Max-Age=0; SameSite=Lax";
    setLanguage(nextLanguage);
    setOpen(false);
  };

  const speak = () => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(localeRegistry[selected].nativeLabel);
    utterance.lang = candidateDocumentLanguage(selected);
    window.speechSynthesis.speak(utterance);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[10050] flex items-center justify-center overflow-y-auto bg-slate-950/55 p-4 backdrop-blur-[2px] sm:p-6"
      role="presentation"
      onKeyDown={(event) => {
        if (event.key === "Escape") finish(language);
        if (event.key === "Tab") {
          const controls = [...dialogRef.current.querySelectorAll('button:not(:disabled), input:not(:disabled), a[href]')];
          const first = controls[0];
          const last = controls.at(-1);
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        }
      }}
    >
      <section
        ref={dialogRef}
        aria-describedby="language-dialog-help"
        aria-labelledby="language-dialog-title"
        aria-modal="true"
        className="my-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-md flex-col overflow-hidden rounded-[22px] border border-orange-100 bg-white shadow-2xl sm:max-h-[min(640px,calc(100dvh-3rem))]"
        role="dialog"
      >
        <div className="flex items-start gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-orange-50 text-[#F97316]">
            <Globe2 aria-hidden="true" className="h-6 w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="language-dialog-title" className="text-xl font-extrabold text-slate-950 sm:text-2xl">
              {t("chooseLanguage")}
            </h2>
            <p id="language-dialog-help" className="mt-1 text-sm leading-5 text-slate-600">
              {t("chooseLanguageHelp")}
            </p>
          </div>
          <button
            aria-label={t("close")}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            onClick={() => finish(language)}
            type="button"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
          <div className="grid grid-cols-2 gap-2">
            {LANGUAGE_OPTIONS.map((option) => {
              const active = selected === option.value;
              return (
                <button
                  aria-pressed={active}
                  className={`relative min-h-14 rounded-2xl border px-3 py-2.5 text-left text-base font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                    active
                      ? "border-orange-500 bg-orange-50 text-orange-700"
                      : "border-slate-200 bg-white text-slate-800 hover:border-orange-200"
                  }`}
                  key={option.value}
                  onClick={() => setSelected(option.value)}
                  type="button"
                >
                  <span className="block pr-5">{option.label}</span>
                  {option.value === suggested ? (
                    <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      {t("suggested")}
                    </span>
                  ) : null}
                  {active ? <Check aria-hidden="true" className="absolute right-2.5 top-2.5 h-4 w-4" /> : null}
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-slate-100 bg-slate-50 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">
          <div className="flex gap-2">
            <button
              aria-label={t("hearLanguage")}
              className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-orange-200 bg-white text-[#F97316] transition hover:bg-orange-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
              onClick={speak}
              type="button"
            >
              <Volume2 aria-hidden="true" className="h-5 w-5" />
            </button>
            <button
              className="min-h-12 flex-1 rounded-xl bg-[#F97316] px-4 py-3 text-sm font-extrabold text-white shadow-lg shadow-orange-100 transition hover:bg-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
              onClick={() => finish(selected)}
              ref={continueRef}
              type="button"
            >
              {t("continueInLanguage")} · {selectedOption?.label}
            </button>
          </div>
          <p className="mt-2 text-center text-xs font-medium text-slate-500">{t("changeAnytime")}</p>
        </div>
      </section>
    </div>
  );
}
