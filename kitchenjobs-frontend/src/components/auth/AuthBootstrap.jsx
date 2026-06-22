"use client";

import { useEffect } from "react";
import { store } from "@/redux/store";
import { setAuthHydrated, setCredentials } from "@/redux/slices/authSlice";

const isSameUser = (currentUser, nextUser) =>
  currentUser?.id && nextUser?.id && String(currentUser.id) === String(nextUser.id);

export default function AuthBootstrap({ children, user }) {
  const authState = store.getState().auth;

  if (user && !isSameUser(authState.user, user)) {
    store.dispatch(setCredentials({ user }));
  }

  if (!store.getState().auth.hasHydrated) {
    store.dispatch(setAuthHydrated());
  }

  useEffect(() => {
    if (user) {
      localStorage.setItem("kitchenjobs_user", JSON.stringify(user));
      localStorage.removeItem("kitchenjobs_access_token");
    }
  }, [user]);

  return children;
}
