"use client";

import { useState } from "react";
import Image from "next/image";
import { Star, UserRound } from "lucide-react";

export default function TestimonialCard({
  quote,
  name,
  role,
  company,
  image,
}) {
  const [expanded, setExpanded] = useState(false);
  const isLong = quote.length > 170;

  return (
    <div className="group flex h-full flex-col rounded-[32px] border border-orange-100 bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y- hover:border-orange-200 hover:shadow-[0_25px_70px_rgba(249,115,22,0.15)]">
      <div className="flex gap-1 text-[#F97316]">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star key={star} size={17} className="fill-[#F97316]" />
        ))}
      </div>

      <div className="mt-5 flex-1">
        <p
          className={`body-font text-[15px] leading-7 text-gray-600 ${
            expanded ? "" : "line-clamp-4"
          }`}
        >
          “{quote}”
        </p>

        {isLong && (
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="mt-3 text-sm font-semibold text-[#F97316] hover:underline"
          >
            {expanded ? "Read Less" : "Read More"}
          </button>
        )}
      </div>

      <div className="mt-7 border-t border-orange-100 pt-5">
        <div className="flex items-center gap-4">
          {image ? (
            <Image
              src={image}
              alt={name}
              width={56}
              height={56}
              className="h-14 w-14 rounded-4xl object-cover ring-2 ring-orange-100"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-100 to-orange-50 text-[#F97316] ring-2 ring-orange-100">
              <UserRound size={24} />
            </div>
          )}

          <div>
            <h4 className="heading-font text-base font-bold text-[#1F2937]">
              {name}
            </h4>

            <p className="body-font mt-1 text-sm text-gray-500">{role}</p>

            {company && (
              <p className="body-font text-sm font-semibold text-[#F97316]">
                {company}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}