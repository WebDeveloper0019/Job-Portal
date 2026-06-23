"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Eye,
  Gift,
  Hourglass,
  MapPin,
  Search,
  Star,
  UserCheck,
  Video,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";

const fallbackStats = [
  { title: "Total Applications", value: "24", icon: BriefcaseBusiness },
  { title: "Shortlisted", value: "6", icon: UserCheck },
  { title: "Interviews", value: "3", icon: CalendarDays },
  { title: "Offers Received", value: "1", icon: Gift },
];

const statusTabs = ["All", "Applied", "Under Review", "Interview", "Offer"];

const fallbackApplications = [
  {
    jobTitle: "Sous Chef",
    company: "Taj Hotels",
    location: "Delhi",
    appliedDate: "12 June 2026",
    status: "Under Review",
    type: "Full Time",
    salary: "₹35k - ₹50k/month",
    experience: "2-4 years",
    recruiterActivity: "Recruiter viewed your application 2 days ago",
    progress: 2,
    logo: "/images/dashboard/company-logo1.svg",
  },
  {
    jobTitle: "Commis Chef",
    company: "The Grand Kitchen",
    location: "Gurugram",
    appliedDate: "10 June 2026",
    status: "Applied",
    type: "Full Time",
    salary: "₹18k - ₹25k/month",
    experience: "0-2 years",
    recruiterActivity: "Application submitted successfully",
    progress: 1,
    logo: "/images/dashboard/company-logo1.svg",
  },
  {
    jobTitle: "Bakery Assistant",
    company: "Fresh Oven Cafe",
    location: "Noida",
    appliedDate: "08 June 2026",
    status: "Interview Scheduled",
    type: "Internship",
    salary: "₹8k - ₹12k/month",
    experience: "Fresher",
    recruiterActivity: "Interview scheduled for 18 June 2026",
    progress: 3,
    logo: "/images/dashboard/company-logo1.svg",
  },
];

const steps = ["Applied", "Viewed", "Interview", "Offer"];

function getStatusClass(status) {
  switch (status) {
    case "Applied":
      return "bg-blue-50 text-blue-600";
    case "Under Review":
      return "bg-yellow-50 text-yellow-600";
    case "Interview Scheduled":
      return "bg-emerald-50 text-emerald-600";
    case "Offer":
      return "bg-green-50 text-green-600";
    case "Rejected":
      return "bg-red-50 text-red-600";
    default:
      return "bg-gray-50 text-gray-600";
  }
}

