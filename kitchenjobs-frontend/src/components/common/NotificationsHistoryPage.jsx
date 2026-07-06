"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";

const filterOptions = [
  ["all", "All"],
  ["unread", "Unread"],
  ["read", "Read"],
];

const notificationMeta = {
  interview_reminder: {
    icon: Clock3,
    tone: "bg-emerald-50 text-emerald-700",
    label: "Interview reminder",
  },
  application_status_updated: {
    icon: CheckCircle2,
    tone: "bg-blue-50 text-blue-700",
    label: "Application update",
  },
  application_received: {
    icon: UsersRound,
    tone: "bg-orange-50 text-orange-700",
    label: "New application",
  },
  verification_approved: {
    icon: ShieldCheck,
    tone: "bg-emerald-50 text-emerald-700",
    label: "Verification approved",
  },
  verification_rejected: {
    icon: ShieldCheck,
    tone: "bg-red-50 text-red-700",
    label: "Verification rejected",
  },
  system: {
    icon: BriefcaseBusiness,
    tone: "bg-slate-100 text-slate-700",
    label: "System",
  },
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

export default function NotificationsHistoryPage({
  title = "Notifications",
  subtitle = "Track your alerts, reminders, and account updates.",
  backHref = "/",
  backLabel = "Back",
}) {
  const [filter, setFilter] = useState("all");
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "50" });
      if (filter === "read") query.set("isRead", "true");
      if (filter === "unread") query.set("isRead", "false");

      const response = await apiFetch(`/notifications?${query.toString()}`);
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to load notifications.");
      setNotifications(result.data?.notifications || []);
      setUnreadCount(Number(result.data?.unreadCount || 0));
      setPagination(result.data?.pagination || {});
    } catch (requestError) {
      setError(requestError.message || "Unable to load notifications.");
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    const timer = window.setTimeout(fetchNotifications, 200);
    return () => window.clearTimeout(timer);
  }, [fetchNotifications]);

  const markRead = async (notification) => {
    if (!notification || notification.isRead) return;
    setUnreadCount((count) => Math.max(0, count - 1));
    setNotifications((current) =>
      current.map((item) =>
        item._id === notification._id ? { ...item, isRead: true } : item
      )
    );
    await apiFetch(`/notifications/${notification._id}/read`, {
      method: "PATCH",
    }).catch(fetchNotifications);
  };

  const markAllRead = async () => {
    if (!unreadCount) return;
    setUnreadCount(0);
    setNotifications((current) =>
      current.map((item) => ({ ...item, isRead: true }))
    );
    await apiFetch("/notifications/read-all", { method: "PATCH" }).catch(
      fetchNotifications
    );
  };

  const totalLabel = useMemo(() => {
    if (loading) return "Loading notifications...";
    const total = pagination.total ?? notifications.length;
    return `${total} notification${total === 1 ? "" : "s"} shown`;
  }, [loading, notifications.length, pagination.total]);

  return (
    <div className="space-y-6">
      <section className="rounded-[32px] border border-orange-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-black uppercase tracking-[0.22em] text-[#F97316]">
              Notification Center
            </p>
            <h1 className="mt-2 text-3xl font-black text-slate-950">{title}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              {subtitle}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={markAllRead}
              disabled={!unreadCount}
              className="inline-flex h-11 items-center justify-center rounded-xl border border-orange-200 bg-white px-4 text-sm font-bold text-[#F97316] transition hover:bg-orange-50 disabled:border-slate-200 disabled:text-slate-300"
            >
              Mark all as read
            </button>
            <Link
              href={backHref}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-[#F97316] px-4 text-sm font-bold text-white shadow-lg shadow-orange-100 transition hover:bg-orange-600"
            >
              {backLabel}
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-[24px] border border-orange-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-bold text-slate-500">Unread</p>
          <p className="mt-3 text-3xl font-black text-slate-950">{unreadCount}</p>
        </div>
        <div className="rounded-[24px] border border-orange-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-bold text-slate-500">Showing</p>
          <p className="mt-3 text-3xl font-black text-slate-950">
            {notifications.length}
          </p>
        </div>
        <div className="rounded-[24px] border border-orange-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-bold text-slate-500">Filter</p>
          <p className="mt-3 text-3xl font-black capitalize text-slate-950">
            {filter}
          </p>
        </div>
      </section>

      <section className="rounded-[32px] border border-orange-100 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-orange-100 px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-xl font-black text-slate-950">History</h2>
            <p className="mt-1 text-sm text-slate-500">{totalLabel}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {filterOptions.map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                  filter === value
                    ? "bg-[#F97316] text-white shadow-lg shadow-orange-100"
                    : "border border-orange-100 text-slate-600 hover:bg-orange-50"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <div className="m-5 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-semibold text-red-700">
            {error}
          </div>
        ) : null}

        <div className="divide-y divide-orange-50">
          {loading
            ? Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="p-5">
                  <div className="h-24 animate-pulse rounded-2xl bg-orange-50" />
                </div>
              ))
            : null}

          {!loading && !error && notifications.length === 0 ? (
            <div className="p-10 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-orange-50 text-[#F97316]">
                <Bell size={24} />
              </div>
              <h3 className="mt-4 text-lg font-black text-slate-950">
                No notifications found
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Interview reminders and hiring updates will appear here.
              </p>
            </div>
          ) : null}

          {!loading &&
            !error &&
            notifications.map((notification) => {
              const meta =
                notificationMeta[notification.type] || notificationMeta.system;
              const Icon = meta.icon;
              const content = (
                <div className="grid gap-4 p-5 transition hover:bg-orange-50/40 sm:grid-cols-[48px_minmax(0,1fr)_auto]">
                  <span className={`grid h-12 w-12 place-items-center rounded-2xl ${meta.tone}`}>
                    <Icon size={20} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-black text-slate-950">
                        {notification.title || meta.label}
                      </h3>
                      {!notification.isRead ? (
                        <span className="rounded-full bg-[#F97316] px-2.5 py-1 text-[11px] font-black text-white">
                          New
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      {notification.message}
                    </p>
                    <p className="mt-3 text-xs font-bold text-slate-400">
                      {meta.label} · {formatDateTime(notification.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 sm:justify-end">
                    {notification.actionUrl ? (
                      <Link
                        href={notification.actionUrl}
                        onClick={() => markRead(notification)}
                        className="inline-flex h-10 items-center justify-center rounded-xl bg-[#F97316] px-4 text-sm font-bold text-white hover:bg-orange-600"
                      >
                        Open
                      </Link>
                    ) : null}
                    {!notification.isRead ? (
                      <button
                        type="button"
                        onClick={() => markRead(notification)}
                        className="inline-flex h-10 items-center justify-center rounded-xl border border-orange-200 px-4 text-sm font-bold text-[#F97316] hover:bg-orange-50"
                      >
                        Mark read
                      </button>
                    ) : null}
                  </div>
                </div>
              );

              return (
                <article key={notification._id} className={notification.isRead ? "bg-white" : "bg-orange-50/30"}>
                  {content}
                </article>
              );
            })}
        </div>
      </section>
    </div>
  );
}
