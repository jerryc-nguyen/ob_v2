import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BookDetailPage } from "../BookDetailPage";
import { booksApi } from "@domain/books";
import { reviewsApi } from "@domain/reviews";

describe("BookDetailPage", () => {
  it("renders HTML book description safely without raw tags", async () => {
    vi.spyOn(booksApi, "getBookDetail").mockResolvedValue({
      status: true,
      code: 200,
      message: "OK",
      data: {
        id: 175232,
        slug: "-listening-for-ielts-wr-by-collins",
        product_key: "ielts-collins",
        name: "Listening for IELTS",
        author: "Collins",
        isbn13: null,
        description: "<p><strong>Introduction</strong></p><script>alert(1)</script>",
        cover_image_url: null,
        rating_average: 4.5,
        rating_count: 10,
        obook_rating_average: 4.5,
        obook_rating_count: 10,
        owners_count: 1,
        owner_id: 1,
        product_detail_id: 1,
        created_at: "",
        reviews_count: 0,
        collections: [],
      },
    });

    vi.spyOn(reviewsApi, "getBookReviews").mockResolvedValue({
      status: true,
      code: 200,
      message: "OK",
      data: { items: [], meta: { current_page: 1, total_pages: 0, total_count: 0 } },
    });

    const qc = new QueryClient();
    const { container } = render(
      <QueryClientProvider client={qc}>
        <BookDetailPage slug="-listening-for-ielts-wr-by-collins" />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Introduction")).toBeInTheDocument();
    });

    expect(container.querySelector("strong")?.textContent).toBe("Introduction");
    expect(container.querySelector("script")).toBeNull();
  });
});
