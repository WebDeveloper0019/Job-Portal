"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { apiFetch, clearClientSession } from "@/lib/apiClient";
import { useAppDispatch } from "@/redux/hooks";
import { logout } from "@/redux/slices/authSlice";

export default function LogoutButton() {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const handleLogout = async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // Clearing local UI state is still correct if the network request fails.
    }
    clearClientSession({ code: "USER_LOGOUT" });
    dispatch(logout());
    router.replace("/recruiter");
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 text-sm font-black text-white hover:bg-slate-800"
    >
      <LogOut size={16} />
      Logout
    </button>
  );
}
