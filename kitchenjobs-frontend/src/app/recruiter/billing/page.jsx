"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  Crown,
  Database,
  Headphones,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  UsersRound,
  Zap,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import PricingCatalog from "@/lib/PricingCatalogAdmin";
import { clearRecruiterCart } from "@/lib/recruiterCart";
import PromotionReminder from "@/components/billing/PromotionReminder";

const jobPostingPlans = [
  {
    key: null,
    name: "Free",
    price: "₹0",
    note: "For trying KitchenJobs hiring.",
    activeJobs: "1",
    featuredJobs: "0",
    duration: "15 days · 2 reposts",
    tracking: "Yes",
    interviews: "No",
    analytics: "Basic",
    onlineInterviews: "No",
    endorsements: "No",
    customQuestions: "Default only",
    cta: "Current / Start Free",
  },
  {
    key: "starter",
    name: "Starter",
    price: "₹999",
    note: "For small teams hiring occasionally.",
    activeJobs: "5",
    featuredJobs: "1",
    duration: "30 days",
    tracking: "Yes",
    interviews: "Yes",
    analytics: "Basic",
    onlineInterviews: "3",
    endorsements: "No",
    customQuestions: "3 per job",
    cta: "Choose Starter",
  },
  {
    key: "growth",
    name: "Growth",
    price: "₹2,999",
    note: "Best for monthly hospitality hiring.",
    activeJobs: "20",
    featuredJobs: "5",
    duration: "45 days",
    tracking: "Yes",
    interviews: "Yes",
    analytics: "Advanced",
    onlineInterviews: "10",
    endorsements: "5",
    customQuestions: "5 per job",
    popular: true,
    cta: "Choose Growth",
  },
  {
    key: "professional",
    name: "Professional",
    price: "₹29,999",
    note: "For high-volume annual hiring.",
    activeJobs: "50",
    featuredJobs: "Unlimited",
    duration: "1 year",
    tracking: "Yes",
    interviews: "Yes",
    analytics: "Advanced",
    onlineInterviews: "Unlimited",
    endorsements: "20",
    customQuestions: "8 per job",
    premium: true,
    cta: "Choose Professional",
  },
];

const resumeDatabasePlans = [
  {
    name: "Starter",
    price: "₹2,500",
    databaseAccess: "Included",
    unlocks: "25",
    contactAccess: "Yes",
    atsScore: "No",
    aiMatch: "No",
  },
  {
    name: "Growth",
    price: "₹4,999",
    databaseAccess: "Included",
    unlocks: "200",
    contactAccess: "Yes",
    atsScore: "Yes",
    aiMatch: "Yes",
    popular: true,
  },
  {
    name: "Professional",
    price: "₹9,999",
    databaseAccess: "Included",
    unlocks: "Unlimited",
    contactAccess: "Yes",
    atsScore: "Yes",
    aiMatch: "Yes",
  },
];

const matchingPlans = [
  {
    name: "Match Basic",
    price: "₹1,500",
    atsScoring: "100/mo",
    resumeSummary: "No",
    ranking: "No",
    skillGap: "No",
    insights: "No",
  },
  {
    name: "Match Pro",
    price: "₹2,999",
    atsScoring: "1,000/mo",
    resumeSummary: "Yes",
    ranking: "Yes",
    skillGap: "Yes",
    insights: "No",
    popular: true,
  },
  {
    name: "Enterprise Match",
    price: "Custom",
    atsScoring: "Unlimited",
    resumeSummary: "Yes",
    ranking: "Yes",
    skillGap: "Yes",
    insights: "Yes",
  },
];

const enterpriseFeatures = [
  "Dedicated Account Manager",
  "Custom Integrations",
  "API Access",
  "Multi-location Hiring",
  "Custom Branding",
  "Priority Support",
  "Bulk Hiring Campaigns",
  "SLA Support",
  "Team Member Access",
  "Branch-wise Reports",
  "Bulk Job Import",
  "Custom Approval Workflow",
];

