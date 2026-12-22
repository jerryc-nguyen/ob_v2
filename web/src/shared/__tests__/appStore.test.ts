import { describe, it, expect, beforeEach } from "vitest";
import { useAppStore } from "../stores/appStore";

describe("useAppStore", () => {
  beforeEach(() => {
    useAppStore.getState().closeLoginModal();
  });

  it("toggles login modal state", () => {
    expect(useAppStore.getState().isLoginModalOpen).toBe(false);
    useAppStore.getState().openLoginModal();
    expect(useAppStore.getState().isLoginModalOpen).toBe(true);
    useAppStore.getState().closeLoginModal();
    expect(useAppStore.getState().isLoginModalOpen).toBe(false);
  });
});
