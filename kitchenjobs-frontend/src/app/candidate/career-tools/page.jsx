"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bot, Copy, Loader2, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const tools = [
  ["cover", "Cover letter", "coverLetterGenerator"],
  ["interview", "Interview prep", "interviewPrepAi"],
  ["guidance", "Career guidance", "careerGuidanceAi"],
];

export default function CandidateCareerToolsPage() {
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
      setError("Enable third-party AI processing in Candidate Settings before using this tool.");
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
        "Unable to generate this career tool."
      );
      setResult(payload.data || null);
    } catch (requestError) {
      setError(requestError.message || "Unable to generate this career tool.");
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
    <div className="space-y-6">
      <section className="rounded-[30px] border border-orange-100 bg-white p-7 shadow-sm">
        <p className="inline-flex items-center gap-2 text-sm font-bold text-orange-600">
          <Sparkles size={16} /> Premium career tools
        </p>
        <h1 className="mt-2 text-3xl font-black text-slate-950">
          Prepare stronger, truthful applications
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          AI drafts use the content you enter and relevant profile context. That data is sent to our configured third-party AI provider only after you explicitly consent. Review and personalize every result.
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <nav className="self-start rounded-2xl border bg-white p-3 shadow-sm">
          {tools.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setActive(key);
                setResult(null);
                setError("");
              }}
              className={`mb-1 flex w-full items-center gap-2 rounded-xl px-4 py-3 text-left text-sm font-bold ${
                active === key
                  ? "bg-orange-50 text-orange-700"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Bot size={16} /> {label}
            </button>
          ))}
        </nav>

        <section className="rounded-[28px] border border-orange-100 bg-white p-6 shadow-sm">
          <h2 className="text-2xl font-black text-slate-950">{selected?.[1]}</h2>

          {!loadingAccess && !entitled ? (
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
              This tool requires Premium.{" "}
              <Link href="/candidate/plans" className="font-black underline">
                View candidate plans
              </Link>
            </div>
          ) : null}

          {entitled && !aiProcessingConsent ? (
            <div className="mt-5 rounded-2xl border border-violet-200 bg-violet-50 p-5 text-sm leading-6 text-violet-900">
              AI requests are blocked until you review and accept third-party AI processing.{" "}
              <Link href="/candidate/settings" className="font-black underline">
                Review AI consent
              </Link>
            </div>
          ) : null}

          {entitled && active === "cover" ? (
            <div className="mt-5 grid gap-4">
              <Input label="Job title" value={form.jobTitle} onChange={(value) => update("jobTitle", value)} />
              <Input label="Company" value={form.company} onChange={(value) => update("company", value)} />
              <Input label="Job description" textarea value={form.jobDescription} onChange={(value) => update("jobDescription", value)} />
            </div>
          ) : null}
          {entitled && active === "interview" ? (
            <div className="mt-5">
              <Input label="Interview role" value={form.role} onChange={(value) => update("role", value)} />
            </div>
          ) : null}
          {entitled && active === "guidance" ? (
            <div className="mt-5">
              <Input label="Your career goal" textarea value={form.goal} onChange={(value) => update("goal", value)} />
            </div>
          ) : null}

          {entitled ? (
            <button
              type="button"
              onClick={generate}
              disabled={busy || loadingAccess || !aiProcessingConsent}
              className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-orange-500 px-5 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              {busy ? "Generating..." : "Generate"}
            </button>
          ) : null}

          {error ? <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p> : null}
          {result ? <Result active={active} result={result} onCopy={copyResult} /> : null}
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

function Result({ active, result, onCopy }) {
  return (
    <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-5">
      <div className="flex items-center justify-between">
        <h3 className="font-black text-slate-900">Generated draft</h3>
        <button type="button" onClick={onCopy} className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700">
          <Copy size={15} /> Copy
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
          <p><strong>Next roles:</strong> {(result.nextRoles || []).join(", ")}</p>
          <p><strong>Skill gaps:</strong> {(result.skillGaps || []).join(", ")}</p>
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
