import { redirect } from "next/navigation";

export default function AdminRecruiterVerificationRedirectPage() {
  redirect("/admin/users/recruiters");
}
