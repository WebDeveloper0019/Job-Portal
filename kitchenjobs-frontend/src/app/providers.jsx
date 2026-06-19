"use client";

import { Provider } from "react-redux";
import { store } from "@/redux/store";
import { setAuthHydrated, setCredentials } from "@/redux/slices/authSlice";

function bootstrapAuth(initialAuthUser) {
  const state = store.getState().auth;

  if (state.hasHydrated) return;

  if (initialAuthUser) {
    store.dispatch(
      setCredentials({
        user: initialAuthUser,
      })
    );
  }

  store.dispatch(setAuthHydrated());
}

function AuthHydrator({ children, initialAuthUser }) {
  bootstrapAuth(initialAuthUser);

  return children;
}

export default function AppProviders({ children, initialAuthUser }) {
  return (
    <Provider store={store}>
      <AuthHydrator initialAuthUser={initialAuthUser}>{children}</AuthHydrator>
    </Provider>
  );
}
