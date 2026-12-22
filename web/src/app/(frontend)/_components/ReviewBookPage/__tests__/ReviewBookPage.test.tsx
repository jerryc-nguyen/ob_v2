import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReviewBookPage } from "../ReviewBookPage";
import { useAuthStore } from "@domain/auth";
import { reviewsApi } from "@domain/reviews";
import { booksApi } from "@domain/books";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

describe("ReviewBookPage", () => {
  beforeEach(() => {
    useAuthStore.getState().setSession("tok", {
      id: 7,
      slug: "reader-7",
      email: "r7@obook.vn",
      name: "Reader 7",
      avatar_url: null,
      role: "owner",
    });
  });

  it("pre-fills existing review and submits PATCH /reviews/:id", async () => {
    vi.spyOn(booksApi, "getBookDetail").mockResolvedValue({
      status: true,
      code: 200,
      message: "OK",
      data: {
        id: 1,
        slug: "clean-code",
        product_key: "clean-code",
        name: "Clean Code",
        author: "Robert C. Martin",
        isbn13: null,
        description: null,
        cover_image_url: null,
        rating_average: 5,
        rating_count: 1,
        obook_rating_average: 5,
        obook_rating_count: 1,
        owners_count: 1,
        owner_id: 7,
        product_detail_id: 1,
        created_at: "",
        reviews_count: 1,
        collections: [],
      },
    });

    vi.spyOn(reviewsApi, "getBookReviews").mockResolvedValue({
      status: true,
      code: 200,
      message: "OK",
      data: {
        items: [
          {
            id: 99,
            title: "Old Title",
            content: "Old Content",
            safe_content_html: "Old Content",
            vote_star: 4,
            product_key: "clean-code",
            product_id: 1,
            comments_count: 0,
            cached_votes_up: 0,
            confirmed_origin: true,
            created_at: "",
            updated_at: "",
            user: { id: 7, name: "Reader 7", slug: "reader-7", avatar_url: null },
            book: null,
            comments: [],
          },
        ],
        meta: { current_page: 1, total_pages: 1, total_count: 1 },
      },
    });

    const updateSpy = vi.spyOn(reviewsApi, "updateReview").mockResolvedValue({
      status: true,
      code: 200,
      message: "OK",
      data: {} as never,
    });

    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <ReviewBookPage slug="clean-code" />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue("Old Title")).toBeInTheDocument();
      expect(screen.getByDisplayValue("Old Content")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByDisplayValue("Old Content"), { target: { value: "Updated Content" } });
    fireEvent.click(screen.getByRole("button", { name: /Cập nhật review/i }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(99, expect.objectContaining({ content: "Updated Content" }));
    });
  });
});
