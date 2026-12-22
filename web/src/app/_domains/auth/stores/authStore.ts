import { create } from "zustand";
import { TOKEN_STORAGE_KEY } from "@shared/api/axiosClient";
import type { ApiResponse } from "@shared/types/api";
import { authApi } from "../apis";
import type { AuthSessionResponse, UserProfile } from "../types";

export interface AuthState {
  currentUser: UserProfile | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  setSession: (token: string, user: UserProfile) => void;
  hydrate: () => Promise<void>;
  devLogin: (email: string, name?: string) => Promise<ApiResponse<AuthSessionResponse>>;
  oauthLogin: (payload: {
    provider: string;
    uid: string;
    email?: string;
    name?: string;
    avatar?: string;
  }) => Promise<ApiResponse<AuthSessionResponse>>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  currentUser: null,
  token: null,
  loading: false,
  isAuthenticated: false,

  setSession: (token, user) => {
    set({
      token,
      currentUser: user,
      isAuthenticated: Boolean(token && user),
    });
    if (typeof window !== "undefined") {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
  },

  hydrate: async () => {
    if (typeof window === "undefined") return;
    const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!savedToken) return;
    set({ token: savedToken });
    try {
      const res = await authApi.getProfile();
      if (get().token !== savedToken) return;
      if (res.status && res.data) {
        set({
          currentUser: res.data,
          isAuthenticated: Boolean(get().token && res.data),
        });
      } else {
        get().logout();
      }
    } catch {
      if (get().token !== savedToken) return;
      get().logout();
    }
  },

  devLogin: async (email, name) => {
    set({ loading: true });
    try {
      const res = await authApi.devLogin(email, name);
      if (res.status && res.data) {
        get().setSession(res.data.token, res.data.user);
      }
      return res;
    } finally {
      set({ loading: false });
    }
  },

  oauthLogin: async (payload) => {
    set({ loading: true });
    try {
      const res = await authApi.oauthLogin(payload);
      if (res.status && res.data) {
        get().setSession(res.data.token, res.data.user);
      }
      return res;
    } finally {
      set({ loading: false });
    }
  },

  logout: () => {
    set({
      token: null,
      currentUser: null,
      isAuthenticated: false,
    });
    if (typeof window !== "undefined") {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  },
}));
