import { redirect } from "next/navigation";
import RecruiterDashboardShell from "@/components/recruiters/RecruiterDashboardShell";
import { getServerAuthUser } from "@/lib/serverAuth";

export default async function RecruiterJobsLayout({ children }) {
  const user = await getServerAuthUser();

  if (!user) redirect("/recruiter");
  if (user.role !== "recruiter") redirect("/candidate/dashboard");
  if (user.onboarding?.completed !== true) redirect("/recruiter/onboarding");

  return <RecruiterDashboardShell>{children}</RecruiterDashboardShell>;
}
