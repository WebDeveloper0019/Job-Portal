"use client";

import React, { useEffect, useState } from "react";
import { Outfit } from "next/font/google";
import { SidebarProvider, useSidebar } from "@/context/SidebarContext";
import { ThemeProvider } from "@/context/ThemeContext";
import AppHeader from "@/layout/AppHeader";
import AppSidebar from "@/layout/AppSidebar";
import Backdrop from "@/layout/Backdrop";
import { apiFetch } from "@/lib/apiClient";
import "flatpickr/dist/flatpickr.css";

const outfit = Outfit({
  subsets: ["latin"],
});

function ShellContent({ children }) {
  const { isExpanded, isHovered, isMobileOpen } = useSidebar();  const [isCheckingAdmin, setIsCheckingAdmin] = useState(true);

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

        if (active) setIsCheckingAdmin(false);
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

  if (isCheckingAdmin) {
    return (
      <div className={`${outfit.className} grid min-h-screen place-items-center bg-slate-50 px-4`}>
        <div className="rounded-3xl border border-orange-100 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-orange-100 border-t-orange-500" />
          <p className="mt-4 text-sm font-bold text-slate-700">
            Checking admin session...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`${outfit.className} min-h-screen overflow-x-hidden xl:flex`}>
      <AppSidebar />
      <Backdrop />

      <div
        className={`min-w-0 flex-1 transition-all duration-300 ease-in-out ${mainContentMargin}`}
      >
        <AppHeader />

        <main className="mx-auto w-full max-w-[1536px] min-w-0 overflow-x-hidden p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function AdminShell({ children }) {
  return (
    <ThemeProvider>
      <SidebarProvider>
        <ShellContent>{children}</ShellContent>
      </SidebarProvider>
    </ThemeProvider>
  );
}

