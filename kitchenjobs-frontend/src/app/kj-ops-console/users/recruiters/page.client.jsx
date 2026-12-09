"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Ban,
  Building2,
  CheckCircle2,
  Eye,
  FileText,
  Loader2,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const statusOptions = [
  ["all", "All"],
  ["not_started", "Not Started"],
  ["pending", "Pending"],
  ["verified", "Verified"],
  ["rejected", "Rejected"],
];

const statusStyles = {
  not_started: "bg-slate-100 text-slate-700",
  pending: "bg-amber-50 text-amber-700",
  verified: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-700",
};

const formatStatus = (value = "") =>
  String(value || "not_started")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const formatDate = (value) => {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
};

const verificationDocumentLabels = {
  registration: "GST / Registration proof",
  license: "Trade / FSSAI / Shop license",
  authorization: "Authorization letter / Employee ID",
  address_proof: "Business address proof",
  other: "Other supporting document",
};

const formatDocumentType = (value) =>
  verificationDocumentLabels[value] || verificationDocumentLabels.other;

function StatCard({ label, value, icon: Icon, tone = "orange" }) {
  const toneClass =
    tone === "green"
      ? "bg-emerald-50 text-emerald-700"
      : tone === "red"
        ? "bg-red-50 text-red-700"
        : tone === "amber"
          ? "bg-amber-50 text-amber-700"
          : "bg-orange-50 text-orange-700";

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className={`grid h-11 w-11 place-items-center rounded-xl ${toneClass}`}>
        <Icon size={21} />
      </div>
      <p className="mt-4 text-sm font-medium text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-black text-gray-900">{value}</p>
    </div>
  );
}

