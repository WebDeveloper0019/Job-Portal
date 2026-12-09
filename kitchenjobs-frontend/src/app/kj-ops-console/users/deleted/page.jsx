"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, RotateCcw, Search, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatDate = (value) => value
  ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
  : "-";

const daysRemaining = (value) => Math.max(0, Math.ceil((new Date(value).getTime() - Date.now()) / 86400000));

export default function DeletedUsersPage() {
  const [users, setUsers] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState("");
  const [isSupremeAdmin, setIsSupremeAdmin] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "100" });
      if (keyword.trim()) query.set("keyword", keyword.trim());
      const response = await apiFetch(`/admin/users/deleted?${query}`);
      const result = await readApiJson(response, "Unable to load the deletion recovery queue.");
      setUsers(result.data?.users || []);
    } catch (requestError) {
      setError(requestError.message || "Unable to load the deletion recovery queue.");
    } finally {
      setLoading(false);
    }
  }, [keyword]);

  useEffect(() => {
    const timer = window.setTimeout(load, 200);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    let active = true;
    apiFetch("/admin-auth/me")
      .then((response) => response.json().catch(() => ({})))
      .then((result) => {
        if (!active) return;
        const admin = result.data?.admin;
        setIsSupremeAdmin(Boolean(admin?.isOwner || admin?.access?.isOwner));
      })
      .catch(() => {
        if (active) setIsSupremeAdmin(false);
      });
    return () => { active = false; };
  }, []);

  const restore = async (user) => {
    if (!window.confirm(`Restore ${user.email}?`)) return;
    setWorkingId(user.id);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/users/${user.id}/restore`, { method: "PATCH" });
      const result = await readApiJson(response, "Unable to restore user.");
      setMessage(result.message || "User restored successfully.");
      await load();
    } catch (requestError) {
      setError(requestError.message || "Unable to restore user.");
    } finally {
      setWorkingId("");
    }
  };

  const permanentlyDelete = async (user) => {
    if (!window.confirm(`Permanently delete ${user.email}? This immediately erases personal data, cannot be undone, and bypasses the 10-day recovery period.`)) return;
    setWorkingId(`${user.id}-permanent`);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/users/${user.id}/permanent`, { method: "DELETE" });
      const result = await readApiJson(response, "Unable to permanently delete user.");
      setMessage(result.message || "User permanently deleted.");
      await load();
    } catch (requestError) {
      setError(requestError.message || "Unable to permanently delete user.");
    } finally {
      setWorkingId("");
    }
  };

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">User Management</p>
        <h1 className="mt-1 text-2xl font-black text-gray-950">Deletion Recovery</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-gray-500">Candidates and recruiters remain recoverable here for 10 days. After the deadline, the deletion worker permanently erases or anonymizes their data. Admin accounts are not placed here.</p>
      </header>

      {message ? <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">{message}</div> : null}
      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3"><Trash2 className="text-orange-600" /><div><h2 className="font-black text-gray-950">Recovery queue</h2><p className="text-sm text-gray-500">{users.length} recoverable users</p></div></div>
          <label className="relative"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="Search recoverable accounts" className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-orange-400 sm:w-80" /></label>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead><tr className="border-b bg-gray-50 text-xs uppercase tracking-wide text-gray-500">{["User", "Role", "Deleted", "Permanent deletion", "Time left", "Action"].map((item) => <th key={item} className="px-4 py-3">{item}</th>)}</tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={6} className="p-8 text-center"><Loader2 className="mx-auto animate-spin text-orange-600" /></td></tr> : null}
              {!loading && !users.length ? <tr><td colSpan={6} className="p-8 text-center font-semibold text-gray-500">No users are waiting for deletion.</td></tr> : null}
              {!loading && users.map((user) => <tr key={user.id} className="border-b border-gray-100">
                <td className="px-4 py-4"><p className="font-black text-gray-900">{user.name}</p><p className="text-xs text-gray-500">{user.email}</p></td>
                <td className="px-4 py-4 capitalize">{user.role}</td>
                <td className="px-4 py-4">{formatDate(user.deletionRequestedAt)}</td>
                <td className="px-4 py-4">{formatDate(user.deletionScheduledAt)}</td>
                <td className="px-4 py-4 font-black text-orange-700">{daysRemaining(user.deletionScheduledAt)} days</td>
                <td className="px-4 py-4"><div className="flex flex-wrap gap-2"><button type="button" disabled={workingId} onClick={() => restore(user)} className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 px-3 py-2 text-xs font-black text-emerald-700 hover:bg-emerald-50 disabled:opacity-50">{workingId === user.id ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />}Restore</button>{isSupremeAdmin ? <button type="button" disabled={workingId} onClick={() => permanentlyDelete(user)} className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-3 py-2 text-xs font-black text-red-600 hover:bg-red-50 disabled:opacity-50" title="Supreme Admin only">{workingId === `${user.id}-permanent` ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}Delete permanently</button> : null}</div></td>
              </tr>)}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
