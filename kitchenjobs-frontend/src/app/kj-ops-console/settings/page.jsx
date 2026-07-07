"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Loader2,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
  UserCog,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const DEFAULT_FORM = {
  mode: "existing",
  adminUserId: "",
  name: "",
  email: "",
  phone: "",
  title: "Operations assignment",
  accessLevel: "team_member",
  modules: [],
  notes: "",
  status: "active",
};

const moduleLabel = (value = "") =>
  String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const StatPill = ({ children, tone = "orange" }) => (
  <span
    className={`rounded-full px-3 py-1 text-xs font-black ${
      tone === "green"
        ? "bg-emerald-50 text-emerald-700"
        : "bg-orange-50 text-orange-700"
    }`}
  >
    {children}
  </span>
);

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [modules, setModules] = useState([]);
  const [stats, setStats] = useState(null);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const selectedAdmin = useMemo(
    () => admins.find((admin) => admin.id === form.adminUserId),
    [admins, form.adminUserId]
  );
  const ownerAdminIds = useMemo(
    () =>
      new Set(
        assignments
          .filter((assignment) => assignment.isOwner)
          .map((assignment) => assignment.adminUser?.id)
          .filter(Boolean)
      ),
    [assignments]
  );
  const assignableAdmins = useMemo(
    () => admins.filter((admin) => !ownerAdminIds.has(admin.id)),
    [admins, ownerAdminIds]
  );
  const workAssignments = useMemo(
    () => assignments.filter((assignment) => !assignment.isOwner),
    [assignments]
  );

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [settingsResponse, assignmentsResponse] = await Promise.all([
        apiFetch("/admin/settings"),
        apiFetch("/admin/assignments"),
      ]);
      const settingsResult = await readApiJson(
        settingsResponse,
        "Unable to load settings."
      );
      const assignmentsResult = await readApiJson(
        assignmentsResponse,
        "Unable to load admin assignments."
      );

      setSettings(settingsResult.data || null);
      setAssignments(assignmentsResult.data?.assignments || []);
      setAdmins(assignmentsResult.data?.admins || []);
      setModules(assignmentsResult.data?.modules || []);
      setStats(assignmentsResult.data?.stats || null);
    } catch (requestError) {
      setError(requestError.message || "Unable to load settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      load();
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const toggleModule = (moduleName) => {
    setForm((current) => ({
      ...current,
      modules: current.modules.includes(moduleName)
        ? current.modules.filter((item) => item !== moduleName)
        : [...current.modules, moduleName],
    }));
  };

  const editAssignment = (assignment) => {
    setForm({
      mode: "existing",
      adminUserId: assignment.adminUser?.id || "",
      name: "",
      email: "",
      phone: "",
      title: assignment.title || "Operations assignment",
      accessLevel: assignment.accessLevel || "team_member",
      modules: assignment.modules || [],
      notes: assignment.notes || "",
      status: assignment.status || "active",
    });
    setSuccess("");
    setError("");
  };

  const saveAssignment = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await apiFetch("/admin/assignments", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          adminUserId: form.mode === "existing" ? form.adminUserId : "",
        }),
      });
      await readApiJson(response, "Unable to save admin assignment.");
      setSuccess("Admin assignment saved.");
      setForm(DEFAULT_FORM);
      await load();
    } catch (requestError) {
      setError(requestError.message || "Unable to save admin assignment.");
    } finally {
      setSaving(false);
    }
  };

  const deleteAssignment = async (assignmentId) => {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const response = await apiFetch(`/admin/assignments/${assignmentId}`, {
        method: "DELETE",
      });
      await readApiJson(response, "Unable to remove admin assignment.");
      setSuccess("Admin assignment removed.");
      await load();
    } catch (requestError) {
      setError(requestError.message || "Unable to remove admin assignment.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">
          Settings
        </p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">
          Platform Settings
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-gray-500">
          Production configuration summary and admin work assignment controls.
        </p>
      </div>

      {loading ? (
        <div className="rounded-2xl bg-white p-8 text-center">
          <Loader2 className="mx-auto h-7 w-7 animate-spin text-orange-600" />
        </div>
      ) : null}

      {error ? (
        <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">
          {error}
        </div>
      ) : null}

      {success ? (
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">
          {success}
        </div>
      ) : null}

      {settings ? (
        <div className="grid min-w-0 gap-6 xl:grid-cols-3">
          {Object.entries(settings).map(([section, values]) => (
            <div
              key={section}
              className="min-w-0 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center gap-2">
                {section === "security" ? (
                  <ShieldCheck className="shrink-0 text-orange-600" />
                ) : (
                  <Settings className="shrink-0 text-orange-600" />
                )}
                <h2 className="min-w-0 text-lg font-black capitalize text-gray-900">
                  {section}
                </h2>
              </div>
              <div className="mt-5 space-y-3">
                {Object.entries(values || {}).map(([key, value]) => (
                  <div
                    key={key}
                    className="flex min-w-0 flex-col gap-2 rounded-xl bg-gray-50 p-3 text-sm sm:flex-row sm:items-start sm:justify-between"
                  >
                    <span className="shrink-0 font-bold text-gray-700">
                      {key}
                    </span>
                    <span className="flex min-w-0 items-start gap-1 break-all text-left font-black text-gray-900 sm:justify-end sm:text-right">
                      {typeof value === "boolean" ? (
                        <CheckCircle2
                          size={14}
                          className={
                            value ? "mt-0.5 shrink-0 text-emerald-600" : "mt-0.5 shrink-0 text-gray-400"
                          }
                        />
                      ) : null}
                      {typeof value === "boolean"
                        ? value
                          ? "Enabled"
                          : "Disabled"
                        : String(value || "-")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="grid min-w-0 gap-6 xl:grid-cols-[0.95fr_1.4fr]">
        <form
          onSubmit={saveAssignment}
          className="min-w-0 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <UserCog className="text-orange-600" />
            <div>
              <h2 className="text-lg font-black text-gray-900">
                Assign admin work
              </h2>
              <p className="text-sm text-gray-500">
                Assign multiple platform areas to one admin team member.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div className="grid gap-2 rounded-2xl bg-orange-50 p-2 sm:grid-cols-2">
              {[
                ["existing", "Existing admin"],
                ["new", "New admin member"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      mode: value,
                      adminUserId: value === "new" ? "" : current.adminUserId,
                    }))
                  }
                  className={`rounded-xl px-4 py-3 text-sm font-black transition ${
                    form.mode === value
                      ? "bg-white text-orange-700 shadow-sm"
                      : "text-orange-700/70"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {form.mode === "existing" ? (
              <label className="block">
                <span className="text-sm font-bold text-gray-700">
                  Admin team member
                </span>
                <select
                  value={form.adminUserId}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      adminUserId: event.target.value,
                    }))
                  }
                  className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-900 outline-none focus:border-orange-400"
                  required={form.mode === "existing"}
                >
                  <option value="">Select admin</option>
                  {assignableAdmins.map((admin) => (
                    <option key={admin.id} value={admin.id}>
                      {admin.name || admin.email} {admin.status !== "active" ? `(${admin.status})` : ""}
                    </option>
                  ))}
                </select>
                {assignableAdmins.length === 0 ? (
                  <span className="mt-2 block rounded-xl bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700">
                    No team admin is available yet. Create a new admin member to assign work.
                  </span>
                ) : null}
                {selectedAdmin ? (
                  <span className="mt-1 block break-all text-xs font-semibold text-gray-500">
                    {selectedAdmin.email}
                  </span>
                ) : null}
              </label>
            ) : (
              <div className="grid gap-4">
                <label className="block">
                  <span className="text-sm font-bold text-gray-700">Name</span>
                  <input
                    value={form.name}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, name: event.target.value }))
                    }
                    className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold outline-none focus:border-orange-400"
                    maxLength={80}
                    placeholder="Admin member name"
                    required={form.mode === "new"}
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-bold text-gray-700">Email</span>
                  <input
                    value={form.email}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, email: event.target.value }))
                    }
                    className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold outline-none focus:border-orange-400"
                    type="email"
                    placeholder="person@company.com"
                    required={form.mode === "new"}
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-bold text-gray-700">Phone number</span>
                  <input
                    value={form.phone}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        phone: event.target.value.replace(/\D/g, "").slice(-10),
                      }))
                    }
                    className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold outline-none focus:border-orange-400"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="10-digit mobile"
                    required={form.mode === "new"}
                  />
                </label>
              </div>
            )}

            <div>
              <p className="text-sm font-bold text-gray-700">Access level</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {[
                  ["administrative", "Administrative", "Full access to all admin modules"],
                  ["team_member", "Assigned member", "Access based on assigned work"],
                ].map(([value, label, description]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        accessLevel: value,
                        modules: value === "administrative" ? modules : current.modules,
                        title: value === "administrative" ? "Administrative" : current.title,
                      }))
                    }
                    className={`rounded-2xl border p-4 text-left transition ${
                      form.accessLevel === value
                        ? "border-orange-500 bg-orange-50"
                        : "border-gray-200 bg-white hover:border-orange-200"
                    }`}
                  >
                    <span className="block text-sm font-black text-gray-900">{label}</span>
                    <span className="mt-1 block text-xs font-semibold text-gray-500">{description}</span>
                  </button>
                ))}
              </div>
            </div>

            <label className="block">
              <span className="text-sm font-bold text-gray-700">Work title</span>
              <input
                value={form.title}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold outline-none focus:border-orange-400"
                maxLength={120}
                placeholder="Example: Recruiter verification lead"
              />
            </label>

            <div>
              <p className="text-sm font-bold text-gray-700">Modules</p>
              {form.accessLevel === "administrative" ? (
                <p className="mt-1 text-xs font-semibold text-emerald-700">
                  Administrative access includes every module automatically.
                </p>
              ) : null}
              <div className="mt-2 flex flex-wrap gap-2">
                {modules.map((moduleName) => {
                  const selected =
                    form.accessLevel === "administrative" ||
                    form.modules.includes(moduleName);
                  return (
                    <button
                      key={moduleName}
                      type="button"
                      onClick={() =>
                        form.accessLevel === "administrative"
                          ? undefined
                          : toggleModule(moduleName)
                      }
                      className={`rounded-full border px-3 py-2 text-xs font-black transition ${
                        selected
                          ? "border-orange-500 bg-orange-500 text-white shadow-sm"
                          : "border-orange-100 bg-orange-50 text-orange-700 hover:border-orange-300"
                      }`}
                      disabled={form.accessLevel === "administrative"}
                    >
                      {moduleLabel(moduleName)}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block">
              <span className="text-sm font-bold text-gray-700">Status</span>
              <select
                value={form.status}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    status: event.target.value,
                  }))
                }
                className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-900 outline-none focus:border-orange-400"
              >
                <option value="active">Active</option>
                <option value="paused">Paused</option>
              </select>
            </label>

            <label className="block">
              <span className="text-sm font-bold text-gray-700">Notes</span>
              <textarea
                value={form.notes}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    notes: event.target.value,
                  }))
                }
                className="mt-2 min-h-24 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold outline-none focus:border-orange-400"
                maxLength={500}
                placeholder="Internal responsibility notes"
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-black text-white shadow-lg shadow-orange-100 transition hover:bg-orange-700 disabled:opacity-60"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              Save Assignment
            </button>
          </div>
        </form>

        <div className="min-w-0 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-lg font-black text-gray-900">
                Current assignments
              </h2>
              <p className="text-sm text-gray-500">
                Live responsibilities connected to backend records.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <StatPill>{workAssignments.length} total</StatPill>
              <StatPill tone="green">
                {workAssignments.filter((item) => item.status === "active").length} active
              </StatPill>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {workAssignments.length === 0 && !loading ? (
              <div className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-sm font-semibold text-gray-500">
                No team admin assignments yet.
              </div>
            ) : null}

            {workAssignments.map((assignment) => (
              <div
                key={assignment.id}
                className="min-w-0 rounded-2xl border border-gray-100 bg-gray-50 p-4"
              >
                <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="break-words text-base font-black text-gray-900">
                      {assignment.adminUser?.name || "Admin"}
                    </p>
                    <p className="break-all text-xs font-semibold text-gray-500">
                      {assignment.adminUser?.email || "-"}
                    </p>
                    <p className="mt-2 break-words text-sm font-bold text-gray-800">
                      {assignment.title}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Link
                      href={`/kj-ops-console/activity-logs?actor=${assignment.adminUser?.id || ""}`}
                      className="rounded-full border border-blue-100 bg-white px-3 py-2 text-xs font-black text-blue-700 hover:border-blue-300"
                    >
                      View logs
                    </Link>
                    <button
                      type="button"
                      onClick={() => editAssignment(assignment)}
                      className="rounded-full border border-orange-100 bg-white px-3 py-2 text-xs font-black text-orange-700 hover:border-orange-300"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAssignment(assignment.id)}
                      disabled={saving}
                      className="rounded-full border border-red-100 bg-white px-3 py-2 text-xs font-black text-red-600 hover:border-red-300"
                      aria-label="Remove assignment"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <StatPill tone={assignment.accessLevel === "administrative" ? "green" : "orange"}>
                    {assignment.accessLevel === "administrative"
                        ? "Administrative"
                        : "Assigned member"}
                  </StatPill>
                  {(assignment.modules || []).map((moduleName) => (
                    <StatPill key={moduleName}>{moduleLabel(moduleName)}</StatPill>
                  ))}
                  <StatPill tone={assignment.status === "active" ? "green" : "orange"}>
                    {assignment.status}
                  </StatPill>
                </div>

                {assignment.notes ? (
                  <p className="mt-3 break-words text-sm text-gray-600">
                    {assignment.notes}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
