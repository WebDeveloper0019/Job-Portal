"use client";

import { SlidersHorizontal } from "lucide-react";
import FilterSection from "@/components/jobs/FilterSection";
import SearchableMultiSelect from "@/components/jobs/SearchableMultiSelect";
import StipendRangeSlider from "./StipendRangeSlider";
import {
  CATEGORY_OPTIONS,
  POSTED_DATE_OPTIONS,
} from "@/constants/jobFilters";
import { INTERNSHIP_DURATION_OPTIONS } from "@/constants/internshipFilters";
import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";
import { translateOpportunityText } from "@/lib/opportunityTranslation";

const CheckboxGroup = ({ options, selected, onChange }) => {
  const { language } = useCandidateLanguage();
  return (
  <div className="space-y-2.5">
    {options.map((option) => (
      <label
        key={option.value}
        className="flex cursor-pointer items-center gap-2.5 text-sm text-gray-600"
      >
        <input
          type="checkbox"
          checked={selected.includes(option.value)}
          onChange={() =>
            onChange(
              selected.includes(option.value)
                ? selected.filter((value) => value !== option.value)
                : [...selected, option.value]
            )
          }
          className="h-4 w-4 rounded border-orange-200 accent-[#F97316]"
        />
        {translateOpportunityText(option.label, language)}
      </label>
    ))}
  </div>
  );
};

export function InternshipFilterContent({
  filters,
  onChange,
  idPrefix = "internship-desktop",
}) {
  const { t, language } = useCandidateLanguage();
  const update = (key, value) => onChange({ ...filters, [key]: value });

  return (
    <div>
      <FilterSection title={t("duration")}>
        <CheckboxGroup
          options={INTERNSHIP_DURATION_OPTIONS}
          selected={filters.durationBands}
          onChange={(value) => update("durationBands", value)}
        />
      </FilterSection>
      <FilterSection title={t("monthlyStipend")}>
        <StipendRangeSlider
          valueMin={filters.stipendMin}
          valueMax={filters.stipendMax}
          onChange={({ min, max }) =>
            onChange({ ...filters, stipendMin: min, stipendMax: max })
          }
        />
      </FilterSection>
      <FilterSection title={t("kitchenTrainingCategory")}>
        <SearchableMultiSelect
          options={CATEGORY_OPTIONS}
          selected={filters.categories}
          onChange={(value) => update("categories", value)}
          placeholder={t("searchCategory")}
        />
      </FilterSection>
      <FilterSection title={t("postedDate")}>
        <div className="space-y-2.5">
          {POSTED_DATE_OPTIONS.map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer items-center gap-2.5 text-sm text-gray-600"
            >
              <input
                type="radio"
                name={`${idPrefix}-posted-date`}
                checked={filters.postedDate === option.value}
                onChange={() => update("postedDate", option.value)}
                className="h-4 w-4 accent-[#F97316]"
              />
              {translateOpportunityText(option.label, language)}
            </label>
          ))}
        </div>
      </FilterSection>
    </div>
  );
}

export default function InternshipFilterSidebar({
  filters,
  onChange,
  onClear,
}) {
  const { t } = useCandidateLanguage();
  return (
    <div className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="heading-font text-lg font-bold text-[#1F2937]">
            {t("filters")}
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            {t("refineInternships")}
          </p>
        </div>
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-orange-50 text-[#F97316]">
          <SlidersHorizontal size={18} />
        </div>
      </div>
      <button
        type="button"
        onClick={onClear}
        className="mt-5 w-full rounded-xl border border-orange-200 px-4 py-2.5 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50"
      >
        {t("clearAllFilters")}
      </button>
      <div className="mt-2">
        <InternshipFilterContent filters={filters} onChange={onChange} />
      </div>
    </div>
  );
}
