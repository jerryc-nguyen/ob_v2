"use client";

import * as React from "react";
import { Mention, MentionsInput, type MentionDataItem } from "react-mentions-ts";
import { Avatar } from "@components/ui/avatar";
import { cn } from "@common/utils/cn";
import { commentsApi } from "../apis";

type MentionExtra = {
  slug: string;
  avatar_url: string | null;
};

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
  value,
  onChange,
  commentableType,
  commentableId,
  placeholder = "Chia sẻ suy nghĩ của bạn... (gõ @ để nhắc ai đó)",
  ariaLabel = "Viết bình luận",
  autoFocus = false,
  minHeightClass = "min-h-[88px]",
  borderless = false,
  onSubmitShortcut,
}: MentionTextareaProps) {
  const fetchSuggestions = React.useCallback(
    async (query: string): Promise<ReadonlyArray<MentionDataItem<MentionExtra>>> => {
      try {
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
          slug: u.slug,
          avatar_url: u.avatar_url,
        }));
      } catch {
        return [];
      }
    },
    [commentableType, commentableId]
  );

  return (
    <MentionsInput<MentionExtra>
      value={value}
      onMentionsChange={(e) => onChange(e.value)}
      placeholder={placeholder}
      aria-label={ariaLabel}
      autoFocus={autoFocus}
      a11ySuggestionsListLabel="Gợi ý người dùng để nhắc tới"
      suggestionsPlacement="auto"
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && onSubmitShortcut) {
          e.preventDefault();
          onSubmitShortcut();
        }
      }}
      classNames={{
        control: cn(
          "relative w-full text-[15px] leading-[1.6] font-sans text-[#242424] border-0 transition-colors",
          minHeightClass,
          !borderless && "rounded-lg bg-[#F2F2F2] focus-within:bg-[#F9F9F9]"
        ),
        highlighter: cn(
          "pointer-events-none whitespace-pre-wrap break-words text-transparent border-0",
          minHeightClass,
          borderless ? "px-0 py-1" : "px-3.5 py-2.5"
        ),
        input: cn(
          "w-full h-full resize-none border-0 bg-transparent text-[#242424] placeholder:text-[#999999] outline-none ring-0 focus:border-0 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0",
          minHeightClass,
          borderless ? "px-0 py-1" : "px-3.5 py-2.5"
        ),
        suggestions:
          "z-50 mt-1.5 min-w-[240px] max-w-[320px] overflow-hidden rounded-xl border border-[#E6E6E6] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.08)]",
        suggestionsList: "max-h-60 overflow-y-auto p-1.5",
        suggestionItem:
          "rounded-lg px-2.5 py-2 text-sm text-[#242424] transition-colors cursor-pointer",
        suggestionItemFocused: "bg-[#F7F4ED]",
      }}
    >
      <Mention<MentionExtra>
        trigger="@"
        markup="@[__display__](__id__)"
        displayTransform={(_id, display) => `@${display ?? ""}`}
        appendSpaceOnAdd
        data={fetchSuggestions}
        className="rounded bg-[#1A8917]/15 text-transparent"
        renderSuggestion={(entry, _search, highlightedDisplay, _index, focused) => (
          <div
            className={cn(
              "flex items-center gap-2.5",
              focused ? "text-[#242424]" : "text-[#242424]/90"
            )}
          >
            <Avatar
              src={entry.avatar_url}
              fallback={entry.display || String(entry.id)}
              className="h-7 w-7 text-[10px]"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-[#242424]">
                {highlightedDisplay}
              </p>
              <p className="truncate text-xs text-[#6B6B6B]">@{entry.slug || entry.id}</p>
            </div>
          </div>
        )}
      />
    </MentionsInput>
  );
}
