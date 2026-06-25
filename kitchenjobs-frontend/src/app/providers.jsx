"use client";

import { Provider } from "react-redux";
import { store } from "@/redux/store";
import {
  logout,
  setAuthHydrated,
  setCredentials,
} from "@/redux/slices/authSlice";

function bootstrapAuth(initialAuthUser) {
  const state = store.getState().auth;

  if (initialAuthUser) {
    if (
      !state.user?.id ||
      String(state.user.id) !== String(initialAuthUser.id)
    ) {
      store.dispatch(setCredentials({ user: initialAuthUser }));
    }
  } else if (state.user) {
    store.dispatch(logout());
  }

  if (!store.getState().auth.hasHydrated) {
    store.dispatch(setAuthHydrated());
  }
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
