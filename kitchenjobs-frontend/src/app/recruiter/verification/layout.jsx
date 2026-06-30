import { redirect } from "next/navigation";
import RecruiterDashboardShell from "@/components/recruiters/RecruiterDashboardShell";
import { getServerAuthUser } from "@/lib/serverAuth";

export default async function RecruiterVerificationLayout({ children }) {
  const user = await getServerAuthUser();

  if (!user) redirect("/recruiter");
  if (user.role !== "recruiter") redirect("/candidate/dashboard");

  return <RecruiterDashboardShell>{children}</RecruiterDashboardShell>;
}
