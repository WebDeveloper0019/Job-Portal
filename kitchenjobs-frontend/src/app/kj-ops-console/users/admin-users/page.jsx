"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Ban, KeyRound, Loader2, LockKeyhole, LogOut, RotateCcw, Save, Search, ShieldCheck, Smartphone, Trash2, UserCog, Users, X } from "lucide-react";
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
  const [message, setMessage] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [currentPassword, setCurrentPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [actionLoading, setActionLoading] = useState("");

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

  const deleteAdmin = async (admin) => {
    if (!admin.assignmentId || !window.confirm(`Permanently delete Assigned Admin ${admin.email}? This is immediate, does not use the 10-day recovery queue, and cannot be undone.`)) return;
    setDeletingId(admin.id);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/assignments/${admin.assignmentId}`, { method: "DELETE" });
      const result = await readApiJson(response, "Unable to permanently delete admin.");
      setMessage(result.message || "Assigned Admin permanently deleted.");
      await loadAdmins();
    } catch (requestError) {
      setError(requestError.message || "Unable to permanently delete admin.");
    } finally {
      setDeletingId("");
    }
  };

  const openManage = (admin) => {
    setSelectedAdmin(admin);
    setForm({ name: admin.name || "", email: admin.email || "", phone: admin.phone || "" });
    setCurrentPassword("");
    setFieldErrors({});
    setError("");
    setMessage("");
  };

  const closeManage = () => {
    if (actionLoading) return;
    setSelectedAdmin(null);
    setCurrentPassword("");
    setFieldErrors({});
  };

  const requireConfirmationPassword = () => {
    if (currentPassword) return true;
    setFieldErrors({ currentPassword: "Enter your Supreme Admin password to authorize this action." });
    return false;
  };

  const saveCredentials = async () => {
    if (!selectedAdmin || !requireConfirmationPassword()) return;
    setActionLoading("credentials");
    setFieldErrors({});
    setError("");
    try {
      const response = await apiFetch(`/admin/users/admins/${selectedAdmin.id}/credentials`, {
        method: "PATCH",
        body: JSON.stringify({ ...form, currentPassword }),
      });
      const result = await readApiJson(response, "Unable to update admin credentials.");
      setMessage(result.message || "Admin credentials updated.");
      setCurrentPassword("");
      await loadAdmins();
      setSelectedAdmin((current) => current ? { ...current, ...form } : current);
    } catch (requestError) {
      setFieldErrors(requestError.fieldErrors || {});
      setError(requestError.message || "Unable to update admin credentials.");
    } finally {
      setActionLoading("");
    }
  };

  const runSecurityAction = async ({ key, path, method = "POST", body = {}, confirmText, fallback }) => {
    if (!selectedAdmin || !requireConfirmationPassword()) return;
    if (!window.confirm(confirmText)) return;
    setActionLoading(key);
    setFieldErrors({});
    setError("");
    try {
      const response = await apiFetch(`/admin/users/admins/${selectedAdmin.id}/${path}`, {
        method,
        body: JSON.stringify({ ...body, currentPassword }),
      });
      const result = await readApiJson(response, fallback);
      setMessage(result.message || "Admin security updated.");
      setCurrentPassword("");
      await loadAdmins();
      if (key === "status") setSelectedAdmin(null);
    } catch (requestError) {
      setFieldErrors(requestError.fieldErrors || {});
      setError(requestError.message || fallback);
    } finally {
      setActionLoading("");
    }
  };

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
      {message ? <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">{message}</div> : null}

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
                {["Admin", "Role", "Modules", "Email", "Phone", "Verified", "Status", "Created", "Action"].map((heading) => (
                  <th key={heading} className="px-4 py-4 font-semibold">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan={9} className="px-4 py-8 text-center text-sm font-semibold text-gray-500"><Loader2 className="mx-auto h-5 w-5 animate-spin text-orange-600" /></td></tr> : null}
              {!loading && admins.length === 0 ? <tr><td colSpan={9} className="px-4 py-8 text-center text-sm text-gray-500">No admin users found.</td></tr> : null}
              {!loading && admins.map((admin) => (
                <tr key={admin.id} className="border-b border-gray-100 hover:bg-orange-50/30">
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 place-items-center rounded-full bg-orange-100 text-orange-700"><Users size={17} /></div>
                      <p className="font-bold text-gray-900">{admin.name}</p>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-black ${admin.adminRole === "supreme_admin" ? "bg-emerald-50 text-emerald-700" : "bg-orange-50 text-orange-700"}`}>
                      {admin.adminRole === "supreme_admin" ? "SUPREME ADMIN" : "ASSIGNED ADMIN"}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-sm font-semibold text-gray-700">
                    {admin.adminRole === "supreme_admin" ? "All modules" : `${(admin.modules || []).length} assigned`}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-700">{admin.email}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{admin.phone || "-"}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{admin.isEmailVerified ? "Email" : "Pending"}</td>
                  <td className="px-4 py-4">
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700">{admin.status || "active"}</span>
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-700">{formatDate(admin.createdAt)}</td>
                  <td className="px-4 py-4">
                    {admin.adminRole === "assigned_admin" && admin.assignmentId ? <div className="flex flex-wrap gap-2"><button type="button" onClick={() => openManage(admin)} className="inline-flex items-center gap-2 rounded-xl border border-orange-200 px-3 py-2 text-xs font-black text-orange-700 hover:bg-orange-50"><UserCog size={14} />Manage</button><button type="button" onClick={() => deleteAdmin(admin)} disabled={deletingId === admin.id} className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-3 py-2 text-xs font-black text-red-600 hover:bg-red-50 disabled:opacity-50">{deletingId === admin.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}Delete</button></div> : <span className="text-xs font-bold text-emerald-700">Protected owner</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedAdmin ? <div className="fixed inset-0 z-[10000] overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true" aria-label="Manage Assigned Admin" onMouseDown={(event) => { if (event.target === event.currentTarget) closeManage(); }}>
        <div className="mx-auto w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl">
          <div className="flex items-start justify-between border-b border-gray-100 px-6 py-5">
            <div><p className="text-xs font-black uppercase tracking-[0.18em] text-orange-600">Supreme Admin control</p><h2 className="mt-1 text-xl font-black text-gray-900">Manage {selectedAdmin.name}</h2><p className="mt-1 text-sm text-gray-500">Every change is audited and security changes revoke active sessions.</p></div>
            <button type="button" onClick={closeManage} disabled={Boolean(actionLoading)} className="rounded-xl p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50" aria-label="Close"><X size={20} /></button>
          </div>

          <div className="space-y-6 p-6">
            {error ? <div role="alert" className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}
            {message ? <div role="status" className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">{message}</div> : null}
            <section className="rounded-2xl border border-gray-200 p-5">
              <h3 className="font-black text-gray-900">Profile credentials</h3>
              <p className="mt-1 text-sm text-gray-500">Changing email or mobile signs the admin out everywhere. Existing passwords are never visible.</p>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <label className="text-sm font-bold text-gray-700">Full name<input value={form.name} onChange={(event) => setForm((value) => ({ ...value, name: event.target.value }))} className={`mt-2 w-full rounded-xl border px-3 py-2.5 font-normal outline-none focus:border-orange-400 ${fieldErrors.name ? "border-red-400 bg-red-50" : "border-gray-200"}`} />{fieldErrors.name ? <span className="mt-1 block text-xs text-red-600">{fieldErrors.name}</span> : null}</label>
                <label className="text-sm font-bold text-gray-700">Mobile number<input value={form.phone} inputMode="numeric" maxLength={10} onChange={(event) => setForm((value) => ({ ...value, phone: event.target.value.replace(/\D/g, "").slice(0, 10) }))} className={`mt-2 w-full rounded-xl border px-3 py-2.5 font-normal outline-none focus:border-orange-400 ${fieldErrors.phone ? "border-red-400 bg-red-50" : "border-gray-200"}`} />{fieldErrors.phone ? <span className="mt-1 block text-xs text-red-600">{fieldErrors.phone}</span> : null}</label>
                <label className="text-sm font-bold text-gray-700 md:col-span-2">Email address<input type="email" value={form.email} onChange={(event) => setForm((value) => ({ ...value, email: event.target.value }))} className={`mt-2 w-full rounded-xl border px-3 py-2.5 font-normal outline-none focus:border-orange-400 ${fieldErrors.email ? "border-red-400 bg-red-50" : "border-gray-200"}`} />{fieldErrors.email ? <span className="mt-1 block text-xs text-red-600">{fieldErrors.email}</span> : null}</label>
              </div>
              <button type="button" onClick={saveCredentials} disabled={Boolean(actionLoading)} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-black text-white hover:bg-orange-600 disabled:opacity-50">{actionLoading === "credentials" ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}Save credentials</button>
            </section>

            <section className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5">
              <h3 className="font-black text-gray-900">Security controls</h3>
              <p className="mt-1 text-sm leading-6 text-gray-600">These actions never reveal another admin&apos;s password. Forced reset invalidates the old password and requires mobile OTP.</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <button type="button" disabled={Boolean(actionLoading)} onClick={() => runSecurityAction({ key: "sessions", path: "revoke-sessions", confirmText: `Sign ${selectedAdmin.email} out on every device?`, fallback: "Unable to revoke admin sessions." })} className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 text-left hover:border-orange-300 disabled:opacity-50"><LogOut size={19} className="text-orange-600" /><span><strong className="block text-sm">Revoke all sessions</strong><small className="text-gray-500">Password and MFA stay unchanged</small></span></button>
                <button type="button" disabled={Boolean(actionLoading)} onClick={() => runSecurityAction({ key: "password", path: "force-password-reset", confirmText: `Invalidate ${selectedAdmin.email}'s password and require OTP reset?`, fallback: "Unable to force password reset." })} className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 text-left hover:border-orange-300 disabled:opacity-50"><KeyRound size={19} className="text-orange-600" /><span><strong className="block text-sm">Force password reset</strong><small className="text-gray-500">Old password stops working immediately</small></span></button>
                <button type="button" disabled={Boolean(actionLoading)} onClick={() => runSecurityAction({ key: "mfa", path: "reset-mfa", confirmText: `Remove authenticator and passkeys for ${selectedAdmin.email}? SMS OTP will remain mandatory.`, fallback: "Unable to reset admin MFA." })} className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 text-left hover:border-orange-300 disabled:opacity-50"><Smartphone size={19} className="text-orange-600" /><span><strong className="block text-sm">Reset MFA to SMS</strong><small className="text-gray-500">Removes authenticator and passkeys</small></span></button>
                <button type="button" disabled={Boolean(actionLoading)} onClick={() => runSecurityAction({ key: "status", path: "status", method: "PATCH", body: { status: selectedAdmin.status === "blocked" ? "active" : "blocked" }, confirmText: selectedAdmin.status === "blocked" ? `Restore admin access for ${selectedAdmin.email}?` : `Block ${selectedAdmin.email} and revoke every session?`, fallback: "Unable to update admin status." })} className={`flex items-center gap-3 rounded-xl border bg-white p-4 text-left disabled:opacity-50 ${selectedAdmin.status === "blocked" ? "border-emerald-200 hover:border-emerald-400" : "border-red-200 hover:border-red-400"}`}>{selectedAdmin.status === "blocked" ? <RotateCcw size={19} className="text-emerald-600" /> : <Ban size={19} className="text-red-600" />}<span><strong className="block text-sm">{selectedAdmin.status === "blocked" ? "Restore admin access" : "Block admin access"}</strong><small className="text-gray-500">{selectedAdmin.status === "blocked" ? "Reactivates the assignment" : "Pauses assignment and signs out"}</small></span></button>
              </div>
            </section>

            <label className="block rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm font-bold text-slate-800">Confirm with your Supreme Admin password<input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => { setCurrentPassword(event.target.value); setFieldErrors((value) => ({ ...value, currentPassword: "" })); }} placeholder="Required for every save or security action" className={`mt-2 w-full rounded-xl border bg-white px-3 py-2.5 font-normal outline-none focus:border-orange-400 ${fieldErrors.currentPassword ? "border-red-400" : "border-gray-200"}`} />{fieldErrors.currentPassword ? <span className="mt-1 block text-xs text-red-600">{fieldErrors.currentPassword}</span> : null}</label>
          </div>
        </div>
      </div> : null}
    </div>
  );
}
