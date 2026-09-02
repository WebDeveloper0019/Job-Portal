"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Globe2, X } from "lucide-react";

export default function LanguageMenu({ language, onChange, options, labels }) {
  const dialog = useRef(null);
  const trigger = useRef(null);
  const previousOverflow = useRef("");
  const previousPaddingRight = useRef("");
  const locked = useRef(false);
  useEffect(() => () => {
    if (locked.current) {
      document.body.style.overflow = previousOverflow.current;
      document.body.style.paddingRight = previousPaddingRight.current;
    }
  }, []);
  const id = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const close = () => dialog.current?.close();
  const selected = options.find((option) => option.value === language);

  return <>
    <button ref={trigger} type="button" aria-haspopup="dialog" aria-controls={id}
      aria-label={`${labels.language}: ${selected?.label || ""}`}
      className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-orange-100 bg-white px-2 text-sm font-bold text-slate-800 focus-visible:outline-2 focus-visible:outline-orange-500 sm:px-3"
      onClick={() => {
        previousOverflow.current = document.body.style.overflow;
        previousPaddingRight.current = document.body.style.paddingRight;
        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
        if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;
        locked.current = true;
        document.body.style.overflow = "hidden";
        setQuery("");
        setOpen(true);
        dialog.current?.showModal();
      }}>
      <Globe2 aria-hidden="true" className="h-5 w-5 shrink-0 text-orange-600" />
      <span lang={language}>{selected?.label}</span>
      <ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`} />
    </button>
    <dialog ref={dialog} id={id} aria-labelledby={`${id}-title`}
      onClose={() => { setOpen(false); document.body.style.overflow = previousOverflow.current; document.body.style.paddingRight = previousPaddingRight.current; locked.current = false; trigger.current?.focus({ preventScroll: true }); }}
      className="fixed inset-0 m-0 mt-auto max-h-[85dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl border-0 bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-slate-950 shadow-xl backdrop:bg-slate-950/50 sm:m-auto sm:max-w-sm sm:rounded-2xl">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id={`${id}-title`} className="text-lg font-bold">{labels.choose}</h2>
        <button type="button" onClick={close} aria-label={labels.close} className="grid h-11 w-11 place-items-center rounded-xl focus-visible:outline-2 focus-visible:outline-orange-500"><X aria-hidden="true" className="h-5 w-5" /></button>
      </div>
      {options.length > 6 && <input type="search" aria-label={labels.search} placeholder={labels.search} value={query} onChange={(event) => setQuery(event.target.value)} className="mb-3 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base" />}
      <div className="grid gap-2">
        {options.filter((option) => option.label.toLocaleLowerCase().includes(query.toLocaleLowerCase())).map((option) => <button
          type="button" key={option.value} lang={option.value} aria-pressed={option.value === language}
          onClick={() => { close(); onChange(option.value); }}
          className={`flex min-h-12 items-center justify-between gap-3 rounded-xl border px-4 py-3 text-start text-base font-semibold focus-visible:outline-2 focus-visible:outline-orange-500 ${option.value === language ? "border-orange-500 bg-orange-50 text-orange-800" : "border-slate-200"}`}>
          {option.label}{option.value === language && <Check aria-hidden="true" className="h-5 w-5 shrink-0" />}
        </button>)}
      </div>
    </dialog>
  </>;
}
