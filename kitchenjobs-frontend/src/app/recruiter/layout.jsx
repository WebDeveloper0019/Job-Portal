import RecruiterFooter from "@/components/recruiters/RecruiterFooter";
import RecruiterNavbar from "@/components/recruiters/RecruiterNavbar";

export default function RecruitersLayout({ children }) {
  return (
    <div className="min-h-screen">
      <RecruiterNavbar />

      <main className="mx-auto max-w-[1536px] ">
        {children}
      </main>

      <RecruiterFooter />
    </div>
  );
}