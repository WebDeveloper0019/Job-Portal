"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Check, Loader2, Store, Users } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import OnboardingStepNav from "../OnboardingStepNav";

const hiringModes = [
  {
    value: "own_business",
    title: "Hire for my own business",
    description: "Best for shops, cafés, restaurants and individual recruiters.",
    details: "A focused workspace for posting opportunities and managing applicants directly.",
    icon: Store,
  },
  {
    value: "company_team",
    title: "Hire with a company team",
    description: "Best for multiple recruiters, departments or outlets.",
    details: "Enables company roles, team collaboration, shared controls and outlet management.",
    icon: Users,
  },
  {
    value: "client_hiring",
    title: "Hire for client businesses",
    description: "For verified recruitment agencies.",
    details: "Agency access stays restricted until your business verification is approved.",
    icon: Building2,
  },
];

export default function RecruiterHiringModePage() {
  const router = useRouter();
  const [selection, setSelection] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const continueOnboarding = async (nextSelection) => {
    const selectedMode =
      typeof nextSelection === "string" ? nextSelection : selection;

    if (!selectedMode || saving) {
      if (!selectedMode) setError("Choose how you will use KitchenJobs to continue.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const response = await apiFetch("/recruiter/onboarding/hiring-mode", {
        method: "PATCH",
        body: JSON.stringify({ hiringUseCase: selectedMode }),
      });
      await readApiJson(response, "Unable to save your hiring setup.");
      router.replace("/recruiter/onboarding");
      router.refresh();
    } catch (requestError) {
      setError(
        requestError.fieldErrors?.hiringUseCase ||
          requestError.message ||
          "Unable to save your hiring setup."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <div className="mb-8">
        <OnboardingStepNav
          currentStep={1}
          disabled={saving}
          onCompanyDetails={() => continueOnboarding()}
        />
      </div>
      <section className="overflow-hidden rounded-[32px] border border-orange-100 bg-white shadow-sm">
        <div className="border-b border-orange-100 bg-gradient-to-br from-orange-50 via-white to-white px-6 py-8 text-center sm:px-10">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-orange-600">Recruiter setup · Step 1 of 3</p>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950">How will you use KitchenJobs?</h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-600">
            Choose the setup that matches your hiring. We will keep the workspace focused and show relevant tools only.
          </p>
        </div>

        <div className="p-5 sm:p-8">
          <div role="radiogroup" aria-label="Hiring setup" className="grid gap-4 lg:grid-cols-3">
            {hiringModes.map((mode) => {
              const Icon = mode.icon;
              const selected = selection === mode.value;
              return (
                <button
                  key={mode.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setSelection(mode.value);
                    setError("");
                    continueOnboarding(mode.value);
                  }}
                  className={`relative rounded-2xl border p-5 text-left transition focus:outline-none focus:ring-4 focus:ring-orange-100 ${
                    selected
                      ? "border-orange-500 bg-orange-50 shadow-sm"
                      : "border-slate-200 bg-white hover:border-orange-200 hover:bg-orange-50/40"
                  }`}
                >
                  <span className={`grid h-12 w-12 place-items-center rounded-xl ${selected ? "bg-orange-500 text-white" : "bg-orange-50 text-orange-600"}`}>
                    <Icon size={22} />
                  </span>
                  {selected ? <span className="absolute right-4 top-4 grid h-6 w-6 place-items-center rounded-full bg-orange-500 text-white"><Check size={15} /></span> : null}
                  <span className="mt-5 block text-lg font-black text-slate-950">{mode.title}</span>
                  <span className="mt-2 block text-sm font-semibold leading-6 text-slate-700">{mode.description}</span>
                  <span className="mt-2 block text-xs leading-5 text-slate-500">{mode.details}</span>
                </button>
              );
            })}
          </div>

          {error ? <p role="alert" className="mt-4 text-center text-sm font-bold text-red-600">{error}</p> : null}

          <div className="mt-7 flex justify-center">
            <button
              type="button"
              onClick={continueOnboarding}
              disabled={saving}
              className="inline-flex min-w-48 items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-black text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? <Loader2 size={18} className="animate-spin" /> : null}
              {saving ? "Saving setup..." : "Continue to onboarding"}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
