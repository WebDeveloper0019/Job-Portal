import RecruiterProtectedShell from "@/components/recruiters/RecruiterProtectedShell";

export default function RecruiterCompanyLayout({ children }) {
  return <RecruiterProtectedShell>{children}</RecruiterProtectedShell>;
}
