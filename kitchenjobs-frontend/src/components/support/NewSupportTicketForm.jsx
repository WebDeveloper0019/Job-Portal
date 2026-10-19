"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, LoaderCircle, Paperclip, Send, X } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/apiClient";
import { getFriendlyErrorMessage } from "@/lib/apiErrors";
import SupportReplyEditor from "@/components/support/SupportReplyEditor";
import { focusFirstInvalidField } from "@/lib/formValidation";

const options = {
  candidate: [
    ["account", "Account and sign-in"], ["job_search", "Job search"], ["application", "Application"],
    ["billing", "Plan or payment"], ["technical", "Technical problem"], ["safety", "Safety or fraud"], ["other", "Something else"],
  ],
  recruiter: [
    ["account", "Account and verification"], ["recruiting", "Job post or hiring"], ["application", "Applications and candidates"],
    ["billing", "Plan, invoice or payment"], ["technical", "Technical problem"], ["safety", "Safety or fraud"], ["other", "Something else"],
  ],
};

const readAssistantHandoff = (role, initialSubject) => {
  try {
    const rawDraft = sessionStorage.getItem("kitchenjobs_support_handoff");
    if (!rawDraft) return null;
    const draft = JSON.parse(rawDraft);
    if (draft?.source !== "kitchenjobs_assistant") {
      sessionStorage.removeItem("kitchenjobs_support_handoff");
      return null;
    }
    const allowedCategories = new Set((options[role] || options.candidate).map(([value]) => value));
    sessionStorage.removeItem("kitchenjobs_support_handoff");
    return {
      category: allowedCategories.has(draft.category) ? draft.category : "",
      subject: String(draft.subject || initialSubject).slice(0, 180),
      description: String(draft.description || "").slice(0, 5000),
      impact: "normal",
    };
  } catch {
    return null;
  }
};

