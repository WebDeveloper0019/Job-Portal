import CandidateHeader from "@/components/candidate/CandidateHeader";
import AuthBootstrap from "@/components/auth/AuthBootstrap";
import RequiredPhoneVerificationGate from "@/components/auth/RequiredPhoneVerificationGate";
import { CandidateLanguageProvider } from "@/components/candidate/CandidateLanguageProvider";
import { CandidateDashboardProvider } from "@/components/candidate/CandidateDashboardProvider";
import { getServerAuthUser } from "@/lib/serverAuth";
import { redirect } from "next/navigation";
import { Toaster } from "sonner";
export default async function CandidateLayout({ children }) {
  const user = await getServerAuthUser();

  if (!user) redirect("/login");
  if (user.role !== "candidate") redirect("/recruiter/dashboard");

  return (
    <AuthBootstrap user={user}>
      <CandidateLanguageProvider>
        <CandidateDashboardProvider>
          <section className="min-h-screen overflow-x-clip bg-[#F6FBFF]">
            <CandidateHeader />

            <main className="mx-auto w-full max-w-7xl min-w-0 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
              {children}
              <Toaster richColors position="top-right" />
            </main>
            <RequiredPhoneVerificationGate />
          </section>
        </CandidateDashboardProvider>
      </CandidateLanguageProvider>
    </AuthBootstrap>
  );
}
