"use client";

import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";

const marks = [0, 10000, 20000, 30000, 40000, 50000];
const format = (value) =>
  value === 0 ? "\u20B90" : `\u20B9${Math.round(value / 1000)}k`;

export default function StipendRangeSlider({
  valueMin,
  valueMax,
  onChange,
}) {
  const { t, language } = useCandidateLanguage();
  const min = 0;
  const max = 50000;
  const step = 1000;
  const numericMin = Number.isFinite(Number(valueMin))
    ? Math.max(min, Math.min(Number(valueMin), max - step))
    : min;
  const numericMax = Number.isFinite(Number(valueMax))
    ? Math.min(max, Math.max(Number(valueMax), numericMin + step))
    : max;
  const minPercent = (numericMin / max) * 100;
  const maxPercent = (numericMax / max) * 100;

  return (
    <div>
      <div className="mb-4 flex items-center justify-between rounded-xl bg-orange-50 px-3 py-2 text-sm font-bold text-[#F97316]">
        <span>{format(numericMin)}</span>
        <span className="text-orange-300">-</span>
        <span>{format(numericMax)}{language === "hi" ? "/माह" : "/month"}</span>
      </div>
      <div className="relative h-7">
        <div className="absolute left-0 right-0 top-3 h-1.5 rounded-full bg-orange-100" />
        <div
          className="absolute top-3 h-1.5 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316]"
          style={{ left: `${minPercent}%`, right: `${100 - maxPercent}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={numericMin}
          onChange={(event) =>
            onChange({
              min: Math.min(Number(event.target.value), numericMax - step),
              max: numericMax,
            })
          }
          aria-label={t("minimumMonthlyStipend")}
          className="job-range-input absolute inset-0 w-full"
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={numericMax}
          onChange={(event) =>
            onChange({
              min: numericMin,
              max: Math.max(Number(event.target.value), numericMin + step),
            })
          }
          aria-label={t("maximumMonthlyStipend")}
          className="job-range-input absolute inset-0 w-full"
        />
      </div>
      <div className="relative mt-2 h-5 text-[9px] font-medium text-gray-400">
        {marks.map((mark) => (
          <span
            key={mark}
            className="absolute -translate-x-1/2 whitespace-nowrap first:translate-x-0 last:-translate-x-full"
            style={{ left: `${(mark / max) * 100}%` }}
          >
            {format(mark)}
          </span>
        ))}
      </div>
    </div>
  );
}
