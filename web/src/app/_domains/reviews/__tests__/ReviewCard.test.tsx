import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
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
  it("renders editorial story byline, headline, content, book reference, and toggles comments", () => {
    const qc = new QueryClient();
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
    expect(screen.getByText("Đồng ý với bạn!")).toBeInTheDocument();
  });

  it("renders compact Medium blog row with reading time and expands/collapses long content", () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <ReviewCard review={sampleReview} variant="compact" />
      </QueryClientProvider>
    );

    expect(screen.getByText("1 phút đọc")).toBeInTheDocument();
    const readMoreBtn = screen.getByRole("button", { name: "Đọc tiếp" });
    expect(readMoreBtn).toBeInTheDocument();

    fireEvent.click(readMoreBtn);
    expect(screen.getByRole("button", { name: "Thu gọn" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Thu gọn" }));
    expect(screen.getByRole("button", { name: "Đọc tiếp" })).toBeInTheDocument();
  });
});
