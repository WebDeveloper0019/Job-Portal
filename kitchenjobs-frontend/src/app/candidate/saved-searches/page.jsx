"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BriefcaseBusiness, GraduationCap, SearchCheck, Trash2 } from "lucide-react";

import { useLanguage } from "@/i18n/useLanguage";
import { apiFetch } from "@/lib/apiClient";
import { getUserSafeErrorMessage } from "@/lib/apiErrors";
import { StateMessage } from "@/components/ui/kitchen";

export default function CandidateSavedSearchesPage() {
  const { t, localeHref, localeTag } = useLanguage();
  const [searches, setSearches] = useState([]);
  const [limit, setLimit] = useState(20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingId, setRemovingId] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch("/candidate/saved-searches")
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || t("savedSearchesLoadError"));
        return result;
      })
      .then((result) => {
        if (!active) return;
        setSearches(result.data?.searches || []);
        setLimit(result.data?.limit || 20);
      })
      .catch((requestError) => {
        if (active) setError(getUserSafeErrorMessage(requestError, t("savedSearchesLoadError")));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [t]);

  const removeSearch = async (searchId) => {
    if (removingId || !window.confirm(t("removeSavedSearchConfirm"))) return;
    setRemovingId(searchId);
    setError("");
    try {
      const response = await apiFetch(`/candidate/saved-searches/${searchId}`, { method: "DELETE" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || t("removeSavedSearchError"));
      setSearches((current) => current.filter((search) => search.id !== searchId));
    } catch (requestError) {
      setError(getUserSafeErrorMessage(requestError, t("removeSavedSearchError")));
    } finally {
      setRemovingId("");
    }
  };

  return (
    <div className="min-w-0 space-y-5 sm:space-y-7">
      <section className="border-b border-slate-200 pb-5 sm:pb-7">
        <p className="text-sm font-semibold text-[#F97316]">{t("candidateSavedSearches")}</p>
        <h1 className="mt-2 text-2xl font-bold text-[#1F2937] sm:text-3xl">{t("savedSearches")}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">{t("savedSearchesDescription", { count: limit })}</p>
      </section>

      {error ? <StateMessage type="error" title={t("savedSearchesLoadError")} description={error} /> : null}
      {loading ? <StateMessage type="loading" title={t("loadingSavedSearches")} description={t("pleaseWait")} /> : null}
      {!loading && !error && searches.length === 0 ? (
        <StateMessage
          type="empty"
          title={t("noSavedSearches")}
          description={t("noSavedSearchesHelp")}
          action={<Link href={localeHref("/jobs")} className="kj-button-primary">{t("browseJobs")}</Link>}
        />
      ) : null}

      {!loading && searches.length > 0 ? (
        <section aria-label={t("savedSearches")} className="grid gap-3 md:grid-cols-2">
          {searches.map((search) => {
            const Icon = search.opportunityType === "internships" ? GraduationCap : BriefcaseBusiness;
            return (
              <article key={search.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-orange-50 text-[#F97316]"><Icon size={20} aria-hidden="true" /></span>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-bold text-slate-900">{search.name}</h2>
                    <p className="mt-1 text-xs text-slate-500">{t(search.opportunityType === "internships" ? "internships" : "jobs")} · {new Date(search.createdAt).toLocaleDateString(localeTag)}</p>
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <Link href={search.path} className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-[#F97316] px-4 text-sm font-bold text-white hover:bg-orange-600"><SearchCheck size={16} aria-hidden="true" />{t("openSearch")}</Link>
                  <button type="button" onClick={() => removeSearch(search.id)} disabled={removingId === search.id} aria-label={t("removeSavedSearch")} className="grid min-h-10 min-w-10 place-items-center rounded-xl border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50"><Trash2 size={17} aria-hidden="true" /></button>
                </div>
              </article>
            );
          })}
        </section>
      ) : null}
    </div>
  );
}
