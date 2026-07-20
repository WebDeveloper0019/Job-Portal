"use client";

import React, { useEffect, useState } from "react";
import { Outfit } from "next/font/google";
import { usePathname } from "next/navigation";
import { SidebarProvider, useSidebar } from "@/context/SidebarContext";
import { ThemeProvider } from "@/context/ThemeContext";
import AppHeader from "@/layout/AppHeader";
import AppSidebar from "@/layout/AppSidebar";
import Backdrop from "@/layout/Backdrop";
import { apiFetch } from "@/lib/apiClient";
import {
  adminCanAccessPath,
  getAdminHomePath,
  getAdminModuleForPath,
} from "@/lib/adminAccess";
import "flatpickr/dist/flatpickr.css";

const outfit = Outfit({
  subsets: ["latin"],
});

function ShellContent({ children, initialAdmin }) {
  const { isExpanded, isHovered, isMobileOpen } = useSidebar();
  const pathname = usePathname();
  const [admin, setAdmin] = useState(initialAdmin);
  const [isCheckingAdmin, setIsCheckingAdmin] = useState(true);

  const mainContentMargin = isMobileOpen
    ? "ml-0"
    : isExpanded || isHovered
      ? "lg:ml-[290px]"
      : "lg:ml-[90px]";

  useEffect(() => {
    let active = true;

    const verifyAdminSession = async () => {
      try {
        const response = await apiFetch("/admin-auth/me");
        const result = await response.json().catch(() => ({}));

        if (!response.ok || result.data?.admin?.role !== "admin") {
          throw new Error("Admin session is not valid.");
        }

        if (active) {
          setAdmin(result.data.admin);
          setIsCheckingAdmin(false);
        }
      } catch {
        if (!active) return;
        window.location.replace("/kj-ops-access");
      }
    };

    verifyAdminSession();

    return () => {
      active = false;
    };
  }, []);

  const requiredModule = getAdminModuleForPath(pathname);
  const canAccessRoute = adminCanAccessPath(admin, pathname);

  useEffect(() => {
    if (isCheckingAdmin || canAccessRoute) return;
    window.location.replace(
      requiredModule === null ? "/not-found" : getAdminHomePath(admin)
    );
  }, [admin, canAccessRoute, isCheckingAdmin, requiredModule]);

  if (isCheckingAdmin || !canAccessRoute) {
    return (
      <div className={`${outfit.className} grid min-h-screen place-items-center bg-slate-50 px-4`}>
        <div className="rounded-3xl border border-orange-100 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-orange-100 border-t-orange-500" />
          <p className="mt-4 text-sm font-bold text-slate-700">
            {isCheckingAdmin ? "Checking admin session..." : "Checking page access..."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`${outfit.className} min-h-screen overflow-x-hidden xl:flex`}>
      <AppSidebar admin={admin} />
      <Backdrop />

      <div
        className={`min-w-0 flex-1 transition-all duration-300 ease-in-out ${mainContentMargin}`}
      >
        <AppHeader admin={admin} />

        <main className="mx-auto w-full max-w-[1536px] min-w-0 overflow-x-hidden p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function AdminShell({ children, admin }) {
  return (
    <ThemeProvider>
      <SidebarProvider>
        <ShellContent initialAdmin={admin}>{children}</ShellContent>
      </SidebarProvider>
    </ThemeProvider>
  );
}

