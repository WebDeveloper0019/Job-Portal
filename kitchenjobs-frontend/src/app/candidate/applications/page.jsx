"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import CompanyLogo from "@/components/company/CompanyLogo";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  Eye,
  Hourglass,
  MapPin,
  Search,
  Star,
  Video,
  AlertTriangle,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { StateMessage } from "@/components/ui/kitchen";
import { useLanguage } from "@/i18n/useLanguage";
import { getLocaleConfig } from "@/i18n/localeRegistry";
import {
  translateCandidateSystemText,
  translateOpportunityText,
} from "@/lib/opportunityTranslation";

const statusTabs = [
  { labelKey: "all", value: "all" },
  { labelKey: "applied", value: "applied" },
  { labelKey: "shortlisted", value: "shortlisted" },
  { labelKey: "interview", value: "interview_scheduled" },
  { labelKey: "hired", value: "hired" },
  { labelKey: "rejected", value: "rejected" },
];

const steps = [
  { value: "Applied", labelKey: "applied" },
  { value: "Viewed", labelKey: "viewed" },
  { value: "Interview", labelKey: "interview" },
  { value: "Hired", labelKey: "hired" },
];

const modeLabels = {
  online: "online",
  in_person: "inPerson",
  phone: "phoneCall",
};

const statusLabelKeys = {
  Applied: "applied",
  Viewed: "viewed",
  "Under Review": "underReview",
  Interview: "interview",
  "Interview Scheduled": "interviewScheduledStatus",
  Rejected: "rejected",
  Shortlisted: "shortlisted",
  Hired: "hired",
};

