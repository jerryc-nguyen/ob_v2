import { describe, it, expect, beforeEach } from "vitest";
import { AuthStore } from "../stores/authStore";
import { TOKEN_STORAGE_KEY } from "@common/api/axiosClient";

describe("AuthStore", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("sets session and persists JWT on setSession, and clears on logout", () => {
    const store = new AuthStore();
    expect(store.isAuthenticated).toBe(false);

    store.setSession("jwt-123", {
      id: 1,
      slug: "reader-1",
      email: "reader@obook.vn",
      name: "Reader One",
      avatar_url: null,
      role: "owner",
    });

    expect(store.isAuthenticated).toBe(true);
    expect(store.currentUser?.name).toBe("Reader One");
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe("jwt-123");

    store.logout();
    expect(store.isAuthenticated).toBe(false);
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });
});
