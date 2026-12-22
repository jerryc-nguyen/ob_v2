import { describe, it, expect, beforeEach, vi } from "vitest";
import { useAuthStore } from "../stores/authStore";
import { authApi } from "../apis";
import { TOKEN_STORAGE_KEY } from "@shared/api/axiosClient";

const sampleUser = {
  id: 1,
  slug: "reader-1",
  email: "reader@obook.vn",
  name: "Reader One",
  avatar_url: null,
  role: "owner" as const,
};

describe("useAuthStore", () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.getState().logout();
    vi.restoreAllMocks();
  });

  it("sets session and persists JWT on setSession, and clears on logout", () => {
    expect(useAuthStore.getState().isAuthenticated).toBe(false);

    useAuthStore.getState().setSession("jwt-123", sampleUser);

    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().currentUser?.name).toBe("Reader One");
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe("jwt-123");

    useAuthStore.getState().logout();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().currentUser).toBeNull();
    expect(useAuthStore.getState().token).toBeNull();
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  it("hydrate does nothing when no token is saved", async () => {
    const spy = vi.spyOn(authApi, "getProfile");
    await useAuthStore.getState().hydrate();
    expect(spy).not.toHaveBeenCalled();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it("hydrate restores session when token is valid", async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, "saved-jwt");
    vi.spyOn(authApi, "getProfile").mockResolvedValue({
      status: true,
      code: 200,
      data: sampleUser,
      message: "ok",
    });

    await useAuthStore.getState().hydrate();

    expect(useAuthStore.getState().token).toBe("saved-jwt");
    expect(useAuthStore.getState().currentUser).toEqual(sampleUser);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
  });

  it("hydrate logs out when getProfile fails or returns status false", async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, "expired-jwt");
    vi.spyOn(authApi, "getProfile").mockRejectedValue(new Error("401"));

    await useAuthStore.getState().hydrate();

    expect(useAuthStore.getState().token).toBeNull();
    expect(useAuthStore.getState().currentUser).toBeNull();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  it("devLogin toggles loading and resets it even on error", async () => {
    vi.spyOn(authApi, "devLogin").mockRejectedValue(new Error("network"));

    await expect(useAuthStore.getState().devLogin("reader@obook.vn")).rejects.toThrow("network");
    expect(useAuthStore.getState().loading).toBe(false);
    expect(useAuthStore.getState().isAuthenticated).toBe(false);

    vi.spyOn(authApi, "devLogin").mockResolvedValue({
      status: true,
      code: 200,
      data: { token: "dev-jwt", user: sampleUser },
      message: "ok",
    });

    await useAuthStore.getState().devLogin("reader@obook.vn", "Reader One");
    expect(useAuthStore.getState().loading).toBe(false);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe("dev-jwt");
  });

  it("oauthLogin sends id_token payload, sets session, and resets loading on error", async () => {
    vi.spyOn(authApi, "oauthLogin").mockRejectedValue(new Error("oauth error"));

    await expect(
      useAuthStore.getState().oauthLogin({ provider: "google_oauth2", id_token: "bad-token" })
    ).rejects.toThrow("oauth error");
    expect(useAuthStore.getState().loading).toBe(false);
    expect(useAuthStore.getState().isAuthenticated).toBe(false);

    const spy = vi.spyOn(authApi, "oauthLogin").mockResolvedValue({
      status: true,
      code: 200,
      data: { token: "google-jwt", user: sampleUser },
      message: "ok",
    });

    await useAuthStore.getState().oauthLogin({ provider: "google_oauth2", id_token: "google-id-token" });
    expect(spy).toHaveBeenCalledWith({ provider: "google_oauth2", id_token: "google-id-token" });
    expect(useAuthStore.getState().loading).toBe(false);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe("google-jwt");
  });

  it("hydrate ignores stale response if logout or setSession ran while in flight", async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, "old-jwt");
    let resolveProfile!: (val: { status: boolean; code: number; data: typeof sampleUser; message: string }) => void;
    vi.spyOn(authApi, "getProfile").mockReturnValue(
      new Promise((resolve) => {
        resolveProfile = resolve;
      })
    );

    const hydratePromise = useAuthStore.getState().hydrate();
    useAuthStore.getState().logout();

    resolveProfile({
      status: true,
      code: 200,
      data: sampleUser,
      message: "ok",
    });
    await hydratePromise;

    expect(useAuthStore.getState().token).toBeNull();
    expect(useAuthStore.getState().currentUser).toBeNull();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });
});
