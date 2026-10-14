"use client";

import { useState } from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/apiClient";

export default function HelpArticleFeedback({ slug }) {
  const [choice, setChoice] = useState(null);
  const [saving, setSaving] = useState(false);
  const vote = async (helpful) => {
    setSaving(true);
    try {
      const response = await apiFetch(`/help-articles/${encodeURIComponent(slug)}/helpful`, { method: "POST", body: JSON.stringify({ helpful }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to save feedback.");
      setChoice(helpful);
      toast.success(result.message);
    } catch (error) { toast.error(error.message); }
    finally { setSaving(false); }
  };
  return <section className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 p-5"><h2 className="font-extrabold text-slate-900">Was this article helpful?</h2><p className="mt-1 text-xs text-slate-600">Your answer helps us improve the Help Centre.</p><div className="mt-4 flex gap-3"><button type="button" disabled={saving || choice !== null} onClick={() => vote(true)} className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold disabled:opacity-70 ${choice === true ? "border-emerald-300 bg-emerald-100 text-emerald-700" : "bg-white"}`}><ThumbsUp size={16} /> Yes</button><button type="button" disabled={saving || choice !== null} onClick={() => vote(false)} className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold disabled:opacity-70 ${choice === false ? "border-orange-300 bg-orange-100 text-orange-700" : "bg-white"}`}><ThumbsDown size={16} /> No</button></div></section>;
}
