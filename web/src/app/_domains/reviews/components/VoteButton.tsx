"use client";

import * as React from "react";
import { observer } from "mobx-react-lite";
import { ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@components/ui/button";
import { useRootStore } from "@common/stores/StoreProvider";
import { authStore } from "@domain/auth";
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
      toast.error("Không thể vote lúc này");
    }
  };

  return (
    <Button
      type="button"
      size="sm"
      variant={voted ? "default" : "outline"}
      onClick={handleVote}
      className="h-8 gap-1.5"
    >
      <ThumbsUp className="h-3.5 w-3.5" />
      <span>{count}</span>
    </Button>
  );
});
