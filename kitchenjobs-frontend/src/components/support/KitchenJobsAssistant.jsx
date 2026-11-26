"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, BookOpen, Bot, Headphones, MessageCircleQuestion, Mic, MicOff, Send, Sparkles, X } from "lucide-react";
import { useAppSelector } from "@/redux/hooks";
import { apiFetch } from "@/lib/apiClient";
import { useLanguage } from "@/i18n/useLanguage";

const STARTERS = {
  visitor: ["assistantStarterFindJob", "assistantStarterApply", "assistantStarterSafety"],
  candidate: ["assistantStarterApplication", "assistantStarterPayment", "assistantStarterProfile"],
  recruiter: ["assistantStarterJobApproval", "assistantStarterCandidates", "assistantStarterCredits"],
};

const PAGE_STARTERS = [
  [/checkout|billing|payment-result/, "assistantStarterPayment"],
  [/applications?/, "assistantStarterApplication"],
  [/resume|profile/, "assistantStarterProfile"],
  [/recruiter\/jobs/, "assistantStarterJobApproval"],
  [/jobs?\//, "assistantStarterApply"],
];
const ACTION_LABELS = {
  jobs: "assistantActionSearchJobs",
  applications: "assistantViewApplications",
  profile: "assistantOpenProfile",
  resume: "assistantOpenResume",
  billing: "assistantOpenBilling",
  post_job: "assistantCreateJob",
  verification: "assistantReviewAccount",
  support: "assistantCreateTicket",
};

const cleanSubject = (value) => String(value || "KitchenJobs support").replace(/\s+/g, " ").trim().slice(0, 180);

function TypingText({ text, animate = false }) {
  const content = String(text || "");
  const [visible, setVisible] = useState(animate ? "" : content);

  useEffect(() => {
    if (!animate) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const reducedMotionTimer = window.setTimeout(() => setVisible(content), 0);
      return () => window.clearTimeout(reducedMotionTimer);
    }
    let offset = 0;
    const charactersPerTick = Math.max(2, Math.ceil(content.length / 120));
    const timer = window.setInterval(() => {
      offset = Math.min(content.length, offset + charactersPerTick);
      setVisible(content.slice(0, offset));
      if (offset >= content.length) window.clearInterval(timer);
    }, 18);
    return () => window.clearInterval(timer);
  }, [animate, content]);

  return <p className="whitespace-pre-line" aria-label={content}><span aria-hidden="true">{animate ? visible : content}</span></p>;
}

