import { redirect } from "next/navigation";
import { getServerAdminUser } from "@/lib/serverAuth";
import AdminRecruitersClient from "./page.client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Recruiter Verification | KitchenJobs Admin",
  description: "Review recruiter company verification requests",
};

export default async function AdminRecruitersPage() {
  const admin = await getServerAdminUser();

  if (!admin) {
    redirect("/kj-ops-access");
  }

  return <AdminRecruitersClient />;
}
