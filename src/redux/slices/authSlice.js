import { createSlice } from "@reduxjs/toolkit";

const STORAGE_KEY = "carelend_auth";

const loadInitialAuth = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // ignore storage errors
  }
  return { role: "guest", name: "Guest", phone: "" };
};

const saveAuth = (state) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
};

const authSlice = createSlice({
  name: "auth",
  initialState: loadInitialAuth(),
  reducers: {
    loginUser: (_state, action) => {
      const next = {
        role: "user",
        name: action.payload.name.trim(),
        phone: action.payload.phone.trim(),
      };
      saveAuth(next);
      return next;
    },
    loginAdmin: () => {
      const next = {
        role: "admin",
        name: "Hub Coordinator",
        phone: "9999999999",
      };
      saveAuth(next);
      return next;
    },
    continueAsGuest: () => {
      const next = {
        role: "guest",
        name: "Guest",
        phone: "",
      };
      saveAuth(next);
      return next;
    },
    logout: () => {
      const next = {
        role: "guest",
        name: "Guest",
        phone: "",
      };
      saveAuth(next);
      return next;
    },
  },
});

export const { loginUser, loginAdmin, continueAsGuest, logout } = authSlice.actions;
export default authSlice.reducer;
