import { redirect } from "next/navigation";
import { getServerAuthUser } from "@/lib/serverAuth";
import RecruiterDashboardShell from "@/components/recruiters/RecruiterDashboardShell";

export default async function RecruiterProtectedShell({ children }) {
  const user = await getServerAuthUser();

  if (!user) redirect("/recruiter");
  if (user.role !== "recruiter") redirect("/candidate/dashboard");

  return <RecruiterDashboardShell>{children}</RecruiterDashboardShell>;
}
