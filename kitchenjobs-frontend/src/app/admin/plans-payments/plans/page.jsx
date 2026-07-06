"use client";

import { useEffect, useState } from "react";
import { BriefcaseBusiness, CreditCard, Loader2, Star, Users } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatCurrency = (amount = 0) => `₹${new Intl.NumberFormat("en-IN").format(Number(amount || 0) / 100)}`;
const formatValue = (value) => (value === "unlimited" ? "Unlimited" : value);

export default function AdminPlansPage() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await apiFetch("/admin/plans");
        const result = await readApiJson(response, "Unable to load plans.");
        setPlans(result.data?.plans || []);
      } catch (requestError) {
        setError(requestError.message || "Unable to load plans.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Plans & Payments</p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">Recruiter Plans</h1>
        <p className="mt-2 max-w-2xl text-sm text-gray-500">
          Live recruiter plan catalog from backend entitlements and CCAvenue billing configuration.
        </p>
      </div>

      {loading ? <div className="rounded-2xl bg-white p-8 text-center"><Loader2 className="mx-auto h-7 w-7 animate-spin text-orange-600" /></div> : null}
      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {!loading && plans.map((plan) => (
          <div key={plan.key} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-gray-900">{plan.name}</h2>
                <p className="mt-1 text-sm text-gray-500">{plan.onlineCheckout ? "Online checkout enabled" : "Manual/custom plan"}</p>
              </div>
              <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-black text-orange-700">
                {plan.price ? formatCurrency(plan.price) : plan.key === "enterprise" ? "Custom" : "Free"}
              </span>
            </div>

            <div className="mt-5 grid gap-3 text-sm text-gray-700">
              <p className="flex items-center gap-2"><BriefcaseBusiness size={15} className="text-orange-600" /> Active jobs: <span className="font-black">{formatValue(plan.activeJobLimit)}</span></p>
              <p className="flex items-center gap-2"><Star size={15} className="text-orange-600" /> Featured jobs: <span className="font-black">{formatValue(plan.featuredJobCredits)}</span></p>
              <p className="flex items-center gap-2"><Users size={15} className="text-orange-600" /> Candidate unlocks: <span className="font-black">{formatValue(plan.candidateUnlocks)}</span></p>
              <p className="flex items-center gap-2"><CreditCard size={15} className="text-orange-600" /> Purchases: <span className="font-black">{plan.stats?.transactions || 0}</span></p>
            </div>

            <div className="mt-5 rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
              Duration: <span className="font-black text-gray-900">{formatValue(plan.jobDurationDays)} days</span> · Analytics: <span className="font-black text-gray-900">{plan.analyticsLevel}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
