"use client";

import React from "react";
import { SidebarProvider, useSidebar } from "@/context/SidebarContext";
import { ThemeProvider } from "@/context/ThemeContext";
import AppHeader from "@/layout/AppHeader";
import AppSidebar from "@/layout/AppSidebar";
import Backdrop from "@/layout/Backdrop";
import "flatpickr/dist/flatpickr.css";

function AdminShell({ children }) {
  const { isExpanded, isHovered, isMobileOpen } = useSidebar();

  const mainContentMargin = isMobileOpen
    ? "ml-0"
    : isExpanded || isHovered
    ? "lg:ml-[290px]"
    : "lg:ml-[90px]";

  return (
    <div className="min-h-screen xl:flex">
      {/* <AppSidebar />
      <Backdrop /> */}

      <div className="flex-1 transition-all duration-300 ease-in-out">
        {/* <AppHeader /> */}

        <main className="mx-auto max-w-[1536px] p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function RecruiterDashboardShell({ children }) {
  return (
    <ThemeProvider>
      <SidebarProvider>
        <AdminShell>{children}</AdminShell>
      </SidebarProvider>
    </ThemeProvider>
  );
}
