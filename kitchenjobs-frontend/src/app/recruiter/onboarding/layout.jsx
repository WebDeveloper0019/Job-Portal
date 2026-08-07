import { redirect } from "next/navigation";
import { getServerAuthUser } from "@/lib/serverAuth";

export default async function RecruiterOnboardingLayout({ children }) {
  const user = await getServerAuthUser();
  if (!user) redirect("/recruiter");
  if (user.role !== "recruiter") redirect("/candidate/dashboard");
  if (user.onboarding?.completed === true) redirect("/recruiter/dashboard");
  return children;
}
