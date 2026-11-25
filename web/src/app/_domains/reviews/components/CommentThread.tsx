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
      }
    } catch {
      toast.error("Không thể gửi bình luận");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-4 border-t border-slate-100 pt-3 space-y-3">
      {comments.map((c) => (
        <div key={c.id} className="flex items-start gap-2.5 text-sm">
          <Avatar src={c.user?.avatar_url} fallback={c.user?.name || "U"} className="h-7 w-7" />
          <div className="flex-1 rounded-lg bg-slate-50 px-3 py-2">
            <span className="font-medium text-slate-900">{c.user?.name}</span>
            <p className="text-slate-700 mt-0.5">{c.comment}</p>
          </div>
        </div>
      ))}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Viết bình luận..."
          className="h-8 text-xs"
        />
        <Button type="submit" size="sm" disabled={submitting}>
          Gửi
        </Button>
      </form>
    </div>
  );
});