export default function CandidateApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [statsData, setStatsData] = useState(null);
  const [activeTab, setActiveTab] = useState("All");
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      const statusMap = {
        Applied: "applied",
        "Under Review": "under_review",
        Interview: "interview_scheduled",
        Offer: "offer",
      };
      const query = new URLSearchParams({ limit: "50" });
      if (statusMap[activeTab]) query.set("status", statusMap[activeTab]);
      if (keyword.trim()) query.set("keyword", keyword.trim());

      setLoading(true);
      setError("");
      apiFetch(`/candidate/applications?${query.toString()}`)
        .then(async (response) => {
          const result = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(result.message || "Unable to load applications.");
          return result;
        })
        .then((result) => {
          setApplications(result.data?.applications || []);
          setStatsData(result.data?.stats || {});
        })
        .catch((requestError) => {
          setError(requestError.message);
          setApplications(fallbackApplications);
        })
        .finally(() => setLoading(false));
    }, 250);

    return () => clearTimeout(timer);
  }, [activeTab, keyword]);

  const stats = statsData
    ? [
        { ...fallbackStats[0], value: statsData.totalApplications || 0 },
        { ...fallbackStats[1], value: statsData.shortlisted || 0 },
        { ...fallbackStats[2], value: statsData.interviews || 0 },
        { ...fallbackStats[3], value: statsData.offers || 0 },
      ]
    : fallbackStats.map((item) => ({ ...item, value: 0 }));
  const upcomingInterview = useMemo(
    () =>
      applications.find(
        (item) =>
          item.rawStatus === "interview_scheduled" &&
          item.interview?.scheduledAt
      ),
    [applications]
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="relative overflow-hidden rounded-[32px] border border-orange-100 bg-white p-6 shadow-sm lg:p-8">
        <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-orange-100/70 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm body-font font-semibold text-[#F97316]">
              Candidate Applications
            </p>

            <h1 className="mt-2 text-3xl font-bold text-[#1F2937]">
              My Applications
            </h1>

            <p className="mt-2 body-font max-w-2xl text-sm leading-6 text-gray-500">
              Track your job applications, recruiter activity, interviews, and
              hiring progress in one place.
            </p>
          </div>

          <Link
            href="/jobs"
            className="inline-flex h-12 items-center justify-center rounded-xl bg-[#F97316] px-6 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600"
          >
            Browse More Jobs
          </Link>
        </div>
      </section>

      {/* Stats */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-[24px] border border-orange-100 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(249,115,22,0.12)]"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
                  <Icon size={22} />
                </div>

                <span className="text-2xl font-bold text-[#1F2937]">
                  {item.value}
                </span>
              </div>

              <p className="mt-4 text-sm font-semibold text-gray-500">
                {item.title}
              </p>
            </div>
          );
        })}
      </section>

      {/* Filters */}
      <section className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap gap-2">
            {statusTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  activeTab === tab
                    ? "bg-[#F97316] text-white shadow-lg shadow-orange-200"
                    : "bg-orange-50 text-gray-600 hover:bg-orange-100 hover:text-[#F97316]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="grid gap-3 lg:grid-cols-[320px_170px]">
            <div className="flex items-center rounded-2xl border border-orange-100 bg-[#FFFCFA] px-4 py-3">
              <Search size={18} className="mr-3 text-gray-400" />
              <input
                type="text"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="Search job or company..."
                className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
              />
            </div>

            <select className="rounded-2xl border border-orange-100 bg-[#FFFCFA] px-4 py-3 text-sm text-gray-600 outline-none">
              <option>Last 30 Days</option>
              <option>Last 7 Days</option>
              <option>Last 3 Months</option>
              <option>All Time</option>
            </select>
          </div>
        </div>
      </section>

      {/* Upcoming Interview */}
      <section className="rounded-[30px] border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-white p-6 shadow-sm">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-white text-[#F97316] shadow-sm">
              <Video size={24} />
            </div>

            <div>
              <div className="mb-2 inline-flex rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#F97316] shadow-sm">
                Upcoming Interview
              </div>

              <h2 className=" text-xl font-bold text-[#1F2937]">
                {upcomingInterview
                  ? `${upcomingInterview.jobTitle} - ${upcomingInterview.company}`
                  : "No upcoming interview"}
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                {upcomingInterview
                  ? `${new Date(
                      upcomingInterview.interview.scheduledAt
                    ).toLocaleString("en-IN")} • ${
                      upcomingInterview.interview.mode || "Interview"
                    }`
                  : "Interview details will appear here when scheduled."}
              </p>
            </div>
          </div>

          <Link
            href="/candidate/applications"
            className="inline-flex h-12 items-center justify-center rounded-xl bg-[#F97316] px-6 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600"
          >
            View Interview Details
          </Link>
        </div>
      </section>

      {/* Applications */}
      <section className="rounded-[32px] border border-orange-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className=" text-xl font-bold text-[#1F2937]">
              Application History
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Recent applications with recruiter activity and progress.
            </p>
          </div>
        </div>

        <div className="space-y-5">
          {loading && (
            <p className="text-sm text-gray-500">Loading applications...</p>
          )}
          {error && <p className="text-sm text-red-600">{error}</p>}
          {!loading && !error && applications.length === 0 && (
            <p className="text-sm text-gray-500">No applications found.</p>
          )}
          {applications.map((item) => (
            <div
              key={item.id || `${item.jobTitle}-${item.company}`}
              className="rounded-[28px] border border-orange-100 bg-[#FFFCFA] p-5 transition-all hover:bg-white hover:shadow-[0_18px_45px_rgba(249,115,22,0.10)]"
            >
              <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
                <div className="flex gap-4">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-orange-100 bg-orange-50">
                    <Image
                      src={item.logo}
                      alt={item.company}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className=" text-lg font-bold text-[#1F2937]">
                        {item.jobTitle}
                      </h3>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <p className="mt-1 text-sm font-medium text-gray-600">
                      {item.company}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={15} />
                        {item.location}
                      </span>

                      <span className="inline-flex items-center gap-1">
                        <BriefcaseBusiness size={15} />
                        {item.type}
                      </span>

                      <span className="inline-flex items-center gap-1">
                        <Clock3 size={15} />
                        Applied on {item.appliedDate}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-3 text-sm text-gray-500">
                      <span>{item.salary}</span>
                      <span className="hidden text-orange-200 sm:inline">•</span>
                      <span>{item.experience}</span>
                    </div>

                    <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-gray-500 shadow-sm">
                      <Eye size={14} className="text-[#F97316]" />
                      {item.recruiterActivity}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 xl:justify-end">
                  <Link
                    href="/jobs"
                    className="inline-flex h-11 items-center justify-center rounded-xl border border-orange-200 bg-white px-5 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50"
                  >
                    View Job
                  </Link>

                  <Link
                    href="/candidate/applications"
                    className="inline-flex h-11 items-center justify-center rounded-xl bg-[#F97316] px-5 text-sm font-semibold text-white transition hover:bg-orange-600"
                  >
                    View Application
                  </Link>
                </div>
              </div>

              {/* Progress */}
              <div className="mt-6 border-t border-orange-100 pt-5">
                <div className="grid gap-3 sm:grid-cols-4">
                  {steps.map((step, index) => {
                    const active = index < item.progress;

                    return (
                      <div key={step} className="flex items-center gap-2">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-full ${
                            active
                              ? "bg-[#F97316] text-white"
                              : "bg-orange-50 text-gray-400"
                          }`}
                        >
                          <CheckCircle2 size={16} />
                        </div>

                        <span
                          className={`text-xs font-semibold ${
                            active ? "text-[#F97316]" : "text-gray-400"
                          }`}
                        >
                          {step}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Pagination */}
        <div className="mt-6 flex items-center justify-center gap-2">
          <button className="rounded-xl border border-orange-100 bg-white px-4 py-2 text-sm font-semibold text-gray-500 hover:bg-orange-50">
            Previous
          </button>
          <button className="rounded-xl bg-[#F97316] px-4 py-2 text-sm font-semibold text-white">
            1
          </button>
          <button className="rounded-xl border border-orange-100 bg-white px-4 py-2 text-sm font-semibold text-gray-500 hover:bg-orange-50">
            2
          </button>
          <button className="rounded-xl border border-orange-100 bg-white px-4 py-2 text-sm font-semibold text-gray-500 hover:bg-orange-50">
            Next
          </button>
        </div>
      </section>
    </div>
  );
}
