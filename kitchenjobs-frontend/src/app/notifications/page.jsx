import { redirect } from "next/navigation";
import { getServerAuthUser } from "@/lib/serverAuth";

export default async function NotificationsRedirectPage() {
  const user = await getServerAuthUser();

  if (!user) redirect("/login");

  if (user.role === "recruiter") {
    redirect("/recruiter/notifications");
  }

  if (user.role === "candidate") {
    redirect("/candidate/notifications");
  }

  redirect("/");
}
