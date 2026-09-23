"use client";

import { useCallback, useEffect, useState } from "react";
import { Edit, Loader2, Plus, Trash2, X } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const defaultForm = {
  name: "",
  slug: "",
  description: "",
  status: "active",
  sortOrder: 0,
};

const createSlug = (value = "") =>
  value
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);

export default function AdminBlogCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(defaultForm);
  const [editingId, setEditingId] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch("/admin/cms/blog-categories?status=all");
      const result = await readApiJson(response, "Unable to load categories.");
      setCategories(result.data?.categories || []);
    } catch (requestError) {
      setError(requestError.message || "Unable to load categories.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect --
     * Initial category loading synchronizes the page with backend CMS state.
     */
    loadCategories();
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [loadCategories]);

  const update = (field, value) => {
    setForm((current) => {
      if (field === "name" && !slugTouched) {
        return { ...current, name: value, slug: createSlug(value) };
      }
      if (field === "slug") return { ...current, slug: createSlug(value) };
      return { ...current, [field]: value };
    });
  };

  const resetForm = () => {
    setForm(defaultForm);
    setEditingId("");
    setSlugTouched(false);
  };

  const editCategory = (category) => {
    setEditingId(category.id);
    setSlugTouched(true);
    setForm({
      name: category.name || "",
      slug: category.slug || "",
      description: category.description || "",
      status: category.status || "active",
      sortOrder: category.sortOrder || 0,
    });
  };

  const saveCategory = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(
        editingId
          ? `/admin/cms/blog-categories/${editingId}`
          : "/admin/cms/blog-categories",
        {
          method: editingId ? "PATCH" : "POST",
          body: JSON.stringify(form),
        }
      );
      const result = await readApiJson(response, "Unable to save category.");
      setMessage(result.message || "Category saved.");
      resetForm();
      await loadCategories();
    } catch (requestError) {
      setError(requestError.message || "Unable to save category.");
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (category) => {
    if (!window.confirm(`Delete category "${category.name}"?`)) return;
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/cms/blog-categories/${category.id}`, {
        method: "DELETE",
      });
      const result = await readApiJson(response, "Unable to delete category.");
      setMessage(result.message || "Category deleted.");
      await loadCategories();
    } catch (requestError) {
      setError(requestError.message || "Unable to delete category.");
    }
  };

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">CMS</p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">Blog Categories</h1>
        <p className="mt-2 max-w-2xl text-sm text-gray-500">
          Create and manage categories used by KitchenJobs blog posts.
        </p>
      </div>

      {message ? <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">{message}</div> : null}
      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
        <form onSubmit={saveCategory} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-black text-gray-900">{editingId ? "Edit category" : "Add category"}</h2>
            {editingId ? (
              <button type="button" onClick={resetForm} className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-bold text-gray-600 hover:text-orange-600">
                <X size={14} /> Cancel
              </button>
            ) : null}
          </div>

          <div className="mt-5 space-y-4">
            <label className="space-y-2 text-sm font-bold text-gray-700">Category name<input value={form.name} onChange={(event) => update("name", event.target.value)} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" required /></label>
            <label className="space-y-2 text-sm font-bold text-gray-700">Slug<input value={form.slug} onChange={(event) => { setSlugTouched(true); update("slug", event.target.value); }} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" required /></label>
            <label className="space-y-2 text-sm font-bold text-gray-700">Description<textarea value={form.description} onChange={(event) => update("description", event.target.value)} rows={3} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-2 text-sm font-bold text-gray-700">Status<select value={form.status} onChange={(event) => update("status", event.target.value)} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
              <label className="space-y-2 text-sm font-bold text-gray-700">Sort order<input type="number" min="0" value={form.sortOrder} onChange={(event) => update("sortOrder", event.target.value)} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            </div>
          </div>

          <button disabled={saving} className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 text-sm font-black text-white hover:bg-orange-600 disabled:opacity-60">
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
            {editingId ? "Update category" : "Create category"}
          </button>
        </form>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-black text-gray-900">Categories</h2>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead><tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">{["Name", "Slug", "Status", "Sort", "Actions"].map((heading) => <th key={heading} className="px-4 py-4 font-semibold">{heading}</th>)}</tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={5} className="px-4 py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-orange-600" /></td></tr> : null}
                {!loading && categories.length === 0 ? <tr><td colSpan={5} className="px-4 py-10 text-center text-sm text-gray-500">No categories found.</td></tr> : null}
                {!loading && categories.map((category) => (
                  <tr key={category.id} className="border-b border-gray-100 hover:bg-orange-50/30">
                    <td className="px-4 py-4"><div className="flex flex-wrap items-center gap-2"><p className="font-bold text-gray-900">{category.name}</p>{category.isDefault ? <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-black uppercase text-blue-700">System</span> : null}</div><p className="text-xs text-gray-500">{category.description || "-"}</p></td>
                    <td className="px-4 py-4 text-sm text-gray-700">{category.slug}</td>
                    <td className="px-4 py-4"><span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-black text-orange-700">{category.status}</span></td>
                    <td className="px-4 py-4 text-sm text-gray-700">{category.sortOrder || 0}</td>
                    <td className="px-4 py-4"><div className="flex gap-2"><button type="button" onClick={() => editCategory(category)} className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:text-orange-600"><Edit size={16} /></button>{!category.isDefault ? <button type="button" onClick={() => deleteCategory(category)} className="rounded-lg border border-gray-200 p-2 text-red-500 hover:bg-red-50"><Trash2 size={16} /></button> : null}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
