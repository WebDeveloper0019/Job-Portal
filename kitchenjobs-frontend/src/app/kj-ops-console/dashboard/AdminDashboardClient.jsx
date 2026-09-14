"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  ShieldCheck,
  TrendingUp,
  Users,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";

const numberFormat = new Intl.NumberFormat("en-IN");
const moneyFormat = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const formatNumber = (value) => numberFormat.format(Number(value || 0));
const formatMoney = (value) => moneyFormat.format(Number(value || 0));
const formatDate = (value) => {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
};

const statusTone = {
  active: "bg-emerald-50 text-emerald-700",
  verified: "bg-emerald-50 text-emerald-700",
  pending: "bg-amber-50 text-amber-700",
  draft: "bg-slate-100 text-slate-700",
  paused: "bg-orange-50 text-orange-700",
  rejected: "bg-red-50 text-red-700",
  closed: "bg-slate-100 text-slate-700",
  expired: "bg-slate-100 text-slate-700",
};

function StatCard({ title, value, helper, icon: Icon, tone = "orange" }) {
  const tones = {
    orange: "bg-orange-50 text-orange-700",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    slate: "bg-slate-100 text-slate-700",
  };

  return (
    <div className="rounded-3xl border border-orange-100 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-black text-slate-950">{value}</p>
        </div>
        <div className={`grid h-12 w-12 place-items-center rounded-2xl ${tones[tone]}`}>
          <Icon size={22} />
        </div>
      </div>
      {helper ? <p className="mt-4 text-xs font-bold text-slate-500">{helper}</p> : null}
    </div>
  );
}

