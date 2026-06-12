"use client";

import { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import JobCard from "./JobCard";
import { FEATURED_JOBS } from "@/constants/jobs";

export default function FeaturedJobs() {
  const sliderRef = useRef(null);

  const scrollLeft = () => {
    sliderRef.current?.scrollBy({ left: -380, behavior: "smooth" });
  };

  const scrollRight = () => {
    sliderRef.current?.scrollBy({ left: 380, behavior: "smooth" });
  };

  return (
    <section className="relative overflow-hidden bg-[#F6FBFF] py-24">
      <div className="absolute -left-24 top-16 h-72 w-72 rounded-full bg-orange-100/70 blur-3xl" />
      <div className="absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-blue-100/60 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="body-font text-sm font-bold uppercase tracking-[0.2em] text-[#F97316]">
              Featured Jobs
            </p>

            <h2 className="mt-4 heading-font text-3xl font-bold leading-tight text-[#1F2937] md:text-5xl">
              Handpicked hospitality
              <span className="block text-[#F97316]">jobs for you</span>
            </h2>

            <p className="mt-5 max-w-2xl body-font text-sm leading-7 text-gray-500">
              Explore premium chef, restaurant, hotel and cloud kitchen jobs
              from verified hospitality employers.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={scrollLeft}
              className="hidden h-12 w-12 items-center justify-center rounded-2xl border border-orange-200 bg-white text-[#F97316] shadow-sm transition hover:bg-orange-50 md:flex"
            >
              <ChevronLeft size={20} />
            </button>

            <button
              type="button"
              onClick={scrollRight}
              className="hidden h-12 w-12 items-center justify-center rounded-2xl border border-orange-200 bg-white text-[#F97316] shadow-sm transition hover:bg-orange-50 md:flex"
            >
              <ChevronRight size={20} />
            </button>

            <Link
              href="/jobs"
              className="inline-flex rounded-xl border border-orange-200 bg-white px-5 py-3 text-sm font-semibold text-[#F97316] shadow-sm transition hover:bg-orange-50"
            >
              View All Jobs →
            </Link>
          </div>
        </div>

      <div
  ref={sliderRef}
  className="-mx-4 flex snap-x gap-5 overflow-x-auto scroll-smooth px-4 py-6 scrollbar-hide"
>
  {FEATURED_JOBS.map((job) => (
    <div
      key={job.id}
      className="min-w-[300px] snap-start sm:min-w-[320px] lg:min-w-[calc(33.333%-14px)]"
    >
      <JobCard job={job} />
    </div>
  ))}
</div>
      </div>
    </section>
  );
}