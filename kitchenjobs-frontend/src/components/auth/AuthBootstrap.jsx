"use client";

import { useEffect, useRef } from "react";
import { store } from "@/redux/store";
import {
  logout,
  setAuthHydrated,
  setCredentials,
} from "@/redux/slices/authSlice";

export default function AuthBootstrap({ children, user }) {
  const initialUser = useRef(user);
  const hasBootstrapped = useRef(false);

  useEffect(() => {
    if (hasBootstrapped.current) return;
    hasBootstrapped.current = true;

    const serverUser = initialUser.current;

    if (serverUser) {
      store.dispatch(setCredentials({ user: serverUser }));
    } else {
      store.dispatch(logout());
    }

    // Clean up legacy auth caches. Authentication and user data are sourced
    // from HttpOnly cookies and /auth/me, never persistent browser storage.
    localStorage.removeItem("kitchenjobs_user");
    localStorage.removeItem("kitchenjobs_access_token");

    if (!store.getState().auth.hasHydrated) {
      store.dispatch(setAuthHydrated());
    }
  }, []);

  return children;
}