function StatusBadge({ value }) {
  const normalized = String(value || "unknown");
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-black capitalize ${statusTone[normalized] || "bg-slate-100 text-slate-700"}`}>
      {normalized.replace(/_/g, " ")}
    </span>
  );
}

export default function AdminDashboardClient() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadOverview = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await apiFetch("/admin/dashboard/overview");
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load admin dashboard.");
        }
        if (active) setOverview(result.data || {});
      } catch (requestError) {
        if (active) setError(requestError.message || "Unable to load admin dashboard.");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadOverview();

    return () => {
      active = false;
    };
  }, []);

  const actionItems = useMemo(() => {
    const data = overview || {};
    return [
      data.recruiters ? {
        label: "Recruiter verifications pending",
        value: data.recruiters?.pending || 0,
        href: "/kj-ops-console/users/recruiters",
        tone: "amber",
      } : null,
      data.jobs ? {
        label: "Draft jobs waiting cleanup",
        value: data.jobs?.draft || 0,
        href: "/kj-ops-console/jobs/pending",
        tone: "slate",
      } : null,
      data.users ? {
        label: "Blocked users",
        value: data.users?.blocked || 0,
        href: "/kj-ops-console/users/candidates",
        tone: "orange",
      } : null,
    ].filter(Boolean);
  }, [overview]);

  if (loading) {
    return (
      <div className="grid min-h-[55vh] place-items-center">
        <div className="rounded-3xl border border-orange-100 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-orange-100 border-t-orange-500" />
          <p className="mt-4 text-sm font-bold text-slate-600">Loading live admin data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <section className="rounded-3xl border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-white p-6 shadow-sm">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-black uppercase tracking-[0.22em] text-orange-500">
              Admin Dashboard
            </p>
            <h1 className="mt-2 text-2xl font-black text-slate-950 sm:text-3xl">
              KitchenJobs operations control
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Live platform health from users, recruiters, jobs, internships, applications, and billing records.
            </p>
          </div>
          {overview?.recruiters ? <Link
            href="/kj-ops-console/users/recruiters"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-black text-white shadow-lg shadow-orange-200 hover:bg-orange-700"
          >
            <ShieldCheck className="h-4 w-4" />
            Review recruiters
          </Link> : null}
        </div>
      </section>

      {error ? (
        <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">
          {error}
        </div>
      ) : null}

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {overview?.users ? <StatCard
          title="Total users"
          value={formatNumber(overview?.users?.total)}
          helper={`${formatNumber(overview?.users?.newLast7Days)} joined in last 7 days`}
          icon={Users}
        /> : null}
        {overview?.jobs ? <StatCard
          title="Active jobs"
          value={formatNumber(overview?.jobs?.active)}
          helper={`${formatNumber(overview?.jobs?.total)} total job posts`}
          icon={BriefcaseBusiness}
          tone="green"
        /> : null}
        {overview?.applications ? <StatCard
          title="Applications"
          value={formatNumber(overview?.applications?.total)}
          helper={`${formatNumber(overview?.applications?.last7Days)} received in last 7 days`}
          icon={ClipboardList}
          tone="slate"
        /> : null}
        {overview?.revenue ? <StatCard
          title="Revenue"
          value={formatMoney(overview?.revenue?.total)}
          helper={`${formatMoney(overview?.revenue?.last30Days)} in last 30 days`}
          icon={IndianRupee}
          tone="amber"
        /> : null}
      </section>

      <section className="grid gap-5 lg:grid-cols-3">
        {actionItems.length ? <div className="rounded-3xl border border-orange-100 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-black text-slate-950">Needs action</h2>
              <p className="mt-1 text-sm text-slate-500">Operational queues from live data.</p>
            </div>
            <AlertTriangle className="h-5 w-5 text-orange-500" />
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {actionItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="rounded-2xl border border-slate-100 bg-slate-50 p-4 transition hover:border-orange-200 hover:bg-orange-50"
              >
                <p className="text-2xl font-black text-slate-950">{formatNumber(item.value)}</p>
                <p className="mt-2 text-sm font-bold text-slate-600">{item.label}</p>
              </Link>
            ))}
          </div>
        </div> : null}

        {overview?.users || overview?.internships ? <div className="rounded-3xl border border-orange-100 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-orange-50 text-orange-700">
              <TrendingUp size={21} />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-950">Platform split</h2>
              <p className="text-sm text-slate-500">Live account totals</p>
            </div>
          </div>
          <div className="mt-5 space-y-3">
            {overview?.users ? <><div className="flex items-center justify-between rounded-2xl bg-slate-50 p-3 text-sm font-bold">
              <span>Candidates</span>
              <span>{formatNumber(overview?.users?.candidates)}</span>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-3 text-sm font-bold">
              <span>Recruiters</span>
              <span>{formatNumber(overview?.users?.recruiters)}</span>
            </div></> : null}
            {overview?.internships ? <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-3 text-sm font-bold">
              <span>Internships</span>
              <span>{formatNumber(overview?.internships?.active)} active</span>
            </div> : null}
          </div>
        </div> : null}
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {overview?.recruiters ? <div className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-black text-slate-950">Latest recruiters</h2>
              <p className="mt-1 text-sm text-slate-500">Newest company profiles.</p>
            </div>
            <Link href="/kj-ops-console/users/recruiters" className="text-sm font-bold text-orange-600 hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-5 space-y-3">
            {(overview?.latest?.recruiters || []).length === 0 ? (
              <EmptyState text="No recruiter profiles found." />
            ) : null}
            {(overview?.latest?.recruiters || []).map((recruiter) => (
              <div key={recruiter.id} className="flex items-center justify-between gap-3 rounded-2xl border border-gray-100 p-4">
                <div className="min-w-0">
                  <p className="truncate font-black text-slate-950">{recruiter.companyName}</p>
                  <p className="mt-1 truncate text-sm text-slate-500">{recruiter.email || "No email"}</p>
                </div>
                <StatusBadge value={recruiter.status} />
              </div>
            ))}
          </div>
        </div> : null}

        {overview?.jobs ? <div className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-black text-slate-950">Latest jobs</h2>
              <p className="mt-1 text-sm text-slate-500">Newest jobs and internships.</p>
            </div>
            <Link href="/kj-ops-console/jobs/all" className="text-sm font-bold text-orange-600 hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-5 space-y-3">
            {(overview?.latest?.jobs || []).length === 0 ? <EmptyState text="No jobs found." /> : null}
            {(overview?.latest?.jobs || []).map((job) => (
              <div key={job.id} className="rounded-2xl border border-gray-100 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-black text-slate-950">{job.title}</p>
                    <p className="mt-1 truncate text-sm text-slate-500">
                      {job.companyName} {job.city ? `· ${job.city}` : ""}
                    </p>
                  </div>
                  <StatusBadge value={job.status} />
                </div>
                <p className="mt-3 text-xs font-bold text-slate-400">
                  {formatNumber(job.applicationsCount)} applications · {formatDate(job.createdAt)}
                </p>
              </div>
            ))}
          </div>
        </div> : null}
      </section>

      <section className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-950">Functional admin foundation</h2>
            <p className="text-sm text-slate-500">
              This dashboard is connected to real backend data. Next modules to wire: users, jobs, support enquiries, billing and reports.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div className="rounded-2xl border border-dashed border-gray-200 p-6 text-center">
      <Building2 className="mx-auto h-7 w-7 text-slate-300" />
      <p className="mt-3 text-sm font-bold text-slate-500">{text}</p>
    </div>
  );
}
