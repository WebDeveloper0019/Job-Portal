"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

export default function FaqItem({
  question,
  answer,
  bordered = true,
}) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className={
        bordered
          ? "border-b border-orange-100"
          : ""
      }
    >
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="
          flex
          w-full
          items-center
          justify-between
          gap-4
          p-6
          text-left
          transition
          hover:bg-orange-50/50
        "
      >
        <h3 className="heading-font text-base font-bold text-[#1F2937]">
          {question}
        </h3>

        <div
          className={`
            flex
            h-10
            w-10
            shrink-0
            items-center
            justify-center
            rounded-xl
            bg-orange-50
            text-[#F97316]
            transition-all
            duration-300
            ${
              open
                ? "rotate-180 bg-[#F97316] text-white"
                : ""
            }
          `}
        >
          <ChevronDown size={18} />
        </div>
      </button>

      <div
        className={`
          grid
          transition-all
          duration-300
          ease-in-out
          ${
            open
              ? "grid-rows-[1fr]"
              : "grid-rows-[0fr]"
          }
        `}
      >
        <div className="overflow-hidden">
          <p
            className="
              body-font
              px-6
              pb-6
              pr-20
              text-sm
              leading-7
              text-gray-500
            "
          >
            {answer}
          </p>
        </div>
      </div>
    </div>
  );
}