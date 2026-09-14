"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldX } from "lucide-react";
import { SidebarProvider, useSidebar } from "@/context/SidebarContext";
import { ThemeProvider } from "@/context/ThemeContext";
import AppHeader from "@/layout/AppHeader";
import AppSidebar from "@/layout/AppSidebar";
import Backdrop from "@/layout/Backdrop";
import { apiFetch } from "@/lib/apiClient";
import {
  adminCanAccessPath,
  getAdminHomePath,
} from "@/lib/adminAccess";
import "flatpickr/dist/flatpickr.css";

const adminFontClassName = "font-outfit";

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

  const canAccessRoute = adminCanAccessPath(admin, pathname);

  if (isCheckingAdmin) {
    return (
      <div className={`${adminFontClassName} grid min-h-screen place-items-center bg-slate-50 px-4`}>
        <div className="rounded-3xl border border-orange-100 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-orange-100 border-t-orange-500" />
          <p className="mt-4 text-sm font-bold text-slate-700">
            Checking admin session...
          </p>
        </div>
      </div>
    );
  }

  if (!canAccessRoute) {
    return (
      <div className={`${adminFontClassName} grid min-h-screen place-items-center bg-slate-50 px-4`}>
        <section className="w-full max-w-lg rounded-3xl border border-orange-100 bg-white p-8 text-center shadow-xl shadow-orange-100/40">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-orange-50 text-orange-600">
            <ShieldX size={32} />
          </div>
          <h1 className="mt-5 text-2xl font-black text-slate-950">Access Denied</h1>
          <p className="mt-3 text-sm font-semibold leading-6 text-slate-600">
            You don&apos;t have permission to access this section. The Supreme Admin has not assigned this module to your account.
          </p>
          <Link href={getAdminHomePath(admin)} className="mt-6 inline-flex rounded-xl bg-orange-600 px-5 py-3 text-sm font-black text-white hover:bg-orange-700">
            Go to Dashboard
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className={`${adminFontClassName} min-h-screen overflow-x-hidden xl:flex`}>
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

