"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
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
  X,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { StateMessage } from "@/components/ui/kitchen";
import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";

const fallbackStats = [
  { titleKey: "totalApplications", value: "24", icon: BriefcaseBusiness },
  { titleKey: "shortlisted", value: "6", icon: UserCheck },
  { titleKey: "interviews", value: "3", icon: CalendarDays },
  { titleKey: "offersReceived", value: "1", icon: Gift },
];

const statusTabs = [
  { label: "All", value: "all" },
  { label: "Applied", value: "applied" },
  { label: "Under Review", value: "under_review" },
  { label: "Shortlisted", value: "shortlisted" },
  { label: "Interview", value: "interview_scheduled" },
  { label: "Offer", value: "offer" },
  { label: "Hired", value: "hired" },
  { label: "Rejected", value: "rejected" },
  { label: "Withdrawn", value: "withdrawn" },
];

const steps = [
  { value: "Applied", labelKey: "applied" },
  { value: "Viewed", labelKey: "viewed" },
  { value: "Interview", labelKey: "interview" },
  { value: "Offer", labelKey: "offer" },
];

const modeLabels = {
  online: "Online",
  in_person: "In person",
  phone: "Phone call",
};

const statusLabelKeys = {
  Applied: "applied",
  Viewed: "viewed",
  "Under Review": "underReview",
  Interview: "interview",
  "Interview Scheduled": "interviewScheduledStatus",
  Offer: "offer",
  Rejected: "rejected",
  Shortlisted: "shortlisted",
  Hired: "Hired",
  Withdrawn: "Withdrawn",
};

const formatDateTime = (value) => {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
};

const getLatestInterviewNote = (item) =>
  [...(item.timeline || [])]
    .reverse()
    .find((entry) => entry.status === "interview_scheduled" && entry.note)
    ?.note || "";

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
    case "Withdrawn":
      return "bg-slate-100 text-slate-600";
    case "Hired":
      return "bg-emerald-100 text-emerald-700";
    default:
      return "bg-gray-50 text-gray-600";
  }
}

