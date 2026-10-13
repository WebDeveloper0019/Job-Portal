"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  LifeBuoy,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { SimpleLoader } from "@/components/ui/kitchen";
import { useLanguage } from "@/i18n/useLanguage";
import { getLocaleConfig } from "@/i18n/localeRegistry";
import { translateCandidateSystemText } from "@/lib/opportunityTranslation";

const filterOptions = [
  ["all", "all"],
  ["unread", "unread"],
  ["read", "read"],
];

const notificationMeta = {
  support_ticket: {
    icon: LifeBuoy,
    tone: "bg-orange-50 text-orange-700",
    labelKey: "support",
  },
  interview_reminder: {
    icon: Clock3,
    tone: "bg-emerald-50 text-emerald-700",
    labelKey: "interviewReminder",
  },
  application_status_updated: {
    icon: CheckCircle2,
    tone: "bg-blue-50 text-blue-700",
    labelKey: "applicationUpdate",
  },
  application_received: {
    icon: UsersRound,
    tone: "bg-orange-50 text-orange-700",
    labelKey: "newApplication",
  },
  verification_approved: {
    icon: ShieldCheck,
    tone: "bg-emerald-50 text-emerald-700",
    labelKey: "verificationApproved",
  },
  verification_rejected: {
    icon: ShieldCheck,
    tone: "bg-red-50 text-red-700",
    labelKey: "verificationRejected",
  },
  system: {
    icon: BriefcaseBusiness,
    tone: "bg-slate-100 text-slate-700",
    labelKey: "system",
  },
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

export default function NotificationsHistoryPage({
  title = "Notifications",
  subtitle = "Track your alerts, reminders, and account updates.",
  backHref = "/",
  backLabel = "Back",
}) {
  const { t, language, localeHref } = useLanguage();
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
      if (!response.ok) throw new Error(result.message || t("notificationsLoadError"));
      setNotifications(result.data?.notifications || []);
      setUnreadCount(Number(result.data?.unreadCount || 0));
      setPagination(result.data?.pagination || {});
    } catch (requestError) {
      setError(requestError.message || t("notificationsLoadError"));
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [filter, t]);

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
    if (loading) return t("loadingNotifications");
    const total = pagination.total ?? notifications.length;
    return t("notificationsShown", { count: total });
  }, [loading, notifications.length, pagination.total, t]);

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      <section className="rounded-[24px] border border-orange-100 bg-white p-4 shadow-sm sm:rounded-[32px] sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-black uppercase tracking-[0.22em] text-[#F97316]">
              {t("notificationCenter")}
            </p>
            <h1 className="mt-2 text-2xl font-black text-slate-950 sm:text-3xl">{title}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              {subtitle}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
            <button
              type="button"
              onClick={markAllRead}
              disabled={!unreadCount}
              className="inline-flex h-11 items-center justify-center rounded-xl border border-orange-200 bg-white px-4 text-sm font-bold text-[#F97316] transition hover:bg-orange-50 disabled:border-slate-200 disabled:text-slate-300"
            >
              {t("markAllRead")}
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

      <section className="grid grid-cols-3 gap-2 sm:gap-4">
        <div className="rounded-[18px] border border-orange-100 bg-white p-3 shadow-sm sm:rounded-[24px] sm:p-5">
          <p className="text-xs font-bold text-slate-500 sm:text-sm">{t("unread")}</p>
          <p className="mt-2 text-2xl font-black text-slate-950 sm:mt-3 sm:text-3xl">{unreadCount}</p>
        </div>
        <div className="rounded-[18px] border border-orange-100 bg-white p-3 shadow-sm sm:rounded-[24px] sm:p-5">
          <p className="text-xs font-bold text-slate-500 sm:text-sm">{t("showing")}</p>
          <p className="mt-2 text-2xl font-black text-slate-950 sm:mt-3 sm:text-3xl">
            {notifications.length}
          </p>
        </div>
        <div className="rounded-[18px] border border-orange-100 bg-white p-3 shadow-sm sm:rounded-[24px] sm:p-5">
          <p className="text-xs font-bold text-slate-500 sm:text-sm">{t("filter")}</p>
          <p className="mt-2 text-base font-black capitalize text-slate-950 sm:mt-3 sm:text-3xl">
            {t(filter)}
          </p>
        </div>
      </section>

      <section className="rounded-[24px] border border-orange-100 bg-white shadow-sm sm:rounded-[32px]">
        <div className="flex flex-col gap-4 border-b border-orange-100 p-4 sm:px-5 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-xl font-black text-slate-950">{t("history")}</h2>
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
                {t(label)}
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
          {loading ? <SimpleLoader label={t("loadingNotifications")} /> : null}

          {!loading && !error && notifications.length === 0 ? (
            <div className="p-10 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-orange-50 text-[#F97316]">
                <Bell size={24} />
              </div>
              <h3 className="mt-4 text-lg font-black text-slate-950">
                {t("noNotificationsFound")}
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                {t("notificationsEmptyText")}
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
                <div className="grid grid-cols-[44px_minmax(0,1fr)] gap-3 p-4 transition hover:bg-orange-50/40 sm:grid-cols-[48px_minmax(0,1fr)_auto] sm:gap-4 sm:p-5">
                  <span className={`grid h-12 w-12 place-items-center rounded-2xl ${meta.tone}`}>
                    <Icon size={20} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-black text-slate-950">
                        {translateCandidateSystemText(notification.title || t(meta.labelKey), language)}
                      </h3>
                      {!notification.isRead ? (
                        <span className="rounded-full bg-[#F97316] px-2.5 py-1 text-[11px] font-black text-white">
                          {t("new")}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      {translateCandidateSystemText(notification.message, language)}
                    </p>
                    <p className="mt-3 text-xs font-bold text-slate-400">
                      {t(meta.labelKey)} · {formatDateTime(notification.createdAt, language)}
                    </p>
                  </div>
                  <div className="col-span-2 grid grid-cols-2 items-center gap-2 sm:col-span-1 sm:flex sm:justify-end">
                    {notification.actionUrl ? (
                      <Link
                        href={localeHref(notification.actionUrl)}
                        onClick={() => markRead(notification)}
                        className="inline-flex h-11 items-center justify-center rounded-xl bg-[#F97316] px-4 text-sm font-bold text-white hover:bg-orange-600"
                      >
                        {t("open")}
                      </Link>
                    ) : null}
                    {!notification.isRead ? (
                      <button
                        type="button"
                        onClick={() => markRead(notification)}
                        className="inline-flex h-11 items-center justify-center rounded-xl border border-orange-200 px-4 text-sm font-bold text-[#F97316] hover:bg-orange-50"
                      >
                        {t("markRead")}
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


