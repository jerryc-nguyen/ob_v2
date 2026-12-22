"use client";

import * as React from "react";
import Link from "next/link";
import { observer } from "mobx-react-lite";
import { useQueryClient } from "@tanstack/react-query";
import {
  MessageCircle,
  MoreHorizontal,
  Pencil,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@components/ui/avatar";
import { Button } from "@components/ui/button";
import { Skeleton } from "@components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@components/ui/dialog";
import { useRootStore } from "@shared/stores/StoreProvider";
import { authStore } from "@domain/auth";
import { cn } from "@shared/utils/cn";
import { commentsApi } from "../apis";
import { commentsQueryKey, useComments } from "../hooks/useComments";
import { CommentBody } from "./CommentBody";
import { MentionTextarea } from "./MentionTextarea";
import type { CommentItem, CommentSort, CommentThreadItem } from "../types";

function formatRelativeTime(iso: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (Number.isNaN(diffSec)) return "";
  if (diffSec < 60) return "vừa xong";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} giờ trước`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay} ngày trước`;
  return date.toLocaleDateString("vi-VN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const SORT_OPTIONS: { value: CommentSort; label: string }[] = [
  { value: "newest", label: "Mới nhất" },
  { value: "oldest", label: "Cũ nhất" },
  { value: "top", label: "Hữu ích nhất" },
];

interface CommentRowProps {
  item: CommentItem;
  commentableType: string;
  commentableId: number;
  isReply?: boolean;
  repliesCount?: number;
  repliesExpanded?: boolean;
  onToggleReplies?: () => void;
  onReplyClick: (target: CommentItem) => void;
  onEditSave: (id: number, body: string) => Promise<void>;
  onDeleteRequest: (item: CommentItem) => void;
  onVoteToggle: (item: CommentItem) => Promise<void>;
}

const CommentRow = observer(function CommentRow({
  item,
  commentableType,
  commentableId,
  isReply = false,
  repliesCount = 0,
  repliesExpanded = true,
  onToggleReplies,
  onReplyClick,
  onEditSave,
  onDeleteRequest,
  onVoteToggle,
}: CommentRowProps) {
  const [editing, setEditing] = React.useState(false);
  const [editBody, setEditBody] = React.useState(item.comment);
  const [saving, setSaving] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [voted, setVoted] = React.useState(Boolean(item.voted_by_me));
  const [votesCount, setVotesCount] = React.useState(item.cached_votes_up);
  const [voting, setVoting] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setEditBody(item.comment);
  }, [item.comment]);

  React.useEffect(() => {
    setVoted(Boolean(item.voted_by_me));
    setVotesCount(item.cached_votes_up);
  }, [item.voted_by_me, item.cached_votes_up]);

  React.useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [menuOpen]);

  const isOwner = Boolean(
    authStore.currentUser && item.user && authStore.currentUser.id === item.user.id
  );

  const handleSave = async () => {
    const trimmed = editBody.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      await onEditSave(item.id, trimmed);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleVote = async () => {
    if (voting) return;
    const prevVoted = voted;
    const prevCount = votesCount;
    setVoted(!prevVoted);
    setVotesCount(prevVoted ? Math.max(0, prevCount - 1) : prevCount + 1);
    setVoting(true);
    try {
      await onVoteToggle(item);
    } catch {
      setVoted(prevVoted);
      setVotesCount(prevCount);
    } finally {
      setVoting(false);
    }
  };

  return (
    <div>
      {/* Medium-style 2-line author header + right overflow menu */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link href={`/users/${item.user?.slug || item.user?.id || ""}`} className="shrink-0">
            <Avatar
              src={item.user?.avatar_url}
              fallback={item.user?.name || "U"}
              className={isReply ? "h-8 w-8 text-xs" : "h-9 w-9 text-xs"}
            />
          </Link>
          <div className="min-w-0 leading-tight">
            <Link
              href={`/users/${item.user?.slug || item.user?.id || ""}`}
              className="block truncate text-sm font-medium text-[#242424] hover:underline underline-offset-2"
            >
              {item.user?.name || "Độc giả"}
            </Link>
            <div className="mt-0.5 flex items-center gap-1.5 text-[13px] text-[#6B6B6B]">
              <time dateTime={item.created_at}>{formatRelativeTime(item.created_at)}</time>
              {item.is_edited && (
                <span className="text-xs italic text-[#999999]">(đã chỉnh sửa)</span>
              )}
            </div>
          </div>
        </div>

        {isOwner && !editing && (
          <div ref={menuRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Tùy chọn bình luận"
              className="rounded-full p-1.5 text-[#6B6B6B] transition-colors hover:bg-[#F2F2F2] hover:text-[#242424] cursor-pointer"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-8 z-30 w-36 rounded-xl border border-[#E6E6E6] bg-white p-1 shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setEditing(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-[#242424] hover:bg-[#F9F9F9] cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5 text-[#6B6B6B]" />
                  <span>Sửa</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDeleteRequest(item);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Xóa</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Full-width comment body aligned with avatar left edge (Medium style) */}
      <div className="mt-3">
        {editing ? (
          <div className="rounded-lg bg-[#F2F2F2] focus-within:bg-[#F9F9F9] px-4 py-3 transition-colors space-y-2.5">
            <MentionTextarea
              value={editBody}
              onChange={setEditBody}
              commentableType={commentableType}
              commentableId={commentableId}
              ariaLabel="Chỉnh sửa bình luận"
              minHeightClass="min-h-[84px]"
              borderless
              onSubmitShortcut={handleSave}
            />
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setEditBody(item.comment);
                  setEditing(false);
                }}
                className="hover:bg-black/5"
              >
                Hủy
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleSave}
                disabled={saving || !editBody.trim()}
              >
                {saving ? "Đang lưu..." : "Lưu"}
              </Button>
            </div>
          </div>
        ) : (
          <CommentBody text={item.comment} />
        )}

        {/* Medium-style clean action row: Like | Hide/Show replies | Reply (underlined) */}
        {!editing && (
          <div className="mt-3.5 flex flex-wrap items-center gap-5 text-[13px] text-[#6B6B6B]">
            <button
              type="button"
              onClick={handleVote}
              aria-pressed={voted}
              aria-label="Thích bình luận"
              className={cn(
                "inline-flex items-center gap-1.5 transition-colors cursor-pointer",
                voted ? "font-medium text-[#1A8917]" : "hover:text-[#242424]"
              )}
            >
              <ThumbsUp
                className={cn("h-4 w-4", voted && "fill-current")}
                strokeWidth={1.6}
              />
              <span>{votesCount}</span>
            </button>

            {!isReply && repliesCount > 0 && onToggleReplies && (
              <button
                type="button"
                onClick={onToggleReplies}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[#242424] cursor-pointer"
              >
                <MessageCircle className="h-4 w-4" strokeWidth={1.6} />
                <span>
                  {repliesExpanded ? "Ẩn phản hồi" : `${repliesCount} phản hồi`}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onReplyClick(item)}
              className="text-[#242424] underline underline-offset-4 decoration-[#242424]/70 hover:decoration-[#242424] transition-colors cursor-pointer"
            >
              Trả lời
            </button>
          </div>
        )}
      </div>
    </div>
  );
});

export interface CommentThreadProps {
  commentableType?: string;
  commentableId?: number;
  postId?: number;
  initialTotalCount?: number;
  showHeader?: boolean;
}

export const CommentThread = observer(function CommentThread({
  commentableType = "Post",
  commentableId,
  postId,
  initialTotalCount,
  showHeader = true,
}: CommentThreadProps) {
  const targetId = commentableId ?? postId ?? 0;
  const rootStore = useRootStore();
  const queryClient = useQueryClient();

  const [sort, setSort] = React.useState<CommentSort>("newest");
  const [composerOpen, setComposerOpen] = React.useState(false);
  const [newComment, setNewComment] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  // Active 1-level reply state (always anchored to root parentId)
  const [replyingRootId, setReplyingRootId] = React.useState<number | null>(null);
  const [replyText, setReplyText] = React.useState("");
  const [submittingReply, setSubmittingReply] = React.useState(false);
  const [collapsedThreads, setCollapsedThreads] = React.useState<Record<number, boolean>>({});

  // Delete confirmation dialog
  const [deleteTarget, setDeleteTarget] = React.useState<CommentItem | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const {
    data,
    isLoading,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useComments(commentableType, targetId, sort);

  const threads: CommentThreadItem[] = React.useMemo(() => {
    if (!data?.pages) return [];
    return data.pages.flatMap((page) => page?.data?.items || []);
  }, [data]);

  const totalComments =
    data?.pages?.[0]?.data?.total_comments ?? initialTotalCount ?? threads.length;

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: commentsQueryKey(commentableType, targetId) });
    if (commentableType === "Post") {
      queryClient.invalidateQueries({ queryKey: ["review", targetId] });
      queryClient.invalidateQueries({ queryKey: ["feeds"] });
      queryClient.invalidateQueries({ queryKey: ["book-reviews"] });
    }
  };

  const requireAuth = () => {
    if (!authStore.isAuthenticated) {
      rootStore.openLoginModal();
      return false;
    }
    return true;
  };

  const handleCreateTopComment = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!requireAuth()) return;
    const trimmed = newComment.trim();
    if (!trimmed) return;

    setSubmitting(true);
    try {
      const res = await commentsApi.create({
        commentable_type: commentableType,
        commentable_id: targetId,
        comment: trimmed,
      });
      if (res.status) {
        setNewComment("");
        setComposerOpen(false);
        invalidateAll();
      } else {
        toast.error(res.message || "Không thể gửi bình luận");
      }
    } catch {
      toast.error("Không thể gửi bình luận");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartReply = (target: CommentItem) => {
    if (!requireAuth()) return;
    const rootId = target.parent_id ?? target.id;
    setReplyingRootId(rootId);
    setCollapsedThreads((prev) => ({ ...prev, [rootId]: false }));
    if (target.parent_id && target.user?.name && target.user?.slug) {
      setReplyText(`@[${target.user.name}](${target.user.slug}) `);
    } else {
      setReplyText("");
    }
  };

  const handleCreateReply = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!requireAuth() || !replyingRootId) return;
    const trimmed = replyText.trim();
    if (!trimmed) return;

    setSubmittingReply(true);
    try {
      const res = await commentsApi.create({
        commentable_type: commentableType,
        commentable_id: targetId,
        comment: trimmed,
        parent_id: replyingRootId,
      });
      if (res.status) {
        setReplyText("");
        setReplyingRootId(null);
        setCollapsedThreads((prev) => ({ ...prev, [replyingRootId]: false }));
        invalidateAll();
      } else {
        toast.error(res.message || "Không thể gửi phản hồi");
      }
    } catch {
      toast.error("Không thể gửi phản hồi");
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleEditSave = async (id: number, body: string) => {
    if (!requireAuth()) return;
    try {
      const res = await commentsApi.update(id, body);
      if (res.status) {
        toast.success("Đã cập nhật bình luận");
        invalidateAll();
      } else {
        toast.error(res.message || "Không thể cập nhật bình luận");
      }
    } catch {
      toast.error("Không thể cập nhật bình luận");
      throw new Error("update failed");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await commentsApi.remove(deleteTarget.id);
      if (res.status) {
        toast.success("Đã xóa bình luận");
        setDeleteTarget(null);
        invalidateAll();
      } else {
        toast.error(res.message || "Không thể xóa bình luận");
      }
    } catch {
      toast.error("Không thể xóa bình luận");
    } finally {
      setDeleting(false);
    }
  };

  const handleVoteToggle = async (item: CommentItem) => {
    if (!requireAuth()) {
      throw new Error("unauthenticated");
    }
    const res = await commentsApi.toggleVote(item.id);
    if (!res.status) {
      toast.error("Không thể thích bình luận lúc này");
      throw new Error("vote failed");
    }
    invalidateAll();
  };

  return (
    <div className="space-y-7">
      {/* Header + Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {showHeader ? (
          <h2 className="font-serif text-xl font-bold text-[#242424]">
            Bình luận ({totalComments})
          </h2>
        ) : (
          <span className="text-sm font-medium text-[#242424]">
            {totalComments} bình luận
          </span>
        )}

        <div className="inline-flex items-center gap-1 rounded-full bg-[#F9F9F9] p-1 border border-[#F2F2F2]">
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setSort(opt.value)}
              className={cn(
                "rounded-full px-3 py-1 text-xs transition-colors cursor-pointer",
                sort === opt.value
                  ? "bg-white font-medium text-[#242424] shadow-2xs"
                  : "text-[#6B6B6B] hover:text-[#242424]"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Medium-Style Borderless Soft-Surface Composer */}
      <div className="space-y-3">
        {authStore.isAuthenticated && authStore.currentUser && (
          <div className="flex items-center gap-2.5">
            <Avatar
              src={authStore.currentUser.avatar_url}
              fallback={authStore.currentUser.name}
              className="h-8 w-8 text-xs"
            />
            <span className="text-sm font-medium text-[#242424]">
              {authStore.currentUser.name}
            </span>
          </div>
        )}

        {!composerOpen ? (
          <button
            type="button"
            onClick={() => {
              if (!requireAuth()) return;
              setComposerOpen(true);
            }}
            className="flex w-full items-center gap-3 rounded-lg bg-[#F2F2F2] px-4 py-3.5 text-left text-sm text-[#6B6B6B] transition-colors hover:bg-[#EAEAEA] cursor-text"
          >
            {!authStore.isAuthenticated && (
              <Avatar fallback="?" className="h-7 w-7 text-xs" />
            )}
            <span>Chia sẻ suy nghĩ của bạn...</span>
          </button>
        ) : (
          <form
            onSubmit={handleCreateTopComment}
            className="rounded-lg bg-[#F2F2F2] focus-within:bg-[#F9F9F9] px-4 py-3.5 transition-colors space-y-3"
          >
            <MentionTextarea
              autoFocus
              value={newComment}
              onChange={setNewComment}
              commentableType={commentableType}
              commentableId={targetId}
              placeholder="Chia sẻ suy nghĩ của bạn... (gõ @ để nhắc ai đó)"
              ariaLabel="Viết bình luận"
              minHeightClass="min-h-[96px]"
              borderless
              onSubmitShortcut={() => handleCreateTopComment()}
            />
            <div className="flex items-center justify-between pt-1">
              <span className="hidden sm:inline text-xs text-[#999999]">
                Gõ @ để nhắc ai đó · Cmd/Ctrl + Enter
              </span>
              <div className="ml-auto flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setNewComment("");
                    setComposerOpen(false);
                  }}
                  className="hover:bg-black/5"
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={submitting || !newComment.trim()}
                  className="disabled:bg-[#B3B3B3] disabled:text-white disabled:opacity-100"
                >
                  {submitting ? "Đang gửi..." : "Phản hồi"}
                </Button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Comments Stream */}
      {isLoading ? (
        <div className="space-y-6">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="space-y-3 border-b border-[#F2F2F2] pb-6">
              <div className="flex items-center gap-3">
                <Skeleton className="h-9 w-9 rounded-full" />
                <div className="space-y-1.5">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
              <Skeleton className="h-14 w-full" />
            </div>
          ))}
        </div>
      ) : threads.length === 0 ? (
        <div className="py-10 text-center space-y-1">
          <p className="font-serif text-base text-[#242424]">Chưa có bình luận nào.</p>
          <p className="text-xs text-[#6B6B6B]">
            Hãy là người đầu tiên chia sẻ góc nhìn của bạn về bài viết này.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#F2F2F2]">
          {threads.map((thread) => {
            const replies = thread.replies || [];
            const isCollapsed = Boolean(collapsedThreads[thread.id]);
            const repliesExpanded = !isCollapsed;

            return (
              <div key={thread.id} className="py-6 first:pt-2">
                <CommentRow
                  item={thread}
                  commentableType={commentableType}
                  commentableId={targetId}
                  repliesCount={replies.length}
                  repliesExpanded={repliesExpanded}
                  onToggleReplies={() =>
                    setCollapsedThreads((prev) => ({
                      ...prev,
                      [thread.id]: !isCollapsed,
                    }))
                  }
                  onReplyClick={handleStartReply}
                  onEditSave={handleEditSave}
                  onDeleteRequest={setDeleteTarget}
                  onVoteToggle={handleVoteToggle}
                />

                {/* Medium-style 1-Level Replies Rail */}
                {((replies.length > 0 && repliesExpanded) || replyingRootId === thread.id) && (
                  <div className="ml-3 mt-5 border-l-[3px] border-l-[var(--color-border-neutral-primary)] pl-5 space-y-6">
                    {repliesExpanded &&
                      replies.map((reply) => (
                        <CommentRow
                          key={reply.id}
                          item={reply}
                          commentableType={commentableType}
                          commentableId={targetId}
                          isReply
                          onReplyClick={handleStartReply}
                          onEditSave={handleEditSave}
                          onDeleteRequest={setDeleteTarget}
                          onVoteToggle={handleVoteToggle}
                        />
                      ))}

                    {replyingRootId === thread.id && (
                      <form
                        onSubmit={handleCreateReply}
                        className="rounded-lg bg-[#F2F2F2] focus-within:bg-[#F9F9F9] px-4 py-3 transition-colors space-y-2.5"
                      >
                        <MentionTextarea
                          autoFocus
                          value={replyText}
                          onChange={setReplyText}
                          commentableType={commentableType}
                          commentableId={targetId}
                          placeholder="Viết phản hồi của bạn... (gõ @ để nhắc ai đó)"
                          ariaLabel="Viết phản hồi"
                          minHeightClass="min-h-[72px]"
                          borderless
                          onSubmitShortcut={() => handleCreateReply()}
                        />
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setReplyText("");
                              setReplyingRootId(null);
                            }}
                            className="hover:bg-black/5"
                          >
                            Hủy
                          </Button>
                          <Button
                            type="submit"
                            size="sm"
                            disabled={submittingReply || !replyText.trim()}
                            className="disabled:bg-[#B3B3B3] disabled:text-white disabled:opacity-100"
                          >
                            {submittingReply ? "Đang gửi..." : "Gửi phản hồi"}
                          </Button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Load More Pagination */}
      {hasNextPage && (
        <div className="pt-2 text-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
          >
            {isFetchingNextPage ? "Đang tải..." : "Xem thêm bình luận"}
          </Button>
        </div>
      )}

      {/* Radix Dialog Delete Confirmation */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Xóa bình luận?</DialogTitle>
            <DialogDescription>
              {deleteTarget && !deleteTarget.parent_id
                ? "Hành động này sẽ xóa vĩnh viễn bình luận này cùng các phản hồi bên dưới."
                : "Hành động này sẽ xóa vĩnh viễn phản hồi này và không thể hoàn tác."}
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Hủy
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleConfirmDelete}
              disabled={deleting}
            >
              {deleting ? "Đang xóa..." : "Xóa bình luận"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
});
