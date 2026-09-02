"use client";

import { useEffect, useState } from "react";
import { Square, Volume2 } from "lucide-react";

import { useLanguage } from "@/i18n/useLanguage";
import { candidateDocumentLanguage } from "@/lib/candidateLocale";

export default function SpeakTextButton({ text, className = "" }) {
  const { language, t } = useLanguage();
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const toggle = () => {
    if (!("speechSynthesis" in window) || !text) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(String(text));
    utterance.lang = candidateDocumentLanguage(language);
    utterance.rate = 0.9;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <button
      aria-pressed={speaking}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 text-xs font-bold text-orange-700 transition hover:bg-orange-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${className}`}
      onClick={toggle}
      type="button"
    >
      {speaking ? <Square aria-hidden="true" className="h-4 w-4 fill-current" /> : <Volume2 aria-hidden="true" className="h-4 w-4" />}
      {speaking ? t("stopListening") : t("listen")}
    </button>
  );
}