export default function CandidateApplicationsPage() {
  const { t } = useCandidateLanguage();
  const [applications, setApplications] = useState([]);
  const [statsData, setStatsData] = useState(null);
  const [activeTab, setActiveTab] = useState("all");
  const [keyword, setKeyword] = useState("");
  const [dateRange, setDateRange] = useState("30d");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [upcomingInterview, setUpcomingInterview] = useState(null);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [withdrawBusy, setWithdrawBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestKey, setRequestKey] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      const query = new URLSearchParams({ limit: "10", page: String(page), dateRange });
      if (activeTab !== "all") query.set("status", activeTab);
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
          const nextPagination = result.data?.pagination || { page: 1, totalPages: 1, total: 0 };
          setApplications(result.data?.applications || []);
          setStatsData(result.data?.stats || {});
          setPagination(nextPagination);
          setUpcomingInterview(result.data?.upcomingInterview || null);
          if (page > Math.max(nextPagination.totalPages || 1, 1)) setPage(Math.max(nextPagination.totalPages || 1, 1));
        })
        .catch((requestError) => {
          setError(requestError.message);
          setApplications([]);
        })
        .finally(() => setLoading(false));
    }, 250);

    return () => clearTimeout(timer);
  }, [activeTab, dateRange, keyword, page, requestKey]);

  const stats = statsData
    ? [
        { ...fallbackStats[0], value: statsData.totalApplications || 0 },
        { ...fallbackStats[1], value: statsData.shortlisted || 0 },
        { ...fallbackStats[2], value: statsData.interviews || 0 },
        { ...fallbackStats[3], value: statsData.offers || 0 },
      ]
    : fallbackStats.map((item) => ({ ...item, value: 0 }));
  const openApplicationDetails = async (applicationId) => {
    setDetailsLoading(true);
    setError("");
    try {
      const response = await apiFetch(`/candidate/applications/${applicationId}`);
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to load application details.");
      setSelectedApplication(result.data?.application || null);
    } catch (requestError) { setError(requestError.message); }
    finally { setDetailsLoading(false); }
  };

  const withdrawApplication = async (application) => {
    if (!application?.canWithdraw || withdrawBusy) return;
    const reason = window.prompt("Optional: tell the recruiter why you are withdrawing this application.", "");
    if (reason === null) return;
    if (!window.confirm(`Withdraw your application for ${application.jobTitle}? This cannot be undone.`)) return;
    setWithdrawBusy(true);
    try {
      const response = await apiFetch(`/candidate/applications/${application.id}/withdraw`, { method: "PATCH", body: JSON.stringify({ reason }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to withdraw application.");
      setSelectedApplication(result.data?.application || null);
      setRequestKey((current) => current + 1);
    } catch (requestError) { setError(requestError.message); }
    finally { setWithdrawBusy(false); }
  };

  return (
    <div className="min-w-0 space-y-8">
      {/* Header */}
      <section className="relative overflow-hidden rounded-[32px] border border-orange-100 bg-white p-6 shadow-sm lg:p-8">
        <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-orange-100/70 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm body-font font-semibold text-[#F97316]">
              {t("candidateApplications")}
            </p>

            <h1 className="mt-2 text-3xl font-bold text-[#1F2937]">
              {t("myApplications")}
            </h1>

            <p className="mt-2 body-font max-w-2xl text-sm leading-6 text-gray-500">
              {t("applicationsDescription")}
            </p>
          </div>

          <Link
            href="/jobs"
            className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#F97316] px-6 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 sm:w-auto"
          >
            {t("browseMoreJobs")}
          </Link>
        </div>
      </section>

      {/* Stats */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.titleKey}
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
                {t(item.titleKey)}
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
                key={tab.value}
                type="button"
                onClick={() => { setActiveTab(tab.value); setPage(1); }}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  activeTab === tab.value
                    ? "bg-[#F97316] text-white shadow-lg shadow-orange-200"
                    : "bg-orange-50 text-gray-600 hover:bg-orange-100 hover:text-[#F97316]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_170px] lg:grid-cols-[320px_170px]">
            <div className="flex items-center rounded-2xl border border-orange-100 bg-[#FFFCFA] px-4 py-3">
              <Search size={18} className="mr-3 text-gray-400" />
              <input
                type="text"
                value={keyword}
                onChange={(event) => { setKeyword(event.target.value); setPage(1); }}
                placeholder={t("searchJobCompany")}
                className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
              />
            </div>

            <select value={dateRange} onChange={(event) => { setDateRange(event.target.value); setPage(1); }} className="rounded-2xl border border-orange-100 bg-[#FFFCFA] px-4 py-3 text-sm text-gray-600 outline-none">
              <option value="30d">{t("last30Days")}</option>
              <option value="7d">{t("last7Days")}</option>
              <option value="90d">{t("last3Months")}</option>
              <option value="all">{t("allTime")}</option>
            </select>
          </div>
        </div>
      </section>

      {/* {t("upcomingInterview")} */}
      <section className="rounded-[30px] border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-white p-6 shadow-sm">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-white text-[#F97316] shadow-sm">
              <Video size={24} />
            </div>

            <div>
              <div className="mb-2 inline-flex rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#F97316] shadow-sm">
                {t("upcomingInterview")}
              </div>

              <h2 className=" text-xl font-bold text-[#1F2937]">
                {upcomingInterview
                  ? `${upcomingInterview.jobTitle} - ${upcomingInterview.company}`
                  : t("noUpcomingInterview")}
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                {upcomingInterview
                  ? `${formatDateTime(upcomingInterview.interview.scheduledAt)} • ${
                      modeLabels[upcomingInterview.interview.mode] || "Interview"
                    }`
                  : t("interviewDetailsAppear")}
              </p>
            </div>
          </div>

          {upcomingInterview?.interview?.meetingLink ? (
            <a
              href={upcomingInterview.interview.meetingLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center justify-center rounded-xl bg-[#F97316] px-6 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600"
            >
              {t("openMeetingLink")}
            </a>
          ) : (
            <button
              type="button"
              onClick={() => upcomingInterview && openApplicationDetails(upcomingInterview.id)}
              disabled={!upcomingInterview || detailsLoading}
              className="inline-flex h-12 items-center justify-center rounded-xl bg-[#F97316] px-6 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600"
            >
              {detailsLoading ? "Loading..." : t("viewInterviewDetails")}
            </button>
          )}
        </div>
      </section>

      {/* Applications */}
      <section className="rounded-[32px] border border-orange-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className=" text-xl font-bold text-[#1F2937]">
              {t("applicationHistory")}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {t("recentApplicationsDescription")}
            </p>
          </div>
        </div>

        <div className="space-y-5">
          {loading && (
            <StateMessage
              type="loading"
              title={t("loadingApplications")}
              description={t("fetchingApplications")}
            />
          )}
          {!loading && error && (
            <StateMessage
              type="error"
              title={t("applicationsLoadError")}
              description={error}
              action={
                <button
                  type="button"
                  onClick={() => setRequestKey((current) => current + 1)}
                  className="kj-button-primary"
                >
                  {t("tryAgain")}
                </button>
              }
            />
          )}
          {!loading && !error && applications.length === 0 && (
            <StateMessage
              type="empty"
              title={t("noApplicationsFound")}
              description={t("startApplyingDescription")}
              actionLabel={t("browseJobs")}
              actionHref="/jobs"
            />
          )}
          {!loading && !error && applications.map((item) => (
            <div
              key={item.id || `${item.jobTitle}-${item.company}`}
              className="rounded-[28px] border border-orange-100 bg-[#FFFCFA] p-5 transition-all hover:bg-white hover:shadow-[0_18px_45px_rgba(249,115,22,0.10)]"
            >
              <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
                <div className="flex min-w-0 flex-col gap-4 sm:flex-row">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-orange-100 bg-orange-50">
                    <Image
                      src={item.logo}
                      alt={item.company}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className=" text-lg font-bold text-[#1F2937]">
                        {item.jobTitle}
                      </h3>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(
                          item.status
                        )}`}
                      >
                        {t(statusLabelKeys[item.status] || item.status)}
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
                        {t("appliedOn")} {item.appliedDate}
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

                <div className="flex flex-wrap gap-3 xl:shrink-0 xl:justify-end">
                  <button
                    type="button"
                    onClick={() => openApplicationDetails(item.id)}
                    disabled={detailsLoading}
                    className="inline-flex h-11 items-center justify-center rounded-xl border border-gray-200 bg-white px-5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
                  >
                    {detailsLoading ? <Loader2 size={16} className="animate-spin" /> : "Details"}
                  </button>
                  <Link
                    href={item.jobSlug ? `/jobs/${item.jobSlug}` : "/jobs"}
                    className="inline-flex h-11 items-center justify-center rounded-xl border border-orange-200 bg-white px-5 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50"
                  >
                    {t("viewJob")}
                  </Link>

                  {item.interview?.meetingLink ? (
                    <a
                      href={item.interview.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-11 items-center justify-center rounded-xl bg-[#F97316] px-5 text-sm font-semibold text-white transition hover:bg-orange-600"
                    >
                      {t("joinInterview")}
                    </a>
                  ) : null}
                  {item.canWithdraw ? (
                    <button type="button" onClick={() => withdrawApplication(item)} disabled={withdrawBusy} className="inline-flex h-11 items-center justify-center rounded-xl border border-red-200 bg-white px-5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60">
                      {withdrawBusy ? "Withdrawing..." : "Withdraw"}
                    </button>
                  ) : null}
                </div>
              </div>

              {item.rawStatus === "interview_scheduled" && item.interview ? (
                <div className="mt-6 rounded-[24px] border border-emerald-100 bg-emerald-50/80 p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold text-emerald-700 shadow-sm">
                        <Video size={14} />
                        {t("interviewScheduled")}
                      </div>
                      <h4 className="mt-3 text-lg font-bold text-[#1F2937]">
                        {formatDateTime(item.interview.scheduledAt) ||
                          t("dateTimeSharedSoon")}
                      </h4>
                      <p className="mt-2 text-sm text-gray-600">
                        {modeLabels[item.interview.mode] || "Interview"}
                        {item.interview.location
                          ? ` • ${item.interview.location}`
                          : ""}
                      </p>
                    </div>

                    {item.interview.meetingLink ? (
                      <a
                        href={item.interview.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-11 items-center justify-center rounded-xl bg-white px-5 text-sm font-bold text-emerald-700 shadow-sm transition hover:bg-emerald-100"
                      >
                        {t("openMeetingLink")}
                      </a>
                    ) : null}
                  </div>

                  {(item.interview.notes || getLatestInterviewNote(item)) && (
                    <div className="mt-4 rounded-2xl bg-white p-4 text-sm leading-6 text-gray-600">
                      <span className="font-bold text-gray-800">
                        {t("recruiterNote")}: {" "}
                      </span>
                      {item.interview.notes || getLatestInterviewNote(item)}
                    </div>
                  )}
                </div>
              ) : null}

              {/* Progress */}
              <div className="mt-6 border-t border-orange-100 pt-5">
                {["rejected", "withdrawn"].includes(item.rawStatus) ? (
                  <div className={`flex items-start gap-3 rounded-2xl p-4 ${item.rawStatus === "rejected" ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-700"}`}>
                    <AlertTriangle size={19} className="mt-0.5 shrink-0" />
                    <div><p className="text-sm font-bold">Application {item.rawStatus}</p><p className="mt-1 text-xs opacity-80">This application is closed and will no longer progress through the hiring stages.</p></div>
                  </div>
                ) : (
                <div className="grid gap-3 sm:grid-cols-4">
                  {steps.map((step, index) => {
                    const active = index < item.progress;

                    return (
                      <div key={step.value} className="flex items-center gap-2">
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
                          {t(step.labelKey)}</span>
                      </div>
                    );
                  })}
                </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 ? (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-xl border border-orange-100 bg-white px-4 py-2 text-sm font-semibold text-gray-500 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-40">{t("previous")}</button>
            {Array.from({ length: pagination.totalPages }, (_, index) => index + 1).filter((pageNumber) => pageNumber === 1 || pageNumber === pagination.totalPages || Math.abs(pageNumber - page) <= 1).map((pageNumber) => (
              <button key={pageNumber} type="button" onClick={() => setPage(pageNumber)} className={`rounded-xl px-4 py-2 text-sm font-semibold ${pageNumber === page ? "bg-[#F97316] text-white" : "border border-orange-100 bg-white text-gray-500 hover:bg-orange-50"}`}>{pageNumber}</button>
            ))}
            <button type="button" disabled={page >= pagination.totalPages || loading} onClick={() => setPage((current) => Math.min(pagination.totalPages, current + 1))} className="rounded-xl border border-orange-100 bg-white px-4 py-2 text-sm font-semibold text-gray-500 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-40">{t("next")}</button>
          </div>
        ) : null}
      </section>

      {selectedApplication ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4" role="dialog" aria-modal="true" aria-label="Application details">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-xs font-bold uppercase tracking-wider text-orange-600">Application details</p><h2 className="mt-1 text-2xl font-bold text-gray-900">{selectedApplication.jobTitle}</h2><p className="mt-1 text-sm text-gray-500">{selectedApplication.company} · {selectedApplication.location}</p></div>
              <button type="button" onClick={() => setSelectedApplication(null)} className="grid h-10 w-10 place-items-center rounded-xl bg-gray-100 text-gray-600 hover:bg-gray-200" aria-label="Close application details"><X size={19} /></button>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-gray-50 p-4"><p className="text-xs text-gray-400">Status</p><p className="mt-1 text-sm font-bold text-gray-800">{selectedApplication.status}</p></div>
              <div className="rounded-2xl bg-gray-50 p-4"><p className="text-xs text-gray-400">Applied</p><p className="mt-1 text-sm font-bold text-gray-800">{selectedApplication.appliedDate}</p></div>
              <div className="rounded-2xl bg-gray-50 p-4"><p className="text-xs text-gray-400">Job type</p><p className="mt-1 text-sm font-bold text-gray-800">{selectedApplication.type}</p></div>
            </div>
            {selectedApplication.coverNote ? <div className="mt-5"><h3 className="text-sm font-bold text-gray-900">Cover note</h3><p className="mt-2 rounded-2xl bg-orange-50 p-4 text-sm leading-6 text-gray-600">{selectedApplication.coverNote}</p></div> : null}
            {selectedApplication.screeningAnswers?.length ? <div className="mt-5"><h3 className="text-sm font-bold text-gray-900">Screening answers</h3><div className="mt-2 space-y-2">{selectedApplication.screeningAnswers.map((answer) => <div key={answer.questionId || answer.question} className="rounded-2xl border border-gray-100 p-4"><p className="text-xs font-semibold text-gray-500">{answer.question}</p><p className="mt-1 text-sm text-gray-800">{Array.isArray(answer.answer) ? answer.answer.join(", ") : String(answer.answer || "—")}</p></div>)}</div></div> : null}
            {selectedApplication.timeline?.length ? <div className="mt-5"><h3 className="text-sm font-bold text-gray-900">Timeline</h3><div className="mt-3 space-y-3 border-l-2 border-orange-100 pl-4">{selectedApplication.timeline.map((entry, index) => <div key={`${entry.status}-${entry.at}-${index}`}><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-bold text-gray-800">{entry.label}</p><time className="text-xs text-gray-400">{formatDateTime(entry.at)}</time></div>{entry.note ? <p className="mt-1 text-xs leading-5 text-gray-500">{entry.note}</p> : null}</div>)}</div></div> : null}
            <div className="mt-6 flex flex-wrap justify-end gap-3"><Link href={selectedApplication.jobSlug ? `/jobs/${selectedApplication.jobSlug}` : "/jobs"} className="inline-flex h-11 items-center rounded-xl border border-orange-200 px-5 text-sm font-semibold text-orange-600">View job</Link>{selectedApplication.canWithdraw ? <button type="button" onClick={() => withdrawApplication(selectedApplication)} disabled={withdrawBusy} className="h-11 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white disabled:opacity-60">{withdrawBusy ? "Withdrawing..." : "Withdraw application"}</button> : null}</div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
