"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import TestimonialCard from "./TestimonialCard";

export default function TestimonialSlider({ testimonials }) {
  const sliderRef = useRef(null);

  const scrollLeft = () => {
    sliderRef.current?.scrollBy({
      left: -420,
      behavior: "smooth",
    });
  };

  const scrollRight = () => {
    sliderRef.current?.scrollBy({
      left: 420,
      behavior: "smooth",
    });
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-wide text-[#F97316]">
            Recruiter Stories
          </p>

          <h2 className="mt-3 text-3xl font-bold text-[#1F2937]">
            Hospitality teams hire faster with KitchenJobs
          </h2>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-gray-500">
            See how hospitality teams are reducing hiring time and finding
            better candidates.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={scrollLeft}
            aria-label="Show previous recruiter story"
            className="flex h-12 w-12 items-center justify-center rounded-2xl border border-orange-100 bg-white text-[#1F2937] transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#F97316]"
          >
            <ChevronLeft size={20} />
          </button>

          <button
            type="button"
            onClick={scrollRight}
            aria-label="Show next recruiter story"
            className="flex h-12 w-12 items-center justify-center rounded-2xl border border-orange-100 bg-white text-[#1F2937] transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#F97316]"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

        <div
  ref={sliderRef}
  className="
    -mx-4
    flex
    snap-x
    gap-5
    overflow-x-auto
    overflow-y-visible
    scroll-smooth
    px-4
    py-6
    scrollbar-hide
  "
>
     
        {testimonials.map((item) => (
          <div
            key={item.name}
            className="min-w-full snap-start sm:min-w-[calc(50%-10px)] lg:min-w-[calc(33.333%-14px)]"
          >
            <TestimonialCard
              quote={item.quote}
              name={item.name}
              role={item.role}
              company={item.company}
              image={item.image}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
