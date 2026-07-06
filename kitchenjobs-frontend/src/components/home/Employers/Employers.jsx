import React from 'react'
import {
  ArrowRight,
  Building2,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";

const Employers = () => {
  return (
    <div>
        {/* For Employers */}
            <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
              <div className="grid gap-8 overflow-hidden rounded-[34px] border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-white p-8 shadow-sm lg:grid-cols-[1fr_360px] lg:p-10">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-orange-700 shadow-sm">
                    <Building2 size={16} />
                    For Recruiters
                  </div>
      
                  <h2 className="mt-5 heading-font text-3xl font-bold text-[#1F2937]">
                    Hire chefs, cooks, hotel staff and restaurant teams faster.
                  </h2>
      
                  <p className="mt-4 max-w-2xl text-sm leading-7 text-gray-500">
                    Post jobs, review applications, shortlist candidates and schedule
                    interviews from one hospitality-focused hiring platform.
                  </p>
      
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      href="/recruiters"
                      className="inline-flex items-center gap-2 rounded-xl bg-orange-700 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-800"
                    >
                      Start Hiring
                      <ArrowRight size={16} />
                    </Link>
      
                    <Link
                      href="/contact"
                      className="inline-flex rounded-xl border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-orange-700 transition hover:bg-orange-50"
                    >
                      Talk to Sales
                    </Link>
                  </div>
                </div>
      
              <div className="relative flex items-center justify-center">
  <div className="absolute inset-0 rounded-[40px] bg-orange-100/40 blur-3xl" />

  <div className="relative overflow-hidden rounded-[32px] border border-orange-100 bg-white p-4 shadow-[0_25px_70px_rgba(249,115,22,0.12)]">
    <Image
      src="/images/recruiter-illustration.png"
      alt="Recruiter Hiring Illustration"
      width={420}
      height={280}
      sizes="(max-width: 1024px) 280px, 360px"
      loading="lazy"
      className="h-auto w-full max-w-[420px] object-contain"
    />
  </div>
</div>
              </div>
            </section>
      
    </div>
  )
}

export default Employers
