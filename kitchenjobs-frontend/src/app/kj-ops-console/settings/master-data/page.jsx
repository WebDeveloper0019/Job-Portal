"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Database, Edit3, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const typeOptions = [
  ["country", "Country"],
  ["state", "State"],
  ["city", "City"],
  ["institute", "Institute"],
  ["company", "Company"],
  ["job_role", "Job Role"],
  ["skill", "Skill"],
];

const emptyForm = {
  type: "city",
  name: "",
  country: "India",
  countryCode: "IN",
  state: "",
  city: "",
  phoneCode: "",
  priority: 100,
  verified: true,
  active: true,
};

const labelType = (type) => typeOptions.find(([value]) => value === type)?.[1] || type;

export default function AdminMasterDataPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [type, setType] = useState("all");
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState(emptyForm);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "50", active: "all", page: String(page) });
      if (type !== "all") query.set("type", type);
      if (keyword.trim()) query.set("q", keyword.trim());
      const response = await apiFetch(`/master-data/admin?${query.toString()}`);
      const result = await readApiJson(response, "Unable to load master data.");
      setItems(result.data?.items || []);
      setPagination(result.data?.pagination || {});
    } catch (requestError) {
      setError(requestError.message || "Unable to load master data.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [keyword, page, type]);

  useEffect(() => {
    const timer = window.setTimeout(loadItems, 250);
    return () => window.clearTimeout(timer);
  }, [loadItems]);

  const stats = useMemo(() => {
    const active = items.filter((item) => item.active).length;
    const verified = items.filter((item) => item.verified).length;
    return { active, verified, total: pagination.total || items.length };
  }, [items, pagination.total]);

  const updateForm = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const resetForm = () => {
    setEditingId("");
    setForm({ ...emptyForm, type: type === "all" ? "city" : type });
  };

  const editItem = (item) => {
    setEditingId(item.id);
    setForm({
      type: item.type || "city",
      name: item.name || "",
      country: item.country || "",
      countryCode: item.countryCode || "",
      state: item.state || "",
      city: item.city || "",
      phoneCode: item.phoneCode || "",
      priority: item.priority || 100,
      verified: Boolean(item.verified),
      active: item.active !== false,
    });
  };

  const saveItem = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(editingId ? `/master-data/admin/${editingId}` : "/master-data/admin", {
        method: editingId ? "PATCH" : "POST",
        body: JSON.stringify(form),
      });
      const result = await readApiJson(response, "Unable to save master data.");
      setMessage(result.message || "Master data saved.");
      resetForm();
      await loadItems();
    } catch (requestError) {
      setError(requestError.message || "Unable to save master data.");
    } finally {
      setSaving(false);
    }
  };

  const disableItem = async (item) => {
    setActionId(item.id);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/master-data/admin/${item.id}`, { method: "DELETE" });
      const result = await readApiJson(response, "Unable to disable master data.");
      setMessage(result.message || "Master data disabled.");
      await loadItems();
    } catch (requestError) {
      setError(requestError.message || "Unable to disable master data.");
    } finally {
      setActionId("");
    }
  };

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Settings</p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">Master Data</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-gray-500">
          Control the trusted suggestions used in candidate profiles, resumes, recruiter job posts, location filters and search. Keeping these values standardized prevents duplicate spellings and improves matching.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><p className="text-sm text-gray-500">Total records</p><p className="mt-1 text-2xl font-black text-gray-900">{stats.total}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><p className="text-sm text-gray-500">Active on this page</p><p className="mt-1 text-2xl font-black text-emerald-700">{stats.active}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><p className="text-sm text-gray-500">Verified on this page</p><p className="mt-1 text-2xl font-black text-orange-600">{stats.verified}</p></div>
      </div>

      {message ? <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">{message}</div> : null}
      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(300px,350px)_minmax(0,1fr)]">
        <form onSubmit={saveItem} className="min-w-0 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-2">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-orange-50 text-orange-600"><Plus size={18} /></div>
            <div><h2 className="font-black text-gray-900">{editingId ? "Edit record" : "Add record"}</h2><p className="text-sm text-gray-500">Keep data clean and searchable.</p></div>
          </div>
          <div className="space-y-4">
            <label className="block"><span className="text-sm font-bold text-gray-700">Type</span><select value={form.type} onChange={(e) => updateForm("type", e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100">{typeOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label className="block"><span className="text-sm font-bold text-gray-700">Name</span><input value={form.name} onChange={(e) => updateForm("name", e.target.value)} placeholder="Example: Delhi / IHM Mumbai / Commis Chef" className="mt-2 h-11 w-full rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block"><span className="text-sm font-bold text-gray-700">Country</span><input value={form.country} onChange={(e) => updateForm("country", e.target.value)} placeholder="India" className="mt-2 h-11 w-full rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
              <label className="block"><span className="text-sm font-bold text-gray-700">Country code</span><input value={form.countryCode} onChange={(e) => updateForm("countryCode", e.target.value)} placeholder="IN" className="mt-2 h-11 w-full rounded-xl border border-gray-200 px-3 text-sm uppercase outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block"><span className="text-sm font-bold text-gray-700">State</span><input value={form.state} onChange={(e) => updateForm("state", e.target.value)} placeholder="Delhi" className="mt-2 h-11 w-full rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
              <label className="block"><span className="text-sm font-bold text-gray-700">City</span><input value={form.city} onChange={(e) => updateForm("city", e.target.value)} placeholder="Delhi" className="mt-2 h-11 w-full rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block"><span className="text-sm font-bold text-gray-700">Priority</span><input type="number" value={form.priority} onChange={(e) => updateForm("priority", e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
              <label className="block"><span className="text-sm font-bold text-gray-700">Phone code</span><input value={form.phoneCode} onChange={(e) => updateForm("phoneCode", e.target.value)} placeholder="+91" className="mt-2 h-11 w-full rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            </div>
            <div className="flex flex-wrap gap-4 text-sm font-bold text-gray-700">
              <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.verified} onChange={(e) => updateForm("verified", e.target.checked)} /> Verified</label>
              <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.active} onChange={(e) => updateForm("active", e.target.checked)} /> Active</label>
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={saving} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 text-sm font-black text-white hover:bg-orange-600 disabled:opacity-60">{saving ? <Loader2 size={16} className="animate-spin" /> : <Database size={16} />} {editingId ? "Update" : "Add"}</button>
              {editingId ? <button type="button" onClick={resetForm} className="h-11 rounded-xl border border-gray-200 px-4 text-sm font-black text-gray-600">Cancel</button> : null}
            </div>
          </div>
        </form>

        <div className="min-w-0 max-w-full overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div><h2 className="text-lg font-black text-gray-900">Records</h2><p className="text-sm text-gray-500">Search, edit or disable autocomplete records.</p></div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className="rounded-xl border border-gray-200 px-3 py-2 text-sm font-bold outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"><option value="all">All types</option>{typeOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
              <label className="relative min-w-0"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input value={keyword} onChange={(e) => { setKeyword(e.target.value); setPage(1); }} placeholder="Search records..." className="w-full rounded-xl border border-gray-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100 sm:w-64" /></label>
            </div>
          </div>
          <div className="mt-5 max-h-[70vh] w-full overflow-auto rounded-xl border border-gray-100">
            <table className="w-full table-fixed text-left">
              <thead className="sticky top-0 z-10"><tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">{[["Name", "w-[27%]"], ["Type", "w-[14%]"], ["Location", "w-[20%]"], ["Source", "w-[14%]"], ["Status", "w-[17%]"], ["Actions", "w-[8%]"]].map(([heading, width]) => <th key={heading} className={`px-3 py-4 font-semibold ${width}`}>{heading}</th>)}</tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={6} className="px-4 py-8 text-center text-sm font-bold text-gray-500"><Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin text-orange-600" />Loading records...</td></tr> : null}
                {!loading && items.length === 0 ? <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-500">No records found.</td></tr> : null}
                {!loading && items.map((item) => (
                  <tr key={item.id} className="border-b border-gray-100 hover:bg-orange-50/30">
                    <td className="break-words px-3 py-4"><p className="font-black text-gray-900">{item.name}</p><p className="text-xs text-gray-500">Priority {item.priority}</p></td>
                    <td className="break-words px-3 py-4 text-sm font-bold text-gray-700">{labelType(item.type)}</td>
                    <td className="break-words px-3 py-4 text-sm text-gray-600">{[item.city, item.state, item.country].filter(Boolean).join(", ") || "-"}</td>
                    <td className="break-words px-3 py-4 text-sm capitalize text-gray-600">{item.source}</td>
                    <td className="px-3 py-4"><div className="flex flex-wrap gap-1"><span className={`rounded-full px-2 py-1 text-[11px] font-black ${item.active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>{item.active ? "Active" : "Disabled"}</span>{item.verified ? <span className="rounded-full bg-orange-50 px-2 py-1 text-[11px] font-black text-orange-700">Verified</span> : null}</div></td>
                    <td className="px-3 py-4"><div className="flex flex-wrap gap-1"><button type="button" onClick={() => editItem(item)} className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:text-orange-600"><Edit3 size={16} /></button><button type="button" onClick={() => disableItem(item)} disabled={actionId === item.id || !item.active} className="rounded-lg border border-gray-200 p-2 text-red-500 hover:bg-red-50 disabled:opacity-40">{actionId === item.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}</button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-col gap-3 text-sm text-gray-500 sm:flex-row sm:items-center sm:justify-between">
            <p>Page {pagination.page || page} of {pagination.totalPages || 1} · {pagination.total || 0} records</p>
            <div className="flex gap-2">
              <button type="button" disabled={loading || page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-lg border border-gray-200 px-4 py-2 font-bold text-gray-700 disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
              <button type="button" disabled={loading || page >= (pagination.totalPages || 1)} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-gray-200 px-4 py-2 font-bold text-gray-700 disabled:cursor-not-allowed disabled:opacity-40">Next</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
