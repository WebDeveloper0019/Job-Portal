import RecruiterProtectedShell from "@/components/recruiters/RecruiterProtectedShell";

export default function RecruiterEndorsementsLayout({ children }) {
  return <RecruiterProtectedShell entitlement="endorsements">{children}</RecruiterProtectedShell>;
}
