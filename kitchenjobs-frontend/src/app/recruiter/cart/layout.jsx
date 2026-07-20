import RecruiterProtectedShell from "@/components/recruiters/RecruiterProtectedShell";

export default function RecruiterCartLayout({ children }) {
  return <RecruiterProtectedShell>{children}</RecruiterProtectedShell>;
}
