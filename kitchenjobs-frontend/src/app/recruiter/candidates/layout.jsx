import RecruiterProtectedShell from "@/components/recruiters/RecruiterProtectedShell";

export default function RecruiterCandidatesLayout({ children }) {
  return <RecruiterProtectedShell>{children}</RecruiterProtectedShell>;
}
