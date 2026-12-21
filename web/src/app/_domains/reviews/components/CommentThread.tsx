"use client";

import * as React from "react";
import { observer } from "mobx-react-lite";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Avatar } from "@components/ui/avatar";
import { Input } from "@components/ui/input";
import { Button } from "@components/ui/button";
import { useRootStore } from "@common/stores/StoreProvider";
import { authStore } from "@domain/auth";
import { reviewsApi } from "../apis";
import type { CommentItem } from "../types";

export const CommentThread = observer(function CommentThread({
  postId,
  comments,
}: {
  postId: number;
  comments: CommentItem[];
}) {
  const rootStore = useRootStore();
  const queryClient = useQueryClient();
  const [text, setText] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authStore.isAuthenticated) {
      rootStore.openLoginModal();
      return;
    }
    if (!text.trim()) return;
    setSubmitting(true);
    try {
      const res = await reviewsApi.createComment({
        commentable_type: "Post",
        commentable_id: postId,
        comment: text.trim(),
      });
      if (res.status) {
        setText("");
        queryClient.invalidateQueries({ queryKey: ["feeds"] });
        queryClient.invalidateQueries({ queryKey: ["book-reviews"] });
        queryClient.invalidateQueries({ queryKey: ["review", postId] });
      }
    } catch {
      toast.error("Không thể gửi bình luận");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-5 border-t border-[#F2F2F2] pt-4 space-y-4">
      {comments.length > 0 && (
        <div className="space-y-3.5 pl-1 border-l-2 border-[#F2F2F2]">
          {comments.map((c) => (
            <div key={c.id} className="flex items-start gap-2.5 pl-3 text-sm">
              <Avatar
                src={c.user?.avatar_url}
                fallback={c.user?.name || "U"}
                className="h-6 w-6 text-[10px]"
              />
              <div className="flex-1 min-w-0">
                <span className="text-xs font-medium text-[#242424]">{c.user?.name}</span>
                <p className="mt-0.5 text-sm leading-relaxed text-[#242424]/85">{c.comment}</p>
              </div>
            </div>
          ))}
        </div>
      )}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Chia sẻ suy nghĩ của bạn..."
          className="h-9 rounded-full bg-[#F9F9F9] border-transparent text-xs focus-visible:border-[#E6E6E6] focus-visible:bg-white"
        />
        <Button type="submit" size="sm" disabled={submitting}>
          Phản hồi
        </Button>
      </form>
    </div>
  );
});
