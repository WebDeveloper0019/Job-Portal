"use client";

import { useState } from "react";
import { Check, LoaderCircle, SearchCheck } from "lucide-react";
import { useRouter } from "next/navigation";

import { useLanguage } from "@/i18n/useLanguage";
import { apiFetch } from "@/lib/apiClient";
import { getUserSafeErrorMessage } from "@/lib/apiErrors";
import { useAppSelector } from "@/redux/hooks";

export default function SaveSearchButton({ name, className = "" }) {
  const router = useRouter();
  const { t } = useLanguage();
  const { hasHydrated, isAuthenticated, user } = useAppSelector((state) => state.auth);
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  const saveSearch = async () => {
    if (!hasHydrated || status === "saving") return;
    const path = `${window.location.pathname}${window.location.search}`;
    if (!isAuthenticated) {
      const query = new URLSearchParams({ callbackUrl: path, intent: "save-search" });
      router.push(`/login?${query.toString()}`);
      return;
    }
    if (user?.role !== "candidate") {
      setMessage(t("candidateAccountRequired"));
      return;
    }

    setStatus("saving");
    setMessage("");
    try {
      const response = await apiFetch("/candidate/saved-searches", {
        method: "POST",
        body: JSON.stringify({ path, name }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || t("saveSearchError"));
      setStatus("saved");
      setMessage(result.message || t("searchSaved"));
    } catch (error) {
      setStatus("idle");
      setMessage(getUserSafeErrorMessage(error, t("saveSearchError")));
    }
  };

  const Icon = status === "saving" ? LoaderCircle : status === "saved" ? Check : SearchCheck;
  return (
    <div className={`min-w-0 ${className}`}>
      <button
        type="button"
        onClick={saveSearch}
        disabled={!hasHydrated || status === "saving"}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-orange-200 bg-white px-3 py-2 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50 disabled:cursor-wait disabled:opacity-60 sm:w-auto"
      >
        <Icon size={17} className={status === "saving" ? "animate-spin" : ""} aria-hidden="true" />
        {status === "saved" ? t("searchSaved") : t("saveThisSearch")}
      </button>
      {message ? <p role="status" className={`mt-1 text-xs ${status === "saved" ? "text-emerald-700" : "text-red-600"}`}>{message}</p> : null}
    </div>
  );
}
