"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { Bell, BriefcaseBusiness, Loader2, X } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import { useVisibilityPolling } from "@/hooks/useVisibilityPolling";

const formatTimeAgo = (value) => {
  if (!value) return "";
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.max(0, Math.floor(diff / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
};

const toAdminUiPath = (path = "") =>
  String(path || "/admin/activity-logs").replace(/^\/admin(?=\/|$)/, "/kj-ops-console");

export default function NotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    if (!silent) setError("");
    try {
      const response = await apiFetch("/admin/notifications?limit=10");
      const result = await readApiJson(response, "Unable to load notifications.");
      setNotifications(result.data?.notifications || []);
      setUnreadCount(Number(result.data?.stats?.unread || 0));
    } catch (requestError) {
      if (!silent) setError(requestError.message || "Unable to load notifications.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useVisibilityPolling(() => loadNotifications({ silent: true }));

  return (
    <div className="relative">
      <button
        type="button"
        className="relative flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
        onClick={() => {
          setIsOpen((current) => !current);
          if (!isOpen) loadNotifications();
        }}
        aria-label="Admin notifications"
      >
        <Bell size={20} />
        {unreadCount > 0 ? (
          <span className="absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-orange-500 px-1 text-[10px] font-black text-white ring-2 ring-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>

      {isOpen ? (
        <div className="absolute -right-[240px] z-[2000] mt-4 flex max-h-[480px] w-[350px] max-w-[92vw] flex-col rounded-2xl border border-gray-200 bg-white p-3 shadow-theme-lg sm:w-[361px] lg:right-0">
          <div className="mb-3 flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <h5 className="text-lg font-black text-gray-900">Notifications</h5>
              <p className="text-xs font-semibold text-gray-500">
                {unreadCount ? `${unreadCount} unread` : "No unread notifications"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="grid h-9 w-9 place-items-center rounded-xl text-gray-400 hover:bg-orange-50 hover:text-orange-600"
              aria-label="Close notifications"
            >
              <X size={18} />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center">
                <Loader2 className="mx-auto h-5 w-5 animate-spin text-orange-600" />
              </div>
            ) : null}

            {!loading && error ? (
              <div className="rounded-xl bg-red-50 p-4 text-sm font-bold text-red-700">
                {error}
              </div>
            ) : null}

            {!loading && !error && notifications.length === 0 ? (
              <div className="p-8 text-center">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-orange-50 text-orange-600">
                  <BriefcaseBusiness size={20} />
                </div>
                <p className="mt-3 text-sm font-black text-gray-900">
                  No notifications yet
                </p>
              </div>
            ) : null}

            {!loading &&
              !error &&
              notifications.map((notification) => (
                <Link
                  key={notification.id}
                  href={toAdminUiPath(notification.actionUrl)}
                  onClick={() => setIsOpen(false)}
                  className={`mb-2 flex gap-3 rounded-xl border border-gray-100 p-3 hover:bg-orange-50 ${
                    notification.isRead ? "bg-white" : "bg-orange-50/60"
                  }`}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-orange-100 text-orange-700">
                    <BriefcaseBusiness size={17} />
                  </span>
                  <span className="min-w-0">
                    <span className="block break-words text-sm font-black text-gray-900">
                      {notification.title}
                    </span>
                    <span className="mt-1 block break-words text-xs font-semibold text-gray-500">
                      {notification.message}
                    </span>
                    <span className="mt-2 block text-xs font-bold text-orange-700">
                      {formatTimeAgo(notification.createdAt)}
                    </span>
                  </span>
                </Link>
              ))}
          </div>

          <Link
            href="/kj-ops-console/notifications/email-logs"
            onClick={() => setIsOpen(false)}
            className="mt-3 rounded-xl border border-gray-200 px-4 py-3 text-center text-sm font-black text-gray-900 hover:border-orange-200 hover:bg-orange-50"
          >
            View notification logs
          </Link>
        </div>
      ) : null}
    </div>
  );
}
