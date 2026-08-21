"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import FilterChip from "./FilterChip";
import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";
import { translateOpportunityText } from "@/lib/opportunityTranslation";

export default function SearchableMultiSelect({
  options,
  selected,
  onChange,
  placeholder,
  emptyText,
  maxSuggestions = 7,
}) {
  const { t, language } = useCandidateLanguage();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef(null);
  const listboxId = useId();

  const optionMap = useMemo(
    () => new Map(options.map((option) => [option.value, option])),
    [options]
  );

  const suggestions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return options
      .filter((option) => !selected.includes(option.value))
      .filter(
        (option) =>
          !normalizedQuery ||
          option.label.toLowerCase().includes(normalizedQuery) ||
          translateOpportunityText(option.label, language)
            .toLowerCase()
            .includes(normalizedQuery)
      )
      .slice(0, maxSuggestions);
  }, [language, maxSuggestions, options, query, selected]);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  const selectOption = (value) => {
    onChange([...selected, value]);
    setQuery("");
    setOpen(false);
    setActiveIndex(-1);
  };

  const removeOption = (value) =>
    onChange(selected.filter((item) => item !== value));

  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) =>
        Math.min(index + 1, suggestions.length - 1)
      );
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    }
    if (event.key === "Enter" && open && suggestions[activeIndex]) {
      event.preventDefault();
      selectOption(suggestions[activeIndex].value);
    }
  };

  return (
    <div ref={rootRef} className="relative space-y-3">
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selected.map((value) => (
            <FilterChip
              key={value}
              label={translateOpportunityText(optionMap.get(value)?.label || value, language)}
              onRemove={() => removeOption(value)}
            />
          ))}
        </div>
      )}

      <label className="flex items-center rounded-xl border border-orange-100 bg-[#FFFCFA] px-3 py-2.5 transition focus-within:border-orange-300 focus-within:bg-white">
        <Search size={15} className="mr-2 shrink-0 text-gray-400" />
        <input
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          role="combobox"
          aria-controls={listboxId}
          aria-expanded={open}
          aria-autocomplete="list"
          className="w-full bg-transparent text-sm text-gray-700 outline-none placeholder:text-gray-400"
        />
      </label>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-56 overflow-y-auto rounded-xl border border-orange-100 bg-white p-1.5 shadow-xl shadow-orange-100/50"
        >
          {suggestions.map((option, index) => (
            <button
              type="button"
              role="option"
              aria-selected={activeIndex === index}
              key={option.value}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => selectOption(option.value)}
              className={`w-full rounded-lg px-3 py-2.5 text-left text-sm transition ${
                activeIndex === index
                  ? "bg-orange-50 font-semibold text-[#F97316]"
                  : "text-gray-700 hover:bg-orange-50 hover:text-[#F97316]"
              }`}
            >
              {translateOpportunityText(option.label, language)}
            </button>
          ))}
          {suggestions.length === 0 && (
            <p className="px-3 py-4 text-center text-xs text-gray-400">
              {emptyText || t("noResultsFound")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
