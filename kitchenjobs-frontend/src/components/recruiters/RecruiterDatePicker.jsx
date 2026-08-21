"use client";

import { useEffect, useRef } from "react";
import flatpickr from "flatpickr";
import "flatpickr/dist/flatpickr.css";
import { CalendarDays } from "lucide-react";

export default function RecruiterDatePicker({
  id,
  value = "",
  onChange,
  minDate = "today",
  maxDate,
  placeholder = "Choose a date",
  ariaLabel = "Choose application deadline",
}) {
  const inputRef = useRef(null);
  const pickerRef = useRef(null);
  const onChangeRef = useRef(onChange);
  const initialValueRef = useRef(value);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!inputRef.current) return undefined;

    pickerRef.current = flatpickr(inputRef.current, {
      allowInput: false,
      dateFormat: "d M Y",
      defaultDate: initialValueRef.current || undefined,
      disableMobile: true,
      minDate,
      maxDate,
      monthSelectorType: "dropdown",
      nextArrow: "&#8250;",
      prevArrow: "&#8249;",
      onChange: (selectedDates, _dateString, instance) => {
        const selectedDate = selectedDates[0];
        onChangeRef.current?.(
          selectedDate ? instance.formatDate(selectedDate, "Y-m-d") : ""
        );
      },
    });

    return () => {
      pickerRef.current?.destroy();
      pickerRef.current = null;
    };
  }, [ariaLabel, maxDate, minDate]);

  useEffect(() => {
    const picker = pickerRef.current;
    if (!picker) return;
    const selectedValue = picker.selectedDates[0]
      ? picker.formatDate(picker.selectedDates[0], "Y-m-d")
      : "";
    if (selectedValue !== value) {
      picker.setDate(value || null, false, "Y-m-d");
    }
  }, [value]);

  return (
    <div className="relative">
      <input
        ref={inputRef}
        id={id}
        type="text"
        readOnly
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="w-full cursor-pointer rounded-2xl border border-orange-100 bg-white px-4 py-3 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
      />
      <button
        type="button"
        aria-label="Open calendar"
        onClick={() => pickerRef.current?.open()}
        className="absolute right-2 top-1/2 z-10 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-xl text-orange-600 transition hover:bg-orange-50 focus:outline-none focus:ring-2 focus:ring-orange-200"
      >
        <CalendarDays className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
}
