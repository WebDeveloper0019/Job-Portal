import RecruiterProtectedShell from "@/components/recruiters/RecruiterProtectedShell";

export default function RecruiterMessagesLayout({ children }) {
  return <RecruiterProtectedShell>{children}</RecruiterProtectedShell>;
}