export default function KitchenJobsAssistant() {
  const pathname = usePathname();
  const router = useRouter();
  const { t, language, localeHref, localeTag } = useLanguage();
  const { hasHydrated, user } = useAppSelector((state) => state.auth);
  const role = hasHydrated && ["candidate", "recruiter"].includes(user?.role) ? user.role : "visitor";
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [chatbotEnabled, setChatbotEnabled] = useState(null);
  const inputRef = useRef(null);
  const scrollRef = useRef(null);
  const recognitionRef = useRef(null);
  const nextId = useRef(0);
  const hidden = chatbotEnabled !== true || pathname.startsWith("/kj-ops-console") || pathname.startsWith("/kj-ops-access") || user?.role === "admin";

  const starters = useMemo(() => {
    const base = STARTERS[role];
    const contextual = PAGE_STARTERS.find(([pattern]) => pattern.test(pathname))?.[1];
    return contextual ? [contextual, ...base.filter((key) => key !== contextual)].slice(0, 3) : base;
  }, [pathname, role]);

  useEffect(() => {
    if (!open) return undefined;
    window.setTimeout(() => inputRef.current?.focus(), 0);
    const closeOnEscape = (event) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  useEffect(() => () => recognitionRef.current?.abort?.(), []);

  useEffect(() => {
    let active = true;
    apiFetch("/site-settings")
      .then((response) => response.json())
      .then((result) => { if (active) setChatbotEnabled(result?.data?.chatbotEnabled !== false); })
      .catch(() => { if (active) setChatbotEnabled(true); });
    return () => { active = false; };
  }, []);

  const addMessage = (message) => {
    nextId.current += 1;
    const item = { ...message, id: nextId.current };
    setMessages((current) => [...current, item]);
    return item;
  };

  const sendMessage = async (value) => {
    const question = String(value || "").replace(/\s+/g, " ").trim().slice(0, 500);
    if (question.length < 2 || sending) return;
    const previous = messages.slice(-6).map((message) => ({ role: message.role, text: message.text }));
    setText("");
    addMessage({ role: "user", text: question });
    setSending(true);
    try {
      const response = await apiFetch("/help-articles/assistant", {
        method: "POST",
        timeoutMs: 35_000,
        body: JSON.stringify({ message: question, history: previous, role, language, page: pathname }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || t("assistantChatFailure"));
      addMessage({ role: "assistant", text: result.data?.answer || t("assistantChatFailure"), action: result.data?.action || null, replies: result.data?.suggestedReplies || [], citations: result.data?.citations || [], question, animate: true });
    } catch {
      addMessage({ role: "assistant", text: t("assistantChatFailure"), action: { type: "support", href: "/support/new", label: t("assistantCreateTicket") }, replies: [], citations: [], question, animate: true });
    } finally {
      setSending(false);
    }
  };

  const createTicket = (question) => {
    const subject = cleanSubject(question || messages.findLast((message) => message.role === "user")?.text);
    const transcript = messages.slice(-8).map((message) => `${message.role === "user" ? "Customer" : "KitchenJobs Assistant"}: ${message.text}`).join("\n\n");
    const draft = { category: "technical", subject, description: [`I still need help with: ${subject}`, transcript ? `Assistant conversation:\n\n${transcript}` : "", `Page: ${pathname}`].filter(Boolean).join("\n\n").slice(0, 5000), source: "kitchenjobs_assistant" };
    try { sessionStorage.setItem("kitchenjobs_support_handoff", JSON.stringify(draft)); } catch { /* The support form still opens. */ }
    router.push(localeHref(`/support/new?subject=${encodeURIComponent(subject)}`));
    setOpen(false);
  };

  const followAction = (message) => {
    if (message.action?.type === "support") return createTicket(message.question);
    const href = String(message.action?.href || "");
    if (!href.startsWith("/")) return;
    router.push(role === "recruiter" && href.startsWith("/recruiter") ? href : localeHref(href));
    setOpen(false);
  };

  const startVoice = () => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { addMessage({ role: "assistant", text: t("assistantVoiceUnavailable"), replies: [] }); return; }
    const recognition = new Recognition();
    recognition.lang = localeTag;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = String(event.results?.[0]?.[0]?.transcript || "").trim();
      setText(transcript);
      window.setTimeout(() => sendMessage(transcript), 0);
    };
    recognition.onerror = () => addMessage({ role: "assistant", text: t("assistantVoiceTryAgain"), replies: [] });
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  if (hidden) return null;
  return <div className="fixed bottom-20 right-4 z-[85] sm:bottom-6 sm:right-6 print:hidden">
    {open ? <section role="dialog" aria-modal="false" aria-label={t("assistantTitle")} className="flex h-[min(700px,calc(100dvh-7rem))] w-[min(420px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-2xl shadow-slate-900/20">
      <header className="relative overflow-hidden bg-[#17233f] px-5 py-4 text-white"><div className="absolute -right-8 -top-10 h-28 w-28 rounded-full bg-orange-500/20" /><div className="relative flex items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-orange-500"><Bot size={22} /></span><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h2 className="font-black">{t("assistantTitle")}</h2><span className="h-2 w-2 rounded-full bg-emerald-400" /></div><p className="mt-0.5 text-[11px] font-semibold text-slate-300">{t("guidedAssistantSubtitle")}</p></div><button type="button" onClick={() => setOpen(false)} aria-label={t("assistantClose")} className="grid h-9 w-9 place-items-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white"><X size={19} /></button></div></header>
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto bg-slate-50 px-4 py-5" aria-live="polite">
        <div className="flex items-start gap-2.5"><span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-orange-500 text-white"><Sparkles size={15} /></span><div className="max-w-[84%] rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-700 shadow-sm"><p>{t(role === "candidate" ? "guidedAssistantCandidateGreeting" : role === "recruiter" ? "guidedAssistantRecruiterGreeting" : "guidedAssistantGreeting")}</p></div></div>
        {!messages.length ? <div className="ml-10 flex flex-wrap gap-2">{starters.map((key) => <button key={key} type="button" onClick={() => sendMessage(t(key))} className="rounded-full border border-orange-200 bg-white px-3 py-2 text-left text-xs font-bold text-orange-700 hover:bg-orange-50">{t(key)}</button>)}</div> : null}
        {messages.map((message) => message.role === "user" ? <div key={message.id} className="flex justify-end"><div className="max-w-[84%] rounded-2xl rounded-br-md bg-[#17233f] px-4 py-3 text-sm leading-6 text-white">{message.text}</div></div> : <div key={message.id} className="flex items-start gap-2.5"><span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-orange-500 text-white"><Bot size={15} /></span><div className="max-w-[88%] rounded-2xl rounded-bl-md border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-700 shadow-sm"><TypingText text={message.text} animate={message.animate} />{message.citations?.length ? <div className="mt-3 border-t border-slate-100 pt-3"><p className="text-[10px] font-black uppercase tracking-wide text-slate-400">{t("assistantVerifiedSources")}</p>{message.citations.map((citation) => <Link key={citation.slug} href={localeHref(`/help-center/${citation.slug}`)} onClick={() => setOpen(false)} className="mt-1 flex items-center gap-2 text-xs font-bold text-orange-700 hover:underline"><BookOpen size={13} />{citation.title}</Link>)}</div> : null}{message.action ? <button type="button" onClick={() => followAction(message)} className="mt-3 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-3 text-xs font-black text-white hover:bg-orange-600">{message.action.type === "support" ? <Headphones size={15} /> : <ArrowRight size={15} />}{ACTION_LABELS[message.action.type] ? t(ACTION_LABELS[message.action.type]) : message.action.label}</button> : null}{message.replies?.length ? <div className="mt-3 flex flex-wrap gap-2">{message.replies.map((reply) => <button key={reply} type="button" onClick={() => sendMessage(reply)} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-[11px] font-bold text-slate-700 hover:border-orange-300">{reply}</button>)}</div> : null}</div></div>)}
        {sending ? <div className="flex items-center gap-2.5"><span className="grid h-8 w-8 place-items-center rounded-full bg-orange-500 text-white"><Bot size={15} /></span><div role="status" aria-label={t("assistantThinking")} className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-500"><span>{t("assistantThinking")}</span><span className="flex items-center gap-1" aria-hidden="true"><span className="h-1.5 w-1.5 animate-bounce rounded-full bg-orange-400 [animation-delay:-0.3s]" /><span className="h-1.5 w-1.5 animate-bounce rounded-full bg-orange-500 [animation-delay:-0.15s]" /><span className="h-1.5 w-1.5 animate-bounce rounded-full bg-orange-600" /></span></div></div> : null}
      </div>
      <footer className="border-t border-slate-200 bg-white p-3"><form onSubmit={(event) => { event.preventDefault(); sendMessage(text); }} className="flex items-end gap-2"><label className="sr-only" htmlFor="kitchenjobs-assistant-message">{t("assistantChatPlaceholder")}</label><textarea id="kitchenjobs-assistant-message" ref={inputRef} value={text} onChange={(event) => setText(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendMessage(text); } }} rows={1} maxLength={500} placeholder={t("assistantChatPlaceholder")} className="max-h-24 min-h-12 flex-1 resize-none rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /><button type="button" onClick={listening ? () => recognitionRef.current?.stop?.() : startVoice} aria-label={t("assistantSpeakChoice")} className={`grid h-12 w-12 shrink-0 place-items-center rounded-full border ${listening ? "border-red-200 bg-red-50 text-red-600" : "border-slate-200 text-slate-600 hover:border-orange-300"}`}>{listening ? <MicOff size={18} /> : <Mic size={18} />}</button><button type="submit" disabled={text.trim().length < 2 || sending} aria-label={t("assistantSend")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-40"><Send size={18} /></button></form><div className="mt-2 flex items-center justify-between gap-3 px-1"><p className="text-[9px] leading-4 text-slate-400">{t("guidedAssistantDisclaimer")}</p><Link href={localeHref("/help-center")} onClick={() => setOpen(false)} className="shrink-0 text-[10px] font-black text-orange-600">{t("assistantAllArticles")}</Link></div></footer>
    </section> : <button type="button" onClick={() => setOpen(true)} aria-label={t("assistantButton")} className="group relative flex h-14 items-center gap-2 rounded-full border-2 border-white bg-orange-500 px-4 font-black text-white shadow-xl shadow-orange-900/20 transition hover:-translate-y-0.5 hover:bg-orange-600 focus:outline-none focus:ring-4 focus:ring-orange-200"><MessageCircleQuestion size={22} /><span className="hidden sm:inline">{t("assistantButton")}</span><span className="absolute right-0 top-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" /></button>}
  </div>;
}
