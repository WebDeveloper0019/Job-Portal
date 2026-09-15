"use client";

import { useCallback, useEffect, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createFormatter, useLocale, useNow, useTranslations } from "next-intl";
import { useAppSelector } from "@/redux/hooks";
import { apiFetch } from "@/lib/apiClient";
import LanguageMenu from "@/components/localization/LanguageMenu";
import { getLocaleConfig, liveLocales, localeRegistry, normalizeLocale } from "./localeRegistry";
import { CANDIDATE_LOCALE_COOKIE, CANDIDATE_LOCALE_STORAGE_KEY, getCandidateLocaleFromPathname, localizeExperiencePath } from "@/lib/candidateLocale";

export const LANGUAGE_OPTIONS = liveLocales.map((value) => ({value, label:localeRegistry[value].nativeLabel}));
const readChoice = () => {
  try { return window.localStorage.getItem(CANDIDATE_LOCALE_STORAGE_KEY); } catch { return null; }
};
const PENDING_LOCALE_KEY = "kj_pending_locale";
const REFRESHED_LOCALE_KEY = "kj_refreshed_locale";
const warnSync = () => console.warn("[i18n] Account language synchronization unavailable; local choice is preserved.");

// Translation state belongs exclusively to next-intl. This hook only adds the
// application's URL/persistence helpers; it has no second context or catalogue.
export function useLanguage() {
  const language = normalizeLocale(useLocale());
  const t = useTranslations("ui");
  const now = useNow();
  const pathname = usePathname();
  const router = useRouter();
  const user = useAppSelector((state) => state.auth.user);
  const formatter = useMemo(() => createFormatter({locale:getLocaleConfig(language).tag, timeZone:"Asia/Kolkata", now,
    formats:{dateTime:{short:{year:"numeric",month:"short",day:"numeric"}}}}), [language, now]);
  const localeHref = useCallback((path) => localizeExperiencePath(path, language), [language]);
  const setLanguage = useCallback((value) => {
    const locale = normalizeLocale(value);
    try { window.localStorage.setItem(CANDIDATE_LOCALE_STORAGE_KEY, locale); } catch { /* Cookies still preserve the choice. */ }
    document.cookie = `${CANDIDATE_LOCALE_COOKIE}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;
    document.cookie = `kj_locale_explicit=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;
    document.cookie = "kj_locale_confirmation_required=; Path=/; Max-Age=0; SameSite=Lax";
    // Choosing the already-active locale is still an explicit choice. Persist it
    // before returning so the first-visit dialog does not reopen on later visits.
    if (locale === language) return;
    if (user?.role === "candidate") apiFetch("/candidate/settings", {method:"PATCH",body:JSON.stringify({uiLanguage:locale})})
      .then((response) => { if (!response.ok) warnSync(); }).catch(warnSync);
    const current = `${pathname}${window.location.search}${window.location.hash}`;
    const destination = localizeExperiencePath(current, locale);
    document.documentElement.dataset.localeSwitching = "true";
    try {
      window.sessionStorage.setItem(PENDING_LOCALE_KEY, locale);
      window.sessionStorage.removeItem(REFRESHED_LOCALE_KEY);
    } catch { /* Navigation still works when storage is unavailable. */ }
    window.setTimeout(() => delete document.documentElement.dataset.localeSwitching, 2500);
    if (destination !== current) router.replace(destination, { scroll: false });
    else router.refresh();
  }, [language, pathname, router, user]);
  return {language, localeTag:getLocaleConfig(language).tag, t, localeHref, setLanguage,
    formatDate:(value, style="short") => formatter.dateTime(new Date(value), style),
    formatNumber:(value, options) => formatter.number(value, options),
    formatCurrency:(value) => formatter.number(value,{style:"currency",currency:"INR",maximumFractionDigits:0}),
    formatRelativeTime:(value, unit) => formatter.relativeTime(value, unit)};
}

