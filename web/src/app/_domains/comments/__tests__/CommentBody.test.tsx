import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { CommentBody } from "../components/CommentBody";

describe("CommentBody", () => {
  it("renders @[Display](slug) mentions as clickable links to /users/[slug] while keeping plain text", () => {
    render(
      <CommentBody text="Cảm ơn @[Minh Anh](minh-anh) và @[Lan Chi](lan-chi) đã chia sẻ!" />
    );

    const link1 = screen.getByRole("link", { name: "@Minh Anh" });
    expect(link1).toHaveAttribute("href", "/users/minh-anh");

    const link2 = screen.getByRole("link", { name: "@Lan Chi" });
    expect(link2).toHaveAttribute("href", "/users/lan-chi");

    expect(screen.getByText(/đã chia sẻ!/)).toBeInTheDocument();
  });

  it("renders plain text comments without markup safely", () => {
    render(<CommentBody text="Bình luận thường không có mention." />);
    expect(screen.getByText("Bình luận thường không có mention.")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
