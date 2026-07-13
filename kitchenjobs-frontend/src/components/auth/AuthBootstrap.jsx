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
      localStorage.setItem("kitchenjobs_user", JSON.stringify(serverUser));
      localStorage.removeItem("kitchenjobs_access_token");
    } else {
      store.dispatch(logout());
      localStorage.removeItem("kitchenjobs_user");
      localStorage.removeItem("kitchenjobs_access_token");
    }

    if (!store.getState().auth.hasHydrated) {
      store.dispatch(setAuthHydrated());
    }
  }, []);

  return children;
}
