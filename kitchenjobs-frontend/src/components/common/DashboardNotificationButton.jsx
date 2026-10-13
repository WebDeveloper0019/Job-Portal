"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  LifeBuoy,
  ShieldCheck,
  UsersRound,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { SimpleLoader } from "@/components/ui/kitchen";
import { useVisibilityPolling } from "@/hooks/useVisibilityPolling";
import { useLanguage } from "@/i18n/useLanguage";
import { getLocaleConfig } from "@/i18n/localeRegistry";
import { translateCandidateSystemText } from "@/lib/opportunityTranslation";

const notificationMeta = {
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
  candidate_assignment: {
    icon: BriefcaseBusiness,
    tone: "bg-violet-50 text-violet-700",
    labelKey: "assignment",
  },
  hiring_message: {
    icon: BriefcaseBusiness,
    tone: "bg-sky-50 text-sky-700",
    labelKey: "newMessage",
  },
  support_ticket: {
    icon: LifeBuoy,
    tone: "bg-orange-50 text-orange-700",
    labelKey: "support",
  },
  system: {
    icon: BriefcaseBusiness,
    tone: "bg-slate-100 text-slate-700",
    labelKey: "system",
  },
};

const formatTimeAgo = (value, language) => {
  if (!value) return "";
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "";
  const diff = Date.now() - timestamp;
  const minutes = Math.max(0, Math.floor(diff / 60000));
  const formatter = new Intl.RelativeTimeFormat(
    getLocaleConfig(language).tag,
    { numeric: "auto" }
  );
  if (minutes < 1) return formatter.format(0, "minute");
  if (minutes < 60) return formatter.format(-minutes, "minute");
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return formatter.format(-hours, "hour");
  const days = Math.floor(hours / 24);
  return formatter.format(-days, "day");
};

export default function DashboardNotificationButton({
  align = "right",
  buttonClassName = "",
  activityHref = "/notifications",
}) {
  const { t, language, localeHref } = useLanguage();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const wrapperRef = useRef(null);

  const dropdownPosition =
    align === "left" ? "left-0" : "right-0";

  const loadNotifications = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    if (!silent) setError("");
    try {
      const response = await apiFetch("/notifications?limit=10");
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || t("notificationsLoadError"));
      setNotifications(result.data?.notifications || []);
      setUnreadCount(Number(result.data?.unreadCount || 0));
    } catch (requestError) {
      if (!silent) setError(requestError.message || t("notificationsLoadError"));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [t]);

  useVisibilityPolling(() => loadNotifications({ silent: true }));

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const markAllRead = async () => {
    if (!unreadCount) return;
    setUnreadCount(0);
    setNotifications((current) =>
      current.map((item) => ({ ...item, isRead: true }))
    );
    await apiFetch("/notifications/read-all", { method: "PATCH" }).catch(() => {
      loadNotifications();
    });
  };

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
    }).catch(() => {
      loadNotifications();
    });
  };

  const notificationItems = useMemo(
    () => notifications.slice(0, 10),
    [notifications]
  );

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((value) => !value);
          if (!open) loadNotifications();
        }}
        className={`relative grid h-11 w-11 place-items-center rounded-xl border border-orange-100 bg-white text-gray-700 shadow-sm transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#F97316] ${buttonClassName}`}
        aria-label={t("notifications")}
      >
        <Bell size={20} />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[#F97316] px-1 text-[10px] font-black text-white ring-2 ring-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          className={`absolute ${dropdownPosition} top-full z-[2000] mt-3 w-[360px] max-w-[92vw] overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-2xl shadow-orange-100/60`}
        >
          <div className="flex items-center justify-between border-b border-orange-100 px-4 py-4">
            <div>
              <h3 className="text-base font-black text-slate-950">{t("notifications")}</h3>
              <p className="text-xs text-slate-500">
                {unreadCount
                  ? t("unreadNotificationsCount", { count: unreadCount })
                  : t("allCaughtUp")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-orange-50 hover:text-[#F97316]"
              aria-label={t("closeNotifications")}
            >
              <X size={18} />
            </button>
          </div>

          <div className="max-h-[420px] overflow-y-auto p-2">
            {loading ? (
              <SimpleLoader label={t("loadingNotifications")} />
            ) : null}

            {!loading && error ? (
              <div className="m-2 rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-600">
                {error}
              </div>
            ) : null}

            {!loading && !error && notificationItems.length === 0 ? (
              <div className="p-8 text-center">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-orange-50 text-[#F97316]">
                  <Bell size={20} />
                </div>
                <p className="mt-3 text-sm font-bold text-slate-800">
                  {t("noNotificationsYet")}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {t("notificationsEmptyText")}
                </p>
              </div>
            ) : null}

            {!loading &&
              !error &&
              notificationItems.map((notification) => {
                const meta =
                  notificationMeta[notification.type] || notificationMeta.system;
                const Icon = meta.icon;
                const href = notification.actionUrl || "#";
                const content = (
                  <div
                    className={`flex gap-3 rounded-2xl p-3 transition hover:bg-orange-50 ${
                      notification.isRead ? "bg-white" : "bg-orange-50/70"
                    }`}
                  >
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${meta.tone}`}>
                      <Icon size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-black text-slate-900">
                          {translateCandidateSystemText(
                            notification.title || t(meta.labelKey),
                            language
                          )}
                        </span>
                        {!notification.isRead ? (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[#F97316]" />
                        ) : null}
                      </span>
                      <span className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">
                        {translateCandidateSystemText(notification.message, language)}
                      </span>
                      <span className="mt-2 block text-[11px] font-bold text-slate-400">
                        {t(meta.labelKey)} · {formatTimeAgo(notification.createdAt, language)}
                      </span>
                    </span>
                  </div>
                );

                return href && href !== "#" ? (
                  <Link
                    key={notification._id}
                    href={localeHref(href)}
                    onClick={() => {
                      markRead(notification);
                      setOpen(false);
                    }}
                    className="block"
                  >
                    {content}
                  </Link>
                ) : (
                  <button
                    key={notification._id}
                    type="button"
                    onClick={() => markRead(notification)}
                    className="block w-full text-left"
                  >
                    {content}
                  </button>
                );
              })}
          </div>

          <div className="flex items-center justify-between border-t border-orange-100 px-4 py-3">
            <button
              type="button"
              onClick={markAllRead}
              className="text-xs font-black text-[#F97316] disabled:text-slate-300"
              disabled={!unreadCount}
            >
              {t("markAllRead")}
            </button>
            <Link
              href={localeHref(activityHref)}
              onClick={() => setOpen(false)}
              className="text-xs font-bold text-slate-500 hover:text-[#F97316]"
            >
              {t("viewActivity")}
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}


