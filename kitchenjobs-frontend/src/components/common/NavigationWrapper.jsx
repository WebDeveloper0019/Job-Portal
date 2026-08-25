"use client";

import { usePathname } from "next/navigation";
import Footer from "@/components/common/Footer/Footer";
import Navbar from "@/components/common/Navbar/Navbar";
import { isCandidateUiPath } from "@/lib/candidateLocale";
import { isCandidateLinkedPublicPath } from "@/lib/candidateNavigation";
import CandidateHeader from "@/components/candidate/CandidateHeader";
import { CandidateDashboardProvider } from "@/components/candidate/CandidateDashboardProvider";
import { useAppSelector } from "@/redux/hooks";
import MobileBottomNav from "@/components/common/Navbar/MobileBottomNav";

export default function NavigationWrapper({ children }) {
  const pathname = usePathname();
  const { hasHydrated, user } = useAppSelector((state) => state.auth);

  const isCandidateDashboard = isCandidateUiPath(pathname);
  const isRecruiterDashboard =
    pathname === "/recruiter" || pathname.startsWith("/recruiter/");

  const isAdminDashboard =
    pathname === "/kj-ops-console" ||
    pathname.startsWith("/kj-ops-console/");

  const isAdminAccessRoute =
    pathname === "/kj-ops-access" || pathname.startsWith("/kj-ops-access/");

  const isDashboardRoute =
    isCandidateDashboard ||
    isRecruiterDashboard ||
    isAdminDashboard ||
    isAdminAccessRoute;

  const isCandidateLinkedPublicRoute = isCandidateLinkedPublicPath(pathname);

  // A signed-in candidate should keep the same navigation context while
  // following destinations exposed by the candidate header itself. Other
  // public and role-specific routes retain their own navigation layouts.
  const showCandidateHeader =
    (isCandidateLinkedPublicRoute || pathname === "/") &&
    hasHydrated &&
    user?.role === "candidate";

  return (
    <>
      {!isDashboardRoute && !showCandidateHeader && <Navbar />}
      {showCandidateHeader ? (
        <CandidateDashboardProvider>
          <CandidateHeader />
        </CandidateDashboardProvider>
      ) : null}
      {showCandidateHeader ? <MobileBottomNav /> : null}

      {children}

      {!isDashboardRoute && <Footer />}
    </>
  );
}
