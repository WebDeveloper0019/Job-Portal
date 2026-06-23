"use client";

import { SlidersHorizontal } from "lucide-react";
import FilterSection from "./FilterSection";
import SearchableMultiSelect from "./SearchableMultiSelect";
import SalaryRangeSlider from "./SalaryRangeSlider";
import {
  CATEGORY_OPTIONS,
  JOB_TYPE_OPTIONS,
  POSTED_DATE_OPTIONS,
} from "@/constants/jobFilters";

const CheckboxGroup = ({ options, selected, onChange }) => {
  const toggle = (value) => {
    onChange(
      selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value]
    );
  };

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
            onChange={() => toggle(option.value)}
            className="h-4 w-4 rounded border-orange-200 accent-[#F97316]"
          />
          {option.label}
        </label>
      ))}
    </div>
  );
};

export function FilterPanelContent({
  filters,
  onChange,
  idPrefix = "desktop-filter",
}) {
  const update = (key, value) => onChange({ ...filters, [key]: value });

  return (
    <div>
      <FilterSection title="Job Type">
        <CheckboxGroup
          options={JOB_TYPE_OPTIONS}
          selected={filters.jobType}
          onChange={(value) => update("jobType", value)}
        />
      </FilterSection>

      <FilterSection title="Expected Salary">
        <SalaryRangeSlider
          valueMin={filters.salaryMinLpa}
          valueMax={filters.salaryMaxLpa}
          onChange={({ min, max }) =>
            onChange({
              ...filters,
              salaryMinLpa: min,
              salaryMaxLpa: max,
            })
          }
        />
      </FilterSection>

      <FilterSection title="Hospitality Category">
        <SearchableMultiSelect
          options={CATEGORY_OPTIONS}
          selected={filters.categories}
          onChange={(value) => update("categories", value)}
          placeholder="Search category..."
        />
      </FilterSection>

      <FilterSection title="Posted Date">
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
              {option.label}
            </label>
          ))}
        </div>
      </FilterSection>
    </div>
  );
}

export default function FilterSidebar({ filters, onChange, onClear }) {
  return (
    <div className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="heading-font text-lg font-bold text-[#1F2937]">
            Filters
          </h2>
          <p className="mt-1 text-xs text-gray-500">Refine your job search</p>
        </div>
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-orange-50 text-[#F97316]">
          <SlidersHorizontal size={18} />
        </div>
      </div>

      <button
        type="button"
        onClick={onClear}
        className="mt-5 w-full rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50"
      >
        Clear All Filters
      </button>

      <div className="mt-2">
        <FilterPanelContent filters={filters} onChange={onChange} />
      </div>
    </div>
  );
}
