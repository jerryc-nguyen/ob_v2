import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReviewDetailPage } from "../ReviewDetailPage";
import { commentsApi } from "@domain/comments";
import { reviewsApi } from "@domain/reviews";

describe("ReviewDetailPage", () => {
  it("loads and renders full Medium editorial review detail with book card and comments", async () => {
    vi.spyOn(commentsApi, "list").mockResolvedValue({
      status: true,
      code: 200,
      message: "OK",
      data: {
        items: [
          {
            id: 100,
            comment: "Bài viết rất hay!",
            commentable_type: "Post",
            commentable_id: 42,
            parent_id: null,
            cached_votes_up: 0,
            voted_by_me: false,
            is_edited: false,
            created_at: "2026-12-20T01:00:00.000Z",
            user: { id: 2, name: "Lan Chi", slug: "lan-chi", avatar_url: null },
            replies: [],
            replies_count: 0,
          },
        ],
        meta: { current_page: 1, total_pages: 1, total_count: 1 },
        total_comments: 1,
      },
    });

    vi.spyOn(reviewsApi, "getReview").mockResolvedValue({
      status: true,
      code: 200,
      message: "OK",
      data: {
        id: 42,
        title: "Cảm nhận sâu sắc về Clean Code",
        content: "<p>Nội dung chi tiết bài review sách.</p>",
        safe_content_html: "<p>Nội dung chi tiết bài review sách.</p>",
        vote_star: 5,
        product_key: "clean-code",
        product_id: 1,
        comments_count: 1,
        cached_votes_up: 9,
        confirmed_origin: true,
        created_at: "2026-12-20T00:00:00.000Z",
        updated_at: "2026-12-20T00:00:00.000Z",
        user: { id: 1, name: "Minh Anh", slug: "minh-anh", avatar_url: null },
        book: {
          id: 1,
          slug: "clean-code",
          product_key: "clean-code",
          name: "Clean Code",
          author: "Robert C. Martin",
          cover_image_url: null,
        },
        comments: [
          {
            id: 100,
            comment: "Bài viết rất hay!",
            commentable_type: "Post",
            commentable_id: 42,
            parent_id: null,
            cached_votes_up: 0,
            created_at: "2026-12-20T01:00:00.000Z",
            user: { id: 2, name: "Lan Chi", slug: "lan-chi", avatar_url: null },
          },
        ],
      },
    });

    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <ReviewDetailPage id={42} />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Cảm nhận sâu sắc về Clean Code" })).toBeInTheDocument();
      expect(screen.getByText("Bài viết rất hay!")).toBeInTheDocument();
    });
    expect(screen.getByText("Nội dung chi tiết bài review sách.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Clean Code/i })).toHaveAttribute("href", "/books/clean-code");
  });
});
