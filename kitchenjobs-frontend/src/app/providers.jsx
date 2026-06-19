"use client";

import { useEffect } from "react";
import { Provider } from "react-redux";
import { store } from "@/redux/store";
import { setAuthHydrated, setCredentials } from "@/redux/slices/authSlice";

function AuthHydrator({ children }) {
  useEffect(() => {
    try {
      const user = localStorage.getItem("kitchenjobs_user");

      if (user) {
        store.dispatch(
          setCredentials({
            user: JSON.parse(user),
          })
        );
      }
    } catch {
      localStorage.removeItem("kitchenjobs_user");
      localStorage.removeItem("kitchenjobs_access_token");
    } finally {
      store.dispatch(setAuthHydrated());
    }
  }, []);

  return children;
}

export default function AppProviders({ children }) {
  return (
    <Provider store={store}>
      <AuthHydrator>{children}</AuthHydrator>
    </Provider>
  );
}
