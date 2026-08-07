import RecruiterProtectedShell from "@/components/recruiters/RecruiterProtectedShell";

export default function RecruiterInterviewsLayout({ children }) {
  return <RecruiterProtectedShell entitlement="interviews">{children}</RecruiterProtectedShell>;
}
