"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { FilterPanelContent } from "./FilterSidebar";
import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";

export default function MobileFilterDrawer({
  open,
  filters,
  onClose,
  onApply,
  onClear,
}) {
  if (!open) return null;

  return (
    <MobileFilterDrawerContent
      filters={filters}
      onClose={onClose}
      onApply={onApply}
      onClear={onClear}
    />
  );
}

function MobileFilterDrawerContent({ filters, onClose, onApply, onClear }) {
  const { t } = useCandidateLanguage();
  const [draft, setDraft] = useState(filters);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[10000] bg-black/35 lg:hidden">
      <div className="absolute inset-x-0 bottom-0 flex max-h-[92dvh] flex-col rounded-t-[28px] bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl">
        <header className="flex items-center justify-between border-b border-orange-100 px-5 py-4">
          <h2 className="heading-font text-xl font-bold text-[#1F2937]">
            {t("filters")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="grid h-10 w-10 place-items-center rounded-xl bg-gray-50 text-gray-600"
            aria-label={t("closeFilters")}
          >
            <X size={20} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 pb-4">
          <FilterPanelContent
            filters={draft}
            onChange={setDraft}
            idPrefix="mobile-filter"
          />
        </div>

        <div className="grid shrink-0 grid-cols-[0.8fr_1.2fr] gap-3 border-t border-orange-100 bg-white p-4">
          <button
            type="button"
            onClick={() => {
              const cleared = onClear(false);
              setDraft(cleared);
            }}
            className="min-h-12 rounded-xl border border-slate-300 px-4 text-sm font-bold text-slate-700"
          >
            {t("clearAll")}
          </button>
          <button
            type="button"
            onClick={() => onApply(draft)}
            className="min-h-12 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-orange-200"
          >
            {t("applyFilters")}
          </button>
        </div>
      </div>
    </div>
  );
}