export default function AdminRecruitersPage() {
  const [recruiters, setRecruiters] = useState([]);
  const [pagination, setPagination] = useState({});
  const [syncedCounts, setSyncedCounts] = useState(null);
  const [status, setStatus] = useState("pending");
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selectedRecruiter, setSelectedRecruiter] = useState(null);
  const [rejectingRecruiter, setRejectingRecruiter] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [actionId, setActionId] = useState("");

  const fetchRecruiters = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "50" });
      if (status !== "all") query.set("status", status);
      if (keyword.trim()) query.set("keyword", keyword.trim());

      const response = await apiFetch(`/admin/recruiters/verifications?${query.toString()}`);
      const result = await readApiJson(response, "Unable to load recruiter verifications.");
      setRecruiters(result.data?.recruiters || []);
      setPagination(result.data?.pagination || {});
      setSyncedCounts(result.data?.stats || null);
    } catch (requestError) {
      setError(requestError.message || "Unable to load recruiter verifications.");
      setRecruiters([]);
      setSyncedCounts(null);
    } finally {
      setLoading(false);
    }
  }, [keyword, status]);

  useEffect(() => {
    const timer = window.setTimeout(fetchRecruiters, 250);
    return () => window.clearTimeout(timer);
  }, [fetchRecruiters]);

  const stats = useMemo(() => {
    const verification = syncedCounts?.verification || {};
    const users = syncedCounts?.users || {};
    return {
      total: syncedCounts?.total ?? pagination.total ?? recruiters.length,
      notStarted: verification.not_started || 0,
      pending: verification.pending || 0,
      verified: verification.verified || 0,
      rejected: verification.rejected || 0,
      blocked: users.blocked || 0,
    };
  }, [pagination.total, recruiters.length, syncedCounts]);

  const approveRecruiter = async (recruiter) => {
    setActionId(recruiter.id);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(
        `/admin/recruiters/${recruiter.id}/verification/approve`,
        { method: "PATCH" }
      );
      const result = await readApiJson(response, "Unable to approve recruiter.");
      setMessage(result.message || "Recruiter approved.");
      setSelectedRecruiter(null);
      await fetchRecruiters();
    } catch (requestError) {
      setError(requestError.message || "Unable to approve recruiter.");
    } finally {
      setActionId("");
    }
  };

  const rejectRecruiter = async () => {
    if (!rejectingRecruiter) return;
    if (!rejectReason.trim()) {
      setError("Please enter a rejection reason.");
      return;
    }

    setActionId(rejectingRecruiter.id);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(
        `/admin/recruiters/${rejectingRecruiter.id}/verification/reject`,
        {
          method: "PATCH",
          body: JSON.stringify({ reason: rejectReason.trim() }),
        }
      );
      const result = await readApiJson(response, "Unable to reject recruiter.");
      setMessage(result.message || "Recruiter rejected.");
      setRejectingRecruiter(null);
      setRejectReason("");
      setSelectedRecruiter(null);
      await fetchRecruiters();
    } catch (requestError) {
      setError(requestError.message || "Unable to reject recruiter.");
    } finally {
      setActionId("");
    }
  };

  const updateUserStatus = async (recruiter, nextStatus) => {
    const userId = recruiter.user?.id || recruiter.user?._id;
    if (!userId) {
      setError("Recruiter user account is missing. Cannot update account status.");
      return;
    }

    setActionId(`${recruiter.id}-${nextStatus}`);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/users/${userId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      const result = await readApiJson(response, "Unable to update recruiter account.");
      setMessage(result.message || `Recruiter account ${nextStatus}.`);
      setSelectedRecruiter(null);
      await fetchRecruiters();
    } catch (requestError) {
      setError(requestError.message || "Unable to update recruiter account.");
    } finally {
      setActionId("");
    }
  };

  const deleteUser = async (recruiter) => {
    const userId = recruiter.user?.id || recruiter.user?._id;
    if (!userId || !window.confirm(`Move ${recruiter.user?.email || "this recruiter"} to Deletion Recovery? They can be restored for 10 days.`)) return;
    setActionId(`${recruiter.id}-delete`);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/users/${userId}`, { method: "DELETE", body: JSON.stringify({ reason: "Deleted from recruiter management" }) });
      const result = await readApiJson(response, "Unable to delete recruiter.");
      setMessage(result.message || "Recruiter moved to Deletion Recovery.");
      await fetchRecruiters();
    } catch (requestError) {
      setError(requestError.message || "Unable to delete recruiter.");
    } finally {
      setActionId("");
    }
  };

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">
            Admin Operations
          </p>
          <h1 className="mt-1 text-2xl font-black text-gray-900">
            Recruiter Verification Queue
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
            Review company details and uploaded documents before allowing recruiters
            to publish jobs on KitchenJobs.
          </p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-6">
        <StatCard label="Total recruiters" value={stats.total} icon={Building2} />
        <StatCard label="Not started" value={stats.notStarted || 0} icon={FileText} />
        <StatCard label="Pending" value={stats.pending || 0} icon={AlertTriangle} tone="amber" />
        <StatCard label="Verified" value={stats.verified || 0} icon={ShieldCheck} tone="green" />
        <StatCard label="Rejected" value={stats.rejected || 0} icon={XCircle} tone="red" />
        <StatCard label="Blocked users" value={stats.blocked || 0} icon={Ban} tone="red" />
      </div>

      {message ? (
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">
          {message}
        </div>
      ) : null}
      {error ? (
        <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">
          {error}
        </div>
      ) : null}

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-black text-gray-900">Company reviews</h2>
            <p className="mt-1 text-sm text-gray-500">
              Approve only real and matching company documents.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="Search company, email, phone..."
                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 sm:w-80"
              />
            </label>

            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
            >
              {statusOptions.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[1080px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-4 font-semibold">Company</th>
                <th className="px-4 py-4 font-semibold">Contact</th>
                <th className="px-4 py-4 font-semibold">Location</th>
                <th className="px-4 py-4 font-semibold">Documents</th>
                <th className="px-4 py-4 font-semibold">Submitted</th>
                <th className="px-4 py-4 font-semibold">Status</th>
                <th className="px-4 py-4 font-semibold">Account</th>
                <th className="px-4 py-4 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-sm font-semibold text-gray-500">
                    Loading recruiter verifications...
                  </td>
                </tr>
              ) : null}

              {!loading && recruiters.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-sm text-gray-500">
                    No recruiter verifications found.
                  </td>
                </tr>
              ) : null}

              {!loading &&
                recruiters.map((recruiter) => {
                  const verification = recruiter.verification || {};
                  const currentStatus = verification.status || "not_started";
                  const documents = verification.documents || [];
                  const accountStatus = recruiter.user?.status || "active";
                  const isBlocked = accountStatus === "blocked";

                  return (
                    <tr
                      key={recruiter.id}
                      className="border-b border-gray-100 transition hover:bg-orange-50/30"
                    >
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className="grid h-10 w-10 place-items-center rounded-full bg-orange-100 text-sm font-black text-orange-700">
                            {(recruiter.companyName || verification.companyLegalName || "K").charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-gray-900">
                              {recruiter.companyName || verification.companyLegalName || "Company not added"}
                            </p>
                            <p className="text-xs text-gray-500">
                              Legal: {verification.companyLegalName || "-"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-sm">
                        <p className="font-semibold text-gray-800">
                          {recruiter.user?.name || "-"}
                        </p>
                        <p className="text-xs text-gray-500">{recruiter.user?.email || "-"}</p>
                        <p className="text-xs text-gray-500">{recruiter.user?.phone || "-"}</p>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-700">
                        {verification.address?.city || recruiter.address?.city || "-"}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-700">
                        {documents.length} file{documents.length === 1 ? "" : "s"}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-700">
                        {formatDate(verification.submittedAt || recruiter.createdAt)}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-black ${
                            statusStyles[currentStatus] || statusStyles.not_started
                          }`}
                        >
                          {formatStatus(currentStatus)}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-black ${
                            isBlocked
                              ? "bg-red-50 text-red-700"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {formatStatus(accountStatus)}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/kj-ops-console/users/recruiters/${recruiter.id}`}
                            className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:border-orange-200 hover:text-orange-600"
                            aria-label="View recruiter"
                          >
                            <Eye size={16} />
                          </Link>
                          <button
                            type="button"
                            disabled={actionId === recruiter.id || currentStatus === "verified"}
                            onClick={() => approveRecruiter(recruiter)}
                            className="rounded-lg border border-gray-200 p-2 text-emerald-600 transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label="Approve recruiter"
                          >
                            {actionId === recruiter.id ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                          </button>
                          <button type="button" disabled={actionId === `${recruiter.id}-delete`} onClick={() => deleteUser(recruiter)} className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50 disabled:opacity-50" aria-label="Delete recruiter with 10-day recovery">
                            {actionId === `${recruiter.id}-delete` ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                          </button>
                          <button
                            type="button"
                            disabled={actionId === recruiter.id}
                            onClick={() => {
                              setRejectingRecruiter(recruiter);
                              setRejectReason("");
                            }}
                            className="rounded-lg border border-gray-200 p-2 text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label="Reject recruiter"
                          >
                            <XCircle size={16} />
                          </button>
                          <button
                            type="button"
                            disabled={actionId === `${recruiter.id}-${isBlocked ? "active" : "blocked"}`}
                            onClick={() => updateUserStatus(recruiter, isBlocked ? "active" : "blocked")}
                            className={`rounded-lg border border-gray-200 p-2 transition disabled:cursor-not-allowed disabled:opacity-40 ${
                              isBlocked
                                ? "text-emerald-600 hover:bg-emerald-50"
                                : "text-red-500 hover:bg-red-50"
                            }`}
                            aria-label={isBlocked ? "Unblock recruiter" : "Block recruiter"}
                          >
                            {actionId === `${recruiter.id}-${isBlocked ? "active" : "blocked"}` ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : isBlocked ? (
                              <UserCheck size={16} />
                            ) : (
                              <Ban size={16} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      {selectedRecruiter ? (
        <div className="fixed inset-0 z-[80] overflow-y-auto bg-slate-950/60 p-4">
          <div className="mx-auto mt-8 max-w-3xl rounded-[28px] bg-white p-6 shadow-2xl">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">
                  Verification Detail
                </p>
                <h3 className="mt-2 text-2xl font-black text-gray-900">
                  {selectedRecruiter.companyName ||
                    selectedRecruiter.verification?.companyLegalName ||
                    "Recruiter company"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecruiter(null)}
                className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-bold text-gray-600 hover:bg-gray-50"
              >
                Close
              </button>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {[
                ["Legal name", selectedRecruiter.verification?.companyLegalName],
                ["Registration number", selectedRecruiter.verification?.registrationNumber],
                ["Designation", selectedRecruiter.verification?.designation],
                ["Website", selectedRecruiter.verification?.website],
                ["City", selectedRecruiter.verification?.address?.city],
                ["Status", formatStatus(selectedRecruiter.verification?.status)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-gray-50 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-gray-400">
                    {label}
                  </p>
                  <p className="mt-1 break-words text-sm font-bold text-gray-900">
                    {value || "-"}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6">
              <h4 className="font-black text-gray-900">Uploaded documents</h4>
              <div className="mt-3 space-y-3">
                {(selectedRecruiter.verification?.documents || []).length === 0 ? (
                  <p className="rounded-2xl bg-gray-50 p-4 text-sm text-gray-500">
                    No documents uploaded.
                  </p>
                ) : (
                  selectedRecruiter.verification.documents.map((document) => (
                    <div
                      key={document._id || document.originalName}
                      className="flex flex-col gap-3 rounded-2xl border border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <FileText className="h-5 w-5 shrink-0 text-orange-600" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-gray-900">
                            {document.originalName || "Document"}
                          </p>
                          <p className="text-xs text-gray-500">
                            {formatDocumentType(document.documentType)} · {document.fileType || "-"}
                          </p>
                        </div>
                      </div>
                      {document.signedUrl ? (
                        <a
                          href={document.signedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-10 items-center justify-center rounded-xl border border-orange-200 px-4 text-sm font-bold text-orange-600 hover:bg-orange-50"
                        >
                          Open
                        </a>
                      ) : null}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setRejectingRecruiter(selectedRecruiter)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-red-100 px-5 text-sm font-black text-red-600 hover:bg-red-50"
              >
                <XCircle className="h-4 w-4" />
                Reject
              </button>
              <button
                type="button"
                onClick={() => approveRecruiter(selectedRecruiter)}
                disabled={actionId === selectedRecruiter.id}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-black text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {actionId === selectedRecruiter.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                Approve recruiter
              </button>
              <button
                type="button"
                onClick={() =>
                  updateUserStatus(
                    selectedRecruiter,
                    selectedRecruiter.user?.status === "blocked" ? "active" : "blocked"
                  )
                }
                disabled={
                  actionId ===
                  `${selectedRecruiter.id}-${
                    selectedRecruiter.user?.status === "blocked" ? "active" : "blocked"
                  }`
                }
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 px-5 text-sm font-black text-gray-700 hover:bg-gray-50 disabled:opacity-60"
              >
                {selectedRecruiter.user?.status === "blocked" ? (
                  <UserCheck className="h-4 w-4" />
                ) : (
                  <Ban className="h-4 w-4" />
                )}
                {selectedRecruiter.user?.status === "blocked" ? "Unblock account" : "Block account"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {rejectingRecruiter ? (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-[28px] bg-white p-6 shadow-2xl">
            <h3 className="text-xl font-black text-gray-900">Reject verification</h3>
            <p className="mt-2 text-sm leading-6 text-gray-500">
              Give a clear reason. This is shown to the recruiter so they can fix it.
            </p>
            <textarea
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              rows={5}
              maxLength={500}
              className="mt-4 w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
              placeholder="Example: Company name and uploaded document do not match."
            />
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  setRejectingRecruiter(null);
                  setRejectReason("");
                }}
                className="h-11 rounded-xl border border-gray-200 px-5 text-sm font-bold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={rejectRecruiter}
                disabled={actionId === rejectingRecruiter.id}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 text-sm font-black text-white hover:bg-red-700 disabled:opacity-60"
              >
                {actionId === rejectingRecruiter.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                Reject recruiter
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
