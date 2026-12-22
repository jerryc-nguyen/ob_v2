import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { VoteButton } from "../components/VoteButton";
import { useAppStore } from "@shared/stores/appStore";
import { useAuthStore } from "@domain/auth";

describe("VoteButton", () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
    useAppStore.getState().closeLoginModal();
  });

  it("opens login modal when clicked while unauthenticated", () => {
    render(<VoteButton votableType="Post" votableId={10} initialCount={5} />);
    fireEvent.click(screen.getByRole("button"));
    expect(useAppStore.getState().isLoginModalOpen).toBe(true);
  });
});
