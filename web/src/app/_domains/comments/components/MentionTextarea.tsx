"use client";

import * as React from "react";
import { Avatar } from "@components/ui/avatar";
import { cn } from "@common/utils/cn";
import { commentsApi } from "../apis";
import type { CommentUser } from "../types";

const MENTION_MARKUP_RE = /@\[([^\]]+)\]\(([a-zA-Z0-9_-]+)\)/g;

function parseMarkupToDisplay(markup: string): {
  displayText: string;
  mentions: Map<string, string>;
} {
  const mentions = new Map<string, string>();
  const displayText = markup.replace(MENTION_MARKUP_RE, (_full, display: string, slug: string) => {
    mentions.set(display, slug);
    return `@${display}`;
  });
  return { displayText, mentions };
}

function serializeDisplayToMarkup(displayText: string, mentions: Map<string, string>): string {
  if (mentions.size === 0) return displayText;
  const entries = Array.from(mentions.entries()).sort((a, b) => b[0].length - a[0].length);
  let result = displayText;
  for (const [display, slug] of entries) {
    const escaped = display.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const tokenRe = new RegExp(`@${escaped}(?=$|\\s|[.,!?;:)])`, "g");
    result = result.replace(tokenRe, `@[${display}](${slug})`);
  }
  return result;
}

function findActiveMentionQuery(
  text: string,
  caretPos: number
): { start: number; end: number; query: string } | null {
  const before = text.slice(0, caretPos);
  const atIndex = before.lastIndexOf("@");
  if (atIndex === -1) return null;
  if (atIndex > 0 && !/\s/.test(before[atIndex - 1])) return null;
  const query = before.slice(atIndex + 1);
  if (/[\r\n]/.test(query) || query.length > 30) return null;
  return { start: atIndex, end: caretPos, query };
}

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
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const mentionMapRef = React.useRef<Map<string, string>>(new Map());
  const isComposingRef = React.useRef(false);

  const parsed = React.useMemo(() => parseMarkupToDisplay(value), [value]);
  const displayValue = parsed.displayText;

  React.useEffect(() => {
    if (!value) {
      mentionMapRef.current.clear();
      return;
    }
    for (const [k, v] of parsed.mentions.entries()) {
      mentionMapRef.current.set(k, v);
    }
  }, [value, parsed.mentions]);

  const [activeQuery, setActiveQuery] = React.useState<{
    start: number;
    end: number;
    query: string;
  } | null>(null);
  const [suggestions, setSuggestions] = React.useState<CommentUser[]>([]);
  const [focusedIndex, setFocusedIndex] = React.useState(0);

  // Close dropdown when clicking outside
  React.useEffect(() => {
    if (!activeQuery) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setActiveQuery(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [activeQuery]);

  // Fetch mention candidates when activeQuery changes
  React.useEffect(() => {
    if (!activeQuery) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await commentsApi.searchMentions({
          q: activeQuery.query,
          commentable_type: commentableType,
          commentable_id: commentableId,
          limit: 8,
        });
        if (!cancelled && res.status && res.data?.items) {
          setSuggestions(res.data.items);
          setFocusedIndex(0);
        }
      } catch {
        if (!cancelled) setSuggestions([]);
      }
    }, activeQuery.query ? 120 : 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeQuery, commentableType, commentableId]);

  const visibleSuggestions = activeQuery ? suggestions : [];

  const getCombinedMentions = () => {
    const merged = new Map<string, string>(mentionMapRef.current);
    for (const [k, v] of parsed.mentions.entries()) {
      merged.set(k, v);
    }
    return merged;
  };

  const updateMentionTrigger = (text: string, caretPos: number) => {
    if (isComposingRef.current) return;
    setActiveQuery(findActiveMentionQuery(text, caretPos));
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextDisplay = e.target.value;
    onChange(serializeDisplayToMarkup(nextDisplay, getCombinedMentions()));
    updateMentionTrigger(nextDisplay, e.target.selectionStart ?? nextDisplay.length);
  };

  const handleSelectSuggestion = (user: CommentUser) => {
    if (!activeQuery) return;
    mentionMapRef.current.set(user.name, user.slug);
    const before = displayValue.slice(0, activeQuery.start);
    const after = displayValue.slice(activeQuery.end);
    const inserted = `@${user.name} `;
    const nextDisplay = `${before}${inserted}${after}`;

    onChange(serializeDisplayToMarkup(nextDisplay, getCombinedMentions()));
    setActiveQuery(null);

    const nextCaret = before.length + inserted.length;
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(nextCaret, nextCaret);
      }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (isComposingRef.current || e.nativeEvent.isComposing) return;

    if (activeQuery && visibleSuggestions.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setFocusedIndex((prev) => (prev + 1) % visibleSuggestions.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setFocusedIndex(
          (prev) => (prev - 1 + visibleSuggestions.length) % visibleSuggestions.length
        );
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        const chosen = visibleSuggestions[focusedIndex] ?? visibleSuggestions[0];
        if (chosen) handleSelectSuggestion(chosen);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setActiveQuery(null);
        return;
      }
    }

    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && onSubmitShortcut) {
      e.preventDefault();
      onSubmitShortcut();
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <textarea
        ref={textareaRef}
        value={displayValue}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onCompositionStart={() => {
          isComposingRef.current = true;
        }}
        onCompositionEnd={(e) => {
          isComposingRef.current = false;
          const el = e.currentTarget;
          onChange(serializeDisplayToMarkup(el.value, getCombinedMentions()));
          updateMentionTrigger(el.value, el.selectionStart ?? el.value.length);
        }}
        placeholder={placeholder}
        aria-label={ariaLabel}
        autoFocus={autoFocus}
        className={cn(
          "block w-full resize-none border-0 text-[15px] leading-[1.6] font-sans text-[#242424] placeholder:text-[#999999] outline-none ring-0 focus:border-0 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 transition-colors",
          minHeightClass,
          borderless
            ? "bg-transparent px-0 py-1"
            : "rounded-lg bg-[#F2F2F2] focus:bg-[#F9F9F9] px-3.5 py-2.5"
        )}
      />

      {visibleSuggestions.length > 0 && (
        <div
          role="listbox"
          aria-label="Gợi ý người dùng để nhắc tới"
          className="absolute left-0 top-full z-50 mt-2 w-[300px] sm:w-[340px] overflow-hidden rounded-xl border border-black/[0.06] bg-white shadow-[0_6px_24px_rgba(0,0,0,0.12)]"
        >
          <ul className="max-h-72 list-none overflow-y-auto bg-white p-1.5 m-0 space-y-0.5">
            {visibleSuggestions.map((user, idx) => {
              const isFocused = idx === focusedIndex;
              return (
                <li key={user.id} role="option" aria-selected={isFocused}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectSuggestion(user);
                    }}
                    onMouseEnter={() => setFocusedIndex(idx)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer",
                      isFocused ? "bg-[#F2F2F2]" : "hover:bg-[#F2F2F2]"
                    )}
                  >
                    <Avatar
                      src={user.avatar_url}
                      fallback={user.name || user.slug}
                      className="h-10 w-10 shrink-0 text-sm ring-1 ring-black/10"
                    />
                    <div className="min-w-0 flex-1 leading-snug">
                      <p className="truncate text-[15px] font-semibold text-[#050505]">
                        {user.name}
                      </p>
                      <p className="truncate text-[13px] text-[#65676B]">
                        Độc giả · @{user.slug}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
