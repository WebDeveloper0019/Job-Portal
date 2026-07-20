import { redirect } from "next/navigation";
import { getServerAdminUser } from "@/lib/serverAuth";
import AdminDashboardClient from "./AdminDashboardClient";
import { adminCanAccess, getAdminHomePath } from "@/lib/adminAccess";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Dashboard | KitchenJobs",
  description: "Secure KitchenJobs admin dashboard",
};

export default async function AdminDashboardPage() {
  const admin = await getServerAdminUser();

  if (!admin) {
    redirect("/kj-ops-access");
  }

  if (!adminCanAccess(admin, "reports")) {
    redirect(getAdminHomePath(admin));
  }

  return <AdminDashboardClient />;
}
