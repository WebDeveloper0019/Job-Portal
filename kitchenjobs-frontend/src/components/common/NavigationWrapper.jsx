"use client";

import { usePathname } from "next/navigation";
import Footer from "@/components/common/Footer/Footer";
import Navbar from "@/components/common/Navbar/Navbar";

export default function NavigationWrapper({ children }) {
  const pathname = usePathname();

  const isCandidateDashboard =
    pathname === "/candidate" || pathname.startsWith("/candidate/");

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

  return (
    <>
      {!isDashboardRoute && <Navbar />}

      {children}

      {!isDashboardRoute && <Footer />}
    </>
  );
}
