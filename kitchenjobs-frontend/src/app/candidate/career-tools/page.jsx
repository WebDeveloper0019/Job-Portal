"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bot, Copy, Loader2, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import { useLanguage } from "@/i18n/useLanguage";

const tools = [
  ["cover", "coverLetter", "coverLetterGenerator"],
  ["interview", "interviewPrep", "interviewPrepAi"],
  ["guidance", "careerGuidance", "careerGuidanceAi"],
];

export default function CandidateCareerToolsPage() {
  const { t, localeHref } = useLanguage();
  const [active, setActive] = useState("cover");
  const [plan, setPlan] = useState(null);
  const [aiProcessingConsent, setAiProcessingConsent] = useState(false);
  const [loadingAccess, setLoadingAccess] = useState(true);
  const [form, setForm] = useState({
    jobTitle: "",
    company: "",
    jobDescription: "",
    role: "",
    goal: "",
  });
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let activeRequest = true;

    Promise.all([apiFetch("/candidate/plans"), apiFetch("/candidate/me")])
      .then(async ([plansResponse, candidateResponse]) => {
        const [plansPayload, candidatePayload] = await Promise.all([
          plansResponse.json().catch(() => ({})),
          candidateResponse.json().catch(() => ({})),
        ]);
        if (!activeRequest) return;
        setPlan(plansPayload.data?.currentPlan || null);
        setAiProcessingConsent(
          Boolean(candidatePayload.data?.candidate?.aiProcessing?.consentCurrent)
        );
      })
      .catch(() => {
        if (activeRequest) setPlan(null);
      })
      .finally(() => {
        if (activeRequest) setLoadingAccess(false);
      });

    return () => {
      activeRequest = false;
    };
  }, []);

  const selected = tools.find(([key]) => key === active);
  const entitled = Boolean(plan?.entitlements?.[selected?.[2]]);
  const update = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  const generate = async () => {
    if (!aiProcessingConsent) {
      setError(t("aiSettingsError"));
      return;
    }

    const endpoints = {
      cover: [
        "/candidate/career-tools/cover-letter",
        {
          jobTitle: form.jobTitle,
          company: form.company,
          jobDescription: form.jobDescription,
        },
      ],
      interview: ["/candidate/career-tools/interview-prep", { role: form.role }],
      guidance: ["/candidate/career-tools/guidance", { goal: form.goal }],
    };

    setBusy(true);
    setError("");
    setResult(null);
    try {
      const [url, body] = endpoints[active];
      const response = await apiFetch(url, {
        method: "POST",
        body: JSON.stringify(body),
      });
      const payload = await readApiJson(
        response,
        t("careerToolError")
      );
      setResult(payload.data || null);
    } catch (requestError) {
      setError(requestError.message || t("careerToolError"));
    } finally {
      setBusy(false);
    }
  };

  const copyResult = () =>
    navigator.clipboard?.writeText(
      active === "cover"
        ? `${result?.subject || ""}\n\n${result?.letter || ""}`
        : JSON.stringify(result, null, 2)
    );

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      <section className="rounded-[24px] border border-orange-100 bg-white p-4 shadow-sm sm:rounded-[30px] sm:p-7">
        <p className="inline-flex items-center gap-2 text-sm font-bold text-orange-600">
          <Sparkles size={16} /> {t("premiumCareerTools")}
        </p>
        <h1 className="mt-2 text-2xl font-black text-slate-950 sm:text-3xl">
          {t("strongerApplications")}
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          {t("careerToolsPrivacy")}
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <nav className="scrollbar-hide flex gap-2 overflow-x-auto rounded-2xl border bg-white p-2 shadow-sm lg:block lg:p-3">
          {tools.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setActive(key);
                setResult(null);
                setError("");
              }}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-left text-sm font-bold lg:mb-1 lg:w-full ${
                active === key
                  ? "bg-orange-50 text-orange-700"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Bot size={16} /> {t(label)}
            </button>
          ))}
        </nav>

        <section className="rounded-[24px] border border-orange-100 bg-white p-4 shadow-sm sm:rounded-[28px] sm:p-6">
          <h2 className="text-xl font-black text-slate-950 sm:text-2xl">{t(selected?.[1])}</h2>

          {!loadingAccess && !entitled ? (
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
              {t("premiumRequired")}{" "}
              <Link href={localeHref("/candidate/plans")} className="font-black underline">
                {t("viewCandidatePlans")}
              </Link>
            </div>
          ) : null}

          {entitled && !aiProcessingConsent ? (
            <div className="mt-5 rounded-2xl border border-violet-200 bg-violet-50 p-5 text-sm leading-6 text-violet-900">
              {t("aiConsentRequired")}{" "}
              <Link href={localeHref("/candidate/settings")} className="font-black underline">
                {t("reviewAiConsent")}
              </Link>
            </div>
          ) : null}

          {entitled && active === "cover" ? (
            <div className="mt-5 grid gap-4">
              <Input label={t("jobTitle")} value={form.jobTitle} onChange={(value) => update("jobTitle", value)} />
              <Input label={t("company")} value={form.company} onChange={(value) => update("company", value)} />
              <Input label={t("jobDescription")} textarea value={form.jobDescription} onChange={(value) => update("jobDescription", value)} />
            </div>
          ) : null}
          {entitled && active === "interview" ? (
            <div className="mt-5">
              <Input label={t("interviewRole")} value={form.role} onChange={(value) => update("role", value)} />
            </div>
          ) : null}
          {entitled && active === "guidance" ? (
            <div className="mt-5">
              <Input label={t("yourCareerGoal")} textarea value={form.goal} onChange={(value) => update("goal", value)} />
            </div>
          ) : null}

          {entitled ? (
            <button
              type="button"
              onClick={generate}
              disabled={busy || loadingAccess || !aiProcessingConsent}
              className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              {busy ? t("generating") : t("generate")}
            </button>
          ) : null}

          {error ? <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p> : null}
          {result ? <Result active={active} result={result} onCopy={copyResult} t={t} /> : null}
        </section>
      </div>
    </div>
  );
}

