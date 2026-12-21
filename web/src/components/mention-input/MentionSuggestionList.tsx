"use client";

import * as React from "react";
import { Avatar } from "@components/ui/avatar";
import { cn } from "@common/utils/cn";
import type { MentionOption } from "./types";

interface MentionSuggestionListProps {
  items: MentionOption[];
  focusedIndex: number;
  onHoverIndex: (index: number) => void;
  onSelect: (option: MentionOption) => void;
}

export function MentionSuggestionList({
  items,
  focusedIndex,
  onHoverIndex,
  onSelect,
}: MentionSuggestionListProps) {
  if (items.length === 0) return null;

  return (
    <div
      role="listbox"
      aria-label="Gợi ý người dùng để nhắc tới"
      className="absolute left-0 top-full z-50 mt-2 w-[300px] sm:w-[340px] overflow-hidden rounded-xl border border-black/[0.06] bg-white shadow-[0_6px_24px_rgba(0,0,0,0.12)]"
    >
      <ul className="max-h-72 list-none overflow-y-auto bg-white p-1.5 m-0 space-y-0.5">
        {items.map((item, idx) => {
          const isFocused = idx === focusedIndex;
          return (
            <li key={item.id} role="option" aria-selected={isFocused}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelect(item);
                }}
                onMouseEnter={() => onHoverIndex(idx)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer",
                  isFocused ? "bg-[#F2F2F2]" : "hover:bg-[#F2F2F2]"
                )}
              >
                <Avatar
                  src={item.avatarUrl}
                  fallback={item.display || item.id}
                  className="h-10 w-10 shrink-0 text-sm ring-1 ring-black/10"
                />
                <div className="min-w-0 flex-1 leading-snug">
                  <p className="truncate text-[15px] font-semibold text-[#050505]">
                    {item.display}
                  </p>
                  {item.subtitle && (
                    <p className="truncate text-[13px] text-[#65676B]">{item.subtitle}</p>
                  )}
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
