"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Loader2, Search, ShieldCheck, XCircle } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const statusOptions = [
  ["pending", "Pending"],
  ["approved", "Approved"],
  ["rejected", "Rejected"],
  ["all", "All"],
];

const statusStyles = {
  pending: "bg-yellow-50 text-yellow-700",
  approved: "bg-green-50 text-green-700",
  rejected: "bg-red-50 text-red-700",
};

const formatDate = (value) => {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
};

export default function AdminEndorsementsPage() {
  const [endorsements, setEndorsements] = useState([]);
  const [pagination, setPagination] = useState({});
  const [status, setStatus] = useState("pending");
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fetchEndorsements = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "50" });
      if (status !== "all") query.set("status", status);
      if (keyword.trim()) query.set("keyword", keyword.trim());

      const response = await apiFetch(`/admin/endorsements?${query.toString()}`);
      const result = await readApiJson(response, "Unable to load endorsements.");
      setEndorsements(result.data?.endorsements || []);
      setPagination(result.data?.pagination || {});
    } catch (requestError) {
      setError(requestError.message || "Unable to load endorsements.");
      setEndorsements([]);
    } finally {
      setLoading(false);
    }
  }, [keyword, status]);

  useEffect(() => {
    const timer = window.setTimeout(fetchEndorsements, 250);
    return () => window.clearTimeout(timer);
  }, [fetchEndorsements]);

  const reviewEndorsement = async (endorsement, action) => {
    const reason =
      action === "reject" ? window.prompt("Reason for rejection?") : "";
    if (action === "reject" && reason === null) return;

    setActionId(`${action}-${endorsement._id}`);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/endorsements/${endorsement._id}`, {
        method: "PATCH",
        body: JSON.stringify({ action, reason }),
      });
      const result = await readApiJson(response, "Unable to review endorsement.");
      setMessage(result.message || "Endorsement reviewed.");
      await fetchEndorsements();
    } catch (requestError) {
      setError(requestError.message || "Unable to review endorsement.");
    } finally {
      setActionId("");
    }
  };

  return (
    <div className="space-y-5 text-[13px]">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-orange-600">Verification</p>
          <h1 className="mt-1 text-xl font-bold text-gray-900">
            Employment Endorsements
          </h1>
          <p className="mt-1.5 max-w-xl text-xs text-gray-500">
            Review employment history endorsements submitted by verified
            recruiters before they become trusted candidate profile signals.
          </p>
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm font-semibold text-green-700">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              Endorsement Review Queue
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              {loading
                ? "Loading endorsements..."
                : `${pagination.total || endorsements.length} endorsement(s)`}
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                type="text"
                placeholder="Search company, role..."
                className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100 sm:w-64"
              />
            </label>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs outline-none"
            >
              {statusOptions.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[980px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-[11px] uppercase tracking-wide text-gray-500">
                <th className="px-3 py-3 font-semibold">Candidate</th>
                <th className="px-3 py-3 font-semibold">Recruiter</th>
                <th className="px-3 py-3 font-semibold">Employment</th>
                <th className="px-3 py-3 font-semibold">Submitted</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-3 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-3 py-10 text-center text-gray-500">
                    <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-orange-500" />
                    Loading endorsements...
                  </td>
                </tr>
              ) : endorsements.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-10 text-center text-gray-500">
                    No endorsements found.
                  </td>
                </tr>
              ) : (
                endorsements.map((item) => (
                  <tr key={item._id} className="border-b border-gray-100 transition hover:bg-orange-50/40">
                    <td className="px-3 py-3">
                      <p className="text-xs font-semibold text-gray-900">
                        {item.candidateUser?.name || "Candidate"}
                      </p>
                      <p className="text-[11px] text-gray-500">{item.candidateUser?.email || "-"}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-xs font-semibold text-gray-900">
                        {item.recruiterProfile?.companyName || item.recruiterUser?.name || "Recruiter"}
                      </p>
                      <p className="text-[11px] text-gray-500">{item.recruiterUser?.email || "-"}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-xs font-semibold text-gray-900">{item.roleTitle}</p>
                      <p className="text-[11px] text-gray-500">{item.companyName}</p>
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-700">{formatDate(item.createdAt)}</td>
                    <td className="px-3 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusStyles[item.status] || "bg-gray-100 text-gray-700"}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {item.status === "pending" ? (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => reviewEndorsement(item, "approve")}
                            disabled={actionId === `approve-${item._id}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-60"
                          >
                            <CheckCircle2 size={13} />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => reviewEndorsement(item, "reject")}
                            disabled={actionId === `reject-${item._id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-[11px] font-bold text-red-600 disabled:opacity-60"
                          >
                            <XCircle size={13} />
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-gray-400">
                          <ShieldCheck size={12} />
                          Reviewed
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
