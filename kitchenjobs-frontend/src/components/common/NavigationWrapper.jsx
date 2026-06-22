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
    pathname === "/admin" || pathname.startsWith("/admin/");

  const isDashboardRoute =
    isCandidateDashboard ||
    isRecruiterDashboard ||
    isAdminDashboard;

  return (
    <>
      {!isDashboardRoute && <Navbar />}

      {children}

      {!isDashboardRoute && <Footer />}
    </>
  );
}