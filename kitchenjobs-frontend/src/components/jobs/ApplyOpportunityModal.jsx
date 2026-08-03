"use client";

import { useEffect, useMemo, useState } from "react";
import { FileText, Upload, X } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { getFriendlyErrorMessage, readApiJson } from "@/lib/apiErrors";

const initialResumeState = {
  resume: null,
  loading: false,
  uploading: false,
};

const getEmptyAnswer = (question) =>
  question.type === "multi_select" ? [] : "";

const isExpectedSalaryQuestion = (question = {}) =>
  String(question.id || "").includes("expected-salary") ||
  /expected\s+salary/i.test(String(question.question || ""));

const normalizeSalaryInput = (value = "") =>
  String(value || "")
    .replace(/[^\d.,kKlLaApPhHyYrReEmMoOnNtTuU\s]/g, "")
    .slice(0, 40);

const validateExpectedSalary = (value) => {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/[<>]|https?:\/\/|www\./i.test(raw)) {
    return "Enter salary amount only. Links or HTML are not allowed.";
  }

  const normalized = raw.replace(/,/g, "").toLowerCase();
  const match = normalized.match(/\d+(?:\.\d+)?/);
  if (!match) return "Enter a valid expected salary amount.";

  let amount = Number(match[0]);
  if (/\blpa\b|\blakh\b|\blac\b/.test(normalized)) amount *= 100000;
  else if (/\bk\b/.test(normalized)) amount *= 1000;

  if (!Number.isFinite(amount) || amount < 0) {
    return "Enter a valid expected salary amount.";
  }
  if (amount > 12000000) {
    return "Expected salary looks too high. Please enter a realistic amount.";
  }

  return "";
};

export default function ApplyOpportunityModal({
  open,
  opportunity,
  type = "job",
  busy,
  submitMessage = "",
  onClose,
  onSubmit,
}) {
  const questions = useMemo(
    () => opportunity?.screeningQuestions || [],
    [opportunity?.screeningQuestions]
  );
  const [answers, setAnswers] = useState({});
  const [resumeState, setResumeState] = useState(initialResumeState);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;

    let active = true;

    Promise.resolve().then(() => {
      if (!active) return;
      setError("");
      setAnswers(
        Object.fromEntries(
          questions.map((question) => [question.id, getEmptyAnswer(question)])
        )
      );
      setResumeState((current) => ({ ...current, loading: true }));
    });

    apiFetch("/candidate/resume")
      .then((response) => readApiJson(response, "Unable to load your resume."))
      .then((result) => {
        if (!active) return;
        setResumeState({
          resume: result.data?.resume?.originalName ? result.data.resume : null,
          loading: false,
          uploading: false,
        });
      })
      .catch(() => {
        if (!active) return;
        setResumeState({ resume: null, loading: false, uploading: false });
      });

    return () => {
      active = false;
    };
  }, [open, questions]);

  if (!open || !opportunity) return null;

  const noun = type === "internship" ? "Internship" : "Job";

  const updateAnswer = (question, value) => {
    setAnswers((current) => ({ ...current, [question.id]: value }));
  };

  const toggleMultiAnswer = (question, option) => {
    const current = Array.isArray(answers[question.id])
      ? answers[question.id]
      : [];
    updateAnswer(
      question,
      current.includes(option)
        ? current.filter((item) => item !== option)
        : [...current, option]
    );
  };

  const uploadResume = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    setError("");

    if (!file) return;
    if (file.type !== "application/pdf") {
      setError("Resume must be a PDF file.");
      return;
    }
    if (file.size > 1 * 1024 * 1024) {
      setError("Resume must be 1MB or less.");
      return;
    }

    setResumeState((current) => ({ ...current, uploading: true }));
    try {
      const formData = new FormData();
      formData.append("resume", file);
      const response = await apiFetch("/candidate/resume/upload", {
        method: "POST",
        body: formData,
      });
      const result = await readApiJson(response, "Unable to upload resume.");
      setResumeState({
        resume: result.data?.resume || null,
        loading: false,
        uploading: false,
      });
    } catch (uploadError) {
      setError(
        getFriendlyErrorMessage(uploadError, "Unable to upload resume.")
      );
      setResumeState((current) => ({ ...current, uploading: false }));
    }
  };

  const submit = async () => {
    setError("");

    const missingQuestion = questions.find((question) => {
      if (!question.required) return false;
      const value = answers[question.id];
      return Array.isArray(value) ? value.length === 0 : !String(value || "").trim();
    });

    if (missingQuestion) {
      setError(`Please answer: ${missingQuestion.question}`);
      return;
    }

    const invalidSalaryQuestion = questions.find((question) =>
      isExpectedSalaryQuestion(question)
        ? validateExpectedSalary(answers[question.id])
        : ""
    );

    if (invalidSalaryQuestion) {
      setError(validateExpectedSalary(answers[invalidSalaryQuestion.id]));
      return;
    }

    const success = await onSubmit({
      answers: questions.map((question) => ({
        questionId: question.id,
        answer: answers[question.id],
      })),
    });

    if (success) onClose();
  };

  return (
    <div className="fixed inset-0 z-[10000] bg-black/45">
      <div className="absolute inset-x-0 bottom-0 flex max-h-[94dvh] flex-col overflow-hidden rounded-t-[30px] bg-white shadow-2xl md:inset-0 md:m-auto md:max-h-[88dvh] md:w-[720px] md:rounded-[30px]">
        <header className="shrink-0 flex items-start justify-between gap-4 border-b border-orange-100 px-5 py-4 md:px-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#F97316]">
              Apply to {noun}
            </p>
            <h2 className="mt-1 heading-font text-xl font-bold text-[#1F2937]">
              {opportunity.title}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {opportunity.company} · {opportunity.location}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gray-50 text-gray-500 hover:bg-orange-50 hover:text-[#F97316]"
            aria-label="Close apply form"
          >
            <X size={20} />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 md:px-6">
          {(error || submitMessage) && (
            <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
              {error || submitMessage}
            </div>
          )}

          <section className="rounded-3xl border border-orange-100 bg-[#FFFCFA] p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-[#F97316] shadow-sm">
                  <FileText size={20} />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#1F2937]">Resume</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {resumeState.loading
                      ? "Checking your resume..."
                      : resumeState.resume?.originalName || "No resume uploaded yet"}
                  </p>
                  {!resumeState.resume && !resumeState.loading && (
                    <p className="mt-1 text-xs text-gray-400">
                      You can still apply, but uploading a resume improves recruiter response.
                    </p>
                  )}
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-sm font-bold text-[#F97316] hover:bg-orange-50">
                <Upload size={16} />
                {resumeState.uploading
                  ? "Uploading..."
                  : resumeState.resume
                    ? "Replace Resume"
                    : "Upload Resume"}
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  disabled={resumeState.uploading}
                  onChange={uploadResume}
                />
              </label>
            </div>
          </section>

          <section>
            <h3 className="heading-font text-lg font-bold text-[#1F2937]">
              Screening Questions
            </h3>
            <div className="mt-4 space-y-4">
              {questions.map((question, index) => (
                <QuestionField
                  key={question.id}
                  index={index}
                  question={question}
                  value={answers[question.id]}
                  onChange={(value) => updateAnswer(question, value)}
                  onToggle={(option) => toggleMultiAnswer(question, option)}
                />
              ))}
            </div>
          </section>
        </div>

        <footer className="shrink-0 border-t border-orange-100 bg-white px-5 py-4 md:px-6">
          <button
            type="button"
            onClick={submit}
            disabled={busy === "apply" || resumeState.uploading}
            className="flex h-12 w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] text-sm font-bold text-white shadow-lg shadow-orange-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy === "apply" ? "Submitting..." : "Submit Application"}
          </button>
        </footer>
      </div>
    </div>
  );
}

