import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  globalLoading: false,
  mobileMenuOpen: false,
  dashboardSidebarOpen: false,
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setGlobalLoading: (state, action) => {
      state.globalLoading = action.payload;
    },
    setMobileMenuOpen: (state, action) => {
      state.mobileMenuOpen = action.payload;
    },
    setDashboardSidebarOpen: (state, action) => {
      state.dashboardSidebarOpen = action.payload;
    },
    resetUiState: () => initialState,
  },
});

export const {
  resetUiState,
  setDashboardSidebarOpen,
  setGlobalLoading,
  setMobileMenuOpen,
} = uiSlice.actions;

export default uiSlice.reducer;
