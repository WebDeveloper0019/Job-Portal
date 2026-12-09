"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Ban,
  CheckCircle2,
  BriefcaseBusiness,
  Eye,
  FileText,
  Loader2,
  Search,
  Trash2,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatNumber = (value = 0) => new Intl.NumberFormat("en-IN").format(Number(value || 0));

const getDeletionInfo = (user = {}) => {
  if (!user.deletionScheduledAt) return null;
  const scheduledAt = new Date(user.deletionScheduledAt);
  const daysLeft = Math.max(0, Math.ceil((scheduledAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000)));
  return daysLeft > 0 ? `${daysLeft}d left` : "Due now";
};
function StatCard({ title, value, icon: Icon, tone = "orange" }) {
  const toneClass =
    tone === "green"
      ? "bg-emerald-50 text-emerald-700"
      : tone === "red"
        ? "bg-red-50 text-red-700"
        : "bg-orange-50 text-orange-700";

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className={`grid h-11 w-11 place-items-center rounded-xl ${toneClass}`}>
        <Icon size={21} />
      </div>
      <p className="mt-4 text-sm font-medium text-gray-500">{title}</p>
      <p className="mt-1 text-2xl font-black text-gray-900">{value}</p>
    </div>
  );
}

export default function AdminCandidatesPage() {
  const [candidates, setCandidates] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState({});
  const [keyword, setKeyword] = useState("");
  const [openToWork, setOpenToWork] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [actionId, setActionId] = useState("");

  const loadCandidates = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "50" });
      if (keyword.trim()) query.set("keyword", keyword.trim());
      if (openToWork !== "all") query.set("openToWork", openToWork);
      const response = await apiFetch(`/admin/users/candidates?${query.toString()}`);
      const result = await readApiJson(response, "Unable to load candidates.");
      setCandidates(result.data?.candidates || []);
      setStats(result.data?.stats || null);
      setPagination(result.data?.pagination || {});
    } catch (requestError) {
      setError(requestError.message || "Unable to load candidates.");
      setCandidates([]);
    } finally {
      setLoading(false);
    }
  }, [keyword, openToWork]);

  useEffect(() => {
    const timer = window.setTimeout(loadCandidates, 250);
    return () => window.clearTimeout(timer);
  }, [loadCandidates]);

  const statValues = useMemo(
    () => ({
      total: stats?.total ?? pagination.total ?? 0,
      active: stats?.users?.active || 0,
      blocked: stats?.users?.blocked || 0,
      resumeUploaded: stats?.resumeUploaded || 0,
      openToWork: stats?.openToWork || 0,
      pendingAvatarReviews: stats?.pendingAvatarReviews || 0,
    }),
    [pagination.total, stats]
  );

  const updateUserStatus = async (candidate, status) => {
    const userId = candidate.user?.id || candidate.user?._id;
    if (!userId) {
      setError("Candidate user account is missing.");
      return;
    }

    setActionId(`${candidate.id}-${status}`);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/users/${userId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      const result = await readApiJson(response, "Unable to update candidate account.");
      setMessage(result.message || "Candidate account updated.");
      await loadCandidates();
    } catch (requestError) {
      setError(requestError.message || "Unable to update candidate account.");
    } finally {
      setActionId("");
    }
  };

  const deleteUser = async (candidate) => {
    const userId = candidate.user?.id || candidate.user?._id;
    if (!userId || !window.confirm(`Move ${candidate.user?.email || "this candidate"} to Deletion Recovery? They can be restored for 10 days.`)) return;
    setActionId(`${candidate.id}-delete`);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/users/${userId}`, { method: "DELETE", body: JSON.stringify({ reason: "Deleted from candidate management" }) });
      const result = await readApiJson(response, "Unable to delete candidate.");
      setMessage(result.message || "Candidate moved to Deletion Recovery.");
      await loadCandidates();
    } catch (requestError) {
      setError(requestError.message || "Unable to delete candidate.");
    } finally {
      setActionId("");
    }
  };


  const reviewCandidateAvatar = async (candidate, decision) => {
    if (!candidate?.id) return;
    setActionId(`${candidate.id}-avatar-${decision}`);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/users/candidates/${candidate.id}/avatar/${decision}`, {
        method: "PATCH",
        body: decision === "reject" ? JSON.stringify({ reason: "Profile photo did not meet KitchenJobs guidelines." }) : undefined,
      });
      const result = await readApiJson(response, `Unable to ${decision} profile photo.`);
      setMessage(result.message || `Profile photo ${decision === "approve" ? "approved" : "rejected"}.`);
      await loadCandidates();
    } catch (requestError) {
      setError(requestError.message || `Unable to ${decision} profile photo.`);
    } finally {
      setActionId("");
    }
  };

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">
            User Management
          </p>
          <h1 className="mt-1 text-2xl font-black text-gray-900">Candidates</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
            Manage real candidate profiles, resume status, profile completion,
            account status and hiring activity.
          </p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-6">
        <StatCard title="Total candidates" value={formatNumber(statValues.total)} icon={Users} />
        <StatCard title="Active users" value={formatNumber(statValues.active)} icon={UserCheck} tone="green" />
        <StatCard title="Blocked users" value={formatNumber(statValues.blocked)} icon={Ban} tone="red" />
        <StatCard title="Resume uploaded" value={formatNumber(statValues.resumeUploaded)} icon={FileText} />
        <StatCard title="Open to work" value={formatNumber(statValues.openToWork)} icon={BriefcaseBusiness} />
        <StatCard title="Photo reviews" value={formatNumber(statValues.pendingAvatarReviews)} icon={CheckCircle2} />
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
            <h2 className="text-lg font-black text-gray-900">Candidate database</h2>
            <p className="mt-1 text-sm text-gray-500">
              Search and moderate candidate accounts from live data.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                type="text"
                placeholder="Search name, email, skill, city..."
                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 sm:w-80"
              />
            </label>
            <select
              value={openToWork}
              onChange={(event) => setOpenToWork(event.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
            >
              <option value="all">All candidates</option>
              <option value="true">Open to work</option>
              <option value="false">Not open</option>
            </select>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[1080px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                {["Candidate", "Contact", "Location", "Experience", "Skills", "Photo review", "Profile", "Account", "Actions"].map((heading) => (
                  <th key={heading} className="px-4 py-4 font-semibold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-sm font-semibold text-gray-500">
                    Loading candidates...
                  </td>
                </tr>
              ) : null}

              {!loading && candidates.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-sm text-gray-500">
                    No candidates found.
                  </td>
                </tr>
              ) : null}

              {!loading &&
                candidates.map((candidate) => {
                  const isBlocked = candidate.user?.status === "blocked";
                  const isDeleted = candidate.user?.status === "deleted";
                  const deletionLabel = getDeletionInfo(candidate.user);
                  const nextStatus = isBlocked ? "active" : "blocked";
                  const skills = candidate.skills?.slice(0, 3).join(", ") || "-";
                  const completion = `${candidate.profileCompletion || 0}%`;
                  const avatarReview = candidate.avatarReview || {};
                  const hasPendingAvatar = avatarReview.status === "pending" || avatarReview.hasPendingAvatar;

                  return (
                    <tr key={candidate.id} className="border-b border-gray-100 transition hover:bg-orange-50/30">
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className="grid h-11 w-11 place-items-center rounded-full bg-orange-100 text-sm font-black text-orange-700">
                            {(candidate.user?.name || "C").charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/kj-ops-console/users/candidates/${candidate.id}`}
                              className="font-bold text-gray-900 hover:text-orange-600"
                            >
                              {candidate.user?.name || "Candidate"}
                            </Link>
                            <p className="truncate text-sm text-gray-500">{candidate.headline || "Profile headline not added"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-sm font-semibold text-gray-800">{candidate.user?.email || "-"}</p>
                        <p className="text-sm text-gray-500">{candidate.user?.phone || "-"}</p>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-700">{candidate.currentCity || "-"}</td>
                      <td className="px-4 py-4 text-sm text-gray-700">{candidate.experienceLabel}</td>
                      <td className="px-4 py-4 text-sm text-gray-700">{skills}</td>
                      <td className="px-4 py-4">
                        {hasPendingAvatar ? (
                          <div className="space-y-2">
                            <span className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-black text-amber-700">Pending</span>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={actionId === `${candidate.id}-avatar-approve`}
                                onClick={() => reviewCandidateAvatar(candidate, "approve")}
                                className="rounded-lg border border-emerald-100 p-2 text-emerald-600 hover:bg-emerald-50 disabled:opacity-50"
                                aria-label="Approve profile photo"
                              >
                                {actionId === `${candidate.id}-avatar-approve` ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
                              </button>
                              <button
                                type="button"
                                disabled={actionId === `${candidate.id}-avatar-reject`}
                                onClick={() => reviewCandidateAvatar(candidate, "reject")}
                                className="rounded-lg border border-red-100 p-2 text-red-500 hover:bg-red-50 disabled:opacity-50"
                                aria-label="Reject profile photo"
                              >
                                {actionId === `${candidate.id}-avatar-reject` ? <Loader2 size={15} className="animate-spin" /> : <XCircle size={15} />}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <span className={`inline-flex rounded-full px-3 py-1 text-xs font-black ${avatarReview.status === "rejected" ? "bg-red-50 text-red-600" : "bg-gray-50 text-gray-500"}`}>
                            {avatarReview.status === "rejected" ? "Rejected" : "No pending"}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <div className="w-28">
                          <div className="mb-1 flex justify-between text-xs">
                            <span className="text-gray-500">Complete</span>
                            <span className="font-bold text-gray-800">{completion}</span>
                          </div>
                          <div className="h-2 rounded-full bg-gray-100">
                            <div className="h-2 rounded-full bg-orange-500" style={{ width: completion }} />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-black ${
                            isBlocked ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {isBlocked ? "Blocked" : "Active"}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/kj-ops-console/users/candidates/${candidate.id}`}
                            className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:border-orange-200 hover:text-orange-600"
                            aria-label="View candidate"
                          >
                            <Eye size={16} />
                          </Link>
                          <button
                            type="button"
                            disabled={actionId === `${candidate.id}-${nextStatus}`}
                            onClick={() => updateUserStatus(candidate, nextStatus)}
                            className={`rounded-lg border border-gray-200 p-2 transition disabled:opacity-50 ${
                              isBlocked ? "text-emerald-600 hover:bg-emerald-50" : "text-red-500 hover:bg-red-50"
                            }`}
                            aria-label={isBlocked ? "Unblock candidate" : "Block candidate"}
                          >
                            {actionId === `${candidate.id}-${nextStatus}` ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : isBlocked ? (
                              <UserCheck size={16} />
                            ) : (
                              <Ban size={16} />
                            )}
                          </button>
                          <button type="button" disabled={actionId === `${candidate.id}-delete`} onClick={() => deleteUser(candidate)} className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50 disabled:opacity-50" aria-label="Delete candidate with 10-day recovery">
                            {actionId === `${candidate.id}-delete` ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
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
    </div>
  );
}