const usageCards = [
  { key: "availableJobCredits", label: "Job credits left", icon: BriefcaseBusiness },
  { key: "featuredJobCredits", label: "Featured credits", icon: Crown },
  { key: "candidateUnlocks", label: "Candidate unlocks", icon: UsersRound },
  { key: "resumeSearchCredits", label: "Database access", icon: Database, display: (value) => Number(value || 0) > 0 ? "Active" : "Not included" },
  { key: "interviewCredits", label: "Interview credits", icon: BadgeCheck },
  { key: "aiCredits", label: "Match credits", icon: Sparkles },
  { key: "endorsementCredits", label: "Endorsements", icon: ShieldCheck },
];

const getPlanName = (plan) => {
  if (!plan) return "Free";
  if (typeof plan === "string") return plan;
  return plan.name || "Free";
};

const getJobCredits = (plan) => {
  if (!plan || typeof plan !== "object") return 0;
  return Number(plan.availableJobCredits ?? 0);
};

function PlanFeature({ children, dark = false }) {
  return <div className={`text-sm ${dark ? "text-white/85" : "text-gray-600"}`}>{children}</div>;
}

function Pill({ children }) {
  return <span className="text-xs font-bold text-orange-600">{children}</span>;
}

const formatRupees = (amount) =>
  `₹${Math.round(Number(amount || 0) / 100).toLocaleString("en-IN")}`;

