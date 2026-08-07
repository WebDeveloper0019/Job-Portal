import { redirect } from "next/navigation";
import AuthBootstrap from "@/components/auth/AuthBootstrap";
import RecruiterDashboardShell from "@/components/recruiters/RecruiterDashboardShell";
import { getServerAuthUser } from "@/lib/serverAuth";

export default async function RecruiterDashboardLayout({ children }) {
  const user = await getServerAuthUser();

  if (!user) redirect("/recruiter");
  if (user.role !== "recruiter") redirect("/candidate/dashboard");
  if (user.onboarding?.completed !== true) redirect("/recruiter/onboarding");

  return (
    <AuthBootstrap user={user}>
      <RecruiterDashboardShell>{children}</RecruiterDashboardShell>
    </AuthBootstrap>
  );
}
