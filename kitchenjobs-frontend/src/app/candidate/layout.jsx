import CandidateHeader from "@/components/candidate/CandidateHeader";
import AuthBootstrap from "@/components/auth/AuthBootstrap";
import RequiredPhoneVerificationGate from "@/components/auth/RequiredPhoneVerificationGate";
import { CandidateDashboardProvider } from "@/components/candidate/CandidateDashboardProvider";
import { getServerAuthUser } from "@/lib/serverAuth";
import { redirect } from "next/navigation";
import { Toaster } from "sonner";
import Footer from "@/components/common/Footer/Footer";
import MobileBottomNav from "@/components/common/Navbar/MobileBottomNav";
export default async function CandidateLayout({ children }) {
  const user = await getServerAuthUser();

  if (!user) redirect("/login");
  if (user.role !== "candidate") redirect("/recruiter/dashboard");

  return (
    <AuthBootstrap user={user}>
        <CandidateDashboardProvider>
          <section className="kj-candidate-shell min-h-screen overflow-x-clip bg-[#F6FBFF]">
            <CandidateHeader />

            <main className="mx-auto w-full max-w-7xl min-w-0 px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 sm:py-10 lg:px-8">
              {children}
              <Toaster richColors position="top-right" />
            </main>
            <div className="hidden lg:block">
              <Footer />
            </div>
            <MobileBottomNav />
            <RequiredPhoneVerificationGate />
          </section>
        </CandidateDashboardProvider>
    </AuthBootstrap>
  );
}
