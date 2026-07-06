import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { getServerAdminUser } from "@/lib/serverAuth";

export default async function AdminLayout({ children }) {
  const admin = await getServerAdminUser();

  if (!admin) {
    redirect("/admin-login");
  }

  return <AdminShell>{children}</AdminShell>;
}
