"use client";

import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";

const formatSalary = (value, language) =>
  language === "hi" ? `\u20B9${value} लाख/वर्ष` : `\u20B9${value} LPA`;
const salaryMarks = [0, 5, 10, 15, 20, 30, 40, 50];

export default function SalaryRangeSlider({
  min = 0,
  max = 50,
  step = 1,
  valueMin,
  valueMax,
  onChange,
}) {
  const { t, language } = useCandidateLanguage();
  const numericMin = Number.isFinite(Number(valueMin))
    ? Math.max(min, Math.min(Number(valueMin), max - step))
    : min;
  const numericMax = Number.isFinite(Number(valueMax))
    ? Math.min(max, Math.max(Number(valueMax), numericMin + step))
    : max;
  const minPercent = ((numericMin - min) / (max - min)) * 100;
  const maxPercent = ((numericMax - min) / (max - min)) * 100;

  const updateMin = (nextValue) => {
    onChange({
      min: Math.min(Number(nextValue), numericMax - step),
      max: numericMax,
    });
  };

  const updateMax = (nextValue) => {
    onChange({
      min: numericMin,
      max: Math.max(Number(nextValue), numericMin + step),
    });
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between rounded-xl bg-orange-50 px-3 py-2 text-sm font-bold text-[#F97316]">
        <span>{formatSalary(numericMin, language)}</span>
        <span className="text-orange-300">-</span>
        <span>{formatSalary(numericMax, language)}</span>
      </div>

      <div className="relative h-7">
        <div className="absolute left-0 right-0 top-3 h-1.5 rounded-full bg-orange-100" />
        <div
          className="absolute top-3 h-1.5 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316]"
          style={{
            left: `${minPercent}%`,
            right: `${100 - maxPercent}%`,
          }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={numericMin}
          onChange={(event) => updateMin(event.target.value)}
          aria-label={t("minimumAnnualSalary")}
          className="job-range-input absolute inset-0 w-full"
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={numericMax}
          onChange={(event) => updateMax(event.target.value)}
          aria-label={t("maximumAnnualSalary")}
          className="job-range-input absolute inset-0 w-full"
        />
      </div>

      <div className="relative mt-2 h-7 text-[9px] font-medium text-gray-400">
        {salaryMarks.map((mark) => (
          <span
            key={mark}
            className="absolute -translate-x-1/2 whitespace-nowrap first:translate-x-0 last:-translate-x-full"
            style={{ left: `${((mark - min) / (max - min)) * 100}%` }}
          >
            {mark}
          </span>
        ))}
      </div>
    </div>
  );
}
