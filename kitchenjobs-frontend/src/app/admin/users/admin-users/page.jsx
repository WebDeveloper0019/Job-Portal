"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, LockKeyhole, Search, ShieldCheck, UserCog, Users } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatNumber = (value = 0) => new Intl.NumberFormat("en-IN").format(Number(value || 0));
const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value))
    : "-";

function StatCard({ title, value, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="grid h-11 w-11 place-items-center rounded-xl bg-orange-50 text-orange-600">
        <Icon size={21} />
      </div>
      <p className="mt-4 text-sm font-medium text-gray-500">{title}</p>
      <p className="mt-1 text-2xl font-black text-gray-900">{value}</p>
    </div>
  );
}

export default function AdminUsersPage() {
  const [admins, setAdmins] = useState([]);
  const [stats, setStats] = useState(null);
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "50" });
      if (keyword.trim()) query.set("keyword", keyword.trim());
      const response = await apiFetch(`/admin/users/admins?${query.toString()}`);
      const result = await readApiJson(response, "Unable to load admin users.");
      setAdmins(result.data?.admins || []);
      setStats(result.data?.stats || null);
    } catch (requestError) {
      setError(requestError.message || "Unable to load admin users.");
      setAdmins([]);
    } finally {
      setLoading(false);
    }
  }, [keyword]);

  useEffect(() => {
    const timer = window.setTimeout(loadAdmins, 250);
    return () => window.clearTimeout(timer);
  }, [loadAdmins]);

  const statValues = useMemo(
    () => ({
      total: stats?.total || 0,
      active: stats?.active || 0,
      blocked: stats?.blocked || 0,
    }),
    [stats]
  );

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Secure Admin</p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">Admin Users</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
          View internal admin accounts. Admin creation and permission changes should stay controlled and audited.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard title="Total admins" value={formatNumber(statValues.total)} icon={UserCog} />
        <StatCard title="Active admins" value={formatNumber(statValues.active)} icon={ShieldCheck} />
        <StatCard title="Blocked admins" value={formatNumber(statValues.blocked)} icon={LockKeyhole} />
      </div>

      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-black text-gray-900">Admin accounts</h2>
            <p className="mt-1 text-sm text-gray-500">Live internal admin account list.</p>
          </div>
          <label className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Search admin..."
              className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 sm:w-80"
            />
          </label>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                {["Admin", "Email", "Phone", "Verified", "Status", "Created"].map((heading) => (
                  <th key={heading} className="px-4 py-4 font-semibold">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan={6} className="px-4 py-8 text-center text-sm font-semibold text-gray-500"><Loader2 className="mx-auto h-5 w-5 animate-spin text-orange-600" /></td></tr> : null}
              {!loading && admins.length === 0 ? <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-500">No admin users found.</td></tr> : null}
              {!loading && admins.map((admin) => (
                <tr key={admin.id} className="border-b border-gray-100 hover:bg-orange-50/30">
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 place-items-center rounded-full bg-orange-100 text-orange-700"><Users size={17} /></div>
                      <p className="font-bold text-gray-900">{admin.name}</p>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-700">{admin.email}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{admin.phone || "-"}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{admin.isEmailVerified ? "Email" : "Pending"}</td>
                  <td className="px-4 py-4">
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700">{admin.status || "active"}</span>
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-700">{formatDate(admin.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
