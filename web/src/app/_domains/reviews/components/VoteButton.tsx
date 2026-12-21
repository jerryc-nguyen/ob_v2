"use client";

import * as React from "react";
import { observer } from "mobx-react-lite";
import { ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { useRootStore } from "@common/stores/StoreProvider";
import { authStore } from "@domain/auth";
import { cn } from "@common/utils/cn";
import { reviewsApi } from "../apis";

export const VoteButton = observer(function VoteButton({
  votableType,
  votableId,
  initialCount,
}: {
  votableType: "Post" | "Comment" | "ProductCollection";
  votableId: number;
  initialCount: number;
}) {
  const rootStore = useRootStore();
  const [count, setCount] = React.useState(initialCount);
  const [voted, setVoted] = React.useState(false);

  const handleVote = async () => {
    if (!authStore.isAuthenticated) {
      rootStore.openLoginModal();
      return;
    }
    try {
      const res = await reviewsApi.toggleVote(votableType, votableId);
      if (res.status && res.data) {
        setVoted(res.data.voted);
        setCount(res.data.votes_count);
      }
    } catch {
      toast.error("Không thể bình chọn lúc này");
    }
  };

  return (
    <button
      type="button"
      onClick={handleVote}
      aria-pressed={voted}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition-colors cursor-pointer",
        voted
          ? "bg-[#1A8917]/10 font-medium text-[#1A8917]"
          : "text-[#6B6B6B] hover:bg-[#F2F2F2] hover:text-[#242424]"
      )}
    >
      <ThumbsUp className={cn("h-3.5 w-3.5", voted && "fill-current")} />
      <span>{count}</span>
    </button>
  );
});
