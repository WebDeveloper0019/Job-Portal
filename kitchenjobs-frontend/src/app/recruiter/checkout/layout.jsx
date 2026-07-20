import RecruiterProtectedShell from "@/components/recruiters/RecruiterProtectedShell";

export default function RecruiterCheckoutLayout({ children }) {
  return <RecruiterProtectedShell>{children}</RecruiterProtectedShell>;
}