export default function NewSupportTicketForm({ role, initialSubject = "" }) {
  const router = useRouter();
  const [form, setForm] = useState({ category: "", subject: initialSubject, description: "", impact: "normal" });
  const [submitting, setSubmitting] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const fileInputRef = useRef(null);
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [assistantHandoff, setAssistantHandoff] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [attachmentError, setAttachmentError] = useState("");
  const formRef = useRef(null);
  const updateValue = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  };
  const update = (field) => (event) => updateValue(field, event.target.value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const handoff = readAssistantHandoff(role, initialSubject);
      if (!handoff) return;
      setForm(handoff);
      setAssistantHandoff(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialSubject, role]);

  useEffect(() => {
    const text = `${form.subject} ${form.description}`.trim();
    if (text.length < 5) {
      const resetTimer = window.setTimeout(() => { setSuggestions([]); setSearching(false); }, 0);
      return () => window.clearTimeout(resetTimer);
    }
    let active = true;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const params = new URLSearchParams({ q: text.slice(0, 100), audience: role });
        const response = await apiFetch(`/help-articles?${params.toString()}`, { cache: "default" });
        const result = await response.json().catch(() => ({}));
        if (active) setSuggestions(response.ok ? (result.data?.articles || []).slice(0, 3) : []);
      } catch { if (active) setSuggestions([]); }
      finally { if (active) setSearching(false); }
    }, 350);
    return () => { active = false; window.clearTimeout(timer); };
  }, [form.description, form.subject, role]);

  const submit = async (event) => {
    event.preventDefault();
    const validationErrors = {};
    if (!form.category) validationErrors.category = "Choose what you need help with.";
    if (form.subject.trim().length < 5) validationErrors.subject = "Enter a subject using at least 5 characters.";
    if (form.description.trim().length < 20) validationErrors.description = "Explain the problem using at least 20 characters.";
    else if (form.description.length > 5000) validationErrors.description = "The description must be 5,000 characters or fewer.";
    if (Object.keys(validationErrors).length) {
      setFieldErrors(validationErrors);
      focusFirstInvalidField(formRef.current);
      return;
    }
    setSubmitting(true);
    try {
      const payload = new FormData();
      Object.entries(form).forEach(([key, value]) => payload.append(key, value));
      attachments.forEach((file) => payload.append("attachments", file));
      const response = await apiFetch("/support/tickets", { method: "POST", body: payload });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const serverFieldErrors = result.fieldErrors || result.errors || {};
        if (serverFieldErrors && typeof serverFieldErrors === "object") {
          setFieldErrors(serverFieldErrors);
          focusFirstInvalidField(formRef.current);
        }
        throw new Error(getFriendlyErrorMessage(result, "We could not create your request."));
      }
      toast.success(result.message || "Support request created.");
      router.push(`/support/requests/${result.data.ticket._id}`);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const chooseAttachments = (event) => {
    const selected = Array.from(event.target.files || []);
    event.target.value = "";
    const allowed = new Set(["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "image/jpeg", "image/png", "image/webp"]);
    if (selected.some((file) => !allowed.has(file.type) || file.size > 5 * 1024 * 1024)) {
      setAttachmentError("Use PDF, DOCX, JPG, PNG or WEBP files up to 5 MB each.");
      return;
    }
    if (attachments.length + selected.length > 3) setAttachmentError("You can attach up to 3 files.");
    else setAttachmentError("");
    setAttachments((current) => [...current, ...selected].slice(0, 3));
  };

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      {assistantHandoff ? <div className="mb-6 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900"><strong>Conversation added from KitchenJobs Assistant.</strong><span className="mt-1 block text-xs leading-5 text-blue-700">Review the category, subject and description before sending your private request.</span></div> : null}
      <div className="grid gap-6 sm:grid-cols-2">
        <label data-validation-field data-validation-error={fieldErrors.category ? "true" : undefined} className="text-sm font-bold text-slate-800">What do you need help with?
          <select required aria-invalid={Boolean(fieldErrors.category)} value={form.category} onChange={update("category")} className={`mt-2 w-full rounded-xl border bg-white px-4 py-3 font-normal outline-none focus:border-orange-400 ${fieldErrors.category ? "border-red-400 bg-red-50/40" : "border-slate-200"}`}>
            <option value="">Choose a category</option>
            {(options[role] || options.candidate).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          {fieldErrors.category ? <span role="alert" className="mt-1.5 block text-xs font-bold text-red-600">{fieldErrors.category}</span> : null}
        </label>
        <label className="text-sm font-bold text-slate-800">How much is this affecting you?
          <select value={form.impact} onChange={update("impact")} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none focus:border-orange-400">
            <option value="low">I have a question</option><option value="normal">It blocks one task</option><option value="high">I cannot use an important feature</option>
          </select>
        </label>
      </div>
      <label data-validation-field data-validation-error={fieldErrors.subject ? "true" : undefined} className="mt-6 block text-sm font-bold text-slate-800">Short subject
        <input required aria-invalid={Boolean(fieldErrors.subject)} minLength={5} maxLength={180} value={form.subject} onChange={update("subject")} placeholder="Example: Payment completed but plan is not active" className={`mt-2 w-full rounded-xl border px-4 py-3 font-normal outline-none focus:border-orange-400 ${fieldErrors.subject ? "border-red-400 bg-red-50/40" : "border-slate-200"}`} />
        {fieldErrors.subject ? <span role="alert" className="mt-1.5 block text-xs font-bold text-red-600">{fieldErrors.subject}</span> : null}
      </label>
      {(searching || suggestions.length > 0) ? <section className="mt-5 rounded-2xl border border-orange-100 bg-orange-50/60 p-4"><div className="flex items-center gap-2 text-sm font-extrabold text-slate-900"><BookOpen size={17} className="text-orange-600" /> These answers may solve it now</div>{searching ? <p className="mt-3 text-xs text-slate-500">Finding relevant KitchenJobs help…</p> : <div className="mt-3 grid gap-2">{suggestions.map((article) => <Link key={article._id} href={`/help-center/${article.slug}`} target="_blank" className="rounded-xl border border-orange-100 bg-white px-4 py-3 hover:border-orange-300"><strong className="text-sm text-slate-900">{article.title}</strong><span className="mt-1 line-clamp-1 block text-xs text-slate-500">{article.summary}</span></Link>)}</div>}<p className="mt-3 text-[11px] text-slate-500">If these do not solve the problem, continue below—your form will stay here.</p></section> : null}
      <div data-validation-field data-validation-error={fieldErrors.description ? "true" : undefined} className={`mt-6 rounded-xl ${fieldErrors.description ? "ring-2 ring-red-300" : ""}`}>
        <div className="mb-2 flex items-center justify-between gap-3"><p className="text-sm font-bold text-slate-800">Explain what happened</p><span className={`text-xs tabular-nums ${form.description.length > 5000 ? "font-bold text-red-600" : "text-slate-400"}`}>{form.description.length} / 5000</span></div>
        <SupportReplyEditor value={form.description} onChange={(description) => updateValue("description", description)} placeholder="Tell us what you expected, what happened, and any error message. Do not share passwords, OTPs, card details or bank credentials." />
        {fieldErrors.description ? <p role="alert" className="mt-1.5 text-xs font-bold text-red-600">{fieldErrors.description}</p> : null}
      </div>
      <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-bold text-slate-800">Attachments</p><p className="mt-1 text-xs text-slate-500">Up to 3 private files · PDF, DOCX, JPG, PNG or WEBP · 5 MB each</p></div><button type="button" onClick={() => fileInputRef.current?.click()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:border-orange-300"><Paperclip size={16} /> Add files</button></div>
        <input ref={fileInputRef} type="file" multiple accept=".pdf,.docx,image/jpeg,image/png,image/webp" className="hidden" onChange={chooseAttachments} />
        {attachmentError ? <p role="alert" className="mt-2 text-xs font-bold text-red-600">{attachmentError}</p> : null}
        {attachments.length ? <div className="mt-3 space-y-2">{attachments.map((file, index) => <div key={`${file.name}-${file.size}`} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"><span className="min-w-0 truncate font-semibold text-slate-700">{file.name} · {Math.max(1, Math.round(file.size / 1024))} KB</span><button type="button" onClick={() => setAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Remove ${file.name}`} className="shrink-0 text-slate-400 hover:text-red-600"><X size={16} /></button></div>)}</div> : null}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-xl text-xs leading-5 text-slate-500">Your request is private between you and the KitchenJobs support team. Sensitive payment credentials should never be included.</p>
        <button disabled={submitting} className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-6 py-3 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-60">
          {submitting ? <LoaderCircle size={17} className="animate-spin" /> : <Send size={17} />} Create request
        </button>
      </div>
    </form>
  );
}