export default function RecruiterBillingPage() {
  const [dashboard, setDashboard] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [transactionActionId, setTransactionActionId] = useState("");

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError("");
      Promise.all([
        apiFetch("/recruiter/dashboard"),
        apiFetch("/recruiter/billing/transactions"),
      ])
        .then(async (response) => {
          const [dashboardResponse, transactionsResponse] = response;
          const dashboardResult = await dashboardResponse.json().catch(() => ({}));
          const transactionsResult = await transactionsResponse.json().catch(() => ({}));

          if (!dashboardResponse.ok) {
            throw new Error(dashboardResult.message || "Unable to load billing details.");
          }

          if (!transactionsResponse.ok) {
            throw new Error(
              transactionsResult.message || "Unable to load billing transactions."
            );
          }

          return {
            dashboard: dashboardResult.data || null,
            transactions: transactionsResult.data?.transactions || [],
          };
        })
        .then((data) => {
          if (!active) return;
          setDashboard(data.dashboard);
          setTransactions(data.transactions);
        })
        .catch((requestError) => {
          if (active) setError(requestError.message || "Unable to load billing details.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const searchParams = new URLSearchParams(window.location.search);
    const sessionId = searchParams.get("session_id") || searchParams.get("order_id");
    const payment = searchParams.get("payment");

    if (payment && payment !== "success") {
      const timer = window.setTimeout(() => {
        setError(
          payment === "cancelled"
            ? "Payment was cancelled. Your plan was not changed."
            : "Payment could not be completed. Please try again."
        );
      }, 0);
      return () => window.clearTimeout(timer);
    }

    if (!sessionId || payment !== "success") return;

    let active = true;

    apiFetch("/recruiter/billing/confirm", {
      method: "POST",
      body: JSON.stringify({ sessionId }),
    })
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result.message || "Unable to confirm your payment.");
        }
        return result;
      })
      .then((result) => {
        if (!active) return;
        clearRecruiterCart();
        setSuccessMessage(result.message || "Recruiter plan activated successfully.");
        return Promise.all([
          apiFetch("/recruiter/dashboard"),
          apiFetch("/recruiter/billing/transactions"),
        ]);
      })
      .then(async (responses) => {
        if (!active || !responses) return;
        const [dashboardResponse, transactionsResponse] = responses;
        const dashboardResult = await dashboardResponse.json().catch(() => ({}));
        const transactionsResult = await transactionsResponse.json().catch(() => ({}));

        if (dashboardResponse.ok) setDashboard(dashboardResult.data || null);
        if (transactionsResponse.ok) {
          setTransactions(transactionsResult.data?.transactions || []);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message || "Unable to confirm your payment.");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const recruiter = dashboard?.recruiter || {};
  const currentPlanName = getPlanName(recruiter.plan);
  const availableJobCredits = getJobCredits(recruiter.plan);

  const usage = useMemo(
    () => ({
      availableJobCredits,
      featuredJobCredits: recruiter.plan?.featuredJobCredits ?? 0,
      candidateUnlocks: recruiter.plan?.candidateUnlocks ?? 0,
      resumeSearchCredits: recruiter.plan?.resumeSearchCredits ?? 0,
      interviewCredits: recruiter.plan?.interviewCredits ?? 0,
      aiCredits: recruiter.plan?.aiCredits ?? 0,
      endorsementCredits: recruiter.plan?.endorsementCredits ?? 0,
    }),
    [availableJobCredits, recruiter.plan]
  );
  const checkoutPlanKey = "";
  const handlePlanCheckout = () => {};

  const downloadInvoice = async (transaction) => {
    if (!transaction?.id) return;
    setTransactionActionId(`invoice-${transaction.id}`);
    setError("");

    try {
      const response = await apiFetch(`/recruiter/billing/invoices/${transaction.id}?format=pdf`);
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.message || "Unable to download invoice.");
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${transaction.invoice?.number || "KitchenJobs-invoice"}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(requestError.message || "Unable to download invoice.");
    } finally {
      setTransactionActionId("");
    }
  };

  const requestRefund = async (transaction) => {
    if (!transaction?.id) return;
    const reason = window.prompt("Reason for refund request?");
    if (reason === null) return;

    setTransactionActionId(`refund-${transaction.id}`);
    setError("");
    setSuccessMessage("");

    try {
      const response = await apiFetch(`/recruiter/billing/transactions/${transaction.id}/refund`, {
        method: "POST",
        body: JSON.stringify({ reason }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to request refund.");

      setSuccessMessage(result.message || "Refund request submitted.");
      setTransactions((items) =>
        items.map((item) =>
          item.id === transaction.id ? result.data?.transaction || item : item
        )
      );
    } catch (requestError) {
      setError(requestError.message || "Unable to request refund.");
    } finally {
      setTransactionActionId("");
    }
  };

  return (
    <div className="space-y-8">
      <PromotionReminder accountType="recruiter" />
      <section className="overflow-hidden rounded-[28px] border border-orange-100 bg-white shadow-sm">
        <div className="grid min-w-0 gap-6 bg-gradient-to-br from-orange-50 via-white to-white p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)]">
          <div>
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#F97316] text-white shadow-lg shadow-orange-200">
                <ReceiptText size={24} />
              </span>
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-[#F97316]">
                  Recruiter Billing
                </p>
                <h1 className="text-2xl font-semibold text-gray-900">
                  Plans, Credits & Add-ons
                </h1>
              </div>
            </div>

            <p className="mt-4 max-w-3xl text-sm leading-6 text-gray-600">
              Choose separate plans for job posting, resume database access, and rules-based automated matching.
              This keeps KitchenJobs scalable and lets recruiters buy only what they need.
            </p>

            {error && (
              <div className="mt-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            {successMessage && (
              <div className="mt-5 rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm text-green-700">
                {successMessage}
              </div>
            )}

            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {usageCards.map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.key} className="rounded-2xl border border-orange-100 bg-white p-4">
                    <Icon size={20} className="text-[#F97316]" />
                    <p className="mt-3 text-sm text-gray-500">{card.label}</p>
                    <p className="mt-2 text-2xl font-semibold text-gray-900">
                      {loading ? "..." : card.display ? card.display(usage[card.key]) : usage[card.key]}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-[24px] border border-orange-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-gray-500">Current job plan</p>
                <h2 className="mt-1 text-2xl font-semibold text-gray-900">
                  {loading ? "Loading..." : currentPlanName}
                </h2>
              </div>
              <Pill>{availableJobCredits} credits</Pill>
            </div>

            <div className="mt-5 rounded-2xl bg-[#FFFCFA] p-4">
              <p className="text-sm font-semibold text-gray-900">
                Plan governance
              </p>
              <p className="mt-2 text-sm leading-6 text-gray-600">
                 Job credits, featured jobs, automated matching,
                interview credits, and endorsement credits are now enforced from
                your active plan.
              </p>
              {recruiter.plan?.cancellation?.status === "cancelled" && (
                <p className="mt-3 rounded-xl bg-orange-50 px-3 py-2 text-xs font-semibold text-[#F97316]">
                  Plan end confirmed. Access remains active until the displayed expiry date.
                </p>
              )}
              <p className="mt-3 text-xs leading-5 text-gray-500">
                Recruiter plans are prepaid one-time purchases and do not renew automatically.
                No future payment is taken unless you make another purchase.
              </p>
            </div>

            <div className="mt-5 grid gap-3">
              <Link
                href="/contact-sales"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 hover:bg-orange-600"
              >
                <Headphones size={18} />
                Contact sales
              </Link>
              <Link
                href="#job-posting-plans"
                className="inline-flex items-center justify-center rounded-xl border border-orange-200 px-5 py-3 text-sm font-semibold text-[#F97316] hover:bg-orange-50"
              >
                Compare plans
              </Link>
            </div>
          </div>
        </div>
      </section>

      {false ? <>
      <section id="job-posting-plans" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-[#F97316]">
              Job Posting Plans
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-gray-900">
              Post jobs, manage applications, and schedule interviews
            </h2>
          </div>
          <Pill>Core recruiter product</Pill>
        </div>

        <div className="grid gap-5 xl:grid-cols-4">
          {jobPostingPlans.map((plan) => {
            const dark = plan.premium;
            return (
              <div
                key={plan.name}
                className={`relative rounded-[24px] border p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-xl ${
                  dark
                    ? "border-gray-900 bg-gray-950 text-white"
                    : plan.popular
                      ? "border-[#F97316] bg-gradient-to-b from-orange-50 to-white"
                      : "border-orange-100 bg-white"
                }`}
              >
                {plan.popular && (
                  <span className="absolute right-4 top-4 rounded-full bg-[#F97316] px-3 py-1 text-xs font-bold text-white">
                    Best value
                  </span>
                )}
                {dark && (
                  <span className="absolute right-4 top-4 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-orange-200">
                    Annual
                  </span>
                )}

                <div
                  className={`grid h-12 w-12 place-items-center rounded-2xl ${
                    dark ? "bg-white/10 text-orange-200" : "bg-orange-50 text-[#F97316]"
                  }`}
                >
                  {plan.premium ? <Crown size={22} /> : <BriefcaseBusiness size={22} />}
                </div>

                <h3 className={`mt-5 text-xl font-semibold ${dark ? "text-white" : "text-gray-900"}`}>
                  {plan.name}
                </h3>
                <p className={`mt-2 text-sm leading-6 ${dark ? "text-gray-300" : "text-gray-500"}`}>
                  {plan.note}
                </p>

                <p className={`mt-5 text-4xl font-semibold ${dark ? "text-white" : "text-gray-900"}`}>
                  {plan.price}
                </p>

                <div className={`mt-5 h-px ${dark ? "bg-white/10" : "bg-orange-100"}`} />

                <div className="mt-5 space-y-3">
                  <PlanFeature dark={dark}>Active jobs: {plan.activeJobs}</PlanFeature>
                  <PlanFeature dark={dark}>Featured jobs: {plan.featuredJobs}</PlanFeature>
                  <PlanFeature dark={dark}>Job duration: {plan.duration}</PlanFeature>
                  <PlanFeature dark={dark}>Application tracking: {plan.tracking}</PlanFeature>
                  <PlanFeature dark={dark}>Interview scheduling: {plan.interviews}</PlanFeature>
                  <PlanFeature dark={dark}>Analytics: {plan.analytics}</PlanFeature>
                  <PlanFeature dark={dark}>Online interviews: {plan.onlineInterviews}</PlanFeature>
                  <PlanFeature dark={dark}>Custom screening questions: {plan.customQuestions}</PlanFeature>
                  <PlanFeature dark={dark}>Endorsements: {plan.endorsements}</PlanFeature>
                </div>

                <button
                  type="button"
                  onClick={() => handlePlanCheckout(plan)}
                  disabled={!plan.key || checkoutPlanKey === plan.key}
                  className={`mt-7 w-full rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    dark
                      ? "bg-white text-gray-950 hover:bg-orange-50"
                      : "bg-[#F97316] text-white shadow-lg shadow-orange-200 hover:bg-orange-600"
                  }`}
                >
                  {checkoutPlanKey === plan.key ? "Starting checkout..." : plan.cta}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <PlanTable
          icon={Database}
          eyebrow="Resume Database Access"
          title="Discover candidates and unlock contact details"
          plans={resumeDatabasePlans}
          rows={[
            ["Candidate Search", "databaseAccess"],
            ["Candidate Unlocks", "unlocks"],
            ["Contact Access", "contactAccess"],
            ["Match Score", "atsScore"],
            ["Automated Candidate Match", "aiMatch"],
          ]}
        />

        <PlanTable
          icon={Sparkles}
          eyebrow="Automated Matching Add-ons"
          title="Rules-based screening and ranking"
          plans={matchingPlans}
          rows={[
            ["Candidate Scoring", "atsScoring"],
            ["Resume Match Summary", "resumeSummary"],
            ["Rules-based Candidate Ranking", "ranking"],
            ["Skill Gap Analysis", "skillGap"],
            ["Hiring Insights", "insights"],
          ]}
        />
      </section>
      </> : <PricingCatalog authenticated currentPlan={currentPlanName} currentPlanCycle={recruiter.plan?.billingCycle || ""} />}

      <section className="overflow-hidden rounded-[28px] border border-gray-900 bg-gray-950 text-white shadow-xl">
        <div className="grid min-w-0 gap-8 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,420px)]">
          <div>
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-orange-200">
                <Building2 size={24} />
              </span>
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-orange-200">
                  Enterprise Hiring
                </p>
                <h2 className="text-2xl font-semibold">For chains, groups and bulk hiring</h2>
              </div>
            </div>
            <p className="mt-4 max-w-3xl text-sm leading-6 text-gray-300">
              Enterprise plans are custom because multi-location hiring, integrations,
              branding, API access and campaigns need a tailored setup.
            </p>
            <Link
              href="/contact-sales"
              className="mt-6 inline-flex rounded-xl bg-white px-5 py-3 text-sm font-semibold text-gray-950 hover:bg-orange-50"
            >
              Contact sales for Enterprise
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {enterpriseFeatures.map((feature) => (
              <div key={feature} className="flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-3 text-sm">
                <BadgeCheck size={16} className="text-orange-200" />
                {feature}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(320px,380px)]">
        <div className="rounded-[24px] border border-orange-100 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <ShieldCheck className="text-[#F97316]" size={24} />
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Next flow after this page
              </h2>
              <p className="text-sm text-gray-500">
                Your active plan controls every premium recruiter action.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {[
              ["1", "Featured jobs", "Feature active jobs only when featured credits are available."],
              ["2", "Talent Pool", "Temporarily unavailable while we resolve a technical issue."],
              ["3", "Automated matching", "Deterministic ranking and screening consume match credits."],
              ["4", "Billing controls", "Invoices and eligible refund requests are tracked."],
            ].map(([step, title, desc]) => (
              <div key={step} className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[#F97316] text-sm font-bold text-white">
                  {step}
                </span>
                <h3 className="mt-3 font-semibold text-gray-900">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-gray-500">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[24px] border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-white p-6 shadow-sm">
          <BarChart3 className="text-[#F97316]" size={24} />
          <h2 className="mt-4 text-lg font-semibold text-gray-900">
            Billing history
          </h2>
          <p className="mt-2 text-sm leading-6 text-gray-600">
            Your latest recruiter payments and plan changes appear here.
          </p>
          <div className="mt-5 rounded-2xl border border-dashed border-orange-200 bg-white/70 p-4 text-sm text-gray-500">
            {transactions.length === 0 ? (
              "No billing transactions yet."
            ) : (
              <div className="space-y-3">
                {transactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="flex items-start justify-between gap-4 border-b border-orange-100 pb-3 last:border-0 last:pb-0"
                  >
                    <div>
                      <p className="font-semibold text-gray-800">
                        {transaction.planName}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => downloadInvoice(transaction)}
                          disabled={transactionActionId === `invoice-${transaction.id}`}
                          className="rounded-lg border border-orange-200 px-3 py-1.5 text-xs font-semibold text-[#F97316] hover:bg-orange-50 disabled:opacity-60"
                        >
                          {transactionActionId === `invoice-${transaction.id}`
                            ? "Preparing..."
                            : "Invoice"}
                        </button>
                        {transaction.refundEligible && (
                          <button
                            type="button"
                            onClick={() => requestRefund(transaction)}
                            disabled={transactionActionId === `refund-${transaction.id}`}
                            className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                          >
                            {transactionActionId === `refund-${transaction.id}`
                              ? "Submitting..."
                              : "Request refund"}
                          </button>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-gray-500">
                        {transaction.provider} · {transaction.status}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-800">
                        ₹{Math.round(Number(transaction.amount || 0) / 100).toLocaleString("en-IN")}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {transaction.paidAt || transaction.createdAt
                          ? new Date(transaction.paidAt || transaction.createdAt).toLocaleDateString("en-IN")
                          : "Pending"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function PlanTable({ icon: Icon, eyebrow, title, plans, rows }) {
  return (
    <section className="rounded-[28px] border border-orange-100 bg-white p-6 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-orange-50 text-[#F97316]">
          <Icon size={22} />
        </span>
        <div>
          <p className="text-sm font-bold uppercase tracking-wide text-[#F97316]">
            {eyebrow}
          </p>
          <h2 className="mt-1 text-xl font-semibold text-gray-900">{title}</h2>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:hidden">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-gray-900">{plan.name}</h3>
                <p className="mt-1 text-2xl font-semibold text-gray-900">
                  {plan.price}
                </p>
              </div>
              {plan.popular && <Pill>Popular</Pill>}
            </div>

            <div className="mt-4 space-y-3">
              {rows.map(([label, key]) => (
                <div
                  key={`${plan.name}-${key}`}
                  className="flex items-start justify-between gap-4 text-sm"
                >
                  <span className="text-gray-500">{label}</span>
                  <span className="text-right font-semibold text-gray-800">
                    {plan[key]}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              className={`mt-5 w-full rounded-xl px-4 py-3 text-sm font-semibold transition ${
                plan.popular
                  ? "bg-[#F97316] text-white shadow-lg shadow-orange-200 hover:bg-orange-600"
                  : "border border-orange-200 text-[#F97316] hover:bg-orange-50"
              }`}
            >
              {plan.price === "Custom" ? "Contact sales" : `Choose ${plan.name}`}
            </button>
          </div>
        ))}
      </div>

      <div className="mt-6 hidden overflow-x-auto md:block">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead>
            <tr className="border-b border-orange-100 text-gray-500">
              <th className="py-3 pr-4">Feature</th>
              {plans.map((plan) => (
                <th key={plan.name} className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {plan.name}
                    {plan.popular && <Pill>Popular</Pill>}
                  </div>
                  <p className="mt-1 text-lg font-semibold text-gray-900">
                    {plan.price}
                  </p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-orange-50">
            {rows.map(([label, key]) => (
              <tr key={key}>
                <td className="py-4 pr-4 font-medium text-gray-700">{label}</td>
                {plans.map((plan) => (
                  <td key={`${plan.name}-${key}`} className="px-4 py-4 text-gray-600">
                    {plan[key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 hidden gap-3 sm:grid-cols-3 md:grid">
        {plans.map((plan) => (
          <button
            type="button"
            key={plan.name}
            className={`rounded-xl px-4 py-3 text-sm font-semibold transition ${
              plan.popular
                ? "bg-[#F97316] text-white shadow-lg shadow-orange-200 hover:bg-orange-600"
                : "border border-orange-200 text-[#F97316] hover:bg-orange-50"
            }`}
          >
            {plan.price === "Custom" ? "Contact sales" : `Choose ${plan.name}`}
          </button>
        ))}
      </div>
    </section>
  );
}