function QuestionField({ index, question, value, onChange, onToggle }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4">
      <label className="text-sm font-bold text-[#1F2937]">
        {index + 1}. {question.question}
        {question.required && <span className="text-[#F97316]"> *</span>}
      </label>

      {question.type === "long_text" ? (
        <textarea
          value={value || ""}
          onChange={(event) => onChange(event.target.value)}
          rows={4}
          className="mt-3 w-full rounded-xl border border-orange-100 bg-[#FFFCFA] px-4 py-3 text-sm outline-none focus:border-[#F97316]"
        />
      ) : question.type === "single_select" || question.type === "yes_no" ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {(question.type === "yes_no" ? ["Yes", "No"] : question.options || []).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => onChange(option)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                value === option
                  ? "border-[#F97316] bg-orange-50 text-[#F97316]"
                  : "border-gray-200 text-gray-600 hover:border-orange-200"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      ) : question.type === "multi_select" ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {(question.options || []).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => onToggle(option)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                Array.isArray(value) && value.includes(option)
                  ? "border-[#F97316] bg-orange-50 text-[#F97316]"
                  : "border-gray-200 text-gray-600 hover:border-orange-200"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      ) : (
        <input
          type={
            question.type === "date"
              ? "date"
              : question.type === "number" || isExpectedSalaryQuestion(question)
                ? "text"
                : "text"
          }
          inputMode={isExpectedSalaryQuestion(question) ? "decimal" : undefined}
          placeholder={
            isExpectedSalaryQuestion(question)
              ? "e.g. 25000/month or 3 LPA"
              : undefined
          }
          value={value || ""}
          onChange={(event) =>
            onChange(
              isExpectedSalaryQuestion(question)
                ? normalizeSalaryInput(event.target.value)
                : event.target.value
            )
          }
          className="mt-3 h-12 w-full rounded-xl border border-orange-100 bg-[#FFFCFA] px-4 text-sm outline-none focus:border-[#F97316]"
        />
      )}
    </div>
  );
}
