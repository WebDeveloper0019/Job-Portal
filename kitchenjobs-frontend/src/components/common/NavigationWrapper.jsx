"use client";

import { usePathname } from "next/navigation";
import Footer from "@/components/common/Footer/Footer";
import Navbar from "@/components/common/Navbar/Navbar";

export default function NavigationWrapper({ children }) {
  const pathname = usePathname();

  const isCandidateRoute = pathname.startsWith("/candidate");
  const isEmployerRoute = pathname.startsWith("/recruiter");
  const isAdminRoute = pathname.startsWith("/admin");

  const isDashboardRoute =
    isCandidateRoute || isEmployerRoute || isAdminRoute;

  return (
    <>
      {!isDashboardRoute && <Navbar />}

      {children}

      {!isDashboardRoute && <Footer />}
    </>
  );
}