// Mounted once per locale-bound shell, never once per translated component.
export function LanguagePersistence() {
  const language = normalizeLocale(useLocale());
  const pathname = usePathname();
  const router = useRouter();
  const user = useAppSelector((state) => state.auth.user);
  useEffect(() => {
    let pending;
    let refreshed;
    try {
      pending = window.sessionStorage.getItem(PENDING_LOCALE_KEY);
      refreshed = window.sessionStorage.getItem(REFRESHED_LOCALE_KEY);
    } catch { return; }
    if (!pending || getCandidateLocaleFromPathname(pathname) !== pending) return;
    if (language === pending) {
      window.sessionStorage.removeItem(PENDING_LOCALE_KEY);
      window.sessionStorage.removeItem(REFRESHED_LOCALE_KEY);
      delete document.documentElement.dataset.localeSwitching;
      return;
    }
    // A client route can update before Next.js replaces the server message tree.
    // Refresh exactly once after the destination pathname is active so the new
    // next-intl catalogue is fetched without a browser reload.
    if (refreshed !== pending) {
      window.sessionStorage.setItem(REFRESHED_LOCALE_KEY, pending);
      router.refresh();
    }
  }, [language, pathname, router]);
  useEffect(() => {
    const config = getLocaleConfig(language);
    document.documentElement.lang = config.tag;
    document.documentElement.dir = config.direction;
    let pending;
    try { pending = window.sessionStorage.getItem(PENDING_LOCALE_KEY); } catch {}
    if (!pending || pending === language) window.requestAnimationFrame(() => delete document.documentElement.dataset.localeSwitching);
    const choice = readChoice();
    if (choice && !liveLocales.includes(choice)) {
      try { window.localStorage.removeItem(CANDIDATE_LOCALE_STORAGE_KEY); } catch {}
      document.cookie = "kj_locale_confirmation_required=1; Path=/; SameSite=Lax";
      window.dispatchEvent(new Event("kitchenjobs:confirm-language"));
    }
  }, [language]);
  useEffect(() => {
    if (user?.role !== "candidate") return;
    let active = true;
    const choice = readChoice();
    const syncKey = `kj_profile_language_synced:${user._id || user.id}`;
    try { if (window.sessionStorage.getItem(syncKey) === (choice || "checked")) return; } catch {}
    apiFetch("/candidate/me").then(async (response) => {
      if (!response.ok) throw new Error("Account language unavailable");
      const settings = (await response.json()).data?.candidate?.settings;
      if (!active || choice !== readChoice()) return;
      if (settings?.uiLanguageConfirmationRequired) {
        document.cookie = "kj_locale_confirmation_required=1; Path=/; SameSite=Lax";
        window.dispatchEvent(new Event("kitchenjobs:confirm-language"));
        return;
      }
      if (liveLocales.includes(choice) && choice !== settings?.uiLanguage) {
        const saved = await apiFetch("/candidate/settings", {method:"PATCH",body:JSON.stringify({uiLanguage:choice})});
        if (!saved.ok) throw new Error("Account language not synchronized");
      }
      if (active) try { window.sessionStorage.setItem(syncKey, choice || "checked"); } catch {}
    }).catch(warnSync);
    return () => { active = false; };
  }, [user, language]);
  return null;
}

export function LocalizedSkipLink() {
  const t = useTranslations("ui");
  return <a href="#main-content" className="sr-only z-[9999] rounded-lg bg-white px-4 py-3 font-bold text-slate-950 shadow focus:not-sr-only focus:fixed focus:start-4 focus:top-4">{t("skipToMain")}</a>;
}

export function LanguageSelector() {
  const {language, setLanguage, t} = useLanguage();
  return <LanguageMenu language={language} onChange={setLanguage} options={LANGUAGE_OPTIONS}
    labels={{language:t("language"),choose:t("chooseLanguage"),close:t("close"),search:t("search")}} />;
}
