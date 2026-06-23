"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  Sparkles,
  Star,
  UserRound,
  FileText,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";

const fallbackRecommendedJobs = [
  {
    title: "Commis Chef",
    company: "The Grand Kitchen",
    location: "Delhi",
    type: "Full Time",
    salary: "Rs. 18k - Rs. 25k",
    rating: "4.1",
    logo: "/images/dashboard/company-logo1.svg",
  },
  {
    title: "Sous Chef",
    company: "Urban Spice Hotels",
    location: "Gurugram",
    type: "Full Time",
    salary: "Rs. 35k - Rs. 50k",
    rating: "4.0",
    logo: "/images/dashboard/company-logo1.svg",
  },
  {
    title: "Bakery Assistant",
    company: "Fresh Oven Cafe",
    location: "Noida",
    type: "Internship",
    salary: "Rs. 8k - Rs. 12k",
    rating: "3.8",
    logo: "/images/dashboard/company-logo1.svg",
  },
  {
    title: "Tandoor Chef",
    company: "Royal Spice Kitchen",
    location: "Delhi",
    type: "Full Time",
    salary: "Rs. 25k - Rs. 38k",
    rating: "4.2",
    logo: "/images/dashboard/company-logo1.svg",
  },
  {
    title: "Continental Cook",
    company: "Blue Plate Cafe",
    location: "Mumbai",
    type: "Full Time",
    salary: "Rs. 22k - Rs. 35k",
    rating: "4.0",
    logo: "/images/dashboard/company-logo1.svg",
  },
  {
    title: "Kitchen Helper",
    company: "Quick Bowl Cloud Kitchen",
    location: "Bengaluru",
    type: "Full Time",
    salary: "Rs. 14k - Rs. 18k",
    rating: "3.9",
    logo: "/images/dashboard/company-logo1.svg",
  },
];

const fallbackTopCompanies = [
  {
    name: "Taj Hotels",
    category: "Luxury Hotel Chain",
    rating: "4.2",
    openJobs: "128 open jobs",
    logo: "/images/dashboard/company-logo1.svg",
  },
  {
    name: "Oberoi Group",
    category: "Premium Hospitality",
    rating: "4.3",
    openJobs: "86 open jobs",
    logo: "/images/dashboard/company-logo1.svg",
  },
  {
    name: "Barbeque Nation",
    category: "Restaurant Chain",
    rating: "4.0",
    openJobs: "64 open jobs",
    logo: "/images/dashboard/company-logo1.svg",
  },
  {
    name: "Fresh Oven Cafe",
    category: "Cafe & Bakery",
    rating: "3.9",
    openJobs: "42 open jobs",
    logo: "/images/dashboard/company-logo1.svg",
  },
  {
    name: "Urban Spice Hotels",
    category: "Hotels & Resorts",
    rating: "4.1",
    openJobs: "73 open jobs",
    logo: "/images/dashboard/company-logo1.svg",
  },
];

