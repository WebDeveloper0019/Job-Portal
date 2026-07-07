import { redirect } from "next/navigation";

export default function AdminDocumentVerificationRedirectPage() {
  redirect("/admin/users/recruiters");
}
