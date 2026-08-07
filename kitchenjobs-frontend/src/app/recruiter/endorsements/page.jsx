"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, Send, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const initialForm = {
  candidateId: "",
  companyName: "",
  roleTitle: "",
  startDate: "",
  endDate: "",
  currentlyWorking: false,
  rating: "0",
  note: "",
};

const statusStyles = {
  pending: "bg-yellow-50 text-yellow-700",
  approved: "bg-green-50 text-green-700",
  rejected: "bg-red-50 text-red-700",
};

export default function RecruiterEndorsementsPage() {
  const [form, setForm] = useState(initialForm);
  const [endorsements, setEndorsements] = useState([]);
  const [eligibleCandidates, setEligibleCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fetchEndorsements = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch("/recruiter/endorsements");
      const result = await readApiJson(response, "Unable to load endorsements.");
      setEndorsements(result.data?.endorsements || []);
      setEligibleCandidates(result.data?.eligibleCandidates || []);
    } catch (requestError) {
      setError(requestError.message || "Unable to load endorsements.");
      setEndorsements([]);
      setEligibleCandidates([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(fetchEndorsements, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const updateForm = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submitEndorsement = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await apiFetch("/recruiter/endorsements", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          rating: Number(form.rating || 0),
          endDate: form.currentlyWorking ? undefined : form.endDate || undefined,
        }),
      });
      const result = await readApiJson(response, "Unable to submit endorsement.");
      setMessage(result.message || "Endorsement submitted.");
      setForm(initialForm);
      await fetchEndorsements();
    } catch (requestError) {
      setError(requestError.message || "Unable to submit endorsement.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <section className="rounded-[28px] border border-orange-100 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-50 text-[#F97316]">
            <ShieldCheck size={24} />
          </span>
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-[#F97316]">
              Employment History Verification
            </p>
            <h1 className="mt-1 text-2xl font-black text-slate-950">
              Endorsements
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
              Verified recruiters can endorse a candidate’s past employment.
              Admin reviews the endorsement before it becomes trusted profile
              history.
            </p>
          </div>
        </div>

        {message && (
          <div className="mt-5 rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm font-semibold text-green-700">
            {message}
          </div>
        )}
        {error && (
          <div className="mt-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
            {error}
          </div>
        )}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <section className="rounded-[28px] border border-orange-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-black text-slate-950">
            Submitted endorsements
          </h2>
          <div className="mt-5 space-y-3">
            {loading ? (
              <p className="text-sm text-slate-500">Loading endorsements...</p>
            ) : endorsements.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-orange-200 bg-[#FFFCFA] p-5 text-sm text-slate-500">
                No endorsements submitted yet.
              </p>
            ) : (
              endorsements.map((endorsement) => (
                <article
                  key={endorsement._id}
                  className="rounded-2xl border border-orange-100 p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className="font-black text-slate-950">
                        {endorsement.roleTitle}
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        {endorsement.companyName} ·{" "}
                        {endorsement.candidateUser?.name || "Candidate"}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-black ${
                        statusStyles[endorsement.status] || "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {endorsement.status}
                    </span>
                  </div>
                  {endorsement.note && (
                    <p className="mt-3 rounded-xl bg-[#FFFCFA] p-3 text-sm leading-6 text-slate-600">
                      {endorsement.note}
                    </p>
                  )}
                </article>
              ))
            )}
          </div>
        </section>

        <section className="rounded-[28px] border border-orange-100 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <BadgeCheck className="text-[#F97316]" size={22} />
            <h2 className="text-lg font-black text-slate-950">
              Submit endorsement
            </h2>
          </div>

          <form onSubmit={submitEndorsement} className="mt-5 space-y-4">
            <Field label="Candidate">
              <select
                value={form.candidateId}
                onChange={(event) => updateForm("candidateId", event.target.value)}
                required
                className="h-11 w-full rounded-xl border border-orange-100 px-3 text-sm outline-none focus:border-orange-300"
              >
                <option value="">Select an applicant</option>
                {eligibleCandidates.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.name} — applied for {candidate.appliedFor}
                  </option>
                ))}
              </select>
              <span className="mt-2 block text-xs leading-5 text-slate-500">
                Only candidates who applied to jobs you can manage are shown. Internal database IDs are handled automatically.
              </span>
              {!loading && eligibleCandidates.length === 0 ? (
                <span className="mt-2 block rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
                  No eligible applicants yet. An applicant must apply to one of your jobs before you can endorse their employment.
                </span>
              ) : null}
            </Field>
            <Field label="Company name">
              <input
                value={form.companyName}
                onChange={(event) => updateForm("companyName", event.target.value)}
                placeholder="Defaults to your company"
                className="h-11 w-full rounded-xl border border-orange-100 px-3 text-sm outline-none focus:border-orange-300"
              />
            </Field>
            <Field label="Role title">
              <input
                value={form.roleTitle}
                onChange={(event) => updateForm("roleTitle", event.target.value)}
                required
                placeholder="Commis Chef"
                className="h-11 w-full rounded-xl border border-orange-100 px-3 text-sm outline-none focus:border-orange-300"
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Start date">
                <input
                  type="date"
                  value={form.startDate}
                  onChange={(event) => updateForm("startDate", event.target.value)}
                  className="h-11 w-full rounded-xl border border-orange-100 px-3 text-sm outline-none focus:border-orange-300"
                />
              </Field>
              <Field label="End date">
                <input
                  type="date"
                  value={form.endDate}
                  onChange={(event) => updateForm("endDate", event.target.value)}
                  disabled={form.currentlyWorking}
                  className="h-11 w-full rounded-xl border border-orange-100 px-3 text-sm outline-none focus:border-orange-300 disabled:bg-gray-50"
                />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={form.currentlyWorking}
                onChange={(event) => updateForm("currentlyWorking", event.target.checked)}
                className="h-4 w-4 accent-[#F97316]"
              />
              Candidate is still working here
            </label>
            <Field label="Rating">
              <select
                value={form.rating}
                onChange={(event) => updateForm("rating", event.target.value)}
                className="h-11 w-full rounded-xl border border-orange-100 px-3 text-sm outline-none focus:border-orange-300"
              >
                {[0, 1, 2, 3, 4, 5].map((value) => (
                  <option key={value} value={value}>
                    {value || "No rating"}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Note">
              <textarea
                value={form.note}
                onChange={(event) => updateForm("note", event.target.value)}
                rows={4}
                placeholder="Short employment confirmation note"
                className="w-full rounded-xl border border-orange-100 px-3 py-3 text-sm outline-none focus:border-orange-300"
              />
            </Field>
            <button
              type="submit"
              disabled={saving || eligibleCandidates.length === 0}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F97316] px-4 py-3 text-sm font-black text-white hover:bg-orange-600 disabled:opacity-60"
            >
              <Send size={16} />
              {saving ? "Submitting..." : "Submit for review"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="text-sm font-bold text-slate-700">{label}</span>
      <span className="mt-1 block">{children}</span>
    </label>
  );
}
