import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore } from "@domain/auth";
import { commentsApi } from "../apis";
import { CommentThread } from "../components/CommentThread";

const sampleListResponse = {
  status: true,
  code: 200,
  message: "OK",
  data: {
    items: [
      {
        id: 10,
        comment: "Bài viết rất hay và sâu sắc!",
        commentable_type: "Post",
        commentable_id: 42,
        parent_id: null,
        cached_votes_up: 3,
        voted_by_me: false,
        is_edited: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        user: { id: 1, name: "Minh Anh", slug: "minh-anh", avatar_url: null },
        replies_count: 1,
        replies: [
          {
            id: 11,
            comment: "Đồng ý với bạn!",
            commentable_type: "Post",
            commentable_id: 42,
            parent_id: 10,
            cached_votes_up: 1,
            voted_by_me: false,
            is_edited: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            user: { id: 2, name: "Lan Chi", slug: "lan-chi", avatar_url: null },
          },
        ],
      },
    ],
    meta: { current_page: 1, total_pages: 1, total_count: 1 },
    total_comments: 2,
  },
};

describe("CommentThread (@domain/comments)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useAuthStore.getState().setSession("tok", {
      id: 1,
      slug: "minh-anh",
      email: "minh@obook.vn",
      name: "Minh Anh",
      avatar_url: null,
      role: "owner",
    });
  });

  it("lists threaded 1-level comments, replies to a child reply using root parent_id, edits, and deletes", async () => {
    vi.spyOn(commentsApi, "list").mockResolvedValue(sampleListResponse);
    const createSpy = vi.spyOn(commentsApi, "create").mockResolvedValue({
      status: true,
      code: 201,
      message: "Created",
      data: {
        id: 12,
        comment: "@Lan Chi cảm ơn bạn!",
        commentable_type: "Post",
        commentable_id: 42,
        parent_id: 10,
        cached_votes_up: 0,
        created_at: new Date().toISOString(),
        user: { id: 1, name: "Minh Anh", slug: "minh-anh", avatar_url: null },
      },
    });
    const updateSpy = vi.spyOn(commentsApi, "update").mockResolvedValue({
      status: true,
      code: 200,
      message: "OK",
      data: {
        ...sampleListResponse.data.items[0],
        comment: "Bài viết cực kỳ hay!",
        is_edited: true,
      },
    });
    const removeSpy = vi.spyOn(commentsApi, "remove").mockResolvedValue({
      status: true,
      code: 200,
      message: "OK",
      data: null,
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <CommentThread commentableType="Post" commentableId={42} />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Bài viết rất hay và sâu sắc!")).toBeInTheDocument();
      expect(screen.getByText("Đồng ý với bạn!")).toBeInTheDocument();
    });
    expect(screen.getByText("Bình luận (2)")).toBeInTheDocument();

    // Reply to child reply (id=11) -> posts with root parent_id=10 and pre-filled @[Lan Chi](lan-chi) markup
    const replyButtons = screen.getAllByRole("button", { name: /Trả lời/i });
    fireEvent.click(replyButtons[1]);
    const replyInput = screen.getByLabelText("Viết phản hồi");
    expect(replyInput).toHaveValue("@Lan Chi ");
    fireEvent.change(replyInput, { target: { value: "@Lan Chi cảm ơn bạn!" } });
    fireEvent.click(screen.getByRole("button", { name: "Gửi phản hồi" }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith({
        commentable_type: "Post",
        commentable_id: 42,
        comment: "@[Lan Chi](lan-chi) cảm ơn bạn!",
        parent_id: 10,
      });
    });

    // Inline edit own comment (id=10) via Medium ··· overflow menu
    fireEvent.click(screen.getByRole("button", { name: "Tùy chọn bình luận" }));
    fireEvent.click(screen.getByRole("button", { name: /Sửa/i }));
    const editInput = screen.getByLabelText("Chỉnh sửa bình luận");
    fireEvent.change(editInput, { target: { value: "Bài viết cực kỳ hay!" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(10, "Bài viết cực kỳ hay!");
    });

    // Delete via ··· overflow menu + Radix confirmation dialog
    fireEvent.click(screen.getByRole("button", { name: "Tùy chọn bình luận" }));
    fireEvent.click(screen.getByRole("button", { name: /Xóa/i }));
    expect(screen.getByText("Xóa bình luận?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Xóa bình luận" }));

    await waitFor(() => {
      expect(removeSpy).toHaveBeenCalledWith(10);
    });
  });
});
