"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Loader2, Plus } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

export default function OpportunityTitleCombobox({
  value,
  canonicalRoleId,
  titleMode = "custom",
  jobType = "full_time",
  category = "",
  onChange,
  placeholder = "",
  disabled = false,
}) {
  const t = useTranslations("ui");
  const listId = useId();
  const requestRef = useRef(0);
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!open || disabled) return;
    const requestId = ++requestRef.current;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          type: "job_role",
          q: String(value || "").trim(),
          opportunityType: jobType === "internship" ? "internship" : "job",
          limit: "10",
        });
        if (category && category !== "other") params.set("category", category);
        let response = await apiFetch(`/master-data/search?${params.toString()}`);
        let result = await readApiJson(response, t("titleSuggestionsFailure"));
        let suggestions = result.data?.suggestions || [];

        if (!suggestions.length && category) {
          params.delete("category");
          response = await apiFetch(`/master-data/search?${params.toString()}`);
          result = await readApiJson(response, t("titleSuggestionsFailure"));
          suggestions = result.data?.suggestions || [];
        }

        if (requestRef.current === requestId) {
          setOptions(suggestions);
          setActiveIndex(0);
        }
      } catch {
        if (requestRef.current === requestId) setOptions([]);
      } finally {
        if (requestRef.current === requestId) setLoading(false);
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [category, disabled, jobType, open, t, value]);

  const selectRole = (role) => {
    const suggestedCategory = role.metadata?.categories?.[0];
    onChange({
      title: role.name,
      canonicalRoleId: role.id,
      titleMode: "catalog",
      customTitle: "",
      suggestedCategory,
    });
    setOpen(false);
  };

  const selectCustomTitle = () => {
    onChange({
      title: String(value || "").trim(),
      canonicalRoleId: "",
      titleMode: "custom",
      customTitle: String(value || "").trim(),
    });
    setOpen(false);
  };

  const handleKeyDown = (event) => {
    if (!open && ["ArrowDown", "Enter"].includes(event.key)) {
      setOpen(true);
      return;
    }
    const itemCount = options.length + 1;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % itemCount);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + itemCount) % itemCount);
    } else if (event.key === "Enter" && open) {
      event.preventDefault();
      if (activeIndex < options.length) selectRole(options[activeIndex]);
      else selectCustomTitle();
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <input
        value={value}
        disabled={disabled}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        autoComplete="off"
        maxLength={140}
        placeholder={placeholder || t("searchHospitalityRole")}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        onKeyDown={handleKeyDown}
        onChange={(event) => {
          const title = event.target.value;
          onChange({
            title,
            canonicalRoleId: "",
            titleMode: "custom",
            customTitle: title,
          });
          setOpen(true);
        }}
        className="w-full rounded-2xl border border-orange-100 bg-white px-4 py-3 pr-10 text-sm text-slate-900 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 disabled:bg-slate-50"
      />
      {loading ? (
        <Loader2 className="absolute right-3 top-3.5 h-4 w-4 animate-spin text-orange-500" />
      ) : canonicalRoleId && titleMode === "catalog" ? (
        <Check className="absolute right-3 top-3.5 h-4 w-4 text-emerald-600" />
      ) : null}

      {open ? (
        <div
          id={listId}
          role="listbox"
          className="absolute z-40 mt-2 max-h-72 w-full overflow-y-auto rounded-2xl border border-orange-100 bg-white p-1.5 shadow-xl"
        >
          {options.map((role, index) => (
            <button
              key={role.id}
              type="button"
              role="option"
              aria-selected={activeIndex === index}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => selectRole(role)}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm ${
                activeIndex === index ? "bg-orange-50 text-orange-700" : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span>{role.name}</span>
              <span className="text-[11px] text-slate-400">{t("suggested")}</span>
            </button>
          ))}
          <button
            type="button"
            role="option"
            aria-selected={activeIndex === options.length}
            onMouseDown={(event) => event.preventDefault()}
            onClick={selectCustomTitle}
            className={`flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold ${
              activeIndex === options.length ? "bg-orange-50 text-orange-700" : "text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Plus className="h-4 w-4" />
            Can&apos;t find the title? Add another title
          </button>
        </div>
      ) : null}
      <p className="mt-1 text-xs text-slate-500">
        {titleMode === "catalog" && canonicalRoleId
          ? t("suggestedRoleSelected")
          : t("customTitleModeration")}
      </p>
    </div>
  );
}
