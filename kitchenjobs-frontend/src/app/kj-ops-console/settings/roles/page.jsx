"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import { formatAdminModuleName, normalizeAdminRoles } from "@/lib/adminRoles";

export default function AdminRolesPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await apiFetch("/admin/settings/roles");
        const result = await readApiJson(response, "Unable to load roles.");
        setData(normalizeAdminRoles(result.data));
      } catch (requestError) {
        setError(requestError.message || "Unable to load roles.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Access Control</p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">Roles & Permissions</h1>
        <p className="mt-2 max-w-2xl text-sm text-gray-500">{data?.note || "Live role policy from backend."}</p>
      </div>

      {loading ? <div className="rounded-2xl bg-white p-8 text-center"><Loader2 className="mx-auto h-7 w-7 animate-spin text-orange-600" /></div> : null}
      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      <div className="grid gap-6 xl:grid-cols-2">
        {(data?.roles || []).map((role) => (
          <div key={role.key} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <ShieldCheck className="text-orange-600" />
              <h2 className="text-lg font-black text-gray-900">{role.name}</h2>
            </div>
            <p className="mt-2 text-sm text-gray-500">{role.description}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {role.modules.map((moduleName) => (
                <div key={moduleName} className="flex items-center gap-2 rounded-xl bg-gray-50 p-3 text-sm font-bold text-gray-700">
                  <CheckCircle2 size={15} className="text-emerald-600" />
                  {formatAdminModuleName(moduleName)}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
