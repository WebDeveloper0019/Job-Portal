"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  BarChart3,
  BriefcaseBusiness,
  CalendarDays,
  CreditCard,
  Database,
  Download,
  Eye,
  FileText,
  PieChart,
  RefreshCcw,
  Target,
  TrendingUp,
  UsersRound,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const rangeOptions = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "180d", label: "180 days" },
  { value: "365d", label: "12 months" },
];

const formatNumber = (value) => Number(value || 0).toLocaleString("en-IN");

const formatPercent = (value) => `${Number(value || 0).toFixed(1)}%`;

const formatCurrency = (valueInPaise) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(valueInPaise || 0) / 100);

const statusTone = {
  active: "bg-green-50 text-green-700",
  draft: "bg-yellow-50 text-yellow-700",
  paused: "bg-orange-50 text-orange-700",
  closed: "bg-gray-100 text-gray-700",
  expired: "bg-red-50 text-red-700",
};

const emptySummary = {};
const emptyObject = {};

const escapeCsv = (value) => {
  const text = String(value ?? "");
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
};

function StatCard({ icon: Icon, label, value, helper, tone = "orange" }) {
  const toneClass =
    tone === "green"
      ? "bg-green-50 text-green-700"
      : tone === "blue"
        ? "bg-blue-50 text-blue-700"
        : tone === "purple"
          ? "bg-purple-50 text-purple-700"
          : "bg-orange-50 text-[#F97316]";

  return (
    <div className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm">
      <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${toneClass}`}>
        <Icon size={20} />
      </div>
      <p className="mt-4 text-sm font-semibold text-gray-500">{label}</p>
      <p className="mt-2 text-2xl font-black text-slate-950">{value}</p>
      {helper ? <p className="mt-2 text-xs leading-5 text-gray-500">{helper}</p> : null}
    </div>
  );
}

function TrendChart({ title, subtitle, data = [], icon: Icon, valueFormatter = formatNumber }) {
  const maxValue = Math.max(...data.map((item) => Number(item.value || 0)), 1);

  return (
    <section className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#F97316]">
              <Icon size={19} />
            </span>
            <div>
              <h2 className="text-base font-black text-slate-950">{title}</h2>
              <p className="text-xs text-gray-500">{subtitle}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 flex h-48 items-end gap-2 overflow-x-auto pb-2">
        {data.length ? (
          data.map((item) => {
            const height = Math.max((Number(item.value || 0) / maxValue) * 100, item.value ? 8 : 2);
            return (
              <div key={item.key} className="flex min-w-8 flex-1 flex-col items-center gap-2">
                <div className="flex h-36 w-full items-end rounded-full bg-orange-50">
                  <div
                    className="w-full rounded-full bg-gradient-to-t from-[#F97316] to-[#FDBA74]"
                    style={{ height: `${height}%` }}
                    title={`${item.label}: ${valueFormatter(item.value)}`}
                  />
                </div>
                <span className="max-w-14 truncate text-[10px] font-semibold text-gray-400">
                  {item.label}
                </span>
              </div>
            );
          })
        ) : (
          <div className="grid h-full w-full place-items-center text-sm text-gray-500">
            No trend data yet.
          </div>
        )}
      </div>
    </section>
  );
}

function BreakdownCard({ title, icon: Icon, rows = [] }) {
  const total = rows.reduce((sum, row) => sum + Number(row.count || 0), 0);

  return (
    <section className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#F97316]">
          <Icon size={19} />
        </span>
        <h2 className="text-base font-black text-slate-950">{title}</h2>
      </div>

      <div className="mt-5 space-y-4">
        {rows.length ? (
          rows.map((row) => {
            const width = total ? Math.max((Number(row.count || 0) / total) * 100, row.count ? 4 : 0) : 0;
            return (
              <div key={row.key}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-semibold text-gray-700">{row.label}</span>
                  <span className="font-black text-slate-950">{formatNumber(row.count)}</span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-orange-50">
                  <div
                    className="h-2 rounded-full bg-[#F97316]"
                    style={{ width: `${width}%` }}
                  />
                </div>
              </div>
            );
          })
        ) : (
          <p className="text-sm text-gray-500">No data available yet.</p>
        )}
      </div>
    </section>
  );
}

function TopJobsTable({ jobs = [] }) {
  return (
    <section className="rounded-2xl border border-orange-100 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-orange-100 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-black text-slate-950">Top performing jobs</h2>
          <p className="mt-1 text-xs text-gray-500">Ranked by applications in the selected period.</p>
        </div>
        <Link
          href="/recruiter/dashboard"
          className="inline-flex items-center gap-2 rounded-xl border border-orange-200 px-4 py-2 text-xs font-black text-[#F97316] hover:bg-orange-50"
        >
          Manage jobs
          <ArrowRight size={14} />
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-[760px] w-full text-left text-sm">
          <thead className="bg-orange-50/60 text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-5 py-3">Job</th>
              <th className="px-5 py-3">Applications</th>
              <th className="px-5 py-3">Shortlisted</th>
              <th className="px-5 py-3">Interviews</th>
              <th className="px-5 py-3">Hired</th>
              <th className="px-5 py-3">Hire Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-orange-50">
            {jobs.length ? (
              jobs.map((job) => (
                <tr key={job.id} className="hover:bg-orange-50/40">
                  <td className="px-5 py-4">
                    <p className="font-black text-slate-950">{job.title}</p>
                    <p className="mt-1 text-xs text-gray-500">{job.location || "Location not added"}</p>
                  </td>
                  <td className="px-5 py-4 font-bold text-gray-800">{formatNumber(job.applications)}</td>
                  <td className="px-5 py-4 font-bold text-gray-800">{formatNumber(job.shortlisted)}</td>
                  <td className="px-5 py-4 font-bold text-gray-800">{formatNumber(job.interviews)}</td>
                  <td className="px-5 py-4 font-bold text-gray-800">{formatNumber(job.hired)}</td>
                  <td className="px-5 py-4 font-bold text-[#F97316]">{formatPercent(job.conversionRate)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-sm text-gray-500">
                  No applications in this period yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function RecruiterAnalyticsPage() {
  const [range, setRange] = useState("30d");
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [upgradeRequired, setUpgradeRequired] = useState(false);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");
    setUpgradeRequired(false);

    try {
      const response = await apiFetch(`/recruiter/analytics?range=${range}`);
      const result = await readApiJson(response, "Unable to load analytics.");
      setAnalytics(result.data || null);
    } catch (requestError) {
      setAnalytics(null);
      if (requestError.code === "ADVANCED_ANALYTICS_REQUIRED") {
        setUpgradeRequired(true);
        setError("");
      } else {
        setError(requestError.message || "Unable to load analytics.");
      }
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    const timer = window.setTimeout(fetchAnalytics, 0);
    return () => window.clearTimeout(timer);
  }, [fetchAnalytics]);

  const summary = analytics?.summary || emptySummary;
  const trends = analytics?.trends || emptyObject;
  const jobs = analytics?.jobs || emptyObject;
  const billing = analytics?.billing || emptyObject;
  const candidateDatabase = analytics?.candidateDatabase || emptyObject;
  const interviews = analytics?.interviews || emptyObject;

  const statCards = useMemo(
    () => [
      {
        icon: BriefcaseBusiness,
        label: "Active Jobs",
        value: loading ? "..." : formatNumber(summary.activeJobs),
        helper: `${formatNumber(summary.jobsCreated)} posted in this period`,
      },
      {
        icon: Eye,
        label: "Job Views",
        value: loading ? "..." : formatNumber(summary.totalViews),
        helper: `${formatPercent(summary.applicationRate)} view-to-apply rate`,
        tone: "blue",
      },
      {
        icon: UsersRound,
        label: "Applications",
        value: loading ? "..." : formatNumber(summary.totalApplications),
        helper: `${formatNumber(summary.shortlisted)} shortlisted`,
        tone: "green",
      },
      {
        icon: Target,
        label: "Hiring Outcomes",
        value: loading ? "..." : formatNumber(summary.hired),
        helper: `${formatPercent(summary.outcomeRate)} offer/hire outcome rate`,
        tone: "purple",
      },
      {
        icon: CreditCard,
        label: "Revenue",
        value: loading ? "..." : formatCurrency(summary.totalRevenueInPaise),
        helper: `${formatNumber(summary.paidTransactions)} paid transaction${summary.paidTransactions === 1 ? "" : "s"}`,
      },
    ],
    [loading, summary]
  );

  const downloadCsv = () => {
    if (!analytics) return;

    const rows = [
      ["KitchenJobs Recruiter Analytics Report"],
      ["Range", analytics.range?.label || range],
      [],
      ["Metric", "Value"],
      ["Total Jobs", summary.totalJobs],
      ["Active Jobs", summary.activeJobs],
      ["Jobs Created", summary.jobsCreated],
      ["Total Views", summary.totalViews],
      ["Applications", summary.totalApplications],
      ["Application Rate", formatPercent(summary.applicationRate)],
      ["Shortlisted", summary.shortlisted],
      ["Interviews", summary.interviews],
      ["Offers", summary.offers],
      ["Hired", summary.hired],
      ["Rejected", summary.rejected],
      ["Revenue", formatCurrency(summary.totalRevenueInPaise)],
      [],
      ["Top Jobs", "Applications", "Shortlisted", "Interviews", "Hired", "Hire Rate"],
      ...(jobs.topByApplications || []).map((job) => [
        job.title,
        job.applications,
        job.shortlisted,
        job.interviews,
        job.hired,
        formatPercent(job.conversionRate),
      ]),
    ];

    const csv = rows.map((row) => row.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kitchenjobs-recruiter-analytics-${range}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  if (!loading && upgradeRequired) {
    return (
      <div className="min-w-0 space-y-6 overflow-x-hidden">
        <section className="rounded-3xl border border-orange-100 bg-white p-8 shadow-sm">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-orange-50 text-orange-600">
            <BarChart3 size={26} />
          </span>
          <p className="mt-6 text-sm font-black uppercase tracking-[0.2em] text-orange-600">
            Advanced analytics
          </p>
          <h1 className="mt-3 text-3xl font-black text-slate-950">
            Upgrade to open detailed hiring reports
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600">
            Trends, hiring-funnel breakdowns, billing reports and CSV exports are
            included with Growth, Professional and Enterprise plans. Your
            current dashboard summary remains available without this upgrade.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/recruiter-pricing"
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-black text-white hover:bg-orange-700"
            >
              Compare recruiter plans <ArrowRight size={16} />
            </Link>
            <Link
              href="/recruiter/dashboard"
              className="inline-flex items-center gap-2 rounded-xl border border-orange-200 px-5 py-3 text-sm font-black text-orange-700 hover:bg-orange-50"
            >
              Return to dashboard
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <section className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-bold text-[#F97316]">Analytics & Reports</p>
            <h1 className="mt-2 text-2xl font-black text-slate-950">
              Hiring performance dashboard
            </h1>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-gray-500">
              Track job performance, applications, hiring conversion, interviews,
              candidate database activity, and billing from live recruiter data.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {rangeOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setRange(option.value)}
                className={`rounded-xl px-4 py-2 text-xs font-black transition ${
                  range === option.value
                    ? "bg-[#F97316] text-white shadow-lg shadow-orange-100"
                    : "border border-orange-200 bg-white text-[#F97316] hover:bg-orange-50"
                }`}
              >
                {option.label}
              </button>
            ))}
            <button
              type="button"
              onClick={downloadCsv}
              disabled={!analytics}
              className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-white px-4 py-2 text-xs font-black text-[#F97316] hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={14} />
              Export CSV
            </button>
            <button
              type="button"
              onClick={fetchAnalytics}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-black text-gray-700 hover:bg-gray-50"
            >
              <RefreshCcw size={14} />
              Refresh
            </button>
          </div>
        </div>

        {error ? (
          <div className="mt-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
            {error}
          </div>
        ) : null}
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {statCards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <TrendChart
            title="Applications trend"
            subtitle={analytics?.range?.label || "Selected period"}
            icon={TrendingUp}
            data={trends.applications || []}
          />
        </div>
        <section className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#F97316]">
              <Activity size={19} />
            </span>
            <h2 className="text-base font-black text-slate-950">Smart insights</h2>
          </div>
          <div className="mt-5 space-y-3">
            {(analytics?.insights || []).map((insight) => (
              <div
                key={insight}
                className="rounded-2xl border border-orange-100 bg-orange-50/60 p-4 text-sm font-semibold leading-6 text-gray-700"
              >
                {insight}
              </div>
            ))}
            {!analytics?.insights?.length && !loading ? (
              <p className="text-sm text-gray-500">No insights available yet.</p>
            ) : null}
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <TrendChart
          title="Job posts created"
          subtitle="New jobs in the selected period"
          icon={BriefcaseBusiness}
          data={trends.jobs || []}
        />
        <TrendChart
          title="Billing trend"
          subtitle="Paid recruiter plan revenue"
          icon={CreditCard}
          data={trends.revenue || []}
          valueFormatter={formatCurrency}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <BreakdownCard title="Hiring funnel" icon={BarChart3} rows={analytics?.pipeline || []} />
        <BreakdownCard title="Jobs by type" icon={PieChart} rows={jobs.byType || []} />
        <BreakdownCard title="Jobs by category" icon={FileText} rows={jobs.byCategory || []} />
      </div>

      <TopJobsTable jobs={jobs.topByApplications || []} />

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#F97316]">
              <Database size={19} />
            </span>
            <h2 className="text-base font-black text-slate-950">Candidate database</h2>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <MiniMetric label="Viewed" value={candidateDatabase.viewed} />
            <MiniMetric label="Unlocked" value={candidateDatabase.unlocked} />
            <MiniMetric label="Downloads" value={candidateDatabase.downloaded} />
            <MiniMetric label="Saved" value={candidateDatabase.saved} />
          </div>
          <Link
            href="/recruiter/dashboard"
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F97316] px-4 py-3 text-sm font-black text-white hover:bg-orange-600"
          >
            Choose a job to view talent
            <ArrowRight size={15} />
          </Link>
        </section>

        <section className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#F97316]">
              <CalendarDays size={19} />
            </span>
            <h2 className="text-base font-black text-slate-950">Interview report</h2>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <MiniMetric label="Scheduled" value={interviews.scheduled} />
            <MiniMetric label="Rescheduled" value={interviews.rescheduled} />
            <MiniMetric label="Completed" value={interviews.completed} />
            <MiniMetric label="Cancelled" value={interviews.cancelled} />
          </div>
          <Link
            href="/recruiter/interviews"
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-orange-200 px-4 py-3 text-sm font-black text-[#F97316] hover:bg-orange-50"
          >
            Manage interviews
            <ArrowRight size={15} />
          </Link>
        </section>

        <section className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#F97316]">
              <CreditCard size={19} />
            </span>
            <h2 className="text-base font-black text-slate-950">Billing summary</h2>
          </div>
          <div className="mt-5 space-y-3">
            <BillingRow label="Paid" value={billing.paid} highlight />
            <BillingRow label="Created" value={billing.created} />
            <BillingRow label="Failed" value={billing.failed} />
            <BillingRow label="Cancelled" value={billing.cancelled} />
          </div>
          <Link
            href="/recruiter/billing"
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-orange-200 px-4 py-3 text-sm font-black text-[#F97316] hover:bg-orange-50"
          >
            View billing
            <ArrowRight size={15} />
          </Link>
        </section>
      </div>

      <section className="rounded-2xl border border-orange-100 bg-white shadow-sm">
        <div className="border-b border-orange-100 p-5">
          <h2 className="text-base font-black text-slate-950">Job engagement snapshot</h2>
          <p className="mt-1 text-xs text-gray-500">
            All-time views and applications from your current job posts.
          </p>
        </div>

        <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-4">
          {(jobs.topByEngagement || []).length ? (
            jobs.topByEngagement.map((job) => (
              <article key={job.id} className="rounded-2xl border border-orange-100 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-black text-slate-950">{job.title}</h3>
                    <p className="mt-1 text-xs text-gray-500">{job.city || "City not added"}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black ${
                      statusTone[job.status] || "bg-gray-100 text-gray-700"
                    }`}
                  >
                    {job.status}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <MiniMetric label="Views" value={job.views} />
                  <MiniMetric label="Applies" value={job.applications} />
                </div>
                <p className="mt-3 text-xs font-semibold text-gray-500">
                  Apply rate: <span className="text-[#F97316]">{formatPercent(job.applicationRate)}</span>
                </p>
              </article>
            ))
          ) : (
            <p className="col-span-full py-8 text-center text-sm text-gray-500">
              Create job posts to see engagement analytics.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function MiniMetric({ label, value }) {
  return (
    <div className="rounded-xl bg-orange-50/70 p-3">
      <p className="text-xs font-semibold text-gray-500">{label}</p>
      <p className="mt-1 text-lg font-black text-slate-950">{formatNumber(value)}</p>
    </div>
  );
}

function BillingRow({ label, value = {}, highlight = false }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-orange-50/60 px-4 py-3">
      <div>
        <p className={`text-sm font-black ${highlight ? "text-[#F97316]" : "text-gray-800"}`}>
          {label}
        </p>
        <p className="mt-1 text-xs text-gray-500">
          {formatNumber(value.count)} transaction{value.count === 1 ? "" : "s"}
        </p>
      </div>
      <p className="text-sm font-black text-slate-950">{formatCurrency(value.amount)}</p>
    </div>
  );
}
