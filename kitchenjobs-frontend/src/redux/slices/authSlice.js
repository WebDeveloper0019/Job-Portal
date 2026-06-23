import { createSlice } from "@reduxjs/toolkit";
import { normalizeUserAvatar } from "@/lib/normalizeAvatarUrl";

const initialState = {
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: false,
  hasHydrated: false,
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (state, action) => {
      state.user = normalizeUserAvatar(action.payload.user);
      state.accessToken = null;
      state.isAuthenticated = Boolean(state.user);
      state.error = null;
    },
    updateAuthUser: (state, action) => {
      state.user = normalizeUserAvatar(
        state.user
          ? { ...state.user, ...action.payload }
          : action.payload
      );
    },
    setAuthLoading: (state, action) => {
      state.isLoading = action.payload;
    },
    setAuthError: (state, action) => {
      state.error = action.payload;
      state.isLoading = false;
    },
    setAuthHydrated: (state) => {
      state.hasHydrated = true;
    },
    logout: (state) => {
      state.user = null;
      state.accessToken = null;
      state.isAuthenticated = false;
      state.isLoading = false;
      state.hasHydrated = true;
      state.error = null;
    },
  },
});

export const {
  logout,
  setAuthError,
  setAuthHydrated,
  setAuthLoading,
  setCredentials,
  updateAuthUser,
} = authSlice.actions;

export default authSlice.reducer;
