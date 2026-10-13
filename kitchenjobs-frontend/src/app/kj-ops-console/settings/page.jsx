"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Globe2,
  Loader2,
  MessageCircleQuestion,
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
  accessLevel: "assigned_admin",
  permissionLevel: "viewer",
  modules: [],
  canDeleteUsers: false,
  notes: "",
  status: "active",
};

const EMPTY_SOCIAL_LINKS = {
  linkedin: "",
  instagram: "",
  facebook: "",
  twitter: "",
  youtube: "",
};

const SOCIAL_NETWORKS = [
  ["linkedin", "LinkedIn", "https://www.linkedin.com/company/kitchenjobs"],
  ["instagram", "Instagram", "https://www.instagram.com/kitchenjobs"],
  ["facebook", "Facebook", "https://www.facebook.com/kitchenjobs"],
  ["twitter", "X / Twitter", "https://x.com/kitchenjobs"],
  ["youtube", "YouTube", "https://www.youtube.com/@kitchenjobs"],
];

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
  const [socialLinks, setSocialLinks] = useState(EMPTY_SOCIAL_LINKS);
  const [socialErrors, setSocialErrors] = useState({});
  const [chatbotEnabled, setChatbotEnabled] = useState(true);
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
  const workAssignments = assignments;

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
      setChatbotEnabled(settingsResult.data?.features?.chatbotEnabled !== false);
      setSocialLinks({
        ...EMPTY_SOCIAL_LINKS,
        ...(settingsResult.data?.socialMedia || {}),
      });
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
      accessLevel: "assigned_admin",
      permissionLevel: assignment.permissionLevel || "editor",
      modules: assignment.modules || [],
      canDeleteUsers: Boolean(assignment.canDeleteUsers),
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
    if (!window.confirm("Permanently delete this Assigned Admin now? This does not use the 10-day user recovery period and cannot be undone.")) return;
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

  const saveSocialLinks = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    setSocialErrors({});
    try {
      const response = await apiFetch("/admin/settings/social-media", {
        method: "PATCH",
        body: JSON.stringify({ socialLinks }),
      });
      const result = await readApiJson(
        response,
        "Unable to save social-media links."
      );
      setSocialLinks({
        ...EMPTY_SOCIAL_LINKS,
        ...(result.data?.socialLinks || {}),
      });
      setSuccess(result.message || "KitchenJobs social-media links saved.");
    } catch (requestError) {
      setSocialErrors(requestError.fieldErrors || {});
      setError(requestError.message || "Unable to save social-media links.");
    } finally {
      setSaving(false);
    }
  };

  const updateChatbotVisibility = async (enabled) => {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const response = await apiFetch("/admin/settings/chatbot", {
        method: "PATCH",
        body: JSON.stringify({ enabled }),
      });
      const result = await readApiJson(response, "Unable to change chatbot visibility.");
      const nextEnabled = result.data?.chatbotEnabled !== false;
      setChatbotEnabled(nextEnabled);
      setSettings((current) => current ? {
        ...current,
        features: { ...(current.features || {}), chatbotEnabled: nextEnabled },
      } : current);
      setSuccess(result.message || `KitchenJobs chatbot is now ${nextEnabled ? "visible" : "hidden"}.`);
    } catch (requestError) {
      setError(requestError.message || "Unable to change chatbot visibility.");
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
          {Object.entries(settings).filter(([section]) => section !== "socialMedia").map(([section, values]) => (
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
                {Object.entries(values || {}).filter(([key]) => key !== "chatbotEnabled").map(([key, value]) => (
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

      {settings ? (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${chatbotEnabled ? "bg-emerald-50 text-emerald-600" : "bg-gray-100 text-gray-500"}`}>
                <MessageCircleQuestion size={21} />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-black text-gray-900">KitchenJobs chatbot</h2>
                  <StatPill tone={chatbotEnabled ? "green" : "orange"}>{chatbotEnabled ? "Visible" : "Hidden"}</StatPill>
                </div>
                <p className="mt-1 max-w-2xl text-sm leading-6 text-gray-500">
                  Turn off the floating chatbot across the public website and candidate or recruiter pages. Help Centre articles and support tickets remain available.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={chatbotEnabled}
              aria-label="Show KitchenJobs chatbot"
              disabled={saving}
              onClick={() => updateChatbotVisibility(!chatbotEnabled)}
              className={`relative h-8 w-14 shrink-0 rounded-full transition focus:outline-none focus:ring-4 focus:ring-orange-100 disabled:cursor-not-allowed disabled:opacity-60 ${chatbotEnabled ? "bg-emerald-500" : "bg-gray-300"}`}
            >
              <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow-sm transition ${chatbotEnabled ? "left-7" : "left-1"}`} />
            </button>
          </div>
        </section>
      ) : null}

      {settings ? (
        <form
          onSubmit={saveSocialLinks}
          className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-600">
              <Globe2 size={20} />
            </div>
            <div>
              <h2 className="text-lg font-black text-gray-900">KitchenJobs social media</h2>
              <p className="mt-1 text-sm text-gray-500">
                These official links appear in the public footer, About and Contact pages, and Organization structured data. Leave a field empty to hide it.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {SOCIAL_NETWORKS.map(([network, label, placeholder]) => (
              <label key={network} className="block">
                <span className="text-sm font-bold text-gray-700">{label}</span>
                <input
                  type="url"
                  value={socialLinks[network] || ""}
                  onChange={(event) => {
                    const value = event.target.value;
                    setSocialLinks((current) => ({ ...current, [network]: value }));
                    setSocialErrors((current) => ({ ...current, [network]: "" }));
                  }}
                  placeholder={placeholder}
                  className={`mt-2 w-full rounded-xl border px-4 py-3 text-sm font-semibold outline-none focus:border-orange-400 ${socialErrors[network] ? "border-red-300 bg-red-50" : "border-gray-200"}`}
                  maxLength={500}
                />
                {socialErrors[network] ? (
                  <span className="mt-1 block text-xs font-bold text-red-600">{socialErrors[network]}</span>
                ) : null}
              </label>
            ))}
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-black text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              Save social links
            </button>
          </div>
        </form>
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
                Create Assigned Admins and grant only the modules they need.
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

            <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4">
              <p className="text-sm font-black text-orange-900">ASSIGNED ADMIN</p>
              <p className="mt-1 text-xs font-semibold text-orange-700">Explicit module access only. The single Supreme Admin role cannot be assigned here.</p>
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
              <p className="text-sm font-bold text-gray-700">Access mode</p>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {[
                  ["viewer", "Viewer", "Can open and read assigned modules only."],
                  ["editor", "Editor", "Can create, update and perform normal actions."],
                ].map(([value, label, description]) => {
                  const selected = form.permissionLevel === value;
                  return <button key={value} type="button" onClick={() => setForm((current) => ({ ...current, permissionLevel: value, canDeleteUsers: value === "editor" ? current.canDeleteUsers : false }))} className={`rounded-2xl border p-4 text-left transition ${selected ? "border-orange-500 bg-orange-50 ring-2 ring-orange-100" : "border-gray-200 bg-white hover:border-orange-200"}`}><span className="block text-sm font-black text-gray-900">{label}</span><span className="mt-1 block text-xs font-semibold leading-5 text-gray-500">{description}</span></button>;
                })}
              </div>
            </div>

            <div>
              <p className="text-sm font-bold text-gray-700">Modules</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {modules.map((moduleName) => {
                  const selected = form.modules.includes(moduleName);
                  return (
                    <button
                      key={moduleName}
                      type="button"
                      onClick={() => toggleModule(moduleName)}
                      className={`rounded-full border px-3 py-2 text-xs font-black transition ${
                        selected
                          ? "border-orange-500 bg-orange-500 text-white shadow-sm"
                          : "border-orange-100 bg-orange-50 text-orange-700 hover:border-orange-300"
                      }`}
                    >
                      {moduleLabel(moduleName)}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 p-4">
              <input
                type="checkbox"
                checked={Boolean(form.canDeleteUsers)}
                disabled={form.permissionLevel !== "editor"}
                onChange={(event) => setForm((current) => ({ ...current, canDeleteUsers: event.target.checked }))}
                className="mt-1 h-4 w-4 accent-red-600 disabled:opacity-40"
              />
              <span><span className="block text-sm font-black text-red-800">Allow user deletion</span><span className="mt-1 block text-xs font-semibold leading-5 text-red-700">Available to Editors only. This lets the assigned admin move candidates or recruiters to the 10-day recovery queue. Permanent deletion remains Supreme Admin-only.</span></span>
            </label>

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
                Current Admin Assignments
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
                    {!assignment.isOwner ? (
                      <>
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
                          aria-label="Permanently delete Assigned Admin"
                          title="Permanently delete Assigned Admin"
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <StatPill tone={assignment.isOwner ? "green" : "orange"}>
                    {assignment.isOwner ? "SUPREME ADMIN" : "ASSIGNED ADMIN"}
                  </StatPill>
                  {assignment.isOwner ? (
                    <StatPill tone="green">Full platform access · All modules</StatPill>
                  ) : (
                    <>
                      <StatPill>{(assignment.modules || []).length} modules</StatPill>
                      {(assignment.modules || []).map((moduleName) => (
                        <StatPill key={moduleName}>{moduleLabel(moduleName)}</StatPill>
                      ))}
                    </>
                  )}
                  <StatPill tone={assignment.status === "active" ? "green" : "orange"}>
                    {assignment.status}
                  </StatPill>
                  {!assignment.isOwner && assignment.canDeleteUsers ? <StatPill tone="green">User deletion enabled</StatPill> : null}
                  {!assignment.isOwner ? <StatPill tone={assignment.permissionLevel === "editor" ? "green" : "orange"}>{assignment.permissionLevel === "editor" ? "EDITOR" : "VIEWER"}</StatPill> : null}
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
