import { redirect } from "next/navigation";
import { getServerAuthUser } from "@/lib/serverAuth";
import RecruiterDashboardShell from "@/components/recruiters/RecruiterDashboardShell";

export default async function RecruiterProtectedShell({ children, entitlement }) {
  const user = await getServerAuthUser();

  if (!user) redirect("/recruiter");
  if (user.role !== "recruiter") redirect("/candidate/dashboard");
  if (user.onboarding?.verificationSubmitted && user.onboarding?.completed !== true) {
    redirect("/recruiter/onboarding/submitted");
  }
  if (user.onboarding?.completed !== true) redirect("/recruiter/onboarding");

  const plan = user.recruiterContext?.plan || {};
  const planName = String(plan.name || "Free").trim().toLowerCase();
  const hasPaidPlan = planName !== "" && planName !== "free";
  const hasEntitlement = {
    interviews: hasPaidPlan || Number(plan.interviewCredits || 0) > 0,
    database:
      hasPaidPlan ||
      Number(plan.resumeSearchCredits || 0) > 0 ||
      Number(plan.candidateUnlocks || 0) > 0,
    endorsements:
      ["growth", "professional", "enterprise"].includes(planName) ||
      Number(plan.endorsementCredits || 0) > 0,
  };
  if (entitlement && !hasEntitlement[entitlement]) {
    redirect("/recruiter/billing");
  }

  return <RecruiterDashboardShell>{children}</RecruiterDashboardShell>;
}
