import { redirect } from "next/navigation";

export default function AdminDemoRedirectPage() {
  redirect("/admin/dashboard");
}
