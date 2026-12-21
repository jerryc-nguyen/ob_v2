"use client";

import * as React from "react";
import { cn } from "@common/utils/cn";
import { MentionSuggestionList } from "./MentionSuggestionList";
import { useMentionInput } from "./useMentionInput";
import type { MentionInputProps } from "./types";

export function MentionInput({
  value,
  onChange,
  fetchSuggestions,
  placeholder = "Chia sẻ suy nghĩ của bạn... (gõ @ để nhắc ai đó)",
  ariaLabel = "Viết nội dung",
  autoFocus = false,
  minHeightClass = "min-h-[88px]",
  borderless = false,
  debounceMs = 120,
  onSubmitShortcut,
}: MentionInputProps) {
  const {
    textareaRef,
    containerRef,
    displayValue,
    visibleSuggestions,
    focusedIndex,
    setFocusedIndex,
    handleChange,
    handleKeyDown,
    handleCompositionStart,
    handleCompositionEnd,
    handleSelectSuggestion,
  } = useMentionInput({
    value,
    onChange,
    fetchSuggestions,
    debounceMs,
    onSubmitShortcut,
  });

  return (
    <div ref={containerRef} className="relative w-full">
      <textarea
        ref={textareaRef}
        value={displayValue}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onCompositionStart={handleCompositionStart}
        onCompositionEnd={handleCompositionEnd}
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

      <MentionSuggestionList
        items={visibleSuggestions}
        focusedIndex={focusedIndex}
        onHoverIndex={setFocusedIndex}
        onSelect={handleSelectSuggestion}
      />
    </div>
  );
}
