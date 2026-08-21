"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import JobCard from "./JobCard";
import { SectionHeader } from "@/components/ui/kitchen";
import { apiFetch } from "@/lib/apiClient";

export default function FeaturedJobs() {
  const sliderRef = useRef(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams({
      limit: "9",
      sort: "latest",
      opportunityType: "jobs",
      jobType: "full_time,part_time,contract,freelance,temporary",
    });

    apiFetch(`/jobs?${query.toString()}`)
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || "Unable to load jobs.");
        return result.data?.jobs || [];
      })
      .then((items) => {
        if (active) {
          setJobs(items.map((job) => ({
            ...job,
            featured: Boolean(job.isFeatured),
          })));
        }
      })
      .catch(() => {
        if (active) setJobs([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const scrollLeft = () => {
    sliderRef.current?.scrollBy({ left: -380, behavior: "smooth" });
  };

  const scrollRight = () => {
    sliderRef.current?.scrollBy({ left: 380, behavior: "smooth" });
  };

  return (
    <section className="kj-section-soft">
      <div className="absolute -left-24 top-16 h-72 w-72 rounded-full bg-orange-100/70 blur-3xl" />
      <div className="absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-blue-100/60 blur-3xl" />

      <div className="kj-container relative">
        <div className="mb-12">
          <SectionHeader
            eyebrow="Latest Jobs"
            title="Current kitchen"
            accent="opportunities"
            description="Explore active chef, cook, bakery, kitchen supervisor, production, packing and helper roles published by employers."
            action={
              <div className="flex items-center gap-3">
                <SliderButton label="Previous featured jobs" onClick={scrollLeft}>
                  <ChevronLeft size={20} />
                </SliderButton>

                <SliderButton label="Next featured jobs" onClick={scrollRight}>
                  <ChevronRight size={20} />
                </SliderButton>

                <Link href="/jobs" className="kj-button-secondary px-5">
                  View All Jobs →
                </Link>
              </div>
            }
          />
        </div>

        <div
          ref={sliderRef}
          className="-mx-4 flex snap-x gap-5 overflow-x-auto scroll-smooth px-4 py-6 scrollbar-hide"
        >
          {jobs.map((job) => (
            <div
              key={job.id}
              className="min-w-[300px] snap-start sm:min-w-[320px] lg:min-w-[calc(33.333%-14px)]"
            >
              <JobCard job={job} />
            </div>
          ))}
          {!loading && jobs.length === 0 ? (
            <div className="w-full rounded-2xl border border-dashed border-orange-200 bg-white p-8 text-center text-sm font-semibold text-gray-500">
              New kitchen jobs will appear here after employers publish them.
            </div>
          ) : null}
          {loading ? (
            <div className="w-full rounded-2xl border border-orange-100 bg-white p-8 text-center text-sm font-semibold text-gray-500">
              Loading current jobs...
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function SliderButton({ children, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="hidden h-12 w-12 items-center justify-center rounded-2xl border border-orange-200 bg-white text-orange-500 shadow-sm transition hover:bg-orange-50 md:flex"
    >
      {children}
    </button>
  );
}
