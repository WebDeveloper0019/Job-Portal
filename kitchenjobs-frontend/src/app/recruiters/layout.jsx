import RecruiterFooter from "@/components/recruiters/RecruiterFooter";
import RecruiterNavbar from "@/components/recruiters/RecruiterNavbar";

export default function RecruitersLayout({ children }) {
  return (
    <div className="min-h-screen bg-white">
      <RecruiterNavbar />

      <main>{children}</main>

      <RecruiterFooter />
    </div>
  );
}