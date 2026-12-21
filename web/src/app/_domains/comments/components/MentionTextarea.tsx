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
          "z-50 mt-2 w-[300px] sm:w-[340px] overflow-hidden rounded-xl border border-black/[0.06] bg-white shadow-[0_6px_24px_rgba(0,0,0,0.12)]",
        suggestionsList:
          "max-h-72 list-none overflow-y-auto bg-white p-1.5 m-0 space-y-0.5 border-0!",
        suggestionItem:
          "list-none rounded-lg px-2.5 py-2 border-0! border-b-0! shadow-none! transition-colors hover:bg-[#F2F2F2] cursor-pointer",
        suggestionItemFocused: "bg-[#F2F2F2] border-0! border-b-0!",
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
              "flex items-center gap-3",
              focused ? "text-[#050505]" : "text-[#050505]/95"
            )}
          >
            <Avatar
              src={entry.avatar_url}
              fallback={entry.display || String(entry.id)}
              className="h-10 w-10 shrink-0 text-sm ring-1 ring-black/10"
            />
            <div className="min-w-0 flex-1 leading-snug">
              <p className="truncate text-[15px] font-semibold text-[#050505]">
                {highlightedDisplay}
              </p>
              <p className="truncate text-[13px] text-[#65676B]">
                Độc giả · @{entry.slug || entry.id}
              </p>
            </div>
          </div>
        )}
      />
    </MentionsInput>
  );
}
