"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Ban,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileCheck2,
  FileText,
  IndianRupee,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const statusStyles = {
  active: "bg-emerald-50 text-emerald-700",
  blocked: "bg-red-50 text-red-700",
  not_started: "bg-slate-100 text-slate-700",
  pending: "bg-amber-50 text-amber-700",
  verified: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-700",
  paid: "bg-emerald-50 text-emerald-700",
  created: "bg-amber-50 text-amber-700",
  failed: "bg-red-50 text-red-700",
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

const formatNumber = (value = 0) => new Intl.NumberFormat("en-IN").format(Number(value || 0));
const consentRows = (consents = {}) => [["Terms and Conditions", consents.terms], ["Phone and email contact", consents.contactByPhoneAndEmail], ["Updates and newsletter", consents.jobAlertsAndNewsletter]];

const verificationDocumentLabels = {
  registration: "GST / Registration proof",
  license: "Trade / FSSAI / Shop license",
  authorization: "Authorization letter / Employee ID",
  address_proof: "Business address proof",
  other: "Other supporting document",
};

const formatDocumentType = (value) =>
  verificationDocumentLabels[value] || verificationDocumentLabels.other;

function StatusPill({ value }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-black ${
        statusStyles[value] || statusStyles.not_started
      }`}
    >
      {formatStatus(value)}
    </span>
  );
}

function StatCard({ icon: Icon, title, value, tone = "orange" }) {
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
        <Icon size={20} />
      </div>
      <p className="mt-4 text-sm font-medium text-gray-500">{title}</p>
      <p className="mt-1 text-2xl font-black text-gray-900">{value}</p>
    </div>
  );
}

function SectionCard({ title, description, children, action }) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <h2 className="text-lg font-black text-gray-900">{title}</h2>
          {description ? <p className="mt-1 text-sm text-gray-500">{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex gap-3 rounded-xl border border-gray-100 bg-gray-50/60 p-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" />
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-wide text-gray-400">{label}</p>
        <p className="mt-1 break-words text-sm font-bold text-gray-900">{value || "-"}</p>
      </div>
    </div>
  );
}

export default function AdminRecruiterDetailPage() {
  const params = useParams();
  const recruiterId = params?.id;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [action, setAction] = useState("");
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [contactOpen, setContactOpen] = useState(false);
  const [contactForm, setContactForm] = useState({ name: "", email: "", phone: "" });

  const loadRecruiter = useCallback(async () => {
    if (!recruiterId) return;
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch(`/admin/recruiters/${recruiterId}/verification`);
      const result = await readApiJson(response, "Unable to load recruiter detail.");
      setData(result.data || null);
    } catch (requestError) {
      setError(requestError.message || "Unable to load recruiter detail.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [recruiterId]);

  useEffect(() => {
    const timer = window.setTimeout(loadRecruiter, 0);
    return () => window.clearTimeout(timer);
  }, [loadRecruiter]);

  const recruiter = data?.recruiter;
  const user = data?.user || recruiter?.user;
  const verification = recruiter?.verification || {};
  const jobs = data?.jobs || [];
  const transactions = data?.transactions || [];
  const stats = data?.stats || {};
  const jobStats = stats.jobs || {};
  const billingStats = stats.billing || {};
  const companyName = recruiter?.companyName || verification.companyLegalName || "Recruiter company";
  const isBlocked = user?.status === "blocked";

  const totalApplications = useMemo(
    () =>
      Object.values(stats.applications || {}).reduce(
        (sum, value) => sum + Number(value || 0),
        0
      ),
    [stats.applications]
  );

  const approveRecruiter = async () => {
    setAction("approve");
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/recruiters/${recruiterId}/verification/approve`, {
        method: "PATCH",
      });
      const result = await readApiJson(response, "Unable to approve recruiter.");
      setMessage(result.message || "Recruiter approved.");
      await loadRecruiter();
    } catch (requestError) {
      setError(requestError.message || "Unable to approve recruiter.");
    } finally {
      setAction("");
    }
  };

  const rejectRecruiter = async () => {
    if (!rejectReason.trim()) {
      setError("Please enter a rejection reason.");
      return;
    }
    setAction("reject");
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/recruiters/${recruiterId}/verification/reject`, {
        method: "PATCH",
        body: JSON.stringify({ reason: rejectReason.trim() }),
      });
      const result = await readApiJson(response, "Unable to reject recruiter.");
      setMessage(result.message || "Recruiter rejected.");
      setRejectOpen(false);
      setRejectReason("");
      await loadRecruiter();
    } catch (requestError) {
      setError(requestError.message || "Unable to reject recruiter.");
    } finally {
      setAction("");
    }
  };

  const updateUserStatus = async (nextStatus) => {
    if (!user?.id) {
      setError("Recruiter user account is missing. Cannot update account status.");
      return;
    }
    setAction(nextStatus);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/users/${user.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      const result = await readApiJson(response, "Unable to update recruiter account.");
      setMessage(result.message || `Recruiter account ${nextStatus}.`);
      await loadRecruiter();
    } catch (requestError) {
      setError(requestError.message || "Unable to update recruiter account.");
    } finally {
      setAction("");
    }
  };

  const toggleVerificationUpdateAccess = async () => {
    const allowed = !verification.updateAllowed;
    setAction("verification-access");
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(
        `/admin/recruiters/${recruiterId}/verification/update-access`,
        {
          method: "PATCH",
          body: JSON.stringify({ allowed }),
        }
      );
      const result = await readApiJson(response, "Unable to update verification access.");
      setMessage(result.message || "Verification update access changed.");
      await loadRecruiter();
    } catch (requestError) {
      setError(requestError.message || "Unable to update verification access.");
    } finally {
      setAction("");
    }
  };

  const openContactEditor = () => {
    setContactForm({
      name: user?.name || "",
      email: user?.email || "",
      phone: user?.phone || "",
    });
    setContactOpen(true);
  };

  const saveContact = async () => {
    setAction("contact");
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/users/${user.id}/contact`, {
        method: "PATCH",
        body: JSON.stringify(contactForm),
      });
      const result = await readApiJson(response, "Unable to update recruiter contact details.");
      setMessage(result.message || "Recruiter contact details updated.");
      setContactOpen(false);
      await loadRecruiter();
    } catch (requestError) {
      setError(requestError.message || "Unable to update recruiter contact details.");
    } finally {
      setAction("");
    }
  };

  if (loading) {
    return (
      <div className="grid min-h-[420px] place-items-center rounded-2xl border border-gray-200 bg-white">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-orange-600" />
          <p className="mt-3 text-sm font-bold text-gray-600">Loading recruiter detail...</p>
        </div>
      </div>
    );
  }

  if (!recruiter) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 p-6">
        <Link
          href="/kj-ops-console/users/recruiters"
          className="inline-flex items-center gap-2 text-sm font-bold text-red-700"
        >
          <ArrowLeft size={16} />
          Back to recruiters
        </Link>
        <h1 className="mt-4 text-2xl font-black text-red-900">Recruiter not found</h1>
        <p className="mt-2 text-sm text-red-700">{error || "This recruiter record is unavailable."}</p>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <Link
          href="/kj-ops-console/users/recruiters"
          className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-orange-600"
        >
          <ArrowLeft size={16} />
          Back to recruiters
        </Link>

        <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">
              Recruiter Management
            </p>
            <h1 className="mt-2 break-words text-3xl font-black text-gray-900">{companyName}</h1>
            <div className="mt-3 flex flex-wrap gap-2">
              <StatusPill value={verification.status || "not_started"} />
              <StatusPill value={user?.status || "active"} />
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            {verification.status === "verified" ? (
              <button
                type="button"
                onClick={toggleVerificationUpdateAccess}
                disabled={action === "verification-access"}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-amber-200 px-5 text-sm font-black text-amber-700 hover:bg-amber-50 disabled:opacity-60"
              >
                {action === "verification-access" ? <Loader2 size={16} className="animate-spin" /> : <FileCheck2 size={16} />}
                {verification.updateAllowed ? "Lock verification" : "Allow verification update"}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setRejectOpen(true)}
              disabled={action === "reject"}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-red-100 px-5 text-sm font-black text-red-600 hover:bg-red-50 disabled:opacity-60"
            >
              <XCircle size={16} />
              Reject
            </button>
            <button
              type="button"
              onClick={approveRecruiter}
              disabled={action === "approve" || verification.status === "verified"}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-black text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {action === "approve" ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
              Approve
            </button>
            <button
              type="button"
              onClick={() => updateUserStatus(isBlocked ? "active" : "blocked")}
              disabled={action === "active" || action === "blocked"}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 px-5 text-sm font-black text-gray-700 hover:bg-gray-50 disabled:opacity-60"
            >
              {isBlocked ? <UserCheck size={16} /> : <Ban size={16} />}
              {isBlocked ? "Unblock" : "Block"}
            </button>
          </div>
        </div>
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

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total jobs" value={formatNumber(jobStats.total)} icon={BriefcaseBusiness} />
        <StatCard title="Active jobs" value={formatNumber(jobStats.active)} icon={ShieldCheck} tone="green" />
        <StatCard title="Applications" value={formatNumber(totalApplications)} icon={UserCheck} tone="amber" />
        <StatCard title="Revenue" value={billingStats.revenue || "₹0"} icon={IndianRupee} />
      </div>

      <SectionCard title="Registration consent audit" description="Consent decisions captured during recruiter registration.">
        <div className="grid gap-3 md:grid-cols-3">{consentRows(user?.consents).map(([label, consent]) => <div key={label} className={`rounded-xl border p-4 ${consent?.accepted ? "border-emerald-100 bg-emerald-50" : "border-gray-200 bg-gray-50"}`}><div className="flex items-center gap-2">{consent?.accepted ? <CheckCircle2 size={16} className="text-emerald-600" /> : <XCircle size={16} className="text-gray-400" />}<p className="text-sm font-black">{label}</p></div><p className="mt-2 text-xs font-bold">{consent?.accepted ? "Accepted" : "Not accepted"}</p><p className="mt-1 text-xs text-gray-500">Decided: {formatDate(consent?.decidedAt)}</p><p className="mt-1 text-xs text-gray-500">Policy: {consent?.policyVersion || "Legacy account"}</p></div>)}</div>
        <p className="mt-4 text-xs text-gray-500">Source: <span className="font-bold">{String(user?.consents?.registrationSource || "legacy").replaceAll("_", " ")}</span> · IP: <span className="font-bold">{user?.consents?.ipAddress || "Not recorded"}</span></p>
      </SectionCard>

      <div className="grid gap-6 xl:grid-cols-3">
        <SectionCard
          title="Company information"
          description="Live recruiter profile and linked user account."
          action={(
            <button type="button" onClick={openContactEditor} className="h-10 rounded-xl border border-gray-200 px-4 text-sm font-black text-gray-700 hover:bg-gray-50">
              Edit contact
            </button>
          )}
        >
          <div className="space-y-3">
            <InfoRow icon={Building2} label="Company" value={companyName} />
            <InfoRow icon={UserCheck} label="Recruiter" value={user?.name} />
            <InfoRow icon={Mail} label="Email" value={user?.email} />
            <InfoRow icon={Phone} label="Phone" value={user?.phone} />
            <InfoRow
              icon={MapPin}
              label="Location"
              value={
                verification.address?.city ||
                recruiter.address?.city ||
                verification.address?.state ||
                recruiter.address?.state
              }
            />
          </div>
        </SectionCard>

        <SectionCard title="Verification details" description="Company compliance fields submitted by recruiter.">
          <div className="space-y-3">
            <InfoRow icon={Building2} label="Company / trade name" value={verification.companyName || verification.gstLookup?.tradeName || recruiter.companyName} />
            <InfoRow icon={FileCheck2} label="Registered legal name" value={verification.companyLegalName || verification.gstLookup?.legalName} />
            <InfoRow icon={FileText} label="Registration number" value={verification.registrationNumber} />
            <InfoRow icon={ShieldCheck} label="GST status" value={verification.gstLookup?.status} />
            <InfoRow icon={FileText} label="PAN" value={verification.gstLookup?.pan} />
            <InfoRow icon={Building2} label="Entity type" value={verification.gstLookup?.constitution || verification.gstLookup?.taxpayerType} />
            <InfoRow icon={FileCheck2} label="GST registration date" value={verification.gstLookup?.registrationDate} />
            <InfoRow icon={ShieldCheck} label="GST checked on" value={formatDate(verification.gstLookup?.verifiedAt)} />
            <InfoRow icon={ShieldCheck} label="Designation" value={verification.designation} />
            <InfoRow icon={ExternalLink} label="Website" value={verification.website} />
            <InfoRow icon={ExternalLink} label="LinkedIn" value={verification.socialLinks?.linkedin} />
            <InfoRow icon={ExternalLink} label="Instagram" value={verification.socialLinks?.instagram} />
            <InfoRow icon={ExternalLink} label="Facebook" value={verification.socialLinks?.facebook} />
            <InfoRow icon={ExternalLink} label="X / Twitter" value={verification.socialLinks?.twitter} />
            <InfoRow icon={FileCheck2} label="Recruiter update access" value={verification.updateAllowed ? "Allowed" : "Locked"} />
          </div>
        </SectionCard>

        <SectionCard title="Billing summary" description="Recent payment activity from recruiter billing.">
          <div className="space-y-3">
            <InfoRow icon={CreditCard} label="Paid transactions" value={formatNumber(billingStats.paidTransactions)} />
            <InfoRow icon={IndianRupee} label="Total revenue" value={billingStats.revenue || "₹0"} />
            <Link
              href={`/kj-ops-console/plans-payments/transactions?recruiter=${recruiter.id}`}
              className="inline-flex items-center gap-2 text-sm font-black text-orange-600 hover:text-orange-700"
            >
              View billing records <ExternalLink size={14} />
            </Link>
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <SectionCard title="Uploaded documents" description="Documents uploaded for admin verification.">
          <div className="space-y-3">
            {(verification.documents || []).length === 0 ? (
              <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">No documents uploaded.</p>
            ) : (
              verification.documents.map((document) => (
                <div
                  key={document._id || document.key || document.originalName}
                  className="flex flex-col gap-3 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <FileText className="h-5 w-5 shrink-0 text-orange-600" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-gray-900">
                        {document.originalName || "Company document"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatDocumentType(document.documentType)} · {document.fileType || "Document"} · {formatDate(document.uploadedAt)}
                      </p>
                    </div>
                  </div>
                  {document.signedUrl ? (
                    <a
                      href={document.signedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-orange-200 px-4 text-sm font-black text-orange-600 hover:bg-orange-50"
                    >
                      Open <ExternalLink size={14} />
                    </a>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </SectionCard>

        <SectionCard title="Recent transactions" description="Latest recruiter plan and payment records.">
          <div className="space-y-3">
            {transactions.length === 0 ? (
              <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">No billing transactions found.</p>
            ) : (
              transactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex flex-col gap-2 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-black text-gray-900">
                      {transaction.planName || transaction.planKey || "Payment"}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {transaction.orderId || transaction.paymentReference || "-"} · {formatDate(transaction.createdAt)}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-sm font-black text-gray-900">{transaction.amount || "₹0"}</p>
                    <StatusPill value={transaction.status || "created"} />
                  </div>
                </div>
              ))
            )}
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Jobs posted by recruiter" description="Recent jobs from this recruiter account.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                {["Job", "Location", "Applications", "Views", "Status", "Posted"].map((heading) => (
                  <th key={heading} className="px-4 py-4 font-semibold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {jobs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-500">
                    No jobs posted yet.
                  </td>
                </tr>
              ) : (
                jobs.map((job) => (
                  <tr key={job._id || job.id || job.slug} className="border-b border-gray-100 hover:bg-orange-50/30">
                    <td className="px-4 py-4">
                      <p className="text-sm font-black text-gray-900">{job.title || "-"}</p>
                      <p className="mt-1 text-xs text-gray-500">{job.publicId || job.slug || "-"}</p>
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-700">
                      {job.location?.city || job.location || "-"}
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-700">{formatNumber(job.applicationsCount)}</td>
                    <td className="px-4 py-4 text-sm text-gray-700">{formatNumber(job.views)}</td>
                    <td className="px-4 py-4">
                      <StatusPill value={job.status || "draft"} />
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-700">
                      {formatDate(job.publishedAt || job.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {rejectOpen ? (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-[28px] bg-white p-6 shadow-2xl">
            <h3 className="text-xl font-black text-gray-900">Reject verification</h3>
            <p className="mt-2 text-sm leading-6 text-gray-500">
              Give a clear reason. The recruiter will use this to correct their company verification.
            </p>
            <textarea
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              rows={5}
              maxLength={500}
              className="mt-4 w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
              placeholder="Example: Uploaded GST certificate does not match the company legal name."
            />
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  setRejectOpen(false);
                  setRejectReason("");
                }}
                className="h-11 rounded-xl border border-gray-200 px-5 text-sm font-bold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={rejectRecruiter}
                disabled={action === "reject"}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 text-sm font-black text-white hover:bg-red-700 disabled:opacity-60"
              >
                {action === "reject" ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                Reject recruiter
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {contactOpen ? (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-[28px] bg-white p-6 shadow-2xl">
            <h3 className="text-xl font-black text-gray-900">Edit recruiter contact</h3>
            <p className="mt-2 text-sm leading-6 text-gray-500">
              Email or phone changes require the recruiter to sign in again and verify the new contact information.
            </p>
            <div className="mt-5 space-y-4">
              {[
                ["name", "Recruiter name", "text"],
                ["email", "Email address", "email"],
                ["phone", "Phone number", "tel"],
              ].map(([field, label, type]) => (
                <label key={field} className="block">
                  <span className="text-sm font-bold text-gray-700">{label}</span>
                  <input
                    type={type}
                    value={contactForm[field]}
                    onChange={(event) => setContactForm((current) => ({ ...current, [field]: event.target.value }))}
                    className="mt-2 h-11 w-full rounded-xl border border-gray-200 px-4 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                  />
                </label>
              ))}
            </div>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setContactOpen(false)} className="h-11 rounded-xl border border-gray-200 px-5 text-sm font-bold text-gray-600 hover:bg-gray-50">Cancel</button>
              <button type="button" onClick={saveContact} disabled={action === "contact"} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-black text-white hover:bg-orange-700 disabled:opacity-60">
                {action === "contact" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save contact
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
