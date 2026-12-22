import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { VoteButton } from "../components/VoteButton";
import { rootStore } from "@shared/stores/RootStore";
import { authStore } from "@domain/auth";

describe("VoteButton", () => {
  beforeEach(() => {
    authStore.logout();
    rootStore.closeLoginModal();
  });

  it("opens login modal when clicked while unauthenticated", () => {
    render(<VoteButton votableType="Post" votableId={10} initialCount={5} />);
    fireEvent.click(screen.getByRole("button"));
    expect(rootStore.isLoginModalOpen).toBe(true);
  });
});