function Input({ label, value, onChange, textarea = false }) {
  const className = "mt-2 w-full rounded-xl border border-orange-100 bg-orange-50/30 px-4 py-3 text-sm outline-none focus:border-orange-400";
  return (
    <label className="block text-sm font-bold text-slate-700">
      {label}
      {textarea ? (
        <textarea rows={5} value={value} onChange={(event) => onChange(event.target.value)} className={className} />
      ) : (
        <input value={value} onChange={(event) => onChange(event.target.value)} className={className} />
      )}
    </label>
  );
}

function Result({ active, result, onCopy, t }) {
  return (
    <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-5">
      <div className="flex items-center justify-between">
        <h3 className="font-black text-slate-900">{t("generatedDraft")}</h3>
        <button type="button" onClick={onCopy} className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700">
          <Copy size={15} /> {t("copy")}
        </button>
      </div>
      {active === "cover" ? (
        <div className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-700">
          <strong>{result.subject}</strong><br /><br />{result.letter}
        </div>
      ) : active === "interview" ? (
        <div className="mt-4 space-y-4">
          {(result.questions || []).map((item, index) => (
            <article key={`${item.question}-${index}`}>
              <p className="font-bold text-slate-900">{index + 1}. {item.question}</p>
              <p className="mt-1 text-sm text-slate-600">{item.answerGuidance}</p>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-4 space-y-4 text-sm text-slate-700">
          <p>{result.summary}</p>
          <p><strong>{t("nextRoles")}:</strong> {(result.nextRoles || []).join(", ")}</p>
          <p><strong>{t("skillGaps")}:</strong> {(result.skillGaps || []).join(", ")}</p>
          <ol className="list-decimal space-y-1 pl-5">
            {(result.actionPlan || []).map((item, index) => (
              <li key={index}>{item.step} {item.timeframe ? `(${item.timeframe})` : ""}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
