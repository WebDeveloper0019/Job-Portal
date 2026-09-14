"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { LogOut, Settings, ShieldCheck, User } from "lucide-react";
import { Dropdown } from "../ui/dropdown/Dropdown";
import { apiFetch } from "@/lib/apiClient";
import { adminCanAccessPath } from "@/lib/adminAccess";

export default function UserDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [admin, setAdmin] = useState(null);

  const initials = useMemo(() => {
    const source = admin?.name || admin?.email || "Admin";
    return source
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "A";
  }, [admin]);

  useEffect(() => {
    const load = async () => {
      try {
        const response = await apiFetch("/admin-auth/me");
        const result = await response.json().catch(() => ({}));
        if (response.ok && result.success) {
          setAdmin(result.data?.admin || null);
        }
      } catch {
        setAdmin(null);
      }
    };

    const timer = window.setTimeout(load, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const closeDropdown = () => setIsOpen(false);
  const adminRoleLabel = admin?.isOwner ? "Supreme Admin" : "Assigned Admin";

  const handleAdminLogout = async () => {
    closeDropdown();
    await apiFetch("/admin-auth/logout", { method: "POST" }).catch(() => {});
    window.location.replace("/kj-ops-access");
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        className="flex items-center rounded-2xl border border-orange-100 bg-white px-2 py-1.5 text-gray-700 shadow-sm transition hover:border-orange-200 hover:bg-orange-50"
      >
        <span className="mr-3 grid h-11 w-11 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-orange-500 to-orange-600 text-sm font-black text-white">
          {initials}
        </span>

        <span className="hidden min-w-0 text-left sm:block">
          <span className="block max-w-[150px] truncate text-sm font-black text-gray-900">
            {admin?.name || "Admin"}
          </span>
          <span className="block max-w-[150px] truncate text-xs font-semibold text-gray-500">
            {adminRoleLabel}
          </span>
        </span>

        <svg
          className={`ml-2 stroke-gray-500 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
          width="18"
          height="20"
          viewBox="0 0 18 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4.3125 8.65625L9 13.3437L13.6875 8.65625"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <Dropdown
        isOpen={isOpen}
        onClose={closeDropdown}
        className="absolute right-0 mt-4 flex w-[280px] flex-col rounded-2xl border border-gray-200 bg-white p-3 shadow-theme-lg"
      >
        <div className="rounded-2xl bg-orange-50 p-4">
          <span className="block break-words text-sm font-black text-gray-900">
            {admin?.name || "Admin"}
          </span>
          <span className="mt-1 block break-all text-xs font-semibold text-gray-600">
            {admin?.email || "admin@kitchenjobs.in"}
          </span>
          <span className="mt-2 inline-flex rounded-full bg-white px-3 py-1 text-xs font-black text-orange-700">
            {adminRoleLabel.toUpperCase()}
          </span>
        </div>

        <div className="mt-3 space-y-1 border-b border-gray-100 pb-3">
          {[
            ["/kj-ops-console/profile", "Edit profile", User],
            ["/kj-ops-console/settings", "Admin settings", Settings],
            ["/kj-ops-console/activity-logs", "Activity logs", ShieldCheck],
          ].filter(([href]) => adminCanAccessPath(admin, href)).map(([href, label, Icon]) => (
            <Link
              key={href}
              href={href}
              onClick={closeDropdown}
              className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-bold text-gray-700 hover:bg-orange-50 hover:text-orange-700"
            >
              <Icon size={18} />
              {label}
            </Link>
          ))}
        </div>

        <button
          type="button"
          onClick={handleAdminLogout}
          className="mt-3 flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-bold text-gray-700 hover:bg-red-50 hover:text-red-700"
        >
          <LogOut size={18} />
          Sign out
        </button>
      </Dropdown>
    </div>
  );
}
