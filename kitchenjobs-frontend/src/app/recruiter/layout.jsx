import AuthBootstrap from "@/components/auth/AuthBootstrap";
import RequiredPhoneVerificationGate from "@/components/auth/RequiredPhoneVerificationGate";
import RecruiterFooter from "@/components/recruiters/RecruiterFooter";
import RecruiterNavbar from "@/components/recruiters/RecruiterNavbar";
import { getServerAuthUser } from "@/lib/serverAuth";

export default async function RecruitersLayout({ children }) {
  const user = await getServerAuthUser();

  return (
    <AuthBootstrap user={user}>
      <div className="recruiter-workspace min-h-screen overflow-x-clip">
        <RecruiterNavbar initialUser={user} />

        <main className="mx-auto min-h-[calc(100vh-5rem)] w-full max-w-[1536px] min-w-0">
          {children}
        </main>

        <RecruiterFooter />
        <RequiredPhoneVerificationGate />
      </div>
    </AuthBootstrap>
  );
}
