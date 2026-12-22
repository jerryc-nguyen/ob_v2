import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

vi.mock("@react-oauth/google", () => ({
  GoogleLogin: ({
    onSuccess,
    onError,
  }: {
    onSuccess: (res: { credential?: string }) => void;
    onError?: () => void;
  }) => (
    <div>
      <button type="button" onClick={() => onSuccess({ credential: "mock-google-id-token" })}>
        Mock Google Login
      </button>
      <button type="button" onClick={() => onError?.()}>
        Mock Google Error
      </button>
    </div>
  ),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe("LoginModal", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_CLIENT_ID", "test-google-client-id");
    vi.resetModules();
  });

  it("renders GoogleLogin when NEXT_PUBLIC_GOOGLE_CLIENT_ID is set and calls oauthLogin with id_token", async () => {
    const { useAppStore } = await import("@shared/stores/appStore");
    const { useAuthStore } = await import("../stores/authStore");
    const { LoginModal } = await import("../components/LoginModal");

    useAuthStore.getState().logout();
    useAppStore.getState().openLoginModal();

    const oauthSpy = vi.spyOn(useAuthStore.getState(), "oauthLogin").mockResolvedValue({
      status: true,
      code: 200,
      data: {
        token: "jwt-google",
        user: {
          id: 1,
          slug: "reader-1",
          email: "reader@obook.vn",
          name: "Reader One",
          avatar_url: null,
          role: "owner",
        },
      },
      message: "ok",
    });

    render(<LoginModal />);

    fireEvent.click(screen.getByText("Mock Google Login"));

    await waitFor(() => {
      expect(oauthSpy).toHaveBeenCalledWith({
        provider: "google_oauth2",
        id_token: "mock-google-id-token",
      });
    });

    await waitFor(() => {
      expect(useAppStore.getState().isLoginModalOpen).toBe(false);
    });
  });
});
