import AuthBootstrap from "@/components/auth/AuthBootstrap";
import RecruiterFooter from "@/components/recruiters/RecruiterFooter";
import RecruiterNavbar from "@/components/recruiters/RecruiterNavbar";
import { getServerAuthUser } from "@/lib/serverAuth";

export default async function RecruitersLayout({ children }) {
  const user = await getServerAuthUser();

  return (
    <AuthBootstrap user={user}>
      <div className="min-h-screen">
        <RecruiterNavbar />

        <main className="mx-auto max-w-[1536px] ">
          {children}
        </main>

        <RecruiterFooter />
      </div>
    </AuthBootstrap>
  );
}
