"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, Clock3, MapPin } from "lucide-react";

export default function OpportunityNotFound({
  type,
  similar = [],
}) {
  const isInternship = type === "internship";
  const listingHref = isInternship ? "/internships" : "/jobs";
  const noun = isInternship ? "Internship" : "Job";

  return (
    <main className="min-h-screen bg-[#F6FBFF]">
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-[32px] border border-orange-100 bg-white p-7 text-center shadow-sm sm:p-10">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-orange-50 text-[#F97316]">
            <BriefcaseBusiness size={26} />
          </span>
          <h1 className="heading-font mt-5 text-3xl font-bold text-[#1F2937]">
            {noun} expired or not found
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-gray-500">
            This opportunity may have closed, expired, or been removed by the
            employer. Explore currently active opportunities instead.
          </p>
          <Link
            href={listingHref}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-orange-200 hover:bg-orange-600"
          >
            Browse all {isInternship ? "internships" : "jobs"}
            <ArrowRight size={17} />
          </Link>
        </div>

        {similar.length > 0 && (
          <section className="mt-10">
            <h2 className="heading-font text-2xl font-bold text-[#1F2937]">
              Similar {isInternship ? "internships" : "jobs"}
            </h2>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {similar.map((item) => (
                <Link
                  key={item.id}
                  href={`${listingHref}/${item.slug}`}
                  className="flex gap-4 rounded-[24px] border border-orange-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-orange-200"
                >
                  <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-orange-100 bg-orange-50">
                    <Image
                      src={item.logo}
                      alt={item.company}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </span>
                  <span className="min-w-0">
                    <span className="heading-font block truncate text-base font-bold text-[#1F2937]">
                      {item.title}
                    </span>
                    <span className="mt-1 block truncate text-sm text-gray-600">
                      {item.company}
                    </span>
                    <span className="mt-3 flex flex-wrap gap-3 text-xs text-gray-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={13} />
                        {item.location}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 size={13} />
                        {item.posted}
                      </span>
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </section>
    </main>
  );
}
