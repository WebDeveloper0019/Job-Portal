import { redirect } from "next/navigation";
import AuthBootstrap from "@/components/auth/AuthBootstrap";
import RecruiterDashboardShell from "@/components/recruiters/RecruiterDashboardShell";
import { getServerAuthUser } from "@/lib/serverAuth";

export default async function RecruiterDashboardLayout({ children }) {
  const user = await getServerAuthUser();

  if (!user) redirect("/recruiter");
  if (user.role !== "recruiter") redirect("/candidate/dashboard");

  return (
    <AuthBootstrap user={user}>
      <RecruiterDashboardShell>{children}</RecruiterDashboardShell>
    </AuthBootstrap>
  );
}
