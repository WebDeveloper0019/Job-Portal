import { redirect } from "next/navigation";
import { getServerAuthUser } from "@/lib/serverAuth";
import RecruiterOnboardingDetailsForm from "./RecruiterOnboardingDetailsForm";

export const dynamic = "force-dynamic";

export default async function RecruiterOnboardingPage() {
  const user = await getServerAuthUser();

  if (!user) redirect("/recruiter");
  if (user.role !== "recruiter") redirect("/");

  const onboarding = user.onboarding || {};

  if (!onboarding.hiringModeSelected) {
    redirect("/recruiter/onboarding/hiring-mode");
  }

  if (onboarding.verificationSubmitted) {
    redirect("/recruiter/onboarding/submitted");
  }

  return <RecruiterOnboardingDetailsForm />;
}
