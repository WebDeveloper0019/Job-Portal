import { redirect } from "next/navigation";

export default function AdminRecruiterVerificationRedirectPage() {
  redirect("/kj-ops-console/users/recruiters");
}