export default function CandidateDashboardPage() {
  const jobSliderRef = useRef(null);
  const companySliderRef = useRef(null);
  const [recommendedJobs, setRecommendedJobs] = useState([]);
  const [topCompanies, setTopCompanies] = useState([]);

  useEffect(() => {
    let mounted = true;
    apiFetch("/jobs?limit=12&sort=most_relevant")
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || "Unable to load jobs.");
        return result.data?.jobs || [];
      })
      .then((jobs) => {
        if (!mounted) return;
        setRecommendedJobs(jobs);
        const companies = Array.from(
          new Map(
            jobs.map((job) => [
              job.company,
              {
                name: job.company,
                category: job.tags?.[0] || "Hospitality",
                rating: job.rating,
                openJobs: `${jobs.filter((item) => item.company === job.company).length} open jobs`,
                logo: job.logo,
              },
            ])
          ).values()
        );
        setTopCompanies(companies);
      })
      .catch(() => {
        if (!mounted) return;
        setRecommendedJobs(fallbackRecommendedJobs);
        setTopCompanies(fallbackTopCompanies);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const scrollSlider = (ref, direction) => {
    if (!ref.current) return;

    ref.current.scrollBy({
      left: direction === "left" ? -320 : 320,
      behavior: "smooth",
    });
  };

  return (
    <div className="mt-2 space-y-8">
      <section className="relative min-h-[520px] overflow-hidden rounded-[32px] border border-orange-100 bg-white px-8 py-10 shadow-sm lg:px-12">
        <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-orange-100/60 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-44 w-44 rounded-full bg-orange-50 blur-3xl" />

        <div className="relative z-10 grid items-center gap-12 lg:grid-cols-2">
          <div className="max-w-xl">
            <span className="inline-flex body-font items-center rounded-full bg-orange-50 px-4 py-1.5 text-sm font-semibold text-[#F97316]">
              Welcome Back
            </span>

            <h1 className="mt-5 text-4xl font-bold leading-tight text-[#1F2937] lg:text-5xl">
              Find Your Next
              <span className="block text-[#F97316]">Kitchen Job</span>
            </h1>

            <p className="mb-4 mt-4 body-font text-[15px] leading-7 text-gray-500">
              Discover hospitality jobs, internships, and top companies that
              match your skills and career goals.
            </p>

            <div className="mt-7 flex items-center rounded-2xl border border-orange-100 bg-white px-5 py-4 shadow-sm">
              <Search size={20} className="mr-3 shrink-0 text-gray-400" />

              <input
                type="text"
                placeholder="Search chef, hotel, restaurant jobs..."
                className="w-full bg-transparent text-sm text-gray-700 outline-none"
              />

              <Link
                href="/jobs"
                className="hidden rounded-xl bg-[#F97316] px-6 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 sm:inline-flex"
              >
                Search
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/candidate/profile"
                className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-5 py-3 text-sm font-semibold text-white hover:bg-orange-600"
              >
                <UserRound size={17} />
                Complete Profile
              </Link>

              <Link
                href="/jobs"
                className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-white px-5 py-3 text-sm font-semibold text-[#F97316] hover:bg-orange-50"
              >
                <BriefcaseBusiness size={17} />
                Browse Jobs
              </Link>
            </div>
          </div>

          <div className="hidden justify-center lg:flex">
            <Image
              src="/images/dashboard/job-search-illustration.png"
              alt="Kitchen Jobs"
              width={420}
              height={420}
              priority
              className="h-auto w-full max-w-[420px] object-contain"
            />
          </div>
        </div>
      </section>

      <section className="rounded-[30px] bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h2 className=" text-xl font-bold text-[#1F2937]">
              Recommended jobs for you
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Fresh hospitality roles matched with your profile
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => scrollSlider(jobSliderRef, "left")}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-orange-100 bg-white text-gray-600 shadow-sm transition hover:bg-orange-50 hover:text-[#F97316]"
            >
              <ChevronLeft size={19} />
            </button>

            <button
              onClick={() => scrollSlider(jobSliderRef, "right")}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F97316] text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600"
            >
              <ChevronRight size={19} />
            </button>
          </div>
        </div>

        <div
          ref={jobSliderRef}
          className="flex snap-x gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {recommendedJobs.map((job) => (
            <Link
              key={job.id || `${job.title}-${job.company}`}
              href={job.slug ? `/jobs/${job.slug}` : "/jobs"}
              className="group min-w-[285px] snap-start rounded-[24px] border border-orange-100 bg-[#FFFCFA] p-5 transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-[0_20px_50px_rgba(249,115,22,0.14)]"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="relative h-12 w-12 overflow-hidden rounded-2xl border border-orange-100 bg-orange-50">
                  <Image
                    src={job.logo}
                    alt={job.company}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                </div>

                <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#F97316]">
                  {job.type}
                </span>
              </div>

              <h3 className="mt-5 line-clamp-1 text-base font-bold text-[#1F2937]">
                {job.title}
              </h3>

              <p className="mt-1 line-clamp-1 text-sm text-gray-500">
                {job.company}
              </p>

              <div className="mt-4 space-y-2">
                <p className="flex items-center gap-2 text-sm text-gray-500">
                  <MapPin size={15} />
                  {job.location}
                </p>

                <p className="flex items-center gap-2 text-sm text-gray-500">
                  <BriefcaseBusiness size={15} />
                  {job.salary} / month
                </p>

                <p className="flex items-center gap-2 text-sm text-gray-500">
                  <Star size={15} className="fill-[#F97316] text-[#F97316]" />
                  {job.rating} company rating
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-orange-100 pt-4">
                <span className="text-xs font-medium text-gray-400">
                  Actively hiring
                </span>

                <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#F97316]">
                  View
                  <ArrowRight
                    size={15}
                    className="transition group-hover:translate-x-1"
                  />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-[30px] bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h2 className=" text-xl font-bold text-[#1F2937]">
              Top companies hiring
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Discover trusted hospitality brands with active openings
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => scrollSlider(companySliderRef, "left")}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-orange-100 bg-white text-gray-600 shadow-sm transition hover:bg-orange-50 hover:text-[#F97316]"
            >
              <ChevronLeft size={19} />
            </button>

            <button
              onClick={() => scrollSlider(companySliderRef, "right")}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F97316] text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600"
            >
              <ChevronRight size={19} />
            </button>
          </div>
        </div>

        <div
          ref={companySliderRef}
          className="flex snap-x gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {topCompanies.map((company) => (
            <Link
              key={company.name}
              href="/companies"
              className="group min-w-[300px] snap-start overflow-hidden rounded-[26px] border border-orange-100 bg-[#FFFCFA] transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-[0_20px_50px_rgba(249,115,22,0.14)]"
            >
              <div className="h-20 bg-gradient-to-br from-orange-50 via-white to-orange-100" />

              <div className="-mt-8 p-5 text-center">
                <div className="relative mx-auto h-16 w-16 overflow-hidden rounded-2xl border-4 border-white bg-orange-50 shadow-sm">
                  <Image
                    src={company.logo}
                    alt={company.name}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </div>

                <h3 className="mt-4 font-bold text-[#1F2937]">
                  {company.name}
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  {company.category}
                </p>

                <div className="mt-3 flex items-center justify-center gap-2 text-sm text-gray-600">
                  <Star size={15} className="fill-[#F97316] text-[#F97316]" />
                  {company.rating}
                </div>

                <p className="mt-3 rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
                  {company.openJobs}
                </p>

                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#F97316]">
                  View company
                  <ArrowRight
                    size={15}
                    className="transition group-hover:translate-x-1"
                  />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-[30px] bg-white p-6 shadow-sm">
        <div className="mb-6">
          <h2 className=" text-xl font-bold text-[#1F2937]">
            Career Insights
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Grow your hospitality career with expert guidance
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          <Link
            href="/career-guide"
            className="rounded-[24px] border border-orange-100 p-5 transition hover:shadow-lg"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50">
              <BriefcaseBusiness className="text-[#F97316]" />
            </div>

            <h3 className="font-bold text-[#1F2937]">
              Hospitality Career Guide
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Learn how to grow from commis chef to executive chef.
            </p>
          </Link>

          <Link
            href="/resume-tips"
            className="rounded-[24px] border border-orange-100 p-5 transition hover:shadow-lg"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50">
              <FileText className="text-[#F97316]" />
            </div>

            <h3 className="font-bold text-[#1F2937]">
              Resume Improvement Tips
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Make your resume stand out to recruiters.
            </p>
          </Link>

          <Link
            href="/interview-tips"
            className="rounded-[24px] border border-orange-100 p-5 transition hover:shadow-lg"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50">
              <Sparkles className="text-[#F97316]" />
            </div>

            <h3 className="font-bold text-[#1F2937]">
              Interview Preparation
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Get ready for hotel and restaurant interviews.
            </p>
          </Link>
        </div>
      </section>
    </div>
  );
}
