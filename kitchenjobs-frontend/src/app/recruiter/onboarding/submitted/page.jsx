import { redirect } from "next/navigation";
import { CheckCircle2, Clock3, ShieldCheck } from "lucide-react";
import { getServerAuthUser } from "@/lib/serverAuth";
import OnboardingStepNav from "../OnboardingStepNav";
import LogoutButton from "./LogoutButton";

export const dynamic = "force-dynamic";

export default async function RecruiterOnboardingSubmittedPage() {
  const user = await getServerAuthUser();

  if (!user) redirect("/recruiter");
  if (user.role !== "recruiter") redirect("/");
  if (user.onboarding?.completed === true) redirect("/recruiter/dashboard");
  if (!user.onboarding?.verificationSubmitted) redirect("/recruiter/onboarding");

  return (
    <main className="grid min-h-[70vh] place-items-center bg-slate-50 px-4 py-12">
      <div className="mb-8 w-full">
        <OnboardingStepNav currentStep={4} />
      </div>
      <section className="w-full max-w-lg rounded-[28px] border border-orange-100 bg-white p-7 text-center shadow-sm">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-orange-50 px-4 py-2 text-xs font-black uppercase tracking-[0.14em] text-orange-600">
          <ShieldCheck size={15} />
          Final submission
        </div>
        <div className="mx-auto mt-6 grid h-20 w-20 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60">
          <CheckCircle2 size={38} />
        </div>
        <h1 className="mt-6 text-2xl font-black text-slate-950">
          Verification under process
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Your recruiter details have been submitted successfully. We will notify
          you once your account is verified and active.
        </p>
        <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-left text-sm text-amber-800">
          <div className="flex gap-2">
            <Clock3 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Most accounts are processed within 1 to 2 hours during working time. Until then, please login again later to check the status.</span>
          </div>
        </div>
        <div className="mt-6">
          <LogoutButton />
        </div>
      </section>
    </main>
  );
}
