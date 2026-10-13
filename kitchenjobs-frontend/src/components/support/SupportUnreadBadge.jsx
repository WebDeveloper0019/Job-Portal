"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/apiClient";
import { useVisibilityPolling } from "@/hooks/useVisibilityPolling";

export const SUPPORT_NOTIFICATIONS_READ_EVENT = "kitchenjobs:support-notifications-read";

export default function SupportUnreadBadge({ className = "absolute -right-1 -top-1" }) {
  const [count, setCount] = useState(0);

  const load = useCallback(async () => {
    const response = await apiFetch("/notifications?limit=1&isRead=false&type=support_ticket");
    const result = await response.json().catch(() => ({}));
    if (!response.ok) return;
    setCount(Number(result.data?.unreadCount || 0));
  }, []);

  useVisibilityPolling(load);

  useEffect(() => {
    const refresh = () => load();
    window.addEventListener(SUPPORT_NOTIFICATIONS_READ_EVENT, refresh);
    return () => window.removeEventListener(SUPPORT_NOTIFICATIONS_READ_EVENT, refresh);
  }, [load]);

  if (!count) return null;

  return (
    <span
      aria-label={`${count} unread support ${count === 1 ? "update" : "updates"}`}
      className={`${className} grid h-5 min-w-5 place-items-center rounded-full bg-[#F97316] px-1 text-[10px] font-black text-white ring-2 ring-white`}
    >
      {count > 9 ? "9+" : count}
    </span>
  );
}