const formatDateTime = (value, language) => {
  if (!value) return "";
  return new Intl.DateTimeFormat(getLocaleConfig(language).tag, {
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
  const { t, language, localeHref } = useLanguage();
  const searchParams = useSearchParams();
  const requestedStatus = searchParams.get("status") || "all";
  const safeRequestedStatus = statusTabs.some(({ value }) => value === requestedStatus)
    ? requestedStatus
    : "all";
  const [applications, setApplications] = useState([]);
  const [tabSelection, setTabSelection] = useState(null);
  const [keyword, setKeyword] = useState("");
  const [opportunityType, setOpportunityType] = useState("all");
  const [dateRange, setDateRange] = useState("30d");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [upcomingInterview, setUpcomingInterview] = useState(null);
  const [withdrawBusy, setWithdrawBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestKey, setRequestKey] = useState(0);

  const activeTab = tabSelection?.sourceStatus === safeRequestedStatus
    ? tabSelection.value
    : safeRequestedStatus;

  const formatKnownLabel = (value) => {
    const key = {
      "Full Time": "fullTime",
      "Part Time": "partTime",
      Internship: "internships",
      Contract: "contract",
      Temporary: "temporary",
      Freelance: "freelance",
      "Any experience": "anyExperience",
      "Viewed candidate resume": "viewedCandidateResume",
    }[value];
    return key ? t(key) : translateOpportunityText(value, language);
  };

  const formatApplicationDate = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString(getLocaleConfig(language).tag, { day: "2-digit", month: "long", year: "numeric" });
  };

  const formatSalary = (value) => String(value || "").replace(/\/month\b/i, `/${t("month")}`);

  useEffect(() => {
    const timer = setTimeout(() => {
      const query = new URLSearchParams({ limit: "10", page: String(page), dateRange });
      if (activeTab !== "all") query.set("status", activeTab);
      if (keyword.trim()) query.set("keyword", keyword.trim());
      if (opportunityType !== "all") query.set("opportunityType", opportunityType);
      query.set("language", language);

      setLoading(true);
      setError("");
      apiFetch(`/candidate/applications?${query.toString()}`)
        .then(async (response) => {
          const result = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(result.message || t("applicationsLoadError"));
          return result;
        })
        .then((result) => {
          const nextPagination = result.data?.pagination || { page: 1, totalPages: 1, total: 0 };
          setApplications(result.data?.applications || []);
          setPagination(nextPagination);
          setUpcomingInterview(result.data?.upcomingInterview || null);
          if (page > Math.max(nextPagination.totalPages || 1, 1)) setPage(Math.max(nextPagination.totalPages || 1, 1));
        })
        .catch((requestError) => {
          setError(translateCandidateSystemText(requestError.message, language));
          setApplications([]);
        })
        .finally(() => setLoading(false));
    }, 250);

    return () => clearTimeout(timer);
  }, [activeTab, dateRange, keyword, language, opportunityType, page, requestKey, t]);

  const withdrawApplication = async (application) => {
    if (!application?.canWithdraw || withdrawBusy) return;
    const reason = window.prompt(t("withdrawReasonPrompt"), "");
    if (reason === null) return;
    if (!window.confirm(t("withdrawConfirm", { job: translateOpportunityText(application.jobTitle, language) }))) return;
    setWithdrawBusy(true);
    try {
      const response = await apiFetch(`/candidate/applications/${application.id}/withdraw`, { method: "PATCH", body: JSON.stringify({ reason }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || t("withdrawApplicationError"));
      setRequestKey((current) => current + 1);
    } catch (requestError) { setError(requestError.message); }
    finally { setWithdrawBusy(false); }
  };

  return (
    <div className="min-w-0 space-y-4 sm:space-y-7">
      {/* Header */}
      <section className="border-b border-slate-200 pb-4 sm:pb-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm body-font font-semibold text-[#F97316]">
              {t("candidateApplications")}
            </p>

            <h1 className="mt-2 text-2xl font-bold text-[#1F2937] sm:text-3xl">
              {t("myApplications")}
            </h1>

            <p className="mt-2 hidden body-font max-w-2xl text-sm leading-6 text-gray-500 sm:block">
              {t("applicationsDescription")}
            </p>
          </div>

          <Link
            href={localeHref("/jobs")}
            className="hidden h-12 items-center justify-center rounded-xl bg-[#F97316] px-6 text-sm font-semibold text-white transition hover:bg-orange-600 sm:inline-flex sm:w-auto"
          >
            {t("browseMoreJobs")}
          </Link>
        </div>
      </section>

      {/* Filters */}
      <section aria-label={t("applicationFilters")} className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
        <div className="hidden gap-2 overflow-x-auto sm:mb-4 sm:flex" aria-label={t("opportunityTypeFilter")}>
          {[
            ["all", t("allOpportunities")],
            ["jobs", t("jobs")],
            ["internships", t("internships")],
          ].map(([value, label]) => (
            <button key={value} type="button" onClick={() => { setOpportunityType(value); setPage(1); }} aria-pressed={opportunityType === value} className={`shrink-0 rounded-xl px-4 py-2 text-sm font-semibold transition ${opportunityType === value ? "bg-slate-950 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="flex min-w-0 flex-col gap-4 xl:flex-row xl:items-center">
          <div className="scrollbar-hide hidden min-w-0 flex-1 gap-2 overflow-x-auto pb-1 sm:flex">
            {statusTabs.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setTabSelection({ value: tab.value, sourceStatus: safeRequestedStatus });
                  setPage(1);
                }}
                className={`shrink-0 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  activeTab === tab.value
                    ? "bg-[#F97316] text-white shadow-lg shadow-orange-200"
                    : "bg-orange-50 text-gray-600 hover:bg-orange-100 hover:text-[#F97316]"
                }`}
              >
                {t(tab.labelKey)}
              </button>
            ))}
          </div>

          <div className="grid min-w-0 w-full shrink-0 grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_170px] sm:gap-3 xl:w-[min(42vw,500px)]">
            <div className="col-span-2 flex min-h-11 items-center rounded-xl border border-orange-100 bg-[#FFFCFA] px-3 sm:col-span-1 sm:rounded-2xl sm:px-4 sm:py-3">
              <Search size={18} className="mr-3 text-gray-400" />
              <input
                type="text"
                value={keyword}
                onChange={(event) => { setKeyword(event.target.value); setPage(1); }}
                placeholder={t("searchJobCompany")}
                className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
              />
            </div>

            <select aria-label={t("opportunityTypeFilter")} value={opportunityType} onChange={(event) => { setOpportunityType(event.target.value); setPage(1); }} className="min-h-11 rounded-xl border border-orange-100 bg-[#FFFCFA] px-3 text-sm text-gray-600 outline-none sm:hidden">
              <option value="all">{t("allOpportunities")}</option>
              <option value="jobs">{t("jobs")}</option>
              <option value="internships">{t("internships")}</option>
            </select>
            <select aria-label={t("applicationFilters")} value={activeTab} onChange={(event) => { setTabSelection({ value: event.target.value, sourceStatus: safeRequestedStatus }); setPage(1); }} className="min-h-11 rounded-xl border border-orange-100 bg-[#FFFCFA] px-3 text-sm text-gray-600 outline-none sm:hidden">
              {statusTabs.map((tab) => <option key={tab.value} value={tab.value}>{t(tab.labelKey)}</option>)}
            </select>
            <select value={dateRange} onChange={(event) => { setDateRange(event.target.value); setPage(1); }} className="col-span-2 min-h-11 rounded-xl border border-orange-100 bg-[#FFFCFA] px-3 text-sm text-gray-600 outline-none sm:col-span-1 sm:rounded-2xl sm:px-4 sm:py-3">
              <option value="30d">{t("last30Days")}</option>
              <option value="7d">{t("last7Days")}</option>
              <option value="90d">{t("last3Months")}</option>
              <option value="all">{t("allTime")}</option>
            </select>
          </div>
        </div>
      </section>

      {/* {t("upcomingInterview")} */}
      {upcomingInterview ? <section className="rounded-2xl border border-orange-200 bg-orange-50/60 p-4 sm:p-5">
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
                {`${translateOpportunityText(upcomingInterview.jobTitle, language)} - ${upcomingInterview.company}`}
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                {`${formatDateTime(upcomingInterview.interview.scheduledAt, language)} • ${t(modeLabels[upcomingInterview.interview.mode] || "interview")}`}
              </p>
            </div>
          </div>

          {upcomingInterview?.interview?.meetingLink ? (
            <a
              href={upcomingInterview.interview.meetingLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#F97316] px-6 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 sm:w-auto"
            >
              {t("openMeetingLink")}
            </a>
          ) : null}
        </div>
      </section> : null}

      {/* Applications */}
      <section className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-6">
        <div className="mb-3 flex items-center justify-between sm:mb-6">
          <div>
            <h2 className=" text-xl font-bold text-[#1F2937]">
              {t("applicationHistory")}
            </h2>

            <p className="mt-1 hidden text-sm text-gray-500 sm:block">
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
              description={t("applicationsFriendlyError")}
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
              className="rounded-2xl border border-slate-200 bg-white p-3 transition hover:border-orange-200 sm:p-5"
            >
              <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
                <div className="flex min-w-0 flex-col gap-4 sm:flex-row">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-orange-100 bg-orange-50">
                    <CompanyLogo src={item.logo} name={item.company} sizes="64px" />
                  </div>

                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      {["Internship", "internship"].includes(item.type) ? t("internshipApplication") : t("jobApplication")}
                    </span>
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className=" text-lg font-bold text-[#1F2937]">
                        {translateOpportunityText(item.jobTitle, language)}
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

                    <div className="mt-3 flex flex-wrap gap-2 text-sm text-gray-500 sm:mt-4 sm:gap-4">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={15} />
                        {translateOpportunityText(item.location, language)}
                      </span>

                      <span className="inline-flex items-center gap-1">
                        <BriefcaseBusiness size={15} />
                        {formatKnownLabel(item.type)}
                      </span>

                      <span className="inline-flex items-center gap-1">
                        <Clock3 size={15} />
                        {t("appliedOn")} {formatApplicationDate(item.appliedDate)}
                      </span>
                    </div>

                    <div className="mt-3 hidden flex-wrap gap-3 text-sm text-gray-500 sm:flex">
                      <span>{formatSalary(item.salary)}</span>
                      <span className="hidden text-orange-200 sm:inline">•</span>
                      <span>{formatKnownLabel(item.experience)}</span>
                    </div>

                    <div className="mt-3 hidden items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-gray-500 shadow-sm sm:inline-flex">
                      <Eye size={14} className="text-[#F97316]" />
                      {formatKnownLabel(item.recruiterActivity)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:flex sm:flex-wrap xl:shrink-0 xl:justify-end">
                  <Link
                    href={localeHref(["Internship", "internship"].includes(item.type) ? (item.jobSlug ? `/internships/${item.jobSlug}` : "/internships") : (item.jobSlug ? `/jobs/${item.jobSlug}` : "/jobs"))}
                    className="inline-flex h-11 items-center justify-center rounded-xl border border-orange-200 bg-white px-5 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50"
                  >
                    {["Internship", "internship"].includes(item.type) ? t("viewInternship") : t("viewJob")}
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
                  {false && item.canWithdraw ? (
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
                        {formatDateTime(item.interview.scheduledAt, language) ||
                          t("dateTimeSharedSoon")}
                      </h4>
                      <p className="mt-2 text-sm text-gray-600">
                        {t(modeLabels[item.interview.mode] || "interview")}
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
              <div className="mt-4 hidden border-t border-orange-100 pt-4 sm:block sm:mt-6 sm:pt-5">
                {["rejected", "withdrawn"].includes(item.rawStatus) ? (
                  <div className={`flex items-start gap-3 rounded-2xl p-4 ${item.rawStatus === "rejected" ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-700"}`}>
                    <AlertTriangle size={19} className="mt-0.5 shrink-0" />
                        <div><p className="text-sm font-bold">{t("application")} {t(statusLabelKeys[item.status] || item.status)}</p><p className="mt-1 text-xs opacity-80">{t("applicationClosed")}</p></div>
                  </div>
                ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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

    </div>
  );
}
