import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { commentsApi } from "@domain/comments";
import { ReviewCard } from "../components/ReviewCard";
import type { ReviewItem } from "../types";

const longParagraph =
  "Rất nhiều bài học sâu sắc về tư duy thiết kế phần mềm, cách đặt tên biến rõ ràng, tách hàm nhỏ gọn và giữ cho mã nguồn dễ bảo trì qua nhiều năm phát triển sản phẩm thực tế cùng đội ngũ kỹ sư.";

const sampleReview: ReviewItem = {
  id: 42,
  title: "Một cuốn sách đáng đọc lại nhiều lần",
  content: `<p>${longParagraph}</p>`,
  safe_content_html: `<p>${longParagraph}</p>`,
  vote_star: 5,
  product_key: "clean-code",
  product_id: 1,
  comments_count: 1,
  cached_votes_up: 12,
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
      comment: "Đồng ý với bạn!",
      commentable_type: "Post",
      commentable_id: 42,
      parent_id: null,
      cached_votes_up: 0,
      created_at: "2026-12-20T01:00:00.000Z",
      user: { id: 2, name: "Lan Chi", slug: "lan-chi", avatar_url: null },
    },
  ],
};

describe("ReviewCard (Medium Story Row)", () => {
  it("renders editorial story byline, headline, content, book reference, and toggles comments", async () => {
    vi.spyOn(commentsApi, "list").mockResolvedValue({
      status: true,
      code: 200,
      message: "OK",
      data: {
        items: [
          {
            id: 100,
            comment: "Đồng ý với bạn!",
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

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <ReviewCard review={sampleReview} />
      </QueryClientProvider>
    );

    expect(screen.getByText("Minh Anh")).toBeInTheDocument();
    expect(screen.getByText("Một cuốn sách đáng đọc lại nhiều lần")).toBeInTheDocument();
    expect(screen.getByText(/Rất nhiều bài học sâu sắc/)).toBeInTheDocument();
    expect(screen.getAllByText("Clean Code").length).toBeGreaterThan(0);
    expect(screen.getByText("5/5")).toBeInTheDocument();

    expect(screen.queryByText("Đồng ý với bạn!")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /1 bình luận/i }));
    await waitFor(() => {
      expect(screen.getByText("Đồng ý với bạn!")).toBeInTheDocument();
    });
  });

  it("renders compact Medium blog row linking directly to /reviews/:id", () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <ReviewCard review={sampleReview} variant="compact" />
      </QueryClientProvider>
    );

    expect(screen.getByText("1 phút đọc")).toBeInTheDocument();
    const storyLinks = screen.getAllByRole("link", { name: /Một cuốn sách đáng đọc lại nhiều lần/i });
    expect(storyLinks.length).toBeGreaterThan(0);
    for (const link of storyLinks) {
      expect(link).toHaveAttribute("href", "/reviews/42");
    }
  });
});
