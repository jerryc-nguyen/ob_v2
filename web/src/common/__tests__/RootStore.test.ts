import { describe, it, expect } from "vitest";
import { RootStore } from "../stores/RootStore";

describe("RootStore", () => {
  it("toggles login modal state", () => {
    const store = new RootStore();
    expect(store.isLoginModalOpen).toBe(false);
    store.openLoginModal();
    expect(store.isLoginModalOpen).toBe(true);
    store.closeLoginModal();
    expect(store.isLoginModalOpen).toBe(false);
  });
});
