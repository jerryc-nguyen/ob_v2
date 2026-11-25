import { makeAutoObservable, runInAction } from "mobx";
import { TOKEN_STORAGE_KEY } from "@common/api/axiosClient";
import { authApi } from "../apis";
import type { UserProfile } from "../types";

export class AuthStore {
  currentUser: UserProfile | null = null;
  token: string | null = null;
  loading = false;

  constructor() {
    makeAutoObservable(this);
  }

  get isAuthenticated(): boolean {
    return Boolean(this.token && this.currentUser);
  }

  setSession = (token: string, user: UserProfile) => {
    this.token = token;
    this.currentUser = user;
    if (typeof window !== "undefined") {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
  };

  hydrate = async () => {
    if (typeof window === "undefined") return;
    const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!savedToken) return;
    this.token = savedToken;
    try {
      const res = await authApi.getProfile();
      runInAction(() => {
        if (res.status && res.data) {
          this.currentUser = res.data;
        } else {
          this.logout();
        }
      });
    } catch {
      runInAction(() => {
        this.logout();
      });
    }
  };

  devLogin = async (email: string, name?: string) => {
    this.loading = true;
    try {
      const res = await authApi.devLogin(email, name);
      runInAction(() => {
        if (res.status && res.data) {
          this.setSession(res.data.token, res.data.user);
        }
      });
      return res;
    } finally {
      runInAction(() => {
        this.loading = false;
      });
    }
  };

  oauthLogin = async (payload: { provider: string; uid: string; email?: string; name?: string; avatar?: string }) => {
    this.loading = true;
    try {
      const res = await authApi.oauthLogin(payload);
      runInAction(() => {
        if (res.status && res.data) {
          this.setSession(res.data.token, res.data.user);
        }
      });
      return res;
    } finally {
      runInAction(() => {
        this.loading = false;
      });
    }
  };

  logout = () => {
    this.token = null;
    this.currentUser = null;
    if (typeof window !== "undefined") {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  };
}

export const authStore = new AuthStore();
