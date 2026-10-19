"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FileText, Upload, X } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { getFriendlyErrorMessage, readApiJson } from "@/lib/apiErrors";
import { useLanguage } from "@/i18n/useLanguage";
import { translateOpportunityText } from "@/lib/opportunityTranslation";
import {
  translateScreeningOption,
  translateScreeningQuestion,
} from "@/lib/screeningQuestionTranslation";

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
    .replace(/[^\d]/g, "")
    .slice(0, 9);

const validateExpectedSalary = (value) => {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/[<>]|https?:\/\/|www\./i.test(raw)) {
    return "Enter salary amount only. Links or HTML are not allowed.";
  }

  if (!/^\d+$/.test(raw)) return "Enter salary amount in numbers only.";

  const amount = Number(raw);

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
  const { t, language } = useLanguage();
  const questions = useMemo(
    () => opportunity?.screeningQuestions || [],
    [opportunity?.screeningQuestions]
  );
  const [answers, setAnswers] = useState({});
  const [resumeState, setResumeState] = useState(initialResumeState);
  const [error, setError] = useState("");
  const [questionErrors, setQuestionErrors] = useState({});
  const questionRefs = useRef(new Map());

  useEffect(() => {
    if (!open) return;

    let active = true;

    Promise.resolve().then(() => {
      if (!active) return;
      setError("");
      setQuestionErrors({});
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

  const noun = type === "internship" ? t("internship") : t("job");

  const updateAnswer = (question, value) => {
    setAnswers((current) => ({ ...current, [question.id]: value }));
    setQuestionErrors((current) => {
      if (!current[question.id]) return current;
      const next = { ...current };
      delete next[question.id];
      return next;
    });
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

    const nextQuestionErrors = {};
    questions.forEach((question) => {
      const value = answers[question.id];
      const isEmpty = Array.isArray(value)
        ? value.length === 0
        : !String(value || "").trim();

      if (question.required && isEmpty) {
        nextQuestionErrors[question.id] = t("pleaseAnswerQuestion", {
          question: translateScreeningQuestion(question, language),
        });
        return;
      }

      if (isExpectedSalaryQuestion(question)) {
        const salaryError = validateExpectedSalary(value);
        if (salaryError) nextQuestionErrors[question.id] = salaryError;
      }
    });

    const firstInvalidQuestion = questions.find(
      (question) => nextQuestionErrors[question.id]
    );
    if (firstInvalidQuestion) {
      setQuestionErrors(nextQuestionErrors);
      window.requestAnimationFrame(() => {
        const field = questionRefs.current.get(firstInvalidQuestion.id);
        field?.scrollIntoView({ behavior: "smooth", block: "center" });
        field?.querySelector("input, textarea, button")?.focus({
          preventScroll: true,
        });
      });
      return;
    }

    setQuestionErrors({});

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
              {t("applyToOpportunity", { opportunity: noun })}
            </p>
            <h2 className="mt-1 heading-font text-xl font-bold text-[#1F2937]">
              {translateOpportunityText(opportunity.title, language)}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {opportunity.company} · {translateOpportunityText(opportunity.location, language)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gray-50 text-gray-500 hover:bg-orange-50 hover:text-[#F97316]"
            aria-label={t("closeApplyForm")}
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
                  <h3 className="text-sm font-bold text-[#1F2937]">{t("resume")}</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {resumeState.loading
                      ? t("checkingResume")
                      : resumeState.resume?.originalName || t("noResumeUploaded")}
                  </p>
                  {!resumeState.resume && !resumeState.loading && (
                    <p className="mt-1 text-xs text-gray-400">
                      {t("resumeImprovesResponse")}
                    </p>
                  )}
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-sm font-bold text-[#F97316] hover:bg-orange-50">
                <Upload size={16} />
                {resumeState.uploading
                  ? t("uploading")
                  : resumeState.resume
                    ? t("replaceResume")
                    : t("uploadResume")}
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
              {t("screeningQuestions")}
            </h3>
            <div className="mt-4 space-y-4">
              {questions.map((question, index) => (
                <div
                  key={question.id}
                  ref={(node) => {
                    if (node) questionRefs.current.set(question.id, node);
                    else questionRefs.current.delete(question.id);
                  }}
                >
                  <QuestionField
                    index={index}
                    question={question}
                    value={answers[question.id]}
                    error={questionErrors[question.id]}
                    onChange={(value) => updateAnswer(question, value)}
                    onToggle={(option) => toggleMultiAnswer(question, option)}
                    t={t}
                    language={language}
                  />
                </div>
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
            {busy === "apply" ? t("submitting") : t("submitApplication")}
          </button>
        </footer>
      </div>
    </div>
  );
}

function QuestionField({ index, question, value, error, onChange, onToggle, t, language }) {
  const errorId = `screening-question-${index}-error`;

  return (
    <div
      className={`rounded-2xl border bg-white p-4 ${
        error ? "border-red-300 bg-red-50/30" : "border-gray-100"
      }`}
    >
      <label className="text-sm font-bold text-[#1F2937]">
        {index + 1}. {translateScreeningQuestion(question, language)}
        {question.required && <span className="text-[#F97316]"> *</span>}
      </label>

      {question.type === "long_text" ? (
        <textarea
          value={value || ""}
          onChange={(event) => onChange(event.target.value)}
          rows={4}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`mt-3 w-full rounded-xl border bg-[#FFFCFA] px-4 py-3 text-sm outline-none ${error ? "border-red-400 focus:border-red-500" : "border-orange-100 focus:border-[#F97316]"}`}
        />
      ) : question.type === "single_select" || question.type === "yes_no" ? (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-describedby={error ? errorId : undefined}>
          {(question.type === "yes_no" ? ["Yes", "No"] : question.options || []).map((option, optionIndex) => (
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
              {translateScreeningOption(
                option,
                language,
                question.translatedOptions?.[optionIndex]
              )}
            </button>
          ))}
        </div>
      ) : question.type === "multi_select" ? (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-describedby={error ? errorId : undefined}>
          {(question.options || []).map((option, optionIndex) => (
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
              {translateScreeningOption(
                option,
                language,
                question.translatedOptions?.[optionIndex]
              )}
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
              ? t("expectedMonthlySalaryExample")
              : undefined
          }
          value={value || ""}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) =>
            onChange(
              isExpectedSalaryQuestion(question)
                ? normalizeSalaryInput(event.target.value)
                : event.target.value
            )
          }
          className={`mt-3 h-12 w-full rounded-xl border bg-[#FFFCFA] px-4 text-sm outline-none ${error ? "border-red-400 focus:border-red-500" : "border-orange-100 focus:border-[#F97316]"}`}
        />
      )}
      {isExpectedSalaryQuestion(question) ? (
        <p className="mt-2 text-xs font-semibold text-gray-500">{t("monthlyAmountOnly")}</p>
      ) : null}
      {error ? (
        <p id={errorId} className="mt-2 text-sm font-semibold text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
