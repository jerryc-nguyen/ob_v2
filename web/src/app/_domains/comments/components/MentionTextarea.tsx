"use client";

import * as React from "react";
import { MentionInput, type MentionOption } from "@components/mention-input";
import { commentsApi } from "../apis";

export interface MentionTextareaProps {
  value: string;
  onChange: (value: string) => void;
  commentableType: string;
  commentableId: number;
  placeholder?: string;
  ariaLabel?: string;
  autoFocus?: boolean;
  minHeightClass?: string;
  borderless?: boolean;
  onSubmitShortcut?: () => void;
}

export function MentionTextarea({
  commentableType,
  commentableId,
  ariaLabel = "Viết bình luận",
  ...rest
}: MentionTextareaProps) {
  const fetchSuggestions = React.useCallback(
    async (query: string): Promise<MentionOption[]> => {
      const res = await commentsApi.searchMentions({
        q: query,
        commentable_type: commentableType,
        commentable_id: commentableId,
        limit: 8,
      });
      if (!res.status || !res.data?.items) return [];
      return res.data.items.map((u) => ({
        id: u.slug,
        display: u.name,
        subtitle: `Độc giả · @${u.slug}`,
        avatarUrl: u.avatar_url,
      }));
    },
    [commentableType, commentableId]
  );

  return <MentionInput {...rest} ariaLabel={ariaLabel} fetchSuggestions={fetchSuggestions} />;
}
