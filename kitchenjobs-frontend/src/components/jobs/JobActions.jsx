"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Check, LoaderCircle, Share2 } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import {
  getFriendlyErrorMessage,
  readApiJson,
} from "@/lib/apiErrors";
import { useAppSelector } from "@/redux/hooks";
import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";

const readJson = async (response) => {
  return readApiJson(response, "We could not complete that action. Please try again.");
};

export default function JobActions({ jobId, title, compact = false }) {
  const router = useRouter();
  const { t } = useCandidateLanguage();
  const { isAuthenticated, hasHydrated, user } = useAppSelector(
    (state) => state.auth
  );
  const isCandidate = user?.role === "candidate";
  const [saved, setSaved] = useState(false);
  const [applied, setApplied] = useState(false);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!hasHydrated || !isAuthenticated || !isCandidate || !jobId) return;

    let active = true;
    Promise.all([
      apiFetch(`/candidate/saved-jobs/${jobId}/status`).then(readJson),
      apiFetch(`/candidate/jobs/${jobId}/application-status`).then(readJson),
      apiFetch(`/candidate/job-alerts/${jobId}/view`, { method: "POST" }).then(readJson),
    ])
      .then(([savedResult, applicationResult]) => {
        if (!active) return;
        setSaved(Boolean(savedResult.data?.saved));
        setApplied(Boolean(applicationResult.data?.applied));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [hasHydrated, isAuthenticated, isCandidate, jobId]);

  const requireCandidate = (intent) => {
    if (!hasHydrated) return false;
    if (!isAuthenticated) {
      const callbackUrl = `${window.location.pathname}${window.location.search}`;
      const query = new URLSearchParams({ callbackUrl, intent });
      router.push(`/login?${query.toString()}`);
      return false;
    }
    if (!isCandidate) {
      setMessage(t("candidateAccountRequired"));
      return false;
    }
    return true;
  };

  const toggleSaved = async () => {
    if (!requireCandidate("save") || busy) return;
    setBusy("save");
    setMessage("");

    try {
      const response = await apiFetch(`/candidate/saved-jobs/${jobId}`, {
        method: saved ? "DELETE" : "POST",
      });
      const result = await readJson(response);
      setSaved((value) => !value);
      setMessage(result.message || t(saved ? "jobRemoved" : "jobSaved"));
    } catch (error) {
      setMessage(
        getFriendlyErrorMessage(
          error,
          t("savedJobsUpdateError")
        )
      );
    } finally {
      setBusy("");
    }
  };

  const apply = async () => {
    if (!requireCandidate("apply") || busy || applied) return;
    setBusy("apply");
    setMessage("");

    try {
      const response = await apiFetch(`/jobs/${jobId}/apply`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      const result = await readJson(response);
      setApplied(true);
      setMessage(result.message || t("applicationSubmitted"));
    } catch (error) {
      setMessage(
        getFriendlyErrorMessage(
          error,
          t("applicationSubmitError")
        )
      );
    } finally {
      setBusy("");
    }
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setMessage(t("jobLinkCopied"));
      }
    } catch {
      // The user can cancel the native share dialog.
    }
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleSaved}
        aria-label={t(saved ? "removeSavedJobShort" : "saveJob")}
        className={`flex h-11 w-11 items-center justify-center rounded-xl border transition ${
          saved
            ? "border-orange-300 bg-orange-50 text-[#F97316]"
            : "border-orange-100 bg-white text-[#F97316] hover:bg-orange-50"
        }`}
      >
        {busy === "save" ? (
          <LoaderCircle size={18} className="animate-spin" />
        ) : (
          <Bookmark size={18} className={saved ? "fill-current" : ""} />
        )}
      </button>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={apply}
        disabled={busy === "apply" || applied}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-emerald-600"
      >
        {busy === "apply" && <LoaderCircle size={17} className="animate-spin" />}
        {applied && <Check size={17} />}
        {applied ? t("applied") : t("applyNow")}
      </button>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={toggleSaved}
          disabled={busy === "save"}
          className="flex h-11 items-center justify-center gap-2 rounded-xl border border-orange-200 bg-white text-sm font-semibold text-[#F97316] hover:bg-orange-50"
        >
          {busy === "save" ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : (
            <Bookmark size={16} className={saved ? "fill-current" : ""} />
          )}
          {saved ? t("saved") : t("save")}
        </button>
        <button
          type="button"
          onClick={share}
          className="flex h-11 items-center justify-center gap-2 rounded-xl border border-orange-200 bg-white text-sm font-semibold text-[#F97316] hover:bg-orange-50"
        >
          <Share2 size={16} />
          {t("share")}
        </button>
      </div>

      {message && (
        <p className="mt-3 text-center text-xs font-medium text-gray-600">
          {message}
        </p>
      )}
    </div>
  );
}